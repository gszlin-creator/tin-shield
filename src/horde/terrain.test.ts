import { test, expect } from 'vitest'
import * as g from './tribe'
import * as x from './expeditions'
import { draft, routes, work } from './terrain'
function home() {
  const s = g.found(0)
  s.pop = 600
  s.front = 20
  s.world.fate = 1
  s.world.crossing = true
  s.river.visits.fill(1)
  s.army.fill(22)
  s.stock.fill(500)
  return s
}
test('A thousand benched raiders cannot affect the gate', () => {
  const s = home()
  s.world.picks = [1, 2]
  const clone = structuredClone(s)
  clone.army[0] = 1000
  for (const a of [s, clone]) expect(x.begin(a, 0, 'raid')).toBe(true)
  expect(s.world.fight).toEqual(clone.world.fight)
})
test('Chief, helpers and escort all travel inside twelve slots', () => {
  const s = home()
  s.world.cities[3].progress = 6
  s.world.escort = 0
  for (let a = 0; a < 8; a++)
    for (let b = 0; b < 8; b++) {
      s.world.picks = [a, b]
      const p = draft(s, 0, 'raid')
      expect(p.used).toBeLessThanOrEqual(12)
      expect(p.counts.reduce((n, v, j) => n + v * g.slots[j], 2)).toBe(p.used)
      expect(p.speed[1]).toBe(3)
    }
})
test('A token recruit is not an entire specialist file', () => {
  const s = home()
  s.world.picks = [1, 0]
  for (const n of [1, 2, 4]) {
    s.army[1] = n
    expect(draft(s, 0, 'raid').speed[0]).toBe(Math.min(3, n))
  }
})
for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
  test('Two approaches at site ' + i, () => {
    for (const [order, , role] of routes(i)) {
      const s = home()
      s.world.cities[1].clears = i === 1 ? 0 : 3
      s.world.picks = [role]
      expect(x.begin(s, i, x.mode(i))).toBe(true)
      const f = s.world.fight!
      const prediction = x.preview(f, order)
      x.issue(s, order)
      expect(f.hp).toBe(prediction.hp)
      expect(work(f, -1).remaining).toBe(0)
    }
  })
}
test('Rally buys time but cannot open either objective. Both persist on reload.', () => {
  const s = home()
  s.world.picks = [1, 0]
  s.world.cities[0].clears = 3
  expect(x.begin(s, 0, 'siege')).toBe(true)
  x.issue(s, 3)
  expect(work(s.world.fight!, -1).remaining).toBe(2)
  x.issue(s, 0)
  const loaded = g.restore(JSON.parse(JSON.stringify(s)))
  expect(work(loaded.world.fight!, -1).remaining).toBe(1)
  loaded.world.fight!.enemy = 1
  expect(x.preview(loaded.world.fight!, 2).dealt).toBe(0)
  x.issue(loaded, 1)
  expect(loaded.world.cities[0].pact).toBe(2)
})
test('An old save can finish a battle without retroactive tasks', () => {
  const s = home()
  x.begin(s, 0, 'raid')
  delete s.world.fight!.mission
  s.world.fight!.enemy = 1
  x.issue(s, 2)
  expect(s.world.cities[0].clears).toBe(1)
})

test('Main army keeps the deepest lines across sites until the player chooses a specialist.', () => {
  const s = home()
  s.army[0] = s.army[1] = 2
  const local = draft(s, 0, 'raid')
  expect(local.used).toBe(11)
  expect(local.speed).toEqual([1, 1])
  expect(local.picks).toEqual([6, 4])
  expect(draft(s, 3, 'raid').picks).toEqual(local.picks)
  s.world.picks = [1, 4]
  expect(draft(s, 0, 'raid').speed).toEqual([2, 1])
  s.world.picks = [1, 0]
  expect(draft(s, 0, 'raid').used).toBe(5)
})

test('Carapace stops the enemy but leaves the hazard until the party secures a route', () => {
  const s = home()
  s.world.picks = [1, 0]
  s.shrine[1] = 21
  x.begin(s, 0, 'raid')
  const f = s.world.fight!
  expect(x.preview(f, 2).taken).toBe(9)
  expect(x.preview(f, 1).taken).toBe(0)
  x.issue(s, 2)
  expect(f.hp).toBe(91)
})

test('A spent Rogue cannot bypass the penalty for repeatedly flanking into a charge', () => {
  const s = home()
  x.begin(s, 1, 'war')
  const f = s.world.fight!
  f.turn = 1
  f.calling = 2
  f.tripped = true
  f.last = 0
  const normal = x.preview(f, 1).taken
  f.last = 4
  expect(x.preview(f, 1).taken).toBe(normal + 6)
})

test('A partial shaman team reports the actual whole resolve restored', () => {
  const s = home()
  s.world.picks = [3, 0]
  s.army[3] = 2
  x.begin(s, 0, 'raid')
  const f = s.world.fight!
  f.turn = 2
  f.hp = 70
  const v = x.preview(f, 1)
  expect(v.heal).toBe(3)
  x.issue(s, 1)
  expect(f.hp).toBe(70 - v.taken + v.heal)
  expect(f.log).toContain('healed 3')
})

test('Only excess Shield guard is capped in the field', () => {
  const s = home()
  s.army.fill(0)
  s.army[1] = 11
  expect(g.guard(s)).toBe(22)
  expect(x.fieldGuard(s)).toBeCloseTo(8)
  s.army[0] = 7
  s.army[1] = 4
  expect(x.fieldGuard(s)).toBe(g.guard(s))
})
