import { expect, it } from 'vitest'
import * as g from './tribe'
import * as r from './river'
import * as d from './drills'
import { entries } from './chronicle'
import { progress, toggle } from './ledger'
function port() {
  const s = g.found(0)
  s.patrol = false
  s.pop = 24
  s.front = 20
  s.rooms.fill(1)
  s.rooms[0] = 2
  s.stock.fill(300)
  s.salvage = 900
  s.gold = 3000
  s.kin.fill(1)
  return s
}
it('adds an undiscovered shore to old saves without writing to their history', () => {
  const s = port()
  const v = JSON.parse(JSON.stringify(s))
  delete v.river
  delete v.drills
  expect(g.restore(v)).toMatchObject({ river: r.harbour(), drills: s.drills })
})
it('gates the pier, keeps supper and rejects partial orders', () => {
  const s = port()
  s.front = 7
  const before = structuredClone(s)
  r.depart(s, g.feast(s))
  r.improve(s)
  expect(s).toEqual(before)
  s.front = 8
  s.stock[2] = g.feast(s) + 7
  r.depart(s, g.feast(s))
  expect(s.river.trip).toBeNull()
  s.stock[2]++
  s.river.count = 2
  r.depart(s, g.feast(s))
  expect(s.river.trip).toBeNull()
  s.river.count = 1
  r.depart(s, g.feast(s))
  expect(s.stock[2]).toBe(g.feast(s))
})
it('pays the quoted sailing once across reload and ignores speculative ticks', () => {
  const s = port()
  const q = r.quote(s)
  const old = g.free(s)
  r.depart(s, g.feast(s))
  expect(g.free(s)).toBe(old - 1)
  g.settle(s, (q.duration - 1) * g.beat)
  const before = structuredClone(s)
  g.ledger(s)
  g.lookout(s)
  r.depart(s, g.feast(s))
  expect(s).toEqual(before)
  const loaded = g.restore(JSON.parse(JSON.stringify(s)))
  g.settle(loaded, 8 * 3600000)
  expect(loaded.gold).toBe(before.gold + q.gold)
  expect(loaded.salvage).toBe(before.salvage + q.scrap)
  expect(loaded.river.receipts).toHaveLength(1)
  expect(g.free(loaded)).toBe(old)
})
it('keeps a pinned construction honest when trade has drained steel', () => {
  const s = port()
  toggle(s, 'quay', 0)
  expect(progress(s)?.detail).toContain('trip')
  s.river.visits[0] = 1
  s.stock[3] = 0
  s.limits[3] = 0
  expect(progress(s)?.detail).toContain('paused')
  r.improve(s)
  expect(s.river.level).toBe(0)
  s.stock[3] = 4
  r.improve(s)
  expect(progress(s)).toBeNull()
  expect(entries(s).filter((e) => e.name === r.stages[1])).toHaveLength(1)
})
it('exchanges fare for salvage or time and batches at the correct threshold', () => {
  const s = port()
  s.river.level = 4
  s.river.visits.fill(2)
  for (const [i, p] of r.ports.entries()) {
    const trade = r.quote(s, i, 0, 5),
      dredge = r.quote(s, i, 1, 5),
      fast = r.quote(s, i, 2, 5)
    expect(dredge.crew).toBe(p.crew + 1)
    expect(dredge.scrap).toBe(trade.scrap * 2)
    expect(fast.duration).toBeLessThan(trade.duration)
    expect(fast.gold).toBeLessThan(trade.gold)
    expect(trade.rare).toBe(2)
  }
})
it('keeps letters opt-in, irreversible and tied to the matching friend', () => {
  const s = port()
  for (let i = 0; i < 4; i++) {
    r.answer(s, i, 1)
    expect(s.river.choices[i]).toBe(-1)
    s.river.visits[i] = 1
    r.answer(s, i, 1)
    expect(s.river.choices[i]).toBe(-1)
    s.heroes.joined[i] = true
    r.answer(s, i, 1)
    r.answer(s, i, 0)
    expect(s.river.choices[i]).toBe(1)
    expect(entries(s).find((x) => x.id === 'letter' + i)?.story).toBe(r.letters[i].ends[1])
  }
  expect(g.treatment(s)).toBe(3)
  expect(r.quote(s, 1).crew).toBe(1)
  expect(r.quote(s, 1).rare).toBe(1)
})
it('respects Crown and seal gates and consumes lamp materials only once', () => {
  const s = port()
  s.river.level = 4
  s.river.visits.fill(3)
  expect(r.lock(s, 5)).toContain('Crown')
  s.studies[5] = 1
  expect(r.lock(s, 5)).toBe('')
  r.light(s)
  expect(s.river.beacon).toBe(false)
  s.seals.fill(1)
  const q = r.quote(s)
  r.light(s)
  r.light(s)
  expect(s.gold).toBe(1200)
  expect(s.salvage).toBe(660)
  expect(s.stock[6]).toBe(240)
  expect(r.quote(s).duration).toBeLessThan(q.duration)
})
it('keeps saved lines independent and rejects a recall that needs the boat crew', () => {
  const s = port()
  s.army[0] = 23
  d.saveRoll(s, 0)
  g.assign(s, true, 0, -1)
  r.depart(s, g.feast(s))
  const copy = structuredClone(s)
  d.apply(s, d.muster(s, 4))
  expect(s).toEqual(copy)
  expect(s.drills.rolls[0]?.army[0]).toBe(23)
})
it('builds whole mixed files across single arrivals without breaking reserves', () => {
  const s = port()
  s.reserveFree = 17
  s.destination = 10
  for (let i = 0; i < 9; i++) g.applyStaffing(s, 1)
  expect(s.army).toEqual([0, 0, 1, 1, 1, 1, 0, 0])
  expect(g.free(s)).toBe(17)
})
it('refits without healing or moving workers and gives excess slots to raiders', () => {
  const s = port()
  s.crew[2] = 2
  s.army[1] = 8
  s.hp = 11
  const before = g.free(s)
  d.apply(s, d.muster(s, 3))
  expect(s.army[0]).toBe(1)
  expect(g.free(s)).toBe(before)
  expect(s.hp).toBe(11)
  expect(s.crew[2]).toBe(2)
})
it('resumes only after the last patient when waiting is enabled', () => {
  const s = port()
  s.rest = 4
  s.drills.wait = true
  s.wounds[1] = 7
  expect(g.regroup(s)).toBe(12)
  g.settle(s, 22000)
  expect(s.rest).toBe(1)
  g.settle(s, 24000)
  expect(s.rest).toBe(0)
  expect(s.army[1]).toBe(7)
})
it('records the fatal hit and clears the report after the rematch', () => {
  const s = g.found(0)
  s.hp = 1
  g.settle(s, 2000)
  expect(d.report(s)).toContain(g.routes[0].enemy)
  g.settle(s, 18000)
  expect(d.report(s)).toBe('')
})

it('quotes the new Outer Light rate per shipment and honours an older manifest', () => {
  const s = port()
  expect(r.quote(s, 5, 0, 3).gold).toBe(3990)
  r.depart(s, g.feast(s))
  s.river.trip!.gold = 2660
  const loaded = g.restore(JSON.parse(JSON.stringify(s)))
  g.settle(loaded, 3600000)
  expect(loaded.gold - s.gold).toBe(2660)
})
