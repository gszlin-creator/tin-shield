import { describe, expect, it } from 'vitest'
import { routes } from '../data/frontier'
import { GEAR_SLOTS, ITEM_IDS, ITEMS } from '../data/items'
import { nameInn, sendParty } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { forecast, heroPower, sellPrice } from './derive'
import { makeHero, levelUp } from './heroes'
import { parseSave, serialize } from './save'
import { emptyRecap } from './types'
import { matchup } from './training'
import { request, roadPower, roadRange, tickWest } from './west'

function start() {
  const s=createGame(104)
  nameInn(s,'Silverfin')
  s.flags.returnedOnce=true
  s.onboard='done'
  return s
}

describe('The Reopened Quay',()=>{
  it('restores the ferry once, spends one catch per delivery and gates the escort',()=>{
    let s=start()
    s.heroes[0].strike=120
    const send=(i:number)=>request(s,s.heroes[0],i).ok
    const finish=(i:number)=>{
      expect(send(i)).toBe(true)
      advance(s,150000,{offline:false})
      s=parseSave(serialize(s,0),1)!.state
      advance(s,routes[i].seconds*1000-150000+16000,{offline:true})
      expect(s.journey).toBeUndefined()
      expect(s.westReport).toContain('Success')
    }
    expect(send(4)).toBe(false)
    s.stats.king=true
    expect(send(5)).toBe(false)
    finish(4)
    expect(send(4)).toBe(false)
    expect(send(6)).toBe(false)
    finish(5)
    expect(s.quay).toEqual({cleared:2,baskets:1})
    expect(send(7)).toBe(false)
    expect(s.quay.baskets).toBe(1)
    finish(6)
    expect(send(6)).toBe(false)
    expect(send(7)).toBe(false)
    s.stats.abbess=true
    const premium=sellPrice(s,'ore')
    finish(7)
    expect(sellPrice(s,'ore')).toBe(premium+1)
    finish(5)
    expect(s.quay).toEqual({cleared:4,baskets:1})
    expect(s.stock.amber).toBe(5)
  })
  it('keeps failed repairs available and repairs a pre-Quay save',()=>{
    const old=start()
    Reflect.deleteProperty(old,'quay')
    const s=parseSave(serialize(old,0),1)!.state
    s.stats.king=true
    expect(request(s,s.heroes[0],4).ok).toBe(true)
    advance(s,410000,{offline:true})
    expect(s.quay).toEqual({cleared:0,baskets:0})
    expect(s.westReport).toContain('Failed')
    expect(request(s,s.heroes[0],4).ok).toBe(true)
  })
  it('explains equal base power and opposite Kingsward results',()=>{
    const base=start(), hero=makeHero(base,{species:'stonebound',classId:'striker'})
    base.heroes=[hero]
    while(hero.level<8) levelUp(hero)
    GEAR_SLOTS.forEach((slot,i)=>{
      hero[slot]=ITEM_IDS.find(id=>ITEMS[id].kind===slot && ITEMS[id].tier===[5,4,3,3][i] && !ITEMS[id].family)!
    })
    hero.weapon='bow5'
    const raw=heroPower(hero)
    for(const id of ['bow5','rime5'] as const) {
      const s=structuredClone(base),h=s.heroes[0]
      h.weapon=id
      expect(heroPower(h)).toBe(raw)
      const score=roadPower(h,routes[3])
      const range=roadRange(s,h,routes[3])
      expect(range.low).toBeLessThanOrEqual(score)
      expect(range.high).toBeGreaterThanOrEqual(score)
      s.seen=[...routes[3].foes]
      expect(roadRange(s,h,routes[3])).toEqual({low:score,high:score})
      expect(score>=84).toBe(id==='rime5')
      expect(request(s,h,3).ok).toBe(true)
      advance(s,500000,{offline:true})
      expect(s.westReport).toContain(score.toFixed(2)+' / 84')
      expect(s.westReport).toContain(id==='rime5'?'Success':'Failed')
    }
  })
  it('consumes the parcel on departure and does not advance after a delivery loss',()=>{
    const s=start()
    s.stats.king=true
    s.quay={cleared:2,baskets:1}
    expect(request(s,s.heroes[0],6).ok).toBe(true)
    expect(s.quay.baskets).toBe(0)
    advance(s,450000,{offline:true})
    expect(s.westReport).toContain('Failed')
    expect(s.quay.cleared).toBe(2)
    expect(request(s,s.heroes[0],6).ok).toBe(false)
    expect(request(s,s.heroes[0],5).ok).toBe(true)
  })
  it('accepts an exact tie and rejects a near miss even if the display rounds up',()=>{
    for(const diff of [0,.001]) {
      const s=start(), h=s.heroes[0]
      expect(request(s,h,0).ok).toBe(true)
      const last=heroPower(h)*matchup(h,['slug'],3)/3
      Object.assign(s.journey!,{stage:2,elapsed:179000,score:routes[0].power-last-diff})
      tickWest(s,1000,emptyRecap(false,1000))
      expect(s.westReport).toContain(diff?'Failed':'Success')
    }
  })
  it('records a returned party without re-reading changed hero stats',()=>{
    const s=start()
    s.heroes.push(makeHero(s,{species:'elf',classId:'scout'}))
    const heroes=s.heroes.slice(0,2)
    const initial=forecast(s,heroes,1)
    expect(sendParty(s,heroes.map(h=>h.id),false).ok).toBe(true)
    expect(forecast(s,heroes,1,s.parties[0])).toEqual(initial)
    advance(s,3600000,{offline:true})
    const f=s.lastBattle!.floors[0]
    expect(f.members.map(m=>m.name)).toEqual(heroes.map(h=>h.shortName))
    const power=f.members[0].power
    heroes[0].strike+=10
    expect(parseSave(serialize(s,0),1)!.state.lastBattle!.floors[0].members[0].power).toBe(power)
  })
})
