import { it, expect } from 'vitest'
import {
  makeIdle,
  settle,
  level,
  travel,
  period,
  changePath,
  restore,
  hybridReady,
  plan,
  startOrder,
  stock,
  available,
  skill,
  rank,
  limit,
  forge,
  owns,
  floor,
  classes,
  routes,
} from './idle'
import { fresh, story } from './shift'
import { rig } from './rig'

it.each([0, 1, 2])('can clear all stages with class %i and region-appropriate upgrades', (a) => {
  const i = makeIdle(0)
  i.active = a
  for (let n = 0; n < routes.length; n++) {
    if (n === 1) i.wear = [1, 1, 1]
    if (n === 3) i.wear = [2, 2, 2]
    if (level(i) >= 5) {
      changePath(i, a, 0)
      i.load[a] = [2, 3, 4].filter((k) => available(i, a, k))
    }
    i.plus.fill(Math.floor(n / 3))
    i.runes.fill(Math.floor(n / 6))
    travel(i, n)
    for (let turn = 0; turn < 400 && i.front <= n; turn++) {
      settle(i, i.time + period)
      if (i.zone !== n && !i.rest) travel(i, n)
    }
    expect(i.front, classes[a].name + ' at ' + routes[n].name).toBe(n + 1)
  }
})
it('preserves legacy holdings, paths, gear and selected skills', () => {
  const i = makeIdle(0)
  const result = restore({
    ...i,
    version: 1,
    bag: [1, 2, 3, 4, 5],
    trade: [4, 3, 2, 1, 0],
    wins: 17,
    zone: 2,
    wear: [1, 2, 1],
    paths: [1, -1, -1],
    ...{ skills: [1, 0, 0] },
  })
  expect(result.front).toBe(2)
  expect(result.bag).toHaveLength(28)
  expect(result.bag[4]).toBe(5)
  expect(result.paths[0]).toBe(1)
  expect(result.wear).toEqual([1, 2, 1])
  expect(skill(result).name).toBe('Iron bell')
})
it('retreats on a defeat and restores health before the next fight', () => {
  const i = makeIdle(0)
  i.front = 2
  travel(i, 2)
  i.life = 1
  settle(i, period)
  expect([i.zone, i.losses, i.rest]).toEqual([1, 1, 4])
  settle(i, period * 5)
  expect(i.life).toBe(36)
  expect(i.wins).toBe(0)
})
it('locks the lower channel and a return trip before the first boss', () => {
  const s = fresh()
  s.stage = 'lamp'
  s.found = 1
  const locked = () => story(s, undefined, false).choices
  expect(locked().some((c) => c.label === 'Follow the glow')).toBe(false)
  locked()[0].run()
  expect(locked()).toHaveLength(0)
  expect(s.rescued).toBe(1)
  expect(story(s).choices).toHaveLength(1)
})
it('gates advancement, drops invalid skills and checks both dual masteries', () => {
  const i = makeIdle(0)
  changePath(i, 0, 1)
  expect(i.paths[0]).toBe(-1)
  i.front = 3
  i.xp[0] = floor(5)
  changePath(i, 0, 1)
  i.load[0] = [5]
  changePath(i, 0, 0)
  expect(i.load[0]).toEqual([0])
  i.spec[0] = floor(5)
  expect(hybridReady(i, 0)).toBe(false)
  i.spec[4] = floor(5)
  expect(hybridReady(i, 0)).toBe(true)
})
it('plans nested rune orders, survives a reload and never consumes another tier', () => {
  const i = makeIdle(0)
  i.front = 9
  i.tools[0] = 1
  i.bag[0] = 400
  startOrder(i, plan(i, 6, 2, 20))
  settle(i, 7 * period)
  const reloaded = restore(JSON.parse(JSON.stringify(i)))
  settle(reloaded, limit)
  settle(i, limit)
  expect(reloaded).toEqual(i)
  expect(i.bag[0]).toBe(400)
  expect(i.bag[stock(6, 2)]).toBeGreaterThanOrEqual(20)
  expect(i.bag.every((v) => v >= 0)).toBe(true)
  expect(i.job).toBe(-1)
})
it('caps unattended stock and early patrol experience', () => {
  const i = makeIdle(0)
  settle(i, limit)
  expect(rank(i.xp[0])).toBeLessThanOrEqual(10)
  i.job = 1
  settle(i, 2 * limit)
  expect(i.bag[0]).toBeLessThanOrEqual(500)
  expect(i.job).toBe(-1)
})
it('forges independent pieces without granting other slots', () => {
  const i = makeIdle(0),
    s = fresh()
  i.gold = 100
  i.bag[3] = 10
  expect(forge(s, i, 2, 2)).toBe(false)
  expect(forge(s, i, 1, 2)).toBe(true)
  expect(owns(s, i, 2, 1)).toBe(true)
  expect(owns(s, i, 0, 1)).toBe(false)
  expect(i.gold).toBe(95)
})
it('draws every combination of tool, evolution and shield class independently', () => {
  const looks = new Set<string>()
  for (let f = 0; f < 5; f++) {
    for (let j = 0; j < 7; j++) looks.add(rig([0, 1, 2], f, j))
    for (let a = 0; a < 3; a++) looks.add(rig([0, 1, 2], f, -1, 0, a))
  }
  expect(looks.size).toBe(50)
})
