import { boon, display, matching } from './hoard'
import { expect, it } from 'vitest'
import { fresh, read, story } from './shift'
import {
  expand,
  chooseForm,
  capacity,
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
it('assembles 27 unique looks and preserves rescue gifts during rescue reloads', () => {
  const looks = new Set<string>()
  for (let h = 0; h < 3; h++)
    for (let c = 0; c < 3; c++) for (let b = 0; b < 3; b++) looks.add(rig([h, c, b]))
  expect(looks.size).toBe(27)
  const i = makeIdle(0),
    s = fresh()
  s.rescued = 2
  i.wear = [1, 2, 0]
  supply(s, i)
  expect([s.hp, s.light, s.oil]).toEqual([14, 3, 1])
  story(s, perks(i)).choices[0].run()
  expect(read(JSON.stringify(s))).toEqual(s)
})

it('keeps the same shrine across branches and never counts clothing as equipment', () => {
  const i = makeIdle()
  const base = hit(i)
  i.wear = [2, 2, 2]
  expect(hit(i)).toBe(base)
  i.front = 2
  i.progress[0] = 5
  display(i, 0)
  const saved = restore(JSON.parse(JSON.stringify(i)))
  switchKit(saved, 1)
  expect(saved.shrine).toEqual([0, -1, -1])
  expect(matching(saved)).toBe(1)
  chooseForm(saved, 5)
  expect(matching(saved)).toBe(0)
  expect(boon(saved, 'power')).toBe(1)
  switchKit(saved, 0)
  expect(hit(saved)).toBe(base + 2)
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
