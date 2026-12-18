// Run with node_modules/.bin/vite-node scripts/audit-combat.ts.
// Isolate single fights. No loot, progression or wounds carry between cases.
import * as g from '../src/horde/tribe'
import * as x from '../src/horde/expeditions'
import type { Mode } from '../src/horde/frontier'

function match(at: number, stage: number, mode: Mode, role: number, policy: string, escort = -1) {
  const s = g.found(0)
  s.front = 20
  s.pop = 600
  s.rooms[0] = 8
  s.gold = 2000
  s.river.visits.fill(1)
  s.stock.fill(500)
  s.world.fate = 1
  s.world.crossing = true
  s.world.cities[1].clears = 3
  s.world.cities[at].clears = stage
  if (escort >= 0) {
    const home = s.world.cities[3 + (escort % 3)]
    home.pact = 1
    home.progress = 6
    s.world.escort = escort
  }
  s.army[role] = Math.floor(440 / g.slots[role])
  if (!x.begin(s, at, mode)) throw new Error('Invalid seed')
  let hp = 100,
    turns = 0
  while (s.world.fight && turns++ < 20) {
    const fight = s.world.fight
    const response = x.intent(fight)
    const order = policy === 'push' ? 2 : policy === 'intent' || !fight.reserve || hp >= 60 ? response : 3
    hp = x.preview(fight, order).hp
    x.issue(s, order)
  }
  if (s.world.fight) throw new Error('Turn limit')
  return { hp, turns, won: Number(hp > 0) }
}
const rows = []
for (const policy of ['push', 'intent', 'reserve']) {
  for (let role = 0; role < 8; role++) {
    for (let at = 0; at < 8; at++) {
      for (let stage = 0; stage < 4; stage++) {
        const mode = stage === 3 ? 'siege' : x.mode(at)
        if (stage === 3 && x.mode(at) === 'war') continue
        rows.push({ policy, role, at, mode, ...match(at, stage, mode, role, policy) })
      }
    }
  }
}
function summary(counts: { hp: number; turns: number; won: number }[]) {
  const n = counts.length
  return [
    n,
    counts.reduce((a, v) => a + v.won, 0),
    (counts.reduce((a, v) => a + v.hp, 0) / n).toFixed(1),
    (counts.reduce((a, v) => a + v.turns, 0) / n).toFixed(2),
  ].join(' / ')
}
console.log('Attempts / wins / mean resolve / mean turns')
for (const policy of ['push', 'intent', 'reserve']) {
  for (const mode of ['raid', 'war', 'siege']) {
    console.log(policy, mode, summary(rows.filter((r) => r.policy === policy && r.mode === mode)))
  }
}
for (const [i, name] of g.troops.entries())
  console.log(name, summary(rows.filter((r) => r.policy === 'reserve' && r.role === i)))
for (let escort = -1; escort < 6; escort++) {
  const sample = []
  for (const at of [0, 6, 7])
    for (let k = 0; k < 8; k++) sample.push(match(at, 3, 'siege', k, 'reserve', escort))
  console.log('Escort', escort, summary(sample))
}
