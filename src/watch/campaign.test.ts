import { boon, display, matching, treasures } from './hoard'
import { wavesFor, MONSTERS } from '../data/monsters'
import { ALL_FLOORS } from '../data/dungeon'
import { opponent } from './campaign'
import { it, expect } from 'vitest'
import {
  makeIdle,
  forecast,
  hit,
  castQueue,
  moveCast,
  toggleFormSkill,
  formSkill,
  switchKit,
  forms,
  maxLife,
  milestones,
  settle,
  level,
  travel,
  period,
  changePath,
  restore,
  chooseForm,
  toggleKin,
  resonances,
  activeResonance,
  toggleResonance,
  branches,
  heritage,
  plan,
  startOrder,
  stock,
  available,
  skill,
  rank,
  limit,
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
    i.giftsFound = n >= 5 ? 2 : n >= 1 ? 1 : 0
    if (level(i) >= 5) {
      changePath(i, a, 0)
      i.load[a] = [2, 3, 4].filter((k) => available(i, a, k))
    }
    i.plus.fill(routes[n].region)
    i.runes.fill(Math.floor(routes[n].region / 2))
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
it.each([
  [2, 1],
  [5, 3],
  [4, 3],
  [0, 0],
])('retries stage %i twice before falling back to %i', (zone, fallback) => {
  let i = makeIdle(0)
  i.front = zone
  travel(i, zone)
  for (let loss = 1; loss <= 3; loss++) {
    i.life = 1
    settle(i, i.time + period)
    expect([i.zone, i.losses, i.rest]).toEqual([loss < 3 ? zone : fallback, loss, 4])
    expect(i.front).toBe(zone)
    expect(i.hp).toBe(routes[i.zone].hp)
    expect(i.defeatStreak).toBe(zone && loss < 3 ? loss : 0)
    i = restore(JSON.parse(JSON.stringify(i)))
    const hits = i.hits
    for (let n = 1; n <= 4; n++) {
      settle(i, i.time + period)
      expect([i.life, i.healed, i.rest, i.hits]).toEqual([n * 9, 9, 4 - n, hits])
    }
  }
})
it('resets consecutive defeats on wins and changes of stage, not on retry', () => {
  const i = makeIdle(0)
  i.front = 3
  travel(i, 2)
  i.life = 1
  settle(i, period * 5)
  travel(i, 2)
  expect(i.defeatStreak).toBe(1)
  i.hp = 1
  i.life = 20
  settle(i, i.time + period)
  expect([i.defeatStreak, i.healed, i.life]).toEqual([0, 10, 30])
  i.life = 1
  settle(i, i.time + period)
  expect(i.defeatStreak).toBe(1)
  travel(i, 1)
  expect(i.defeatStreak).toBe(0)
  expect(i.rest).toBe(4)
})
it('recovers during an order with the same output online and offline', () => {
  const i = makeIdle(0)
  i.life = 1
  settle(i, period)
  startOrder(i, plan(i, 0, 0, 4))
  const offline = structuredClone(i)
  for (let n = 1; n <= 4; n++) {
    settle(i, i.time + period)
    expect([i.life, i.bag[0], i.rest]).toEqual([n * 9, n, 4 - n])
  }
  settle(offline, period * 5)
  expect(offline).toEqual(i)
})
it('reports actual cast healing before retaliation and caps combined healing', () => {
  const i = makeIdle(0)
  i.life = 32
  i.load[0] = [4]
  i.charge = 4
  i.hp = 22
  settle(i, period)
  expect([i.healed, i.incoming, i.life]).toEqual([4, 1, 35])
  i.charge = 4
  settle(i, period * 2)
  expect([i.healed, i.life, i.wins]).toEqual([1, 36, 1])
  settle(i, period * 3)
  expect(i.healed).toBe(0)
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
it('gates advancement, drops invalid skills and keeps both path masteries', () => {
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
  changePath(i, 0, 1)
  i.spec[4] = floor(5)
  expect(i.spec[0]).toBe(floor(5))
})
it('plans nested rune orders, survives a reload and never consumes another tier', () => {
  const i = makeIdle(0)
  i.front = 11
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
it('replaces competing trophies on one shelf and stacks only active branch effects', () => {
  const i = makeIdle()
  display(i, 0)
  expect(i.shrine).toEqual([-1, -1, -1])
  i.progress = treasures.map((t) => t.need)
  for (const n of [0, 7, 5]) display(i, n)
  expect(matching(i)).toBe(3)
  expect(i.shrine).toEqual([0, 7, 5])
  const full = boon(i, 'power')
  display(i, 2)
  expect(matching(i)).toBe(2)
  expect(i.shrine).toEqual([2, 7, 5])
  expect(boon(i, 'power')).toBe(full - 1)
  display(i, 2)
  expect(boon(i, 'power')).toBe(full - 1)
  expect(i.shrine).toEqual([-1, 7, 5])
})
it('finishes a targeted hunt before auto advancing and earns it offline', () => {
  const i = makeIdle(0)
  i.front = 2
  i.hunt = 2
  i.auto = true
  i.xp[0] = floor(15)
  travel(i, 2)
  const offline = structuredClone(i)
  while (i.progress[2] < treasures[2].need && i.time < 100 * period) {
    expect(i.zone).toBe(2)
    settle(i, i.time + period)
  }
  expect(i.hunt).toBe(-1)
  expect(i.zone).toBe(3)
  settle(offline, i.time)
  expect(offline).toEqual(i)
})
it('draws every combination of tool, evolution and shield class independently', () => {
  const looks = new Set<string>()
  for (let f = 0; f < 5; f++) {
    for (let j = 0; j < 7; j++) looks.add(rig([0, 1, 2], f, j))
    for (let a = 0; a < 3; a++) looks.add(rig([0, 1, 2], f, -1, 0, a))
  }
  expect(looks.size).toBe(50)
})

it('uses a member of each original wave roster and keeps the original dungeon bosses', () => {
  expect(routes).toHaveLength(20)
  for (const [n, floor] of ALL_FLOORS.entries()) {
    const route = routes[n]
    expect(route.name).toBe(floor.name)
    expect(
      wavesFor(n + 1)
        .flat()
        .map(opponent),
    ).toContainEqual({ art: route.art, enemy: route.enemy })
    if (floor.boss) expect(route.boss).toBe(true)
  }
  expect(new Set(routes.map((r) => r.art)).size).toEqual(Object.keys(MONSTERS).length)
})
it('preserves every unlocked reward and stage when upgrading the old 18-stage save', () => {
  for (let front = 0; front <= 18; front++) {
    const old = {
      ...makeIdle(100),
      version: 2,
      front,
      zone: Math.min(17, front),
      progress: Array.from({ length: 18 }, (_, k) => (k < front ? 100 : 0)),
    }
    const i = restore(old)
    expect(i.progress).toHaveLength(20)
    expect(i.progress.every((v, n) => v >= routes[n].goal === n < i.front)).toBe(true)
    expect(milestones.filter((n) => n <= i.front).length - 1).toBe(Math.floor(front / 3))
    expect(restore(JSON.parse(JSON.stringify(i)))).toEqual(i)
  }
})
it('shares cast order between classes, skips empty slots and resumes after reload', () => {
  const i = makeIdle(0)
  i.load[0] = [0, 1]
  toggleFormSkill(i)
  moveCast(i, 0, 2)
  moveCast(i, 0, 1)
  expect(castQueue(i)).toEqual([formSkill, 0, 1])
  switchKit(i, 1)
  expect(castQueue(i)).toEqual([formSkill, 0])
  settle(i, 4 * period)
  expect(i.cast).toBe(formSkill)
  const j = restore(JSON.parse(JSON.stringify(i)))
  expect(skill(j).name).toBe('Quickstep')
  toggleFormSkill(j)
  expect(castQueue(j)).toEqual([0])
  expect(castQueue(j, 0)).toEqual([0, 1])
})
it.each(forms.map((f, n) => [n, f.cost]))(
  'resolves form %i on the beat after reaching full charge',
  (body, cost) => {
    const i = makeIdle(0)
    i.front = 20
    chooseForm(i, body)
    i.form = 2
    i.life = maxLife(i) - 14
    i.hp = 120
    toggleFormSkill(i)
    moveCast(i, 0, 1)
    i.charge = cost
    settle(i, period)
    expect(i.cast).toBe(formSkill + body)
    expect(i.last).toContain(forms[body].active)
    expect(i.healed).toBe(forms[body].heal + 2)
    if (body === 0) expect(i.incoming).toBe(0)
  },
)

it.each([0, 1, 2])('separates autos from the charged cast for class %i, including after reload', (active) => {
  const i = makeIdle(0)
  i.active = active
  i.hp = 120
  i.load[active] = [2, 0]
  // All three block skills cost three. Mystic gains a bonus on the third auto.
  for (let n = 1; n <= 3; n++) {
    settle(i, n * period)
    expect([i.hits, i.cast, i.charge, i.rotation]).toEqual([n, -1, n, 0])
  }
  const online = restore(JSON.parse(JSON.stringify(i)))
  settle(online, 4 * period)
  expect([online.hits, online.cast, online.charge, online.rotation]).toEqual([3, 2, 0, 1])
  settle(i, 5 * period)
  settle(online, 5 * period)
  expect(i).toEqual(online)
  expect([i.hits, i.cast, i.charge]).toEqual([4, -1, 1])
})
it('waits until the following beat even if a bonus fills the meter early', () => {
  const i = makeIdle(0)
  i.hp = 120
  i.guard = true
  i.charge = 1
  settle(i, period)
  expect([i.charge, i.cast]).toEqual([3, -1])
  settle(i, 2 * period)
  expect([i.hits, i.charge, i.cast]).toEqual([1, 0, 0])
})
it('shares appearance while keeping class XP separate from goblin mastery', () => {
  const i = makeIdle(0)
  i.xp[0] = floor(7)
  i.front = 2
  i.wear = [1, 2, 1]
  chooseForm(i, 7)
  expect(i.body).toBe(0)
  chooseForm(i, 5)
  i.wear[0] = 2
  i.hp = 1
  settle(i, period)
  expect(i.bodyXP[5]).toBeGreaterThan(0)
  expect(i.xp[0]).toBe(floor(7))
  switchKit(i, 0)
  expect(i.wear).toEqual([2, 2, 1])
  expect(i.body).toBe(0)
  chooseForm(i, 5)
  expect(i.wear[0]).toBe(2)
})
it('inherits moves within a branch and persists the queue', () => {
  for (const b of branches) {
    const i = makeIdle(0)
    i.front = 20
    const last = b.ids[b.ids.length - 1]
    chooseForm(i, last)
    for (const n of heritage(last).slice(0, -1)) toggleKin(i, n)
    toggleKin(i, branches.find((other) => other !== b)!.ids[0])
    moveCast(i, 0, 1)
    expect(castQueue(i)).toEqual([0, last, ...b.ids.slice(0, -1)].map((n) => n + formSkill))
    expect(restore(JSON.parse(JSON.stringify(i)))).toEqual(i)
  }
})
it.each(resonances)('requires both masteries for $name and only applies it to its primary', (r) => {
  const i = makeIdle(0)
  i.front = 20
  chooseForm(i, r.primary)
  i.bodyXP[r.primary] = floor(5)
  const a = r.secondary.startsWith('class'),
    xp = a ? i.xp : i.bodyXP,
    n = Number(r.secondary.match(/\d+/)![0])
  xp[n] = floor(a ? 10 : 5) - 1
  expect(toggleResonance(i, r.id)).toBe(false)
  xp[n]++
  i.bodyXP[r.primary]--
  expect(toggleResonance(i, r.id)).toBe(false)
  i.bodyXP[r.primary]++
  expect(toggleResonance(i, r.id)).toBe(true)
  expect(activeResonance(restore(JSON.parse(JSON.stringify(i))))).toBe(r)
  switchKit(i, 0)
  expect(activeResonance(i)).toBeUndefined()
})
it.each(branches)('finishes all 20 floors following $name with staged gear', ({ ids }) => {
  const i = makeIdle(0)
  for (const [n, r] of routes.entries()) {
    i.giftsFound = n >= 5 ? 2 : n >= 1 ? 1 : 0
    for (const id of ids) if (forms[id].floor === n) chooseForm(i, id)
    i.plus.fill(r.region)
    i.runes.fill(Math.floor(r.region / 2))
    travel(i, n)
    for (let t = 0; t < 400 && i.front <= n; t++) {
      settle(i, i.time + period)
      if (i.zone !== n && !i.rest) travel(i, n)
    }
    expect(i.front, forms[i.body].name + ' at ' + r.name).toBe(n + 1)
  }
})
it('migrates a legacy royal save without losing class, bloodline or kit', () => {
  const old = makeIdle(100)
  Object.assign(old, {
    body: 4,
    form: 3,
    hybrid: 2,
    front: 20,
    xp: [10, 400, 1800],
    active: 2,
    paths: [-1, 1, 1],
    wear: [2, 1, 2],
    load: [[0], [0], [5]],
    castOrder: [3, 0, 1, 2],
  })
  const raw = JSON.parse(JSON.stringify(old))
  for (const key of ['kinXP', 'bodyXP', 'kinLoad', 'kinKit', 'resonance']) delete raw[key]
  const i = restore(raw)
  expect(i.kinXP).toBe(1800)
  expect(skill(i).name).toBe('Goblin volley')
  expect(activeResonance(i)).toBeUndefined()
  switchKit(i, 2)
  expect([i.form, ...i.wear, ...i.xp]).toEqual([3, 2, 1, 2, 10, 400, 1800])
  expect(castQueue(i)).toEqual([formSkill, 5])
})

it('gives every branch a complete shrine and applies the two and three match beats', () => {
  for (const [clan, body] of [0, 5, 1, 2, 3].entries()) {
    const i = makeIdle(0)
    i.front = 20
    i.progress = treasures.map((t) => t.need)
    if (body) chooseForm(i, body)
    for (const t of treasures) if (t.clan === clan) display(i, t.id)
    expect(matching(i)).toBe(3)
    i.hits = 4
    i.hp = 999
    i.life = 10
    settle(i, period)
    expect(i.charge).toBe(body ? 3 : 2)
    i.charge = 10
    settle(i, 2 * period)
    expect(i.healed).toBeGreaterThanOrEqual(4)
    display(i, i.shrine[0])
    expect(matching(i)).toBe(2)
  }
})

it.each([3, 4, 7, 10, 13, 16, 19])(
  'previews the first signature on floor index %i without spending the beat',
  (zone) => {
    const i = makeIdle(0)
    i.front = zone
    travel(i, zone)
    i.turn = 2
    const before = structuredClone(i)
    const move = forecast(i)
    expect(i).toEqual(before)
    expect(move.label).toBe(routes[zone].signature)
    expect(move.impact).toBeGreaterThan(0)
    const defended = { ...i, guard: true }
    const preview = forecast(defended)
    expect(move.damage - preview.damage).toBeGreaterThanOrEqual(move.impact)
    settle(defended, period)
    expect(defended.incoming).toBe(preview.damage)
    expect(defended.guard).toBe(false)
    expect(forecast({ ...i, turn: 5 }).impact).toBe(0)
    i.progress[zone] = 1
    expect(forecast(i).impact).toBe(0)
  },
)
it('lets a timed brace save a goblin from Royal crush and respects other counters', () => {
  const i = makeIdle(0)
  i.front = 4
  travel(i, 4)
  i.turn = 2
  i.life = 10
  const braced = structuredClone(i)
  braced.guard = true
  expect(forecast({ ...i, hp: 1 })).toMatchObject({ finishing: true, damage: 0 })
  expect(forecast({ ...i, ward: 1 }).damage).toBeLessThan(i.life)
  expect(forecast({ ...i, active: 1, paths: [-1, 0, -1] }).damage).toBe(0)
  settle(i, period)
  settle(braced, period)
  expect(i.rest).toBe(4)
  expect(braced.life).toBe(9)
})
it('shows the incoming hit when Bulwark wins by retaliation', () => {
  const i = makeIdle(0)
  i.paths[0] = 0
  i.hp = hit(i) + 1
  expect(forecast(i)).toMatchObject({ finishing: false, damage: 1 })
  settle(i, period)
  expect(i.wins).toBe(1)
})
