import { expect, it } from 'vitest'
import * as g from './tribe'
import * as w from './works'
function band() {
  const s = g.found(0)
  s.front = 20
  s.pop = 12
  s.rooms.fill(1)
  s.kin.fill(1)
  return s
}
it('assigns whole units, reserves helpers through injury and releases all slots together', () => {
  for (const [k, size] of [1, 1, 1, 1, 2, 2, 3, 2].entries()) {
    const s = band()
    g.assign(s, true, k, 600)
    const count = Math.floor(11 / size)
    expect(g.field(s)).toBe(1 + count)
    expect(g.free(s)).toBe(11 % size)
    s.army[k]--
    s.wounds[k]++
    expect(g.free(s)).toBe(11 % size)
    expect(g.strength(s)).toBe(1 + (count - 1) * size)
    g.assign(s, true, k, -600)
    expect(g.free(s)).toBe(11 - size)
  }
})
it('combines single arrivals without spending manual reserves', () => {
  const s = band()
  s.destination = 6
  s.reserveFree = 1
  s.staffing.fill(0)
  for (let i = 1; i <= 3; i++) {
    g.applyStaffing(s, 1)
    expect(s.army[6]).toBe(i === 3 ? 1 : 0)
  }
  g.applyStaffing(s)
  expect(g.free(s)).toBe(2)
})
it('rejects a growth experiment until there is room for the third slot', () => {
  const s = band()
  s.stock.fill(2000)
  s.gold = 2000
  s.kin[3] = 0
  g.assign(s, true, 4, 5)
  g.assign(s, true, 0, 1)
  const before = structuredClone(s)
  expect(w.purchase(s, 'kin', 3)).toBe(false)
  expect(s).toEqual(before)
  g.assign(s, true, 0, -1)
  expect(w.purchase(s, 'kin', 3)).toBe(true)
  expect(g.free(s)).toBe(0)
})
it('fits a legacy company once without reducing population or taking workers', () => {
  const s = band()
  s.army[6] = 10
  s.crew[0] = 1
  const old = JSON.parse(JSON.stringify(s))
  delete old.intakeCarry
  const migrated = g.restore(old)
  expect(g.free(migrated)).toBe(1)
  expect(migrated.pop).toBe(12)
  expect(migrated.crew[0]).toBe(1)
  expect(g.restore(migrated)).toEqual(migrated)
})
