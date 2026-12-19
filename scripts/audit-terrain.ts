// Run with node_modules/.bin/vite-node scripts/audit-terrain.ts.
// Cross two equal-budget parties with each raid site. Same army, captain and order policy.
import { found } from '../src/horde/tribe'
import { begin, issue, intent, preview } from '../src/horde/expeditions'
import { grounds, draft, routes } from '../src/horde/terrain'
import assert from 'node:assert/strict'

function run(i: number, picks: number[]) {
  const s = found(0)
  s.front = 20
  s.pop = 500
  s.world.fate = 1
  s.world.crossing = true
  s.river.visits.fill(2)
  s.army.fill(24)
  s.world.picks = picks
  s.world.cities[i].clears = 2
  const plan = draft(s, i, 'raid')
  assert(begin(s, i, 'raid'))
  let turns = 0,
    hp = 100
  while (s.world.fight && turns++ < 20) {
    const f = s.world.fight
    const choices = [0, 1, 2].map((j) => preview(f, j))
    const scores = choices.map((v, j) => v.task.gain * 14 + v.hp + Number(j === intent(f)) * 2)
    const order = choices.some((v) => v.task.gain) ? scores.indexOf(Math.max(...scores)) : intent(f)
    hp = choices[order].hp
    issue(s, order)
  }
  assert(!s.world.fight)
  return { turns, hp, slots: plan.used }
}
const comparisons = [0, 3, 4, 5, 6, 7].map((i) => {
  const gate = run(i, [1, 0])
  const bridge = run(i, [5, 2])
  const main = run(i, [])
  const local = run(
    i,
    routes(i).map((r) => r[2]),
  )
  assert.equal(gate.slots, 12)
  assert.equal(bridge.slots, 12)
  assert(local.hp > 0)
  return {
    site: grounds[i][0],
    main: main.hp,
    gate: gate.hp,
    bridge: bridge.hp,
    local: local.hp,
    localTurns: local.turns,
  }
})
console.table(comparisons)
assert(comparisons.some((x) => x.gate > x.bridge))
assert(comparisons.some((x) => x.gate < x.bridge))
