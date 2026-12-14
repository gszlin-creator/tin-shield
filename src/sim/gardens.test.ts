import { expect, it } from 'vitest'
import { sendParty, nameInn } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { forecast } from './derive'
import { answerFlare, scheduleFlare, spawnFlare } from './flares'
import { parseSave, serialize } from './save'
import { emptyRecap } from './types'
import { makeHero } from './heroes'

function expedition() {
  const s=createGame(74)
  nameInn(s,'The Glass Roof')
  s.onboard='done'
  s.flags.returnedOnce=true
  s.stats.king=true
  s.stock.tonic=1
  s.heroes=[makeHero(s,{classId:'warden'}),makeHero(s,{classId:'scout'})]
  const ids=s.heroes.map(h=>h.id)
  expect(sendParty(s,ids,false,false,'gardens').ok).toBe(false)
  s.stats.abbess=true
  expect(sendParty(s,ids,false,false,'gardens').ok).toBe(true)
  advance(s,30000,{offline:false})
  expect(s.parties[0].floor).toBe(15)
  return s
}

it('restores pollen and spends exactly one packed tonic',()=>{
  const s=expedition()
  spawnFlare(s,s.parties[0],emptyRecap(false,0))
  const loaded=parseSave(serialize(s,1),1)!.state
  const p=loaded.parties[0]
  expect(p.flare?.pollen).toBe(true)
  expect(answerFlare(loaded,p.id,{kind:'wash'}).ok).toBe(true)
  expect(p.supplies.potions).toBe(0)
  expect(p.flare).toBeNull()
  expect(answerFlare(loaded,p.id,{kind:'wash'}).ok).toBe(false)
})

it('takes the sheltered path offline and resumes after the saved delay',()=>{
  const s=expedition()
  spawnFlare(s,s.parties[0],emptyRecap(false,0))
  advance(s,50000,{offline:true})
  const loaded=parseSave(serialize(s,1),1)!.state
  const p=loaded.parties[0]
  const before=p.progress
  expect(p.detourMs).toBe(20000)
  expect(p.supplies.potions).toBe(1)
  advance(loaded,20000,{offline:true})
  expect(p.progress).toBe(before)
  advance(loaded,1000,{offline:true})
  expect(p.progress).toBeGreaterThan(before)
})

it('lets frost prevent just one mark per expedition',()=>{
  const s=expedition()
  const p=s.parties[0]
  s.heroes[0].weapon='rime5'
  scheduleFlare(s,p)
  expect(p.nextFlareAt).toBe(-1)
  p.floor=18
  scheduleFlare(s,p)
  expect(p.planned).toBe('support')
})

it('rewards class matchups and linked positions, then records all six floors offline',()=>{
  const s=expedition()
  const p=s.parties[0]
  const power=()=>forecast(s,s.heroes,p.floor,p).power
  const linked=power()
  p.roles![s.heroes[1].id]='Guard'
  expect(power()).toBeLessThan(linked)
  p.roles![s.heroes[1].id]='Strike'
  s.heroes[1].branch='lookout'
  expect(power()).toBeGreaterThan(linked)
  for(const h of s.heroes) { h.level=12; h.strike=1200 }
  advance(s,3600000,{offline:true})
  expect(s.stats.rue).toBe(true)
  expect(s.heroes[0].pinned).toContain('Rue')
  expect(s.lastBattle?.floors.map(f=>f.floor)).toEqual([15,16,17,18,19,20])
  expect(parseSave(serialize(s,1),1)!.state.stats.rue).toBe(true)
})
