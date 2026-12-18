import { describe, it, expect } from 'vitest'
import * as w from './works'
import * as g from './tribe'
import { entries } from './chronicle'

function rich() {
  const s = g.found(111)
  s.front = 20
  s.pop = 10
  s.gold = 100000
  s.rooms.fill(1)
  s.stock.fill(5000)
  s.salvage = 4000
  s.finds.fill(10)
  return s
}
describe('Warren plan', () => {
  it('keeps lasting perks separate from the current focus and pays only once', () => {
    const s = rich()
    const base = g.power(s)
    for (let k = 0; k < 3; k++) {
      expect(w.purchase(s, 'build', k)).toBe(false)
      s.upgrades[w.host[k]] = 2
      expect(w.purchase(s, 'build', k)).toBe(true)
      const after = structuredClone(s)
      expect(w.purchase(s, 'build', k)).toBe(false)
      expect(s).toEqual(after)
      expect(entries(s).some((e) => e.name === w.landmarks[k])).toBe(true)
    }
    expect(s.finds).toEqual([9, 9, 9])
    expect(w.limit(s)).toBe(20)
    s.charter = 2
    expect(w.odds(s, 19)).toBe(24)
    expect(g.power(s)).toBe(Math.floor((base + 4) * 1.1))
    w.scavenge(s, 19)
    expect(s.salvage).toBeGreaterThanOrEqual(3707)
  })
  it('opens lineages through decisions and preserves headcount on evolution', () => {
    const s = rich()
    expect(w.purchase(s, 'kin', 3)).toBe(false)
    for (const [k, path] of w.kin.entries()) {
      expect(g.unlocked(s, true, path.role)).toBe(false)
      expect(w.purchase(s, 'kin', k)).toBe(true)
      expect(g.unlocked(s, true, path.role)).toBe(true)
      if (!k) g.assign(s, true, 4, 1)
    }
    expect(s.army[4]).toBe(0)
    expect(s.army[6]).toBe(1)
    expect(g.free(s)).toBe(6)
    const old = JSON.parse(JSON.stringify(s))
    delete old.kin
    expect(g.restore(old).kin).toEqual([1, 1, 1, 1])
  })
  it('guarantees the correct local drop, keeps the patrol and simulates the same wins offline', () => {
    const s = g.found(0)
    s.auto = true
    g.farm(s, 0)
    s.misses[0] = 39
    g.settle(s, 6000)
    expect(s.finds).toEqual([1, 0, 0])
    const offline = structuredClone(s)
    g.settle(offline, 240000)
    for (let t = 8000; t <= 240000; t += 2000) {
      g.lookout(s)
      g.settle(s, t)
    }
    expect(s).toEqual(offline)
    expect(s.zone).toBe(0)
    g.travel(s, 1)
    expect(s.farm).toBe(-1)
  })
  it('requires materials, caps ranks and applies crafted bonuses only while displayed', () => {
    const s = rich()
    s.finds[0] = 0
    const before = structuredClone(s)
    expect(w.purchase(s, 'craft', 0)).toBe(false)
    expect(s).toEqual(before)
    s.finds[0] = 6
    g.travel(s, 19)
    const taken = g.forecast(s).taken
    const odds = w.odds(s, 19)
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 3; i++) expect(w.purchase(s, 'craft', k)).toBe(true)
      expect(w.purchase(s, 'craft', k)).toBe(false)
      g.display(s, 20 + k)
    }
    expect(g.synergy(s)).toBe(true)
    expect(g.forecast(s).taken).toBeLessThan(taken)
    expect(w.odds(s, 19)).toBe(odds + 6)
    g.display(s, 22)
    expect(w.odds(s, 19)).toBe(odds)
  })
  it('lets a late counter finish the enemy and saves the tonic', () => {
    const s = g.found(0)
    s.enemy = 35
    s.stock[5] = 1
    g.settle(s, 5999)
    expect(s.turn).toBe(2)
    g.respond(s, 0, 3)
    g.respond(s, 0, 3)
    expect(s.order).toBe(-1)
    g.respond(s, 1, 3)
    expect(g.lookout(s)[0].won).toBe(true)
    g.settle(s, 6000)
    expect([s.turn, s.taken, s.stock[5], s.order]).toEqual([0, 0, 1, -1])
  })
  it('cancels a response when the target dies early and spares tonic on a brace', () => {
    const s = g.found(0)
    g.respond(s, 1, 3)
    s.enemy = 1
    g.settle(s, 2000)
    expect(s.order).toBe(-1)
    g.respond(s, 1, 3)
    expect(s.order).toBe(-1)
    s.turn = 2
    s.enemy = 500
    s.stock[5] = 1
    g.respond(s, 0, g.impact(s))
    g.settle(s, 4000)
    expect([s.taken, s.stock[5]]).toEqual([0, 1])
  })
})
it('raises standards in order and stacks the captain bonuses', () => {
  const s = rich()
  const hp = g.maxHP(s)
  expect(w.purchase(s, 'standard', 1)).toBe(false)
  expect(w.purchase(s, 'standard', 0)).toBe(true)
  expect(w.purchase(s, 'standard', 0)).toBe(false)
  expect(g.maxHP(s)).toBe(hp + 12)
  expect(w.purchase(s, 'standard', 1)).toBe(true)
  s.turn = 2
  const strike = g.forecast(s).damage
  expect(w.purchase(s, 'standard', 2)).toBe(true)
  expect(g.forecast(s).damage).toBe(Math.floor(strike * 1.1))
  expect(g.maxHP(s)).toBe(hp + 12)
})
