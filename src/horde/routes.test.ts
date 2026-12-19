import { expect, it } from 'vitest'
import * as g from './tribe'
import * as w from './works'
import * as d from './drills'
import * as r from './river'
import { invite } from './heroes'

// Ten cadences/choices per doctrine, using ordinary state transitions throughout.
// When the preferred line stalls, drop back for recruits and try Reeds.
function journey(seed: number, fixed?: { style: number; mode: number }) {
  const start = 1 + seed * 4099
  const s = g.found(start)
  const cadence = 4 + (seed % 5)
  const style = fixed?.style ?? Math.floor(seed / 10)
  const helm = fixed ? 1 : seed % 2
  let cleared = 0
  const milestones: { seconds: number; gold: number }[] = []
  for (let turn = 1; turn <= 2400; turn++) {
    g.settle(s, start + turn * g.beat)
    if (turn % cadence) continue
    milestones[s.front] ??= { seconds: turn * 2, gold: s.gold }
    if (g.free(s) < 0 || Math.min(...s.stock) < 0 || s.pop > g.beds(s))
      throw Error('Invalid roster on turn ' + turn)
    g.recruit(s)
    for (const j of [0, 1, 5, 7, 4, 6, 3, 2]) g.build(s, j)
    for (let i = 0; i < 4; i++) {
      w.purchase(s, 'kin', i)
      invite(s, i)
    }
    for (let i = 0; i < 6; i++) g.study(s, i)
    const jobs = s.pop > 12 ? 4 : 1
    const desired = [jobs, jobs, Math.ceil(s.pop / 100) + 1, 1, 1, 1, s.stock[6] < 100 ? 1 : 0]
    for (const j of [0, 1, 2, 3, 6, 4, 5]) g.assign(s, false, j, desired[j] - s.crew[j])
    if (s.front >= 8) {
      if (!cleared && s.front === 20) cleared = turn * 2
      r.improve(s)
      for (let i = 0; i < 4; i++) r.answer(s, i, (seed >> i) % 2)
      if (!s.river.trip) {
        const i = s.river.visits.findIndex((v) => v === 0)
        if (i < 0) break
        s.river.selected = r.lock(s, i) ? Math.max(0, i - 1) : i
        s.river.mode = fixed?.mode ?? seed % 3
        if (s.front === 20)
          for (const k of [0, 2, 1, 3, 4, 5, 6, 7]) g.assign(s, true, k, -r.volunteers(s, k))
        r.depart(s, g.feast(s))
      }
    }
    g.assign(s, true, 0, Math.max(0, g.free(s) - (s.front >= 8 ? Math.min(9, Math.floor(s.pop / 24)) : 0)))
    if (s.rooms[5]) {
      const file = style === 4 ? (s.front < 14 ? 0 : 2) : style
      const selected = (!fixed && s.losses >= 3) || !d.available(s, file) ? 0 : file
      d.apply(s, d.muster(s, selected))
    }
    if (s.front >= 17 && !s.kin[3] && !s.army[4] && s.gold >= 450) g.assign(s, true, 4, 1)
    if (s.losses >= 3) w.purchase(s, 'standard', s.captain)
    s.drills.wait = s.losses >= 2
    s.policy = s.losses >= 5 ? 2 : helm + 1
    s.formation = g.field(s) >= 40 ? 3 : g.field(s) >= 12 ? 2 : g.field(s) >= 3 ? 1 : 0
    if (
      s.front < 20 &&
      s.drills.loss?.zone === s.front &&
      g.strength(s) < Math.ceil(g.suggested[s.front] * 1.35)
    ) {
      if (s.zone !== s.front - 1 && !s.rest) g.farm(s, s.front - 1)
      continue
    }
    if (!s.rest && s.front < 20 && s.hp >= g.maxHP(s) * 0.7 && g.strength(s) >= g.suggested[s.front])
      g.travel(s, s.front)
    if (s.front === 20 && !s.studies[5] && s.pop < 500 && s.zone !== 15) g.farm(s, 15)
  }
  return {
    front: s.front,
    milestones,
    outer: { seconds: s.ticks * 2, gold: s.gold },
    cleared,
    losses: s.losses,
    ports: s.river.visits.filter(Boolean).length,
    level: s.river.level,
    crown: s.studies[5],
  }
}
it.each(Array.from({ length: 50 }, (_, seed) => seed))(
  'fresh campaign %i reaches the outer light',
  (seed) => {
    const result = journey(seed)
    expect(result).toMatchObject({ front: 20, ports: 6, level: 4, crown: 1 })
    expect(result.cleared).toBeGreaterThan(0)
  },
)

// Keep the preferred file once available. Only studies 0–5 are purchased.
// A late wall must not be hidden by the adaptive pilot switching back to Reeds.
it.each([0, 1, 2, 3])('drill %i can finish on Balanced across the same 60 starts', (style) => {
  for (let mode = 0; mode < 3; mode++)
    for (let seed = 0; seed < 20; seed++) {
      const result = journey(seed, { style, mode })
      expect(result, 'mode ' + mode + ' seed ' + seed).toMatchObject({
        front: 20,
        ports: 6,
        level: 4,
        crown: 1,
      })
    }
})

// Keep the same observation cadence as the pilot. No forced advances or grants.
it('leaves room for late purchases without a long stall or runaway surplus', () => {
  const runs = Array.from({ length: 50 }, (_, seed) => journey(seed))
  const middle = (values: number[]) => values.sort((a, b) => a - b)[24]
  const checkpoints = [7, 8, 11, 14, 17, 19, 20, 21].map((n) => {
    const samples = runs.map((r) => (n === 21 ? r.outer : r.milestones[n]))
    return {
      floor: n === 21 ? 'Outer Light' : String(n),
      seconds: middle(samples.map((s) => s.seconds)),
      gold: middle(samples.map((s) => s.gold)),
    }
  })
  if (import.meta.env.VITE_AUDIT_ECONOMY) console.table(checkpoints)
  expect(checkpoints[2].seconds).toBeLessThan(540)
  expect(checkpoints[7].seconds).toBeLessThan(1500)
  expect(checkpoints[7].gold).toBeGreaterThan(1800)
  expect(checkpoints[7].gold).toBeLessThan(9000)
})
