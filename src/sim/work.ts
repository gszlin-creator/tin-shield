import { kin, trades, type Post } from '../data/frontier'
import { addItem, takeItem } from './economy'
import type { GameState, Hero, Recap } from './types'

export interface Practice { xp:number; jobs:number; progress:number; perks:number[]; ready:number; batches?:number }
export function practice(h:Hero,p:Post):Practice {
  return h.practice?.[p] ?? {xp:0,jobs:0,progress:0,perks:[],ready:0}
}
export function rank(a:Practice) { return Math.min(6,1+Math.floor(Math.sqrt(a.xp/8))) }
export function grade(s:GameState,p:Post) {
  const b=s.buildings[p==='west'?'gate':p]
  return b.upgradingTo ? 0 : b.level
}
export function station(s:GameState,h:Hero,p:Post) {
  if(!s.heroes.includes(h) || h.status!=='home') return {ok:false,error:'Choose a hero at home.'}
  if(h.post===p) delete h.post
  else {
    if(h.post || h.restUntil>s.timeMs || !grade(s,p) || s.heroes.some(other=>other.post===p) ||
       s.orders.some(order=>order.heroIds.includes(h.id))) return {ok:false,error:'Release existing duties and wait for rest or construction to finish.'}
    h.post=p
    h.practice ??= {}
    h.practice[p] ??= practice(h,p)
  }
  s.rev++
  return {ok:true}
}
export function workAction(s:GameState,h:Hero,i:number) {
  const p=h.post
  if(!p || !grade(s,p) || !s.heroes.includes(h) || h.status!=='home') return {ok:false,error:'Off duty.'}
  const a=practice(h,p)
  if(i===3 && a.perks.includes(2) && a.ready<=s.timeMs) {
    addItem(s,trades[p][2],2)
    a.ready=s.timeMs+1800000
    a.jobs++
    a.xp+=2
  } else if([0,1,2].includes(i) && !a.perks.includes(i) && rank(a)>=[2,3,4][i] &&
    (!i || (a.perks.includes(0) && takeItem(s,i===1?'hinge':'amber',1)))) a.perks.push(i)
  else return {ok:false,error:'Check rank, training materials and cooldown.'}
  s.rev++
  return {ok:true}
}
export function tickWork(s:GameState,step:number,recap:Recap) {
  for(const h of s.heroes) {
    const p=h.post
    if(!p || h.status!=='home' || !grade(s,p) || h.restUntil>s.timeMs) continue
    const a=practice(h,p)
    const before=rank(a)
    a.xp+=step/120000
    const speed = 1 + (grade(s,p)-1)*.18 + (kin[h.species][1]===p ? .2 : 0) + (a.perks.includes(0) ? .15 : 0)
    a.progress+=step*speed/900000
    if(a.progress>=1-1e-9) {
      a.progress=Math.max(0,a.progress-1)
      a.jobs++
      a.xp+=2
      a.batches=(a.batches??0)+1
      addItem(s,trades[p][2],a.perks.includes(1)&&a.batches%3===0?2:1,recap)
      s.rev++
    }
    if(before!==rank(a) || (a.ready && a.ready>s.timeMs-step && a.ready<=s.timeMs)) s.rev++
  }
}

// Only completed transactions award practice. Failed actions never touch a worker.
export function creditJob(s:GameState,p:Post) {
  const worker=s.heroes.find(h=>h.post===p && h.status==='home' && h.restUntil<=s.timeMs)
  if(!worker || !grade(s,p)) return
  const a=practice(worker,p)
  a.jobs++
  a.xp+=2
  s.rev++
}
