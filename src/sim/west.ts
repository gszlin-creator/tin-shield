import { creditJob } from './work'
import { roads, routes, quayJobs, meadows, type FieldId } from '../data/frontier'
import { ITEMS, ITEM_IDS } from '../data/items'
import { addGold, addItem, takeItem } from './economy'
import { heroPower } from './derive'
import { discover, matchup, enemy } from './training'
import { say } from './journal'
import { chance, pick } from './rng'
import type { GameState, Hero, Recap } from './types'

export interface Journey { index:number; hero:string; elapsed:number; stage:number; score:number; stages?:string[] }
export function routeLock(s:GameState,index:number) {
  const chapter=index-roads.length
  if(index===1 && !s.stock.meal) return 'The ferryman needs a meal.'
  if(chapter<0) return ''
  if(!s.stats.king) return 'Defeat the Cellar King to reach the landing.'
  if(chapter===0 && s.quay.cleared) return 'Ferry restored'
  if(chapter>s.quay.cleared) return 'Complete '+quayJobs[chapter-1].place+' first.'
  if(chapter===2 && !s.quay.baskets) return 'Fish at Reedwater Pools for a basket of silverfin.'
  if(chapter===3 && !s.stats.abbess) return 'Silence the Drowned Abbess to open the pass.'
  return ''
}
function stagePower(h:Hero,road:typeof routes[number],stage:number,id:FieldId=road.foes[stage]) {
  return heroPower(h)*matchup(h,[id],stage+1)/road.foes.length
}
export function roadPower(h:Hero,road:typeof routes[number]) {
  return road.foes.reduce((score,_,i)=>score+stagePower(h,road,i),0)
}
// Unknown stages can contain any field creature. Do not leak a Pedia entry.
export function roadRange(s:GameState,h:Hero,road:typeof routes[number]) {
  if(road.foes.every(id=>s.seen?.includes(id))) {
    const score=roadPower(h,road)
    return {low:score,high:score}
  }
  const ids=Object.keys(meadows) as FieldId[]
  let low=0,high=0
  road.foes.forEach((foe,i)=>{
    const possible=s.seen?.includes(foe)?[foe]:ids
    const scores=possible.map(id=>stagePower(h,road,i,id))
    low+=Math.min(...scores)
    high+=Math.max(...scores)
  })
  return {low,high}
}
export function request(s:GameState,h:Hero,index:number) {
  const road=routes[index]
  if(!road || !s.heroes.includes(h) || s.journey || h.status!=='home' || h.post || h.restUntil>s.timeMs ||
    !s.flags.returnedOnce || s.orders.some(o=>o.heroIds.includes(h.id))) return {ok:false,error:'A rested hero with no duties is needed after the first return.'}
  const error=routeLock(s,index)
  if(error) return {ok:false,error}
  if(index===1) takeItem(s,'meal',1)
  if(index===roads.length+2) s.quay.baskets--
  s.journey={index,hero:h.id,elapsed:0,stage:0,score:0}
  h.status='away'
  discover(s,[road.foes[0]])
  s.rev++
  return {ok:true}
}
export function tickWest(s:GameState,step:number,recap:Recap) {
  const j=s.journey
  if(!j) return
  const road=routes[j.index]
  const h=s.heroes.find(h=>h.id===j.hero)
  if(!road || !h) { delete s.journey; return }
  j.elapsed+=step
  if(j.elapsed<road.seconds*1000*(j.stage+1)/road.foes.length) return
  const share=stagePower(h,road,j.stage)
  j.stages ??= []
  j.stages.push(enemy(road.foes[j.stage]).name+' '+(share*road.foes.length).toFixed(2))
  j.score+=share
  j.stage++
  s.rev++
  if(j.stage<road.foes.length) {
    discover(s,[road.foes[j.stage]])
    return
  }
  const win=j.score>=road.power
  let line=h.shortName+' returned from '+road.place
  if(win) {
    creditJob(s,'west')
    if (s.contract === 'road') {
      s.contract = 'map'
      say(s,recap,'The missing leaf came back through West Gate. Three hands can open the Reliquary chest.', 'moment',{offlineToo:true,moment:true})
    }
    const amber=j.index===3?2:1
    addGold(s,road.gold,recap,'loot')
    addItem(s,'amber',amber,recap)
    addItem(s,road.goods,2,recap)
    line+=' with '+road.gold+'g, '+amber+' amber and 2 × '+ITEMS[road.goods].name
    const chapter=j.index-roads.length
    const job=quayJobs[chapter]
    if(chapter===1) { s.quay.baskets++; line+=' and a basket of silverfin' }
    if(job && chapter===s.quay.cleared) {
      s.quay.cleared++
      line+='. '+job.news
    }
    const tier=job?.grade ?? j.index+1
    if(chance(s,.12)) {
      const grade=j.index===3 && s.stats.abbess ? pick(s,[6,7,8,9]) : tier
      const drop=pick(s,ITEM_IDS.filter(id=>ITEMS[id].tier===grade))
      addItem(s,drop,1,recap)
      line+=' and '+ITEMS[drop].name
    }
    h.xp+=3*tier
  } else {
    line+=' empty-handed. Bring stronger kit or match the local weaknesses.'
    h.hp=Math.max(1,h.hp-Math.ceil(h.heart*.25))
  }
  h.status='home'
  h.restUntil=s.timeMs+(win?15000:45000)
  line+=' · '+(win?'Success':'Failed')+' · '+j.score.toFixed(2)+' / '+road.power+' effective power'
  s.westReport=line+'. '+j.stages.join(' · ')
  say(s,recap,line,'loot',{offlineToo:true})
  delete s.journey
}
