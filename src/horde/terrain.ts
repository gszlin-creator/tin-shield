import { learned, type Battle, type Mode } from './frontier'
import { cost, slots } from './roster'
import type { Tribe } from './tribe'

type Route = [order: number, task: string, role: number, specialist: number]
type Ground = [name: string, a: Route, b: Route, reward: string]
export const grounds: Ground[] = [
  [
    'Flooded gate',
    [0, 'Brace sluice', 1, 1],
    [1, 'Reach latch', 0, 0],
    'The water falls. A very damp watchman salutes.',
  ],
  [
    'Open ford',
    [1, 'Cover cart', 2, 0],
    [2, 'Cut rope', 0, 3],
    'The flour arrives dry. History will struggle to explain how.',
  ],
  [
    'Royal gallery',
    [0, 'Shelter witnesses', 7, 2],
    [2, 'Break dais', 4, 5],
    'The witnesses rise. Without permission.',
  ],
  [
    'Crosswind',
    [0, 'Anchor bridge', 5, 2],
    [1, 'Run lifeline', 2, 0],
    'The bridge holds. Pip agrees to look down tomorrow.',
  ],
  [
    'Armoured drill',
    [1, 'Jam lever', 0, 1],
    [2, 'Crack casing', 6, 4],
    'The drill stops. The guild invoices us for silence.',
  ],
  [
    'Rockfall',
    [0, 'Cover miners', 3, 2],
    [2, 'Clear exit', 6, 5],
    'Every miner answers roll call. One answers twice.',
  ],
  [
    'Rising tide',
    [1, 'Tow crew', 4, 0],
    [0, 'Moor boat', 5, 1],
    'The crew thank you. The captain thanks the rope.',
  ],
  [
    'Rain channels',
    [1, 'Guide pilgrims', 7, 3],
    [2, 'Divert torrent', 3, 4],
    'The pilgrims get home before the rain. The rain objects.',
  ],
]
export const verbs = ['Hold', 'Flank', 'Push']
export function routes(i: number): Route[] {
  const [, a, b] = grounds[i]
  return [a, b]
}
export function draft(s: Tribe, i: number, m: Mode) {
  const w = s.world
  const escort = learned(s, w.escort) ? w.escort : -1
  const live = s.army.flatMap((n, k) => (n ? [k] : []))
  const home = routes(i).map((r) => r[2])
  const local = home.filter((k) => live.includes(k) && s.army[k] * slots[k] >= 2)
  const depth = live.slice().sort((a, b) => s.army[b] * slots[b] - s.army[a] * slots[a])
  // With two thin local files, keep one approach and fill the other team
  // from the main army. Never override an explicit selection.
  const weight = (k: number) => s.army[k] * slots[k]
  if (m === 'raid' && local.length === 2 && local.every((k) => weight(k) < 4) && weight(depth[0]) >= 4) {
    local.sort((a, b) => weight(b) - weight(a)).pop()
  }
  const picks = [...new Set([...(w.picks ?? []), ...local, ...depth])]
    .filter((k) => live.includes(k))
    .slice(0, 2)
  const counts = s.army.map(() => 0)
  let left = 11 - Number(escort >= 0)
  if (m === 'raid') {
    for (let r = 0; r < 11; r++)
      for (const k of picks) {
        if (left >= slots[k] && counts[k] < s.army[k]) {
          counts[k]++
          left -= slots[k]
        }
      }
  } else for (const k of picks) counts[k] = s.army[k]
  const used = 1 + cost(counts) + Number(escort >= 0)
  const speed = routes(i).map(([, , role, helper]) => {
    const weight = counts[role] * slots[role]
    return escort === helper || weight >= 4 ? 3 : weight >= 2 ? 2 : 1
  })
  return { picks, counts, speed, used, escort }
}
export type Mission = { counts: number[]; speed: number[]; progress: number[]; picks: number[] }
export function work(f: Battle, order: number) {
  const mission = f.mission
  if (!mission) return { remaining: 0, lane: -1, gain: 0, drain: 0 }
  const { progress, speed } = mission
  const both = f.mode === 'siege'
  const lane = routes(f.at).findIndex((r) => r[0] === order)
  const pending = progress.filter((x) => x < 3).length
  if (!pending || (!both && pending < 2)) return { remaining: 0, lane: -1, gain: 0, drain: 0 }
  const gain = lane < 0 ? 0 : Math.min(3 - progress[lane], speed[lane])
  const done = gain > 0 && progress[lane] + gain === 3
  const remaining = (both ? pending : 1) - Number(done)
  const drain = remaining
    ? f.mode === 'raid'
      ? f.at === 0
        ? 9
        : (f.at === 7 ? 11 : 14) + 2 * f.stage
      : f.mode === 'siege'
        ? 8
        : 10
    : 0
  return { remaining, lane, gain, drain }
}
