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
  it('applies one order, then heals and restores wounded goblins after defeat', () => {
    const s = g.found(0)
    s.pop = 4
    g.assign(s, true, 0, 3)
    s.turn = 2
    s.enemy = 500
    const dmg = g.incoming(s)
    g.command(s, 0)
    g.settle(s, 2000)
    expect(s.taken).toBe(Math.ceil(dmg * 0.2))
    g.command(s, 1)
    expect(s.order).toBe(-1)
    s.hp = 1
    g.settle(s, 4000)
    expect(s.rest).toBe(4)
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
      if (g.captain(s)) s.policy = 2
      if (g.field(s) >= 3) s.formation = g.field(s) >= 40 ? 3 : g.field(s) >= 12 ? 2 : 1
      if (s.front < 20 && s.hp >= g.maxHP(s) * 0.7) g.travel(s, s.front)
      if (s.studies[5]) break
    }
    expect(s.front).toBe(20)
    expect(g.rank(s)).toBe(6)
    expect(s.studies[5]).toBe(1)
  })
})
