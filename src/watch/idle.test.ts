import { expect, it } from 'vitest'
import { fresh, read, story } from './shift'
import {
  forge,
  expand,
  chooseForm,
  capacity,
  access,
  floor,
  rank,
  cap,
  hit,
  limit,
  period,
  makeIdle,
  switchKit,
  restore,
  settle,
  skill,
  supply,
  perks,
} from './idle'
import { rig } from './rig'

it('applies the same actions on a timer, on reload or after a long absence', () => {
  const a = makeIdle(1),
    b = makeIdle(1)
  for (let n = 1; n <= 200; n++) settle(a, n * period + 901)
  settle(b, period * 200 + 901)
  expect(a).toEqual(b)
  expect(a.wins).toBeGreaterThan(15)
  expect(a.time).toBe(period * 200 + 1)
  const c = makeIdle(0),
    d = makeIdle(0)
  settle(c, limit)
  settle(d, limit * 2)
  expect(d.wins).toBe(c.wins)
  expect(cap(c)).toBeGreaterThanOrEqual(c.hp)
})
it('keeps mastery on class changes and applies each path only while active', () => {
  const i = makeIdle(0)
  for (let n = 2; n < 100; n++) {
    expect(rank(floor(n))).toBe(n)
    expect(rank(floor(n) - 1)).toBe(n - 1)
  }
  i.paths[0] = 0
  i.xp[0] = floor(10)
  expect(perks(i).guard).toBe(3)
  i.active = 1
  expect(skill(i).interval).toBe(2)
  expect(perks(i).guard).toBe(0)
  expect(hit(i)).toBe(6)
  settle(i, 10 * period)
  expect(i.xp[1]).toBeGreaterThan(0)
  expect(i.xp[0]).toBe(floor(10))
})
it('stops smithing at the last complete recipe and never spends a missing ingredient', () => {
  const i = makeIdle(0)
  i.job = 1
  settle(i, 6 * period)
  i.job = 2
  settle(i, 10 * period)
  i.job = 4
  settle(i, 100 * period)
  expect(i.bag.slice(0, 5)).toEqual([0, 1, 0, 3, 0])
  expect(i.job).toBe(-1)
})
it('limits double XP to funded wins and keeps gold unchanged', () => {
  const a = makeIdle(0),
    b = makeIdle(0)
  a.bonus = 1
  settle(a, 6 * period)
  settle(b, 6 * period)
  expect(a.xp[0]).toBe(b.xp[0] + 10)
  expect(a.gold).toBe(b.gold)
  expect(a.bonus).toBe(0)
})
it('assembles 27 unique looks and preserves crafted gear during rescue reloads', () => {
  const looks = new Set<string>()
  for (let h = 0; h < 3; h++)
    for (let c = 0; c < 3; c++) for (let b = 0; b < 3; b++) looks.add(rig([h, c, b]))
  expect(looks.size).toBe(27)
  const i = makeIdle(0),
    s = fresh()
  i.wear = [1, 2, 0]
  supply(s, i)
  expect([s.hp, s.light, s.oil]).toEqual([14, 3, 1])
  story(s, perks(i)).choices[0].run()
  expect(read(JSON.stringify(s))).toEqual(s)
})

it('can unlock a complete set through trades before rescuing Fen, charging only once', () => {
  const i = makeIdle(0),
    s = fresh()
  settle(i, 12 * period)
  i.job = 1
  settle(i, 18 * period)
  i.job = 2
  settle(i, 21 * period)
  i.job = 4
  settle(i, 24 * period)
  expect(forge(s, i, 2)).toBe(false)
  expect(forge(s, i, 1)).toBe(true)
  const paid = { ...i }
  expect(access(s, i)).toBe(1)
  expect(forge(s, i, 1)).toBe(false)
  expect(i).toEqual(paid)
})

it('inherits gear on first training and restores independent kits after a reload', () => {
  const i = makeIdle()
  i.wear = [1, 0, 2]
  i.extras = [2, 1, 0]
  switchKit(i, 1)
  expect(i.wear).toEqual([1, 0, 2])
  i.wear[0] = 0
  i.extras[1] = 2
  const saved = restore(JSON.parse(JSON.stringify(i)))
  switchKit(saved, 0)
  expect(saved.wear).toEqual([1, 0, 2])
  expect(saved.extras).toEqual([2, 1, 0])
  switchKit(saved, 1)
  expect(saved.extras).toEqual([2, 2, 0])
  expect(saved.wear).toEqual([0, 0, 2])
})
it('keeps old saves playable with the original gear and no extra bonuses', () => {
  const legacy = makeIdle()
  legacy.wear = [1, 2, 1]
  const old = JSON.parse(JSON.stringify(legacy))
  delete old.kits
  delete old.extras
  const loaded = restore(old)
  expect(loaded.extras).toEqual([0, 0, 0])
  expect(hit(loaded)).toEqual(hit(legacy))
  switchKit(loaded, 2)
  expect(loaded.wear).toEqual(legacy.wear)
})

it('builds two expansions per room from Quay stock and keeps work independent of the hero', () => {
  for (let j = 0; j < 7; j++) {
    const i = makeIdle(0)
    i.front = 2
    chooseForm(i, 5)
    i.life = 10
    i.bag.fill(30)
    i.bag[1] = 5
    expect(expand(i, j)).toBe(false)
    expect(i.bag[0]).toBe(30)
    i.bag[1] = 30
    expect(expand(i, j)).toBe(true)
    expect(capacity(i, j)).toBe(750)
    expect(expand(i, j)).toBe(true)
    expect(expand(i, j)).toBe(false)
    expect(i.bag.slice(0, 2)).toEqual([0, 0])
    i.bag.fill(30)
    i.job = j + 1
    expect(expand(i, (j + 1) % 7)).toBe(false)
    const offline = restore(JSON.parse(JSON.stringify(i)))
    settle(offline, period * 2)
    settle(i, period)
    settle(i, period * 2)
    expect(i).toEqual(offline)
    expect([i.body, i.life, i.trade[j], i.bag[j], capacity(i, j)]).toEqual([5, 12, 28, 32, 1000])
  }
})
