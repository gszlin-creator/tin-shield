import { routes } from './terrain'
import { test, expect } from 'vitest'
import * as g from './tribe'
import * as x from './expeditions'
import * as f from './frontier'
function home() {
  const s = g.found(0)
  s.stock.fill(2000)
  s.pop = 600
  s.gold = 20000
  s.front = 20
  s.rooms[0] = 8
  s.river.visits.fill(3)
  return s
}
function win(s: g.Tribe, i: number, m: f.Mode) {
  expect(x.begin(s, i, m)).toBe(true)
  let n = 0
  while (s.world.fight && n++ < 14) {
    const a = s.world.fight
    const moves = [0, 1, 2].map((j) => x.preview(a, j))
    const score = moves.map((v, j) => v.task.gain * 14 + v.hp + Number(j === x.intent(a)) * 2)
    const order =
      a.reserve && a.hp < 55
        ? 3
        : moves.some((v) => v.task.gain)
          ? score.indexOf(Math.max(...score))
          : x.intent(a)
    x.issue(s, order)
  }
  expect(s.world.fight).toBeNull()
  expect(s.world.report).not.toContain('Driven back')
}
for (const path of [1, 2])
  for (const fate of [0, 1])
    for (let k = 0; k < 8; k++) {
      test('Campaign · ' + g.troops[k] + ' · ' + f.relations[path] + ' · fate ' + fate, () => {
        let s = home()
        // Each army has a different mainstay and the same modest pool of local recruits.
        s.army.fill(6)
        s.army[k] += Math.floor(350 / g.slots[k])
        f.decide(s, 0, 6)
        f.decide(s, 0, 8)
        for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
          const local = routes(i).map((r) => r[2])
          s.world.picks = [k, local.find((r) => r !== k)!]
          for (let z = 0; z < 3; z++) win(s, i, x.mode(i))
          if (i === 2) expect(f.decide(s, 2, fate)).toBe(true)
          if (i === 6) expect(f.decide(s, 6, 5)).toBe(true)
          if (i === 1 || i === 2) continue
          if (path === 1) expect(f.decide(s, i, 2)).toBe(true)
          else {
            s.world.picks = local
            win(s, i, 'siege')
          }
          expect(s.world.cities[i].pact).toBe(path)
          expect(f.decide(s, i, 2)).toBe(false)
          expect(x.begin(s, i, 'siege')).toBe(false)
          if (i >= 3 && i <= 5) {
            for (let z = 0; z < 6; z++) {
              expect(f.decide(s, i, 3)).toBe(true)
              if (z === 2) expect(f.learned(s, i)).toBe(path === 2)
            }
            expect(f.learned(s, i - 3) && f.learned(s, i)).toBe(true)
          }
          s = g.restore(JSON.parse(JSON.stringify(s)))
        }
        expect(f.decide(s, 2, 1 - fate)).toBe(false)
      })
    }
test('The first visit has a route home, no free unlocks and no enemy turns while away', () => {
  const s = g.found(0)
  expect(x.begin(s, 0, 'raid')).toBe(false)
  expect(f.decide(s, 6, 5)).toBe(false)
  expect(f.decide(s, 0, 6)).toBe(false)
  s.front = 7
  s.pop = 21
  s.army[0] = 18
  expect(x.begin(s, 0, 'raid')).toBe(true)
  const save = JSON.stringify(s.world.fight)
  g.settle(s, 30000)
  expect(JSON.stringify(s.world.fight)).toBe(save)
  expect(s.turn).toBe(0)
  s.world.fight = null
  win(s, 0, 'raid')
  expect(s.front).toBe(8)
  expect(g.has(s, 7)).toBe(true)
})
test('Hearth disciplines keep their promises and never consume extra beds', () => {
  const s = home()
  s.army[0] = 30
  const free = g.free(s)
  s.turn = 2
  s.enemy = 1e6
  s.zone = 14
  const normal = g.forecast(s, -1)
  s.world.calling = 0
  expect(g.forecast(s, -1).damage).toBeGreaterThan(normal.damage)
  s.world.calling = 1
  expect(g.forecast(s, -1).taken).toBeLessThan(normal.taken)
  s.world.calling = 2
  expect(x.begin(s, 0, 'raid')).toBe(true)
  x.issue(s, 1)
  expect(x.preview(s.world.fight!, 0).taken).toBe(0)
  x.issue(s, 1)
  expect(x.preview(s.world.fight!, 0).taken).toBeGreaterThan(0)
  expect(g.free(s)).toBe(free)
})
test('The seal on the ledger changes pay, and a favour buys passage only once', () => {
  const s = home()
  expect(f.decide(s, 0, 7)).toBe(true)
  expect(f.decide(s, 0, 9)).toBe(true)
  s.world.cities[0].clears = 3
  expect(f.decide(s, 0, 2)).toBe(true)
  const gold = s.gold
  s.ticks = 30
  f.tribute(s)
  expect(s.gold - gold).toBe(40)
  expect(f.decide(s, 0, 10)).toBe(true)
  s.world.cities[6].clears = 3
  s.stock[2] = 0
  expect(f.decide(s, 6, 5)).toBe(true)
  expect(f.decide(s, 6, 5)).toBe(false)
  expect(s.stock[2]).toBe(0)
})
test('Local jobs rotate with one payout and never rerun a settled story', () => {
  const s = home()
  s.army[1] = 400
  const c = s.world.cities[0]
  c.clears = 3
  c.raids = 3
  const copper = s.stock[0]
  const [gold, scrap, food, tonic] = [s.gold, s.salvage, s.stock[4], s.stock[5]]
  for (let j = 0; j < 4; j++) {
    expect(x.contract(s, 0)).toBe(j)
    win(s, 0, 'raid')
    expect(x.issue(s, 0)).toBe(false)
  }
  expect([s.gold - gold, s.salvage - scrap, s.stock[4] - food, s.stock[5] - tonic]).toEqual([120, 15, 12, 5])
  expect(s.stock[0] - copper).toBe(16)
  expect(c.clears).toBe(3)
})
test('An unpaid invasion cannot spend food twice or change a border', () => {
  const s = home()
  s.world.cities[0].clears = 3
  s.army[0] = 300
  s.stock[2] = 44
  expect(x.begin(s, 0, 'siege')).toBe(false)
  s.stock[2] = 45
  expect(x.begin(s, 0, 'siege')).toBe(true)
  expect(x.begin(s, 0, 'siege')).toBe(false)
  expect(s.stock[2]).toBe(0)
  expect(s.world.cities[0].pact).toBe(0)
})
