import type { Tribe } from './tribe'

// A large fighter brings helpers. They keep their places through recovery.
export const slots = [1, 1, 1, 1, 2, 2, 3, 2]
export const cost = (counts: number[]) => counts.reduce((n, v, i) => n + v * slots[i], 0)
export const strength = (s: Tribe) => 1 + cost(s.army)
export const free = (s: Tribe) => s.pop - strength(s) - cost(s.wounds) - s.crew.reduce((n, v) => n + v, 0)

export function fitRoster(s: Tribe) {
  // Old one-slot companies may need to release fighters to support the rest.
  let shortage = -free(s)
  for (const group of [s.army, s.wounds]) {
    for (const i of [4, 5, 7, 6]) {
      if (shortage <= 0) return
      const release = Math.min(group[i], Math.ceil(shortage / slots[i]))
      group[i] -= release
      shortage -= release * slots[i]
    }
  }
}
