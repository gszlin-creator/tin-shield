import * as w from './works'
import { describe, it, expect } from 'vitest'
import * as g from './tribe'

describe('The warren', () => {
  it('starts alone, rescues Pip and conserves the population through group changes', () => {
    const s = g.found(0)
    g.assign(s, true, 0, 600)
    expect(g.field(s)).toBe(1)
    g.settle(s, 6000)
    expect(s.pop).toBe(2)
    g.assign(s, true, 0, 25)
    g.assign(s, false, 0, 25)
    expect(s.crew[0]).toBe(0)
    g.assign(s, true, 0, -25)
    g.assign(s, false, 3, 25)
    expect(g.free(s)).toBe(1)
    g.assign(s, false, 0, 25)
    expect(s.crew[0]).toBe(1)
  })
  it('caps offline work and keeps a construction reserve while crafting', () => {
    const s = g.found(0)
    s.patrol = false
    s.pop = 5
    s.rooms[1] = 1
    s.crew = [1, 1, 0, 2, 0, 0, 0]
    expect(g.settle(s, 24 * 3600000)).toBe(14400)
    expect(s.stock[0]).toBeGreaterThanOrEqual(g.reserve(s, 0))
    expect(s.stock[3]).toBeGreaterThan(1000)
    expect(g.settle(s, s.time)).toBe(0)
  })
  it('can change a response until impact, never on the next heavy', () => {
    const s = g.found(0)
    s.enemy = 500
    const deadline = g.impact(s)
    g.respond(s, 0, deadline)
    g.settle(s, 4000)
    expect(g.forecast(s).taken).toBe(0)
    g.respond(s, 1, deadline)
    const hit = g.forecast(s)
    expect(hit.taken).toBeGreaterThan(0)
    g.settle(s, 6000)
    expect(s.damage).toBe(hit.damage)
    g.respond(s, 0, deadline)
    expect(s.order).toBe(-1)
  })
  it('applies one order, then heals and restores wounded goblins after defeat', () => {
    const s = g.found(0)
    s.pop = 4
    g.assign(s, true, 0, 3)
    s.turn = 2
    s.enemy = 500
    s.policy = 3
    g.respond(s, 0, g.impact(s))
    g.settle(s, 2000)
    expect(s.taken).toBe(0)
    g.respond(s, 1, g.impact(s))
    expect(s.order).toBe(1)
    s.hp = 1
    g.settle(s, 4000)
    expect(s.rest).toBe(4)
    expect(s.order).toBe(-1)
    expect(g.wounded(s)).toBe(1)
    g.settle(s, 12000)
    expect(s.rest).toBe(0)
    expect(s.hp).toBe(g.maxHP(s))
    g.settle(s, 16000)
    expect(g.field(s)).toBe(4)
    expect(g.free(s)).toBe(0)
  })
  it('can grow from a fresh save to the Crown through normal actions', () => {
    const s = g.found(0)
    for (let t = 1; t <= 2000; t++) {
      g.settle(s, t * g.beat)
      if (t % 5) continue
      expect(g.free(s)).toBeGreaterThanOrEqual(0)
      expect(s.pop).toBeLessThanOrEqual(g.beds(s))
      expect(Math.min(...s.stock)).toBeGreaterThanOrEqual(0)
      g.recruit(s)
      for (const k of [0, 1, 5, 7, 4, 6, 3, 2]) g.build(s, k)
      for (let k = 0; k < 4; k++) w.purchase(s, 'kin', k)
      for (let i = 0; i < 6; i++) g.study(s, i)
      const desired = [
        s.pop > 12 ? 4 : 1,
        s.pop > 12 ? 4 : 1,
        Math.ceil(s.pop / 100) + 1,
        1,
        1,
        1,
        s.stock[6] < 50 ? 1 : 0,
      ]
      for (const j of [0, 1, 2, 3, 6, 4, 5]) g.assign(s, false, j, desired[j] - s.crew[j])
      g.assign(s, true, 1, Math.floor(s.pop / 5) - s.army[1])
      g.assign(s, true, 6, 999)
      g.assign(s, true, 4, 999)
      g.assign(s, true, 2, 999)
      g.assign(s, true, 0, 999)
      if (g.field(s) >= 3) s.formation = g.field(s) >= 40 ? 3 : g.field(s) >= 12 ? 2 : 1
      if (s.front < 20 && s.hp >= g.maxHP(s) * 0.7) g.travel(s, s.front)
      if (s.studies[5]) break
    }
    expect(s.front).toBe(20)
    expect(g.rank(s)).toBe(6)
    expect(s.studies[5]).toBe(1)
  })
})

