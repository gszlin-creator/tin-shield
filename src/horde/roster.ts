import type { Tribe } from './tribe'

// A large fighter brings helpers. They keep their places through recovery.
export const slots = [1, 1, 1, 1, 2, 2, 3, 2]
export const cost = (counts: number[]) => counts.reduce((n, v, i) => n + v * slots[i], 0)
export const strength = (s: Tribe) => 1 + cost(s.army)
export const free = (s: Tribe) =>
  s.pop - (s.river.trip?.crew ?? 0) - strength(s) - cost(s.wounds) - s.crew.reduce((n, v) => n + v, 0)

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

// Drills are repeatable files of fighters, consumed in order across arrivals.
export const files = [
  { name: 'Reeds', pattern: [1, 2, 2], note: 'A shield and two archers. Cheap volleys with cover.' },
  { name: 'Lanterns', pattern: [1, 0, 3, 1, 2], note: 'Shields buy the shaman time to mend the line.' },
  {
    name: 'Long paws',
    pattern: [5, 4, 2, 3],
    note: 'A bugbear and a hob carry the front. Needs six slots per file.',
  },
  { name: 'Court', pattern: [7, 6, 1, 2], note: 'A lord leads a Fomirelin. Seven slots buy four fighters.' },
]
export const drillIndex = 8
export function distribute(army: number[], budget: number, pattern: number[], cursor = 0) {
  let left = budget
  while (left >= slots[pattern[cursor]]) {
    const role = pattern[cursor]
    army[role]++
    left -= slots[role]
    cursor = (cursor + 1) % pattern.length
  }
  return { left, cursor }
}
export type Roll = { army: number[]; formation: number; policy: number }
export function drillBook() {
  return {
    wait: false,
    cursor: 0,
    rolls: [null, null] as (Roll | null)[],
    loss: null as {
      zone: number
      hit: number
      turn: number
      heavy: boolean
      order: number
      left: number
      hungry: boolean
      guard: number
      medics: number
      formation: number
    } | null,
  }
}
