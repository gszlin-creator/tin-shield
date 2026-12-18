import { expect, it } from 'vitest'
import * as g from './tribe'
import { assessment, scouting } from './scouting'
it('limits reports to the frontier boss and lets recruited voices take turns without changing posts', () => {
  const s = g.found(0)
  s.front = 4
  expect(scouting(s, 4, -1)).toBe('')
  s.heroes.joined[1] = true
  s.heroes.posts[0] = 1
  expect(scouting(s, 4, -1)).not.toContain('askScout')
  s.heroes.joined[3] = true
  expect(scouting(s, 4, -1)).toContain('Fen on Royal crush')
  expect(scouting(s, 4, -1)).toContain('Ask Saff')
  expect(scouting(s, 4, 3)).toContain('Saff on Royal crush')
  s.front = 5
  expect(scouting(s, 4, 3)).toBe('')
  expect(scouting(s, 5, 3)).toBe('')
})
it('offers tradeoffs without predicting a result or changing tactics', () => {
  const s = g.found(0)
  s.heroes.joined.fill(true)
  for (const [n, r] of g.routes.entries())
    if (r.boss)
      for (const policy of [1, 2, 3])
        for (const pop of [1, 600]) {
          s.front = n
          s.policy = policy
          s.pop = pop
          s.army[0] = pop - 1
          const before = structuredClone(s)
          for (let i = 0; i < 4; i++) {
            const note = scouting(s, n, i)
            expect(note).toContain(r.signature)
            expect(note).not.toMatch(/victory|defeat|\bwin\b|\blose\b|data-id="policy/i)
          }
          expect(s).toEqual(before)
        }
  s.stock[2] = g.feast(s)
  expect(assessment(s, 19, 2)).toContain('No Tonic')
  s.stock[5] = 1
  expect(assessment(s, 19, 2)).toContain('saves a bottle')
})