describe('Expanding the Codex', () => {
  it('places galleries in excavation order and remembers them even after reassignment', () => {
    const s = g.found(0)
    s.pop = 4
    g.assign(s, false, 2, 1)
    g.assign(s, false, 0, 1)
    g.assign(s, false, 2, -1)
    g.assign(s, false, 2, 1)
    expect(g.restore(s).depths).toEqual([3, 1])
    const legacy = JSON.parse(JSON.stringify(s))
    delete legacy.depths
    delete legacy.upgrades
    delete legacy.leaves
    expect(g.restore(legacy).depths).toEqual([1, 3])
  })
  it('gates, pays for and caps each of the eleven sites independently', () => {
    const s = g.found(0)
    s.stock.fill(5000)
    s.gold = 20000
    g.improve(s, 0)
    expect(s.upgrades[0]).toBe(0)
    s.front = 20
    g.improve(s, 4)
    expect(s.upgrades[4]).toBe(0)
    for (let j = 1; j < 8; j++) g.build(s, j)
    for (let i = 0; i < g.sites.length; i++) {
      for (let tier = 0; tier < 4; tier++) {
        const gold = s.gold,
          copper = s.stock[0],
          oak = s.stock[1],
          p = g.plan(s, i)
        expect(p.ready).toBe(true)
        g.improve(s, i)
        expect(s.gold).toBe(gold - p.gold)
        expect(s.stock[0]).toBe(copper - p.ore)
        expect(s.stock[1]).toBe(oak - p.oak)
        expect(s.upgrades[i]).toBe(tier + 1)
      }
      const gold = s.gold
      g.improve(s, i)
      expect(s.gold).toBe(gold)
      expect(s.upgrades[i]).toBe(4)
    }
    expect(s.depths.length).toBe(10)
    expect(g.maxHP(s)).toBeGreaterThan(42)
  })
  it('awards no phantom work or free ingredients at maximum improvements', () => {
    const s = g.found(0)
    s.upgrades.fill(4)
    s.rooms[1] = 1
    expect(g.output(s, 3)).toBe(0)
    s.pop = 3
    g.assign(s, false, 0, 1)
    g.assign(s, false, 3, 1)
    expect(g.output(s, 0)).toBe(5)
    expect(g.output(s, 3)).toBe(0)
    s.stock[0] = 100
    s.stock[1] = 100
    expect(g.output(s, 3)).toBe(5)
    g.settle(s, 2000)
    expect(s.stock.slice(0, 4)).toEqual([95, 95, 14, 5])
  })
})

import { entries } from './chronicle'
describe('The living record', () => {
  it('only adds a story once and points to the correct find', () => {
    const s = g.found(0)
    expect(entries(s)).toHaveLength(1)
    g.settle(s, 6000)
    expect(entries(s)[0].name).toBe('Gang')
    s.wins[0] = g.goals[0]
    expect(entries(s)[0].id).toBe('find0')
    expect(entries(g.restore(s))).toEqual(entries(s))
    expect(s.leaves).toHaveLength(3)
  })
  it('has a unique scene, relic, entry and goal on every floor', () => {
    const s = g.found(0)
    for (const [i, r] of g.routes.entries()) {
      expect(r.plate).toBe(i)
      expect(g.treasures[i].id).toBe(i)
      s.wins[i] = g.goals[i]
      expect(entries(s)[0].name).toBe(r.name)
    }
    expect(s.leaves).toHaveLength(21)
  })
})

it('pays the last boss bounty once and applies the Crown before charter rounding', () => {
  const s = g.found(0)
  s.zone = s.front = 19
  s.enemy = 1
  const start = s.gold
  expect(g.patrolPay(s).total).toBe(480)
  g.settle(s, g.beat)
  expect(s.gold - start).toBe(480)
  expect(g.patrolPay(s, 19).total).toBe(34)
  s.studies[5] = 1
  s.charter = 0
  expect(g.patrolPay(s, 19)).toMatchObject({ base: 34, crown: 8, total: 54 })
  const loaded = g.restore(JSON.parse(JSON.stringify(s)))
  expect(g.patrolPay(loaded, 19).total).toBe(54)
})

it('keeps opening goals intact and pays each later clear in full', () => {
  const s = g.found(0)
  g.routes.forEach(({ reward }, n) => {
    if (n < 11) expect(g.patrolPay(s, n).base).toBe(reward)
    else if (g.goals[n] > 1) expect(g.patrolPay(s, n).base).toBe(Math.round(0.55 * reward))
    s.wins[n] = g.goals[n] - 1
    expect(g.patrolPay(s, n).base).toBe(reward)
    s.wins[n]++
    expect(g.patrolPay(s, n).base).toBeLessThanOrEqual(reward)
  })
})
