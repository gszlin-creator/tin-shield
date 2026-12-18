import { expect, it } from 'vitest'
import * as c from './civic'
import * as g from './tribe'
import * as r from './river'
import { entries } from './chronicle'
import { toggle } from './ledger'
import { advice } from './scouting'
function settlement() {
  const s = g.found(0)
  s.front = 20
  s.pop = 24
  s.rooms[0] = 2
  s.stock.fill(500)
  s.salvage = 500
  s.gold = 600
  s.patrol = false
  return s
}
it('adds a blank desk to a pre-desk save without losing a boat at sea', () => {
  const s = settlement()
  r.depart(s, g.feast(s))
  const raw = JSON.parse(JSON.stringify(s))
  delete raw.civic
  delete raw.river.stamps
  delete raw.river.imports
  delete raw.river.trip.cargo
  const loaded = g.restore(raw)
  g.settle(loaded, 20000)
  expect(loaded.civic).toEqual(c.town())
  expect(loaded.river.imports[0]).toBe(1)
  expect(loaded.gold).toBe(620)
})
it('hears petitions in population order and signs a single account per dispute', () => {
  const s = settlement()
  c.ratify(s, 3)
  c.ratify(s, 0)
  c.ratify(s, 1)
  c.ratify(s, 3)
  c.ratify(s, 4)
  expect(s.civic.votes).toEqual([0, 1, -1])
  expect(c.standing(s)).toBe(2)
  expect(entries(s).filter((x) => x.id === 'desk1')).toHaveLength(2)
  c.furnish(s)
  c.furnish(s)
  c.furnish(s)
  expect(c.comfort(s)).toBe(3)
  expect(c.morale(s)).toBe(1)
  s.upgrades[0]++
  expect(c.arrivals(s)).toBe(1)
  s.hungry = true
  expect(c.morale(s)).toBe(0)
})
it('pays once for six supper cycles, including offline and last shift', () => {
  const s = settlement()
  s.crew[1] = 1
  c.celebrate(s, 1)
  c.celebrate(s, 2)
  const before = structuredClone(s)
  g.lookout(s)
  g.ledger(s)
  expect(s).toEqual(before)
  g.settle(s, 120000)
  expect(s.gold).toBe(300)
  expect(s.stock[1]).toBe(500 + 60 + 6 * 6)
  expect(s.stock[0]).toBe(500)
  expect(c.festival(s)).toBe(0)
})
it('suspends repeats at pantry and labour limits without changing the planned destination', () => {
  const s = settlement()
  s.river.order = { port: 0, count: 1, mode: 0 }
  s.river.selected = 1
  s.river.pantry = 20
  s.stock[2] = 31
  g.settle(s, 2000)
  expect(s.river.trip).toBeNull()
  s.stock[2] = 100
  s.river.hands = 5
  s.army[0] = 18
  g.settle(s, 4000)
  expect(s.river.trip).toBeNull()
  s.army[0]--
  g.settle(s, 6000)
  expect(g.free(s)).toBe(5)
  expect(s.river.trip?.port).toBe(0)
  s.river.order = null
  g.settle(s, 60000)
  expect(s.river.visits[0]).toBe(1)
  expect(s.river.selected).toBe(1)
})
it('protects pinned steel from smelting into sigils and from the outer route', () => {
  const s = settlement()
  s.river.level = 4
  s.river.visits.fill(1)
  s.studies[5] = 1
  s.river.order = { port: 5, count: 1, mode: 0 }
  s.rooms[0] = 7
  s.stock[3] = 18
  toggle(s, 'build', 0)
  s.crew[6] = 1
  expect(g.output(s, 6)).toBe(0)
  s.stock[3] = 59
  r.repeat(s, g.feast(s), g.protectedStock)
  expect(s.river.trip).toBeNull()
  s.stock[3]++
  r.repeat(s, g.feast(s), g.protectedStock)
  expect(s.stock[3]).toBe(18)
})
it('exchanges imports for stamps or fittings and honours the original manifest', () => {
  const s = settlement()
  r.depart(s, g.feast(s))
  s.river.imports.fill(10)
  s.stock[2] = 12
  r.deliver(s, 0, g.feast(s))
  expect(c.standing(s)).toBe(0)
  s.stock[2] = 500
  for (let j = 0; j < 4; j++) r.deliver(s, 0, g.feast(s))
  expect(c.standing(s)).toBe(3)
  expect(s.river.imports[0]).toBe(1)
  r.equip(s, 0)
  expect(s.river.fittings[0]).toBe(false)
  r.equip(s, 2)
  r.equip(s, 2)
  expect(s.salvage).toBe(460)
  s.river.specialist = 2
  expect(r.quote(s).gold).toBeGreaterThan(20)
  expect(r.quote(s).cargo).toBe(2)
  g.settle(s, 20000)
  expect(s.river.receipts[0]).toMatchObject({ cargo: 1, crew: 1, gold: 20 })
})
it('pairs hobs and bears one to one and retires learned guidance', () => {
  const s = settlement()
  s.army[4] = 2
  s.army[5] = 5
  expect(g.guard(s)).toBe(6)
  expect(advice(s, 19)).toContain('discovery12')
  s.studies[12] = 1
  expect(advice(s, 19)).toContain('discovery10')
})
