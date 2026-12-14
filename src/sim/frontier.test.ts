import { describe, expect, it } from 'vitest'
import { roads, trades, type Post } from '../data/frontier'
import { RECIPES, ITEMS } from '../data/items'
import { advance } from './advance'
import { createGame } from './create'
import { sendParty, nameInn, retire } from './actions'
import { effects, learn, points, retrain, secret } from './training'
import { parseSave, serialize } from './save'
import { request } from './west'
import { station, practice, workAction } from './work'
import { makeHero } from './heroes'
import { equip, twoHanded } from './gear'
import { canCraft } from './derive'

function start() {
  const s=createGame(121)
  nameInn(s,'The stolen spoon')
  s.flags.returnedOnce=true
  s.onboard='done'
  return s
}
describe('Training and the west road',()=>{
  it('does not double-spend a point or material, and reveals a secret at level three',()=>{
    const s=start(),h=makeHero(s,{species:'goblin',classId:'mage'})
    s.heroes.push(h)
    expect(secret(h)).toBeUndefined()
    expect(learn(s,h,0).ok).toBe(false)
    h.level=3
    expect(secret(h)).toContain('lightning')
    h.level=4
    s.stock.hinge=1
    expect(learn(s,h,1).ok).toBe(false)
    expect(learn(s,h,0).ok).toBe(true)
    expect(learn(s,h,1).ok).toBe(true)
    expect(learn(s,h,1).ok).toBe(false)
    expect(points(h)).toBe(0)
    expect(s.stock.hinge).toBe(0)
    expect(effects(h,'rat',1).active).toBe('Starfall')
    expect(effects(h,'rat',2).active).toBe('')
    s.stock.amber=0
    expect(retrain(s,h).ok).toBe(false)
    s.stock.amber=1
    expect(retrain(s,h).ok).toBe(true)
    expect(points(h)).toBe(3)
    expect(s.stock.hinge).toBe(0)
    expect(s.stock.amber).toBe(0)
  })
  it('makes each station exclusive, earns progress offline and keeps it on reassignment',()=>{
    for(const post of Object.keys(trades) as Post[]) {
      const s=start(),h=s.heroes[0]
      for(const b of Object.values(s.buildings)) b.level=1
      expect(station(s,h,post).ok).toBe(true)
      expect(sendParty(s,[h.id],false).ok).toBe(false)
      expect(retire(s,h.id).ok).toBe(false)
      expect(request(s,h,0).ok).toBe(false)
      advance(s,3600000,{offline:true})
      const a=practice(h,post)
      expect(a.jobs).toBeGreaterThan(0)
      expect(workAction(s,h,0).ok).toBe(true)
      expect(station(s,h,post).ok).toBe(true)
      expect(station(s,h,post).ok).toBe(true)
      expect(practice(h,post)).toEqual(a)
    }
  })
  it('unlocks one sighting at a time, restores in flight and pays once per job',()=>{
    for(const [i,r] of roads.entries()) {
      const s=start(),h=s.heroes[0]
      h.strike=100
      s.stock.meal=1
      expect(request(s,h,i).ok).toBe(true)
      expect(s.seen).toEqual([r.foes[0]])
      expect(s.stock.meal).toBe(i===1?0:1)
      expect(request(s,h,i).ok).toBe(false)
      const restored=parseSave(serialize(s,0),1)!.state
      advance(restored,r.seconds*1000,{offline:true})
      expect(restored.seen).toEqual(r.foes)
      expect(restored.journey).toBeUndefined()
      expect(restored.heroes[0].status).toBe('home')
      advance(restored,r.seconds*1000,{offline:true})
      expect(restored.stock.amber).toBe(i===3?2:1)
    }
  })
  it('applies weapon and encounter modifiers and returns displaced kit',()=>{
    const s=start(),h=s.heroes[0]
    h.offhand='lid'
    s.stock.warhammer1=1
    expect(equip(s,h.id,'warhammer1').ok).toBe(true)
    expect(twoHanded(h)).toBe(true)
    expect(s.stock.lid).toBe(1)
    h.weapon='brand2'
    expect(effects(h,'rat',1).weak).toBe(true)
    expect(effects(h,'rat',1).ailment).toBe('Burn')
    expect(effects(h,'king',1).tired).toBe(true)
    h.weapon='rime2'
    expect(effects(h,'king',1).tired).toBe(false)
    h.weapon='thorn2'
    expect(effects(h,'king',1).ailment).toBe('Poison')
    expect(effects(h,'king',1).weak).toBe(true)
  })
  it('requires both boss drops on every unique recipe',()=>{
    const s=start()
    s.loreCrown=true
    s.buildings.forge.level=3
    const unique=RECIPES.filter(r=>ITEMS[r.item].tier===10)
    expect(unique.length).toBeGreaterThan(10)
    for(const r of unique) {
      Object.assign(s.stock,r.cost)
      expect(canCraft(s,r)).toBe(true)
      s.stock.seal=0
      expect(canCraft(s,r)).toBe(false)
      s.stock.seal=1
      s.stock.bellheart=0
      expect(canCraft(s,r)).toBe(false)
    }
  })
})
