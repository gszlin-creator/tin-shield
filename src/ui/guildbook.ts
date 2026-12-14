import { portrait } from '../render/actors'
import { bookLesson, lessonQuote } from '../sim/lessons'
import { PATHS, RUN, xpToNext } from '../data/balance'
import { CLASS_IDS, CLASSES } from '../data/classes'
import { activePath, branchIds, branches, classLock, queuePath, isBranch, pathName, previewClass, progress, switchClass, type Path } from '../sim/classes'
import { formation, roles, type Roles } from '../sim/formation'
import { heroPower } from '../sim/derive'
import { points } from '../sim/training'
import type { GameState, Hero } from '../sim/types'
import { btn, el } from './dom'
import type { Ui } from './views'

const browsing=new WeakMap<Hero,Path>()
const percent=(n:number)=>Math.round(n*100)+'%'
export function classBook(card:HTMLElement,ui:Ui,h:Hero) {
  if(h.status==='dead') return
  const book=el('details','folio class-book')
  book.dataset.testid='class-book'
  book.open=browsing.has(h)
  const summary=el('summary','','Class book · '+pathName(activePath(h)))
  const body=el('div')
  book.append(summary,body)
  card.append(book)
  const paint=(selected:Path)=>{
    browsing.set(h,selected)
    const base=isBranch(selected)?branches[selected].base:selected
    const tile=(id:Path)=>{
      const stored=progress(h,id)
      const label=stored?'Lv '+stored.level:isBranch(id)?'Starts at Lv '+previewClass(h,id).level:'New · Lv 1'
      const node=btn('','ghost small',()=>paint(id))
      node.dataset.path=id
      node.setAttribute('aria-pressed',String(id===selected))
      node.append(el('strong','',pathName(id)),el('span','',(activePath(h)===id?'Active · ':'')+label))
      return node
    }
    const roots=el('div','path-grid')
    roots.append(...CLASS_IDS.map(tile))
    const paths=el('div','path-grid paths')
    paths.append(...branchIds.filter(id=>branches[id].base===base).map(tile))
    const next=previewClass(h,selected)
    const lock=classLock(ui.state,h,selected)
    const current=activePath(h)===selected
    const detail=el('div','path-preview')
    detail.setAttribute('aria-live','polite')
    const xp=next.level>=RUN.maxLevel?'Mastered':next.xp+' / '+xpToNext(next.level)+' XP'
    detail.append(el('strong','',pathName(selected)+' · '+xp),
      el('p','',isBranch(selected)?'+'+percent(PATHS.branchBonus)+' power against foes weak to '+branches[selected].against+'. Uses '+CLASSES[base].name+' training.':CLASSES[base].about),
      el('p','dim','Power '+heroPower(h).toFixed(1)+(current?'':' → '+heroPower(next).toFixed(1))+' · '+next.heart+' max HP · '+points(next)+' SP'))
    if(isBranch(selected) && !progress(h,selected))
      detail.append(el('p','dim','Inherits '+CLASSES[base].name+' level and lessons once. XP starts at zero.'))
    const lesson=current && lessonQuote(ui.state,h)
    if(lesson && !lock) {
      const tuition=el('div','tuition')
      tuition.append(el('strong','','Hall tutor'))
      if(lesson.xp) {
        tuition.append(el('p','dim',`+${lesson.xp} XP · Level ${h.level+1} at dawn. Lessons end at level ${PATHS.promotion}.`))
        tuition.append(btn(`Book lesson · ${lesson.gold}g`,'small',()=>ui.act(bookLesson(ui.state,h)),!!lesson.reason))
      }
      if(lesson.reason) tuition.append(el('p','dim',lesson.reason))
      detail.append(tuition)
    }
    const waiting=h.status==='away' || h.restUntil>ui.state.timeMs
    if(h.nextPath) {
      detail.append(el('p','synergy','After rest · '+pathName(h.nextPath)),
        btn('Cancel change','ghost small',()=>ui.act(queuePath(ui.state,h))))
    }
    if (waiting && !current && h.nextPath!==selected) {
      const reason=classLock(ui.state,h,selected,true)
      if(reason) detail.append(el('p','dim',reason))
      else detail.append(el('p','dim','After rest, before the next trip. Repeat orders and roles stay in place.'),
        btn((h.nextPath?'Replace with ':'After rest · ')+pathName(selected),'small',()=>ui.act(queuePath(ui.state,h,selected))))
    } else if(lock && !waiting) detail.append(el('p','dim',lock))
    else if(!current && !waiting) detail.append(btn('Switch to '+pathName(selected),'small',()=>ui.act(switchClass(ui.state,h,selected))))
    body.replaceChildren(roots,el('div','path-heading',CLASSES[base].name+' branches'),paths,detail,
      el('p','dim','Switch freely at home. Gear stays on. Each class keeps its own XP and lessons. Levels settle at dawn.'))
  }
  book.ontoggle=()=>{
    if(!book.isConnected) return
    if(book.open) paint(browsing.get(h)??activePath(h))
    else browsing.delete(h)
  }
  if(book.open) paint(browsing.get(h)!)
}

