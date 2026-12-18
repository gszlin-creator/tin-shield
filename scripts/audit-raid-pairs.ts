// Third raid at each site. Exhaust the 28 unordered pairs with and without upgrades.
// The roster, lead preference and command policy stay fixed within each comparison.
// The paired troops have different slot costs, so see audit-terrain for equal-budget trials.
import assert from 'node:assert/strict'
import { found } from '../src/horde/tribe'
import { begin, issue, preview } from '../src/horde/expeditions'
import { draft, grounds } from '../src/horde/terrain'

function raid(site: number, upgraded: boolean, picks: number[]) {
  const s = found(0)
  s.pop = 600
  s.front = 20
  s.army.fill(20)
  s.world.fate = 2
  s.world.crossing = true
  s.river.visits.fill(1)
  s.world.cities[site].clears = 2
  s.world.picks = picks
  if (upgraded) {
    s.captain = 3
    s.studies.fill(1)
    s.formation = 3
    s.world.calling = 2
    s.upgrades.fill(2)
    s.seals.fill(1)
  }
  const plan = draft(s, site, 'raid')
  assert(begin(s, site, 'raid'))
  const f = s.world.fight!
  while (s.world.fight && f.turn < 16) {
    const scores = [0, 1, 2].map((j) => {
      const v = preview(f, j)
      if (!v.hp) return -1
      if (v.dealt === f.enemy) return 999
      return v.hp + v.task.gain * 20 + 0.45 * v.dealt
    })
    const order = scores.indexOf(Math.max(...scores))
    const forecast = preview(f, order)
    assert(issue(s, order))
    assert.equal(f.hp, forecast.hp)
  }
  assert.equal(s.world.fight, null)
  return { resolve: f.hp, matched: plan.speed.includes(3) }
}

const results = []
for (const upgraded of [false, true])
  for (const site of [0, 3, 4, 5, 6, 7]) {
    const pairs = []
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) pairs.push(raid(site, upgraded, [a, b]))
    const avg = (matched: boolean) => {
      const group = pairs.filter((x) => x.matched === matched)
      return Math.round(group.reduce((n, x) => n + x.resolve, 0) / group.length)
    }
    results.push({
      site: grounds[site][0],
      upgraded,
      matched: avg(true),
      other: avg(false),
      defeats: pairs.filter((x) => !x.resolve).length,
      unhurt: pairs.filter((x) => x.resolve === 100).length,
    })
  }
console.table(results)
