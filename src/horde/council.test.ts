import { describe, expect, it } from 'vitest'
import * as g from './tribe'
import { opening } from './council'
import { discoveries, requirement } from './discoveries'

function patrol() {
  const s = g.found(0)
  s.rooms[7] = 1
  s.front = 7
  s.rooms[0] = 4
  s.pop = 32
  s.army[0] = 30
  s.hp = g.maxHP(s)
  s.wins[6] = g.goals[6]
  g.travel(s, 6)
  s.enemy = 1
  g.setRally(s, 2)
  return s
}
function defeat(s: g.Tribe) {
  s.enemy = 50000
  s.hp = 1
  s.turn = 0
  g.settle(s, s.time + g.beat)
}
describe('Fen’s orders', () => {
  it('requires marching strength, food and recovery even on first clear', () => {
    const s = patrol()
    s.front = 6
    s.wins[6]--
    s.rally.margin = 10
    g.settle(s, 2000)
    expect([s.zone, s.front]).toEqual([6, 7])
    s.rally.margin = 5
    s.hp = 1
    expect(g.rallyReady(s)).toBe(false)
    s.hp = g.maxHP(s)
    s.hungry = true
    expect(g.rallyReady(s)).toBe(false)
    s.hungry = false
    s.enemy = 1
    g.settle(s, 4000)
    expect(s.zone).toBe(7)
  })
  it('respects manual farming, holding and disabled orders', () => {
    for (const mode of [0, 1, 2]) {
      const s = patrol()
      g.setRally(s, mode)
      if (mode === 2) g.farm(s, 6)
      g.settle(s, 2000)
      expect(s.zone).toBe(6)
    }
  })
  it('retreats for eight seconds, then pauses after the one permitted retry', () => {
    const s = patrol()
    s.rally.retries = 1
    g.settle(s, 2000)
    defeat(s)
    expect([s.zone, s.rest, s.rally.paused]).toEqual([6, 4, false])
    s.enemy = 1
    g.settle(s, 14000)
    expect(s.zone).toBe(7)
    defeat(s)
    expect(s.rally.paused).toBe(true)
    s.enemy = 1
    g.settle(s, 26000)
    expect(s.zone).toBe(6)
    g.setRally(s, 2)
    s.enemy = 1
    g.settle(s, 28000)
    expect(g.field(s)).toBeLessThan(g.rallyTarget(s))
    expect(s.zone).toBe(6)
    s.enemy = 1
    g.settle(s, 30000)
    s.enemy = 1
    g.settle(s, 32000)
    expect(s.zone).toBe(7)
  })
  it('keeps the next boss forecast separate from the saved patrol', () => {
    const s = patrol(),
      before = structuredClone(s)
    const hit = opening(s, 7, 1)
    expect(s).toEqual(before)
    g.travel(s, 7)
    s.formation = 1
    let dealt = 0,
      taken = 0
    for (let i = 1; i <= 3; i++) {
      g.settle(s, i * g.beat)
      dealt += s.damage
      taken += s.taken
    }
    expect(hit).toEqual({ dealt, taken })
  })
})
describe('Research', () => {
  it('preserves the original six studies and keeps new orders optional', () => {
    const s = g.found(0)
    const old = JSON.parse(JSON.stringify(s))
    old.studies = [1, 1, 1, 1, 0, 0]
    delete old.rally
    const loaded = g.restore(old)
    expect(loaded.studies).toHaveLength(discoveries.length)
    expect(loaded.studies.slice(0, 6)).toEqual(old.studies)
    expect(loaded.rally.mode).toBe(0)
  })
  it('requires a pact and one route, leaves the other open, charges once', () => {
    const s = patrol()
    s.gold = 2000
    s.stock[6] = 50
    s.front = 15
    s.rooms[3] = 1
    expect(g.study(s, 9)).toBe(false)
    expect(g.study(s, 2)).toBe(true)
    expect(requirement(s, 9)).toBe('kin')
    expect(g.study(s, 12)).toBe(false)
    s.kin[0] = 1
    s.army[4] = 2
    const power = g.power(s)
    expect(g.study(s, 9)).toBe(true)
    expect(g.power(s)).toBe(power + 2)
    expect(g.study(s, 9)).toBe(false)
    expect([s.gold, s.stock[6]]).toEqual([1710, 40])
    expect(g.study(s, 12)).toBe(true)
    s.kin[1] = 1
    s.army[5] = 2
    const health = g.maxHP(s)
    expect(g.study(s, 10)).toBe(true)
    expect(g.maxHP(s)).toBe(health + 8)
  })
  it('adds production only with staff and enough inputs, and rewards salvage per victory', () => {
    const s = patrol()
    s.stock.fill(500)
    s.studies[6] = 1
    expect(g.output(s, 3)).toBe(0)
    s.crew[3] = 1
    expect(g.output(s, 3)).toBe(2)
    s.stock[0] = 0
    expect(g.output(s, 3)).toBe(0)
    const withCrew = structuredClone(s)
    withCrew.studies[11] = 1
    for (const p of [s, withCrew]) g.settle(p, 2000)
    expect(withCrew.salvage).toBe(s.salvage + 1)
  })
})

describe('Research in the field', () => {
  it('improves stew only when eaten and treats two extra patients per visit', () => {
    const s = patrol()
    s.hp = 1
    s.stock[4] = 1
    s.rooms[6] = 1
    s.wounds[0] = 6
    s.army[0] -= 6
    const trained = structuredClone(s)
    trained.studies[7] = trained.studies[8] = 1
    for (const tribe of [s, trained]) g.settle(tribe, 2000)
    expect(trained.hp - s.hp).toBe(12)
    expect(trained.stock[4]).toBe(0)
    for (const tribe of [s, trained]) g.settle(tribe, 6000)
    expect(g.wounded(s) - g.wounded(trained)).toBe(2)
  })
  it('tests pollen resistance on heavy hits without replacing Tonic', () => {
    const s = patrol()
    s.front = 16
    g.travel(s, 16)
    s.turn = 2
    const bare = g.forecast(s, 1).taken
    s.stock[5] = 1
    expect(g.forecast(s, 1).taken).toBe(Math.ceil(g.incoming(s) * 0.5))
    s.studies[12] = 1
    expect(g.forecast(s, 1).taken).toBe(Math.ceil(g.incoming(s) * 0.35))
    s.stock[5] = 0
    expect(g.forecast(s, 1).taken).toBe(bare)
  })
})
