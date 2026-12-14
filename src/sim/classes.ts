import { PATHS, RUN, xpToNext } from '../data/balance'
import { CLASSES, type ClassId } from '../data/classes'
import type { Element } from '../data/frontier'
import { levelUp } from './heroes'
import type { GameState, Hero } from './types'

// The parent still determines stat growth, kit affinity and the training tree.
export const branches = {
  ferryman: { base:'warden', name:'Ferryman', against:'venom' },
  bellguard: { base:'warden', name:'Bellguard', against:'physical' },
  reedScout: { base:'scout', name:'Reed Scout', against:'ranged' },
  lookout: { base:'scout', name:'Lookout', against:'frost' },
  lockkeeper: { base:'striker', name:'Lockkeeper', against:'magic' },
  salvager: { base:'striker', name:'Salvager', against:'physical' },
  glasswright: { base:'mage', name:'Glasswright', against:'frost' },
  lamplighter: { base:'mage', name:'Lamplighter', against:'fire' },
} as const satisfies Record<string,{base:ClassId;name:string;against:Element}>
export type Branch = keyof typeof branches
export type Path = ClassId | Branch
export const branchIds = Object.keys(branches) as Branch[]
export type Progress = Pick<Hero,'level'|'xp'|'skills'|'strike'|'guard'|'heart'|'grit'>
export const activePath = (h:Hero):Path => h.branch ?? h.classId
export const pathName = (id:Path) => isBranch(id) ? branches[id].name : CLASSES[id].name
export function isBranch(id:Path):id is Branch { return Object.hasOwn(branches,id) }
export function progress(h:Hero,id:Path):Progress|undefined {
  if(activePath(h)!==id) return h.classes?.[id]
  const {level,xp,skills,strike,guard,heart,grit}=h
  return {level,xp,skills:skills??[],strike,guard,heart,grit}
}

export function classLock(s:GameState,h:Hero,id:Path,afterRest=false) {
  if(!s.heroes.includes(h) || (!isBranch(id) && !Object.hasOwn(CLASSES,id))) return 'Unknown hero or class.'
  if(!s.flags.returnedOnce) return 'The guild opens its class book after the first return.'
  if(h.post || (!afterRest && (h.status!=='home' || h.restUntil>s.timeMs || s.orders.some(o=>o.heroIds.includes(h.id)))))
    return 'Return rested and release any post or standing order first.'
  if(isBranch(id)) {
    const base=branches[id].base
    if(!s.stats.king || (progress(h,base)?.level??0)<PATHS.promotion)
      return 'Requires the Cellar King and '+CLASSES[base].name+' level '+PATHS.promotion+'.'
  }
  return ''
}

export function previewClass(h:Hero,id:Path):Hero {
  const classId=isBranch(id)?branches[id].base:id
  const {strike,guard,heart,grit}=CLASSES[classId]
  const saved=progress(h,id)
  const next={...h,classId,branch:isBranch(id)?id:undefined,strike,guard,heart,grit,level:1,xp:0,skills:[],...saved}
  if(!saved && isBranch(id)) {
    // A new branch builds on the parent, even when switching from a sibling.
    const parent=progress(h,classId)
    const level=Math.max(PATHS.promotion,parent?.level??0)
    while(next.level<level) levelUp(next)
    next.skills=[...parent?.skills??[]]
  }
  // Preserve wounds, including on a temporary move into a lower-HP class.
  next.hp=next.heart-(h.heart-h.hp)
  return next
}

export function queuePath(s:GameState,h:Hero,id?:Path) {
  if (id) {
    const error=classLock(s,h,id,true)
    if (error || activePath(h)===id || !(h.status==='away' || (h.status==='home' && h.restUntil>s.timeMs)))
      return {ok:false,error:error || 'Choose a different class while away or resting.'}
    h.nextPath=id
  } else delete h.nextPath
  s.rev++
  return {ok:true}
}

export function switchClass(s:GameState,h:Hero,id:Path,afterRest=false) {
  if(afterRest && (h.nextPath!==id || h.status!=='home' || h.restUntil)) return {ok:false,error:'Wait until rest ends.'}
  const error=classLock(s,h,id,afterRest)
  if(error) return {ok:false,error}
  if(activePath(h)===id) return {ok:false,error:'Already active.'}
  const next=previewClass(h,id)
  if(next.hp<1) return {ok:false,error:'Recover at the inn first.'}
  const classes={...h.classes,[activePath(h)]:progress(h,activePath(h))}
  delete classes[id]
  Object.assign(h,next,{classes})
  delete h.nextPath
  s.rev++
  return {ok:true}
}

// Settle XP in its original class even when a hero switched before dawn.
export function settleClasses(h:Hero) {
  const gained:string[]=[]
  const settle=(id:Path,p:Hero)=>{
    while(p.level<RUN.maxLevel && p.xp>=xpToNext(p.level)) {
      p.xp-=xpToNext(p.level)
      levelUp(p)
      gained.push(pathName(id)+' '+p.level)
    }
  }
  settle(activePath(h),h)
  for(const id of Object.keys(h.classes??{}) as Path[]) {
    const stored=h.classes?.[id]
    if(!stored || stored.level>=RUN.maxLevel || stored.xp<xpToNext(stored.level)) continue
    const other=previewClass(h,id)
    settle(id,other)
    h.classes![id]=progress(other,id)
  }
  return gained
}

// Life milestones belong to the adventurer, even while studying a new class.
export function veteranLevel(h:Hero) {
  return Math.max(h.level,...Object.values(h.classes??{}).map(p=>p.level))
}
