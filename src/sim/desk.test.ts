import { expect, it } from 'vitest'
import { DESK, RUN, TIME } from '../data/balance'
import { createGame } from './create'
import { craft, nameInn, sell, sendParty, upgradeBuilding } from './actions'
import { advance } from './advance'
import { queuePath } from './classes'
import { available, toggleProject } from './economy'
import { acceptMap, collectMap } from './desk'
import { goalStrip, rosterCap, upgradeQuote } from './derive'
import { spawnFlare } from './flares'
import { makeHero } from './heroes'
import { parseSave, serialize } from './save'
import { emptyRecap, type GameState } from './types'
import { request } from './west'

const reload=(s:GameState)=>parseSave(serialize(s,1),1)!.state
function guild(){
  const s=createGame(50)
  nameInn(s,'Sedge')
  s.flags.returnedOnce=s.stats.king=s.loreCrown=true
  s.onboard='done'
  s.stats.deepest=12
  s.gold=500
  return s
}
it('keeps winning reports when repeat crews return and restores old saves',()=>{
  const s=guild()
  const h=s.heroes[0]
  h.strike=5000
  sendParty(s,[h.id],false,true,'chapel')
  advance(s,2*TIME.dayMs,{offline:true})
  expect(s.stats.runs).toBeGreaterThan(1)
  expect(s.history).toHaveLength(1)
  expect(s.victories).toHaveLength(1)
  expect(s.victories[0].why).toMatch(/bell has stopped/)
  expect(s.history[0].run).not.toBe(s.victories[0].run)
  expect(reload(s).victories).toEqual(s.victories)
  const old=JSON.parse(serialize(s,1))
  for(const key of ['history','victories','support','contract','projects']) delete old.state[key]
  const repaired=parseSave(JSON.stringify(old),1)!.state
  expect(repaired.history).toEqual([repaired.lastBattle])
  expect(repaired.support.cap).toBe(0)
  expect(repaired.contract).toBe('offer')
})
it('recovers the map on a road and requires the linked trio before paying once',()=>{
  let s=guild()
  s.stats.deepest=11
  acceptMap(s)
  expect(s.contract).toBe('offer')
  s.stats.deepest=12
  acceptMap(s)
  s.heroes[0].strike=5000
  expect(request(s,s.heroes[0],0).ok).toBe(true)
  advance(s,900000,{offline:true})
  expect(s.contract).toBe('map')
  sendParty(s,[s.heroes[0].id],false,false,'chapel')
  advance(s,TIME.dayMs,{offline:true})
  expect(s.contract).toBe('map')
  s=reload(s)
  s.heroes.push(makeHero(s),makeHero(s))
  const ids=s.heroes.map(h=>h.id)
  expect(sendParty(s,ids,false,false,'chapel',{[ids[0]]:'Guard',[ids[1]]:'Strike',[ids[2]]:'Aid'}).ok).toBe(true)
  advance(s,TIME.dayMs,{offline:true})
  expect(s.contract).toBe('due')
  const {hinge,slime}=s.stock
  collectMap(s)
  s=reload(s)
  collectMap(s)
  expect(s.stock.hinge).toBe(hinge+DESK.contractReward.hinge)
  expect(s.stock.slime).toBe(slime+DESK.contractReward.slime)
})
it('protects project materials in order, including future drops, without charging twice',()=>{
  const s=guild()
  s.buildings.forge.level=1
  s.stock.ore=8
  toggleProject(s,'gate')
  toggleProject(s,'shrine')
  s.stock.hinge=4
  expect(available(s,'hinge','shrine')).toBe(1)
  expect(craft(s,'buckler').ok).toBe(false)
  expect(sell(s,'hinge',1).ok).toBe(false)
  expect(upgradeQuote(s,'gate')?.affordable).toBe(true)
  expect(upgradeBuilding(s,'gate').ok).toBe(true)
  expect(s.stock.hinge).toBe(1)
  expect(reload(s).projects).toEqual(['shrine'])
  toggleProject(s,'shrine')
  expect(sell(s,'hinge',1).ok).toBe(true)
})
it('changes class after rest before the repeat departs, including offline',()=>{
  const s=guild(), h=s.heroes[0]
  sendParty(s,[h.id],false,true)
  expect(queuePath(s,h,'mage').ok).toBe(true)
  expect(queuePath(s,h).ok).toBe(true)
  expect(h.nextPath).toBeUndefined()
  queuePath(s,h,'mage')
  const copy=reload(s)
  expect(copy.heroes[0].classId).toBe('scout')
  advance(copy,TIME.dayMs,{offline:true})
  expect(copy.heroes[0].classId).toBe('mage')
  expect(copy.heroes[0].classes?.scout).toBeDefined()
  expect(copy.stats.runs).toBeGreaterThan(1)
})
it('uses only the funded repeat budget, resets at dawn and leaves pollen manual',()=>{
  const s=guild()
  s.standing.unlocked=true
  s.support={kind:'merc',reserve:100,cap:24,spent:0}
  sendParty(s,[s.heroes[0].id],false,true)
  const p=s.parties[0],recap=emptyRecap(true,0)
  p.tutorial=false
  p.planned='support'
  s.gold=100+RUN.mercCost-1
  spawnFlare(s,p,recap)
  expect(p.flare?.kind).toBe('support')
  p.flare=null
  p.planned='support'
  s.gold=400
  spawnFlare(s,p,recap)
  expect(p.flare).toBeNull()
  expect(s.gold).toBe(400-RUN.mercCost)
  expect(recap.supportGold).toBe(RUN.mercCost)
  p.planned='support'
  spawnFlare(s,p,recap)
  expect(p.flare).toBeTruthy()
  s.timeMs=TIME.dayMs+TIME.dayMs*TIME.dawnHour/24-1000
  advance(s,1000,{offline:false})
  expect(s.support.spent).toBe(0)
  p.dungeon='gardens'
  p.planned='support'
  spawnFlare(s,p,recap)
  expect(s.parties[0].flare?.pollen).toBe(true)
  expect(s.support.spent).toBe(0)
})
it('routes full rosters to an achievable seasonal task and separates town from campaign',()=>{
  const s=guild()
  s.season.index=0
  while(s.heroes.length<rosterCap(s)) s.heroes.push(makeHero(s))
  s.stats.abbess=true
  const g=goalStrip(s)
  expect(g.season.label).toBe('Clear 6 floors')
  expect(g.street?.destination).toBe('forge')
  expect(g.dungeon.destination).toBe('gardens')
})