interface Draft {
  ids:string[]
  roles:Roles
  inspect?:number
  breakdown?:boolean
  folded:boolean
  edit:boolean
  bold:boolean
  repeat:boolean
}
const drafts=new WeakMap<GameState,Draft>()
export function partyDraft(s:GameState,home:Hero[]):Draft {
  const draft=drafts.get(s)??{ids:[],roles:{},folded:false,edit:false,bold:false,repeat:s.flags.returnedOnce}
  draft.ids=draft.ids.filter(id=>home.some(h=>h.id===id))
  drafts.set(s,draft)
  return draft
}
export function clearDraft(s:GameState) { drafts.delete(s) }
export function lineup(heroes:Hero[],plan?:Roles) {
  const positions=formation(heroes,plan)
  return heroes.map((h,i)=>h.shortName+' · '+positions[i].role).join(' → ')
}
export function ranks(host:HTMLElement,heroes:Hero[],draft:Draft,refresh:()=>void) {
  host.replaceChildren()
  if(!heroes.length) return
  const positions=formation(heroes,draft.roles)
  const strip=el('div','rank-strip')
  strip.setAttribute('aria-label','Attack order')
  for(let i=0;i<PATHS.formationSize;i++) {
    const h=heroes[i],p=positions[i]
    const slot=el('div',h?'rank filled':'rank')
    slot.append(el('span','rank-index',String(i+1)))
    if(h) {
      const face=portrait(h,false)
      face.setAttribute('aria-hidden','true')
      slot.append(face)
    }
    slot.append(el('strong','',h?.shortName??'—'))
    if(h) slot.append(el('small','',p.role),el('small','bonus',p.bonus?'+'+percent(p.bonus):''))
    strip.append(slot)
  }
  host.append(strip)
  if(heroes.length<2) return
  const toggle=btn(draft.edit?'Done':'Edit roles & order','small ghost',()=>{ draft.edit=!draft.edit; refresh() })
  toggle.setAttribute('aria-expanded',String(draft.edit))
  host.append(toggle)
  if(!draft.edit) return
  host.append(el('p','dim','Each matching hero gains '+percent(PATHS.positionBonus)+' power. Guard leads. Strike follows Guard or Aid. Aid follows Strike.'))
  heroes.forEach((h,i)=>{
    const row=el('div','rank-row')
    const select=el('select')
    select.setAttribute('aria-label',h.name+' role')
    for(const role of roles) select.append(new Option(role,role,false,role===positions[i].role))
    select.onchange=()=>{draft.roles[h.id]=roles[select.selectedIndex];refresh()}
    row.append(el('strong','',h.shortName),select)
    for(const delta of [-1,1]){
      const to=i+delta
      const move=btn(delta<0?'↑':'↓','small ghost',()=>{
        draft.ids.splice(i,1)
        draft.ids.splice(to,0,h.id)
        refresh()
      },to<0||to>=heroes.length)
      move.setAttribute('aria-label','Move '+h.name+(delta<0?' earlier':' later'))
      row.append(move)
    }
    host.append(row)
  })
}
