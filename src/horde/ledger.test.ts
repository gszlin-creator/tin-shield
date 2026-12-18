import { describe, it, expect } from 'vitest'
import * as g from './tribe'
import { progress, toggle, supplyNote } from './ledger'

describe('Stewardship', () => {
  it('forecasts a full supper cycle without spending anything or advancing patrol', () => {
    const s = g.found(0)
    s.pop = 21
    s.crew.fill(2)
    s.rooms.fill(1)
    s.stock.fill(200)
    s.limits[3] = 205
    const before = structuredClone(s)
    const rows = g.ledger(s)
    expect(s).toEqual(before)
    g.settle(s, 20000)
    rows.forEach(({ made, used, net }, i) => {
      expect(made - used).toBe(net)
      expect(used).toBeGreaterThanOrEqual(0)
      expect(s.stock[i] - before.stock[i]).toBe(net)
    })
    expect(rows[2].made).toBe(42)
    expect(rows[2].used).toBeGreaterThan(0)
  })
  it('stops exactly at a limit and resumes after spending, including offline', () => {
    const s = g.found(0)
    s.patrol = false
    s.pop = 4
    s.rooms[1] = 1
    s.crew[3] = 3
    s.stock = [200, 200, 200, 9, 0, 0, 0]
    s.limits[3] = 10
    g.settle(s, 20000)
    expect(s.stock.slice(0, 2)).toEqual([198, 199])
    expect(s.stock[3]).toBe(10)
    expect(supplyNote(s, 3)).toContain('At limit')
    s.stock[3] -= 2
    g.settle(s, 22000)
    expect(s.stock[3]).toBe(10)
    s.limits[3] = 0
    s.stock[3] = 0
    g.settle(s, 44000)
    expect(s.stock[3]).toBe(0)
    expect(supplyNote(s, 3)).toBe('Paused')
    expect(s.crew[3]).toBe(3)
  })
  it('releases the bunk budget once the last beds are built', () => {
    const s = g.found(0)
    s.rooms[0] = g.bunks.length - 2
    expect(g.reserve(s, 1)).toBe(g.price(s, 0)[1])
    s.rooms[0]++
    expect([0, 1, 3].map((k) => g.reserve(s, k))).toEqual([30, 30, 8])
    s.rooms[1] = 1
    s.crew[0] = s.crew[1] = s.crew[3] = 1
    s.stock[0] = 40
    s.stock[1] = 30
    expect(supplyNote(s, 3, g.ledger(s)[3].made)).toBe('Resumes with incoming Oak')
  })
  it('tracks the next gate, then the exact shortfall, then completion', () => {
    const s = g.found(0)
    toggle(s, 'study', 0)
    expect(progress(s)?.detail).toBe('Clear floor 2')
    s.front = 2
    s.gold = 15
    expect(progress(s)?.detail).toBe('Need 35 gold')
    s.gold = 50
    expect(progress(s)?.detail).toBe('Ready to learn')
    s.studies[0] = 1
    expect(progress(s)).toBeNull()
    toggle(s, 'build', 0)
    expect(progress(g.restore(s))).toEqual(progress(s))
    s.rooms[0]++
    expect(progress(s)).toBeNull()
    toggle(s, 'upgrade', 0)
    expect(progress(s)?.name).toBe(g.stageNames[0][1])
    s.upgrades[0]++
    expect(progress(s)).toBeNull()
  })
})
it('identifies workshop limits blocking a gift and the last bunk upgrade', () => {
  const s = g.found(0)
  s.rooms[0] = 7
  s.limits[3] = 10
  toggle(s, 'build', 0)
  expect(progress(s)?.detail).toContain('Steel capped at 10')
  s.heroes.joined[1] = true
  s.heroes.xp[1] = 60
  toggle(s, 'gift', 1)
  expect(progress(s)?.detail).toContain('Need 12 total')
  s.limits[3] = 50
  expect(progress(s)?.detail).toBe('Need 12 Steel')
  s.stock[3] = 12
  expect(progress(s)?.detail).toBe('Ready to give')
  s.heroes.gifts[1] = true
  expect(progress(s)).toBeNull()
})
