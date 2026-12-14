import { branches } from './classes'
import { PATHS } from '../data/balance'
import { CLASSES } from '../data/classes'
import { ITEMS, type ItemId } from '../data/items'
import { styles, kinArts, kin, secrets, meadows, weakness, type Element, type Foe, type FieldId } from '../data/frontier'
import { MONSTERS, wavesFor, type MonsterId } from '../data/monsters'
import { attackSchool } from './gear'
import { takeItem } from './economy'
import type { GameState, Hero, Party } from './types'

export function enemy(id:Foe) {
  if(Object.hasOwn(meadows,id)) {
    const [name,weak,weight]=meadows[id as FieldId]
    return {name,weak,weight}
  }
  const key=id as MonsterId
  return {name:MONSTERS[key].name,weak:weakness[key],weight:MONSTERS[key].toughness}
}
export function wave(p:Party) {
  const waves=wavesFor(p.floor)
  return waves[Math.min(waves.length-1, Math.floor(p.progress*waves.length))]
}
export function discover(s:GameState, ids:readonly Foe[]) {
  const seen=s.seen ??= []
  for(const id of ids) if(!seen.includes(id)) { seen.push(id); s.rev++ }
}
export function tree(h:Hero) {
  const names=[...CLASSES[h.classId].abilities,...kin[h.species].slice(2)]
  return names.map((name,i)=>{
    const n=i%3
    const material:ItemId|undefined=n===0 ? undefined : i===1?'hinge':i===2?'gloom':i===4?'amber':'glass'
    const cost=n===0?1:n===1?2:3
    return {name,cost,level:[2,4,6][n],material,requires:n===0?-1:i-n,
      effect:[
        'Passive · '+styles[h.classId][0],
        'Active · +8% on odd floors or road stages',
        'Passive · weakness bonus rises from 12% to 18%',
        'Passive · +3% power',
        'Active · +8% on even floors or stages and strikes a '+kinArts[h.species]+' weakness',
        'Passive · immune to fatigue',
      ][i]}
  })
}
export function points(h:Hero) { return Math.max(0,h.level-1-(h.skills??[]).reduce((total,i)=>total+1+i%3,0)) }
export function learn(s:GameState,h:Hero,i:number) {
  const node=tree(h)[i]
  if(!node || h.status!=='home' || !s.heroes.includes(h) || h.level<node.level || points(h)<node.cost ||
    h.skills?.includes(i) || (node.requires>=0 && !h.skills?.includes(node.requires))) return {ok:false,error:'Check the level, root skill and available points.'}
  if(node.material && !takeItem(s,node.material,1)) return {ok:false,error:'Missing '+ITEMS[node.material].name}
  h.skills=[...h.skills??[],i]
  s.rev++
  return {ok:true}
}
export function affinity(h:Hero) { return h.classId===kin[h.species][0] }
export function secret(h:Hero) { return h.level>=3 ? secrets[h.species+'-'+h.classId] : undefined }
export function training(h:Hero) {
  const stance=styles[h.classId][1]
  const match=stance==='shield' ? h.offhand&&!ITEMS[h.offhand].family : h.weapon&&attackSchool(h)===stance
  return 1+(affinity(h) ? .04 : 0)+(secret(h) ? .07 : 0)+(h.skills?.includes(0)&&match ? .05 : 0)+(h.skills?.includes(3) ? .03 : 0)
}
export function element(h:Hero):Element {
  const hand=h.weapon && ITEMS[h.weapon].family
  const side=h.offhand && ITEMS[h.offhand].family
  if(hand==='brand'||side==='orb') return 'fire'
  if(hand==='rime'||side==='book') return 'frost'
  if(hand==='thorn'||side==='coating') return 'venom'
  return attackSchool(h)
}
export function effects(h:Hero,id:Foe,depth:number) {
  const target=enemy(id)
  const type=element(h)
  const classTurn=depth%2===1
  const active=h.skills?.includes(classTurn?1:4) ? (classTurn?CLASSES[h.classId].abilities[1]:kin[h.species][3]) : ''
  const weak=target.weak===type || target.weak===attackSchool(h) || Boolean(active && !classTurn && target.weak===kinArts[h.species])
  const ailment=type==='fire'?'Burn':type==='frost'?'Chill':type==='venom'?'Poison':''
  const heavy=target.weight>=2
  const tired=heavy && type!=='frost' && !h.skills?.includes(5)
  const damage=type==='fire' ? (heavy ? .02 : .06) : type==='venom' ? (heavy ? .06 : .02) : type==='frost' ? .02 : 0
  const bonus=weak ? (h.skills?.includes(2) ? .18 : .12) : 0
  const mastery=h.branch && branches[h.branch].against===target.weak ? PATHS.branchBonus : 0
  return {active,ailment,tired,weak,bonus,damage,mastery,multiplier:1+mastery+bonus+(active ? .08 : 0)+damage-(tired ? .04 : 0)}
}
export function matchup(h:Hero,ids:readonly Foe[],depth:number) {
  return ids.reduce((sum,id)=>sum+effects(h,id,depth).multiplier,0)/ids.length
}

// A change of path refunds points only. The trainer keeps all materials.
export function retrain(s:GameState,h:Hero) {
  if(!s.heroes.includes(h) || h.status!=='home' || !h.skills?.length || !takeItem(s,'amber',1)) {
    return {ok:false,error:'Retraining costs one wild amber and requires a hero at home.'}
  }
  h.skills=[]
  s.rev++
  return {ok:true}
}
