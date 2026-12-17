import { describe, expect, it } from 'vitest'
import * as g from './tribe'

function army() {
  const s = g.found(0)
  s.front = 20
  s.wins = [...g.goals]
  s.pop = 600
  s.rooms = [8, 1, 1, 1, 1, 1, 1, 1]
  s.army[6] = 580
  s.hp = g.maxHP(s)
  s.formation = 3
  return s
}
describe('Three turns', () => {
  it('matches combat through a killing blow and a queued order without spending real resources', () => {
    const s = g.found(0)
    g.command(s, 1)
    g.settle(s, 2000)
    g.command(s, 0)
    const snapshot = structuredClone(s)
    const turns = g.lookout(s)
    expect(s).toEqual(snapshot)
    expect(turns).toHaveLength(3)
    expect(turns[0].won).toBe(true)
    expect(turns[2].order).toBe(0)
    for (const t of turns) {
      g.settle(s, s.time + g.beat)
      expect([s.damage, s.taken, s.lastOrder]).toEqual([t.dealt, t.taken, t.order])
    }
  })
  it('includes production and recovery from a lethal hit', () => {
    const s = army()
    g.travel(s, 19)
    s.turn = 2
    s.crew[5] = 1
    s.stock[1] = 1000
    s.stock[2] = 500
    s.hp = 1
    const views = g.lookout(s)
    expect(views[0].down).toBe(true)
    expect(views[1].resting).toBe(true)
    g.settle(s, 2000)
    expect(s.taken).toBe(views[0].taken)
    expect(s.stock[5]).toBe(0)
  })
})
describe('Recruit intake', () => {
  it('keeps a reserve, honours a starred role and skips locked jobs', () => {
    const s = g.found(0)
    s.intake = true
    s.reserveFree = 1
    s.firstJob = 0
    s.staffing = [2, 0, 1, 5, 0, 0, 0]
    s.destination = 0
    s.waiting = 3
    g.recruit(s)
    expect(s.crew[0]).toBe(2)
    expect(g.free(s)).toBe(1)
    g.assign(s, false, 0, -1)
    s.waiting = 1
    g.recruit(s)
    expect(g.free(s)).toBe(2)
    expect(s.crew[0]).toBe(2)
    g.applyStaffing(s)
    expect(s.crew[2]).toBe(1)
    s.rooms[0] = 1
    s.waiting = 2
    g.recruit(s)
    expect(s.crew[3]).toBe(0)
    expect(s.army[0]).toBe(2)
    expect(g.free(s)).toBe(1)
  })
  it('works across offline welcomes without exceeding capacity or moving existing staff', () => {
    const s = g.found(0)
    s.welcome = s.intake = true
    s.destination = 0
    s.staffing[2] = 1
    g.settle(s, 60000)
    expect(s.pop).toBe(5)
    expect(s.crew[2]).toBe(1)
    expect(s.army[0]).toBe(2)
    expect(g.free(s)).toBe(1)
  })
})
describe('Seals and hazards', () => {
  it('gates rematches, persists each prize and leaves campaign progress untouched', () => {
    const locked = g.found(0)
    g.startContract(locked, 0)
    expect(locked.contract).toBe(-1)
    for (let k = 0; k < 3; k++) {
      const s = army()
      const previous = s.wins.slice()
      g.startContract(s, k)
      expect(s.enemy).toBe(g.targetHP(s.zone, true))
      s.enemy = 1
      g.settle(s, g.beat)
      expect(s.wins).toEqual(previous)
      expect(s.seals[k]).toBe(1)
      expect(s.contract).toBe(-1)
      expect(s.enemy).toBe(g.targetHP(s.zone))
      const resumed = g.restore(s)
      g.startContract(resumed, k)
      expect(resumed.contract).toBe(-1)
    }
  })
  it('applies counters for every dungeon and keeps the bonus challenge optional', () => {
    const s = army()
    g.startContract(s, 0)
    s.enemy = 50000
    s.turn = 2
    const exposed = g.forecast(s).taken
    s.formation = 1
    expect(g.forecast(s).taken).toBeLessThan(exposed)
    expect(g.forecast(s, 0).taken).toBeLessThan(exposed / 5)
    g.travel(s, 0)
    expect(s.contract).toBe(-1)
    g.startContract(s, 1)
    const dull = g.forecast(s).damage
    g.display(s, 0)
    g.display(s, 7)
    expect(g.forecast(s).damage).toBeGreaterThan(2 * dull)
    g.leaveContract(s)
    g.startContract(s, 2)
    s.turn = 2
    const pollen = g.forecast(s).taken
    s.stock[5] = 1
    expect(g.forecast(s).taken).toBeLessThan(pollen / 4)
    s.hp = 1
    g.settle(s, 2000)
    expect(s.contract).toBe(-1)
    expect(s.rest).toBe(4)
    expect(g.wounded(s)).toBe(0)
    expect(s.seals).toEqual([0, 0, 0])
  })
})
