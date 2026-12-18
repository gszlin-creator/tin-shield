import { free, slots } from './roster'
import type { Tribe } from './tribe'
import { routes } from './campaign'

export const standards = [
  {
    name: 'Supper pennant',
    gate: 2,
    perk: '+12 maximum HP',
    story: 'Pip tied the last spoon to a stick. Even in a rout everyone knows where to find supper.',
  },
  {
    name: 'Kettle guard',
    gate: 8,
    perk: 'Also recover 5% of maximum HP after a win',
    story: 'The pot kept the rain off Fen. The stew developed a taste for the open road.',
  },
  {
    name: 'Standard of Kesh',
    gate: 14,
    perk: 'Also add 10% power on heavy turns',
    story: 'The city gave us the right to bear a crown. We put it where the pigeons could see it.',
  },
]
type Project = 'craft' | 'build' | 'kin' | 'standard'
export const zones = ['Drowned Cellars', 'Sunken Chapel', 'Poison Gardens']
export const starts = [0, 8, 14]
export const ends = [7, 13, 19]
export const rare = ['Tide shell', 'Votive bell', 'Night orchid']
export const crafts = ['Kettle claw', 'Carapace', 'Witchlight']
export const creeds = ['Merchants', 'Sentinels', 'Seekers']
export const landmarks = ['Moon market', 'Watchtower', 'Star house']
export const host = [5, 8, 7]
export const focus = ['+30% gold from wins', '−15% damage taken', 'Double rare drop chance']
export const lasting = ['+2 salvage per win', '+10% power', 'Rare guaranteed by win 20']
export const origins = [
  'Pip sold the first stall to a man who sold stalls. By noon we had a street.',
  'Fen can see both roads from here. The third is new. We shall have to turn the tower.',
  'The astronomers found a new moon. It was a fingerprint. They have named it after Pip.',
]
export const kin = [
  {
    role: 4,
    gate: 5,
    room: 5,
    task: 'Sign Fen’s pact',
    story:
      'Fen brought the Cellar King’s old guard. They want back pay and a door they can walk through upright.',
    result: 'The hobgoblins raised the lintel. Then, out of habit, they ducked.',
  },
  {
    role: 5,
    gate: 8,
    room: 2,
    task: 'Lay a second supper',
    story:
      'Beyond the Old Gate we found enormous tracks. We followed them back to the pantry. Leave a bowl for the bugbears.',
    result: 'The bugbears accepted our invitation. They had already eaten it.',
  },
  {
    role: 7,
    gate: 14,
    room: 7,
    task: 'Translate Saff’s writ',
    story:
      'Saff brought a waterlogged charter from the Abbess. The dry half explains who may appoint a lord.',
    result: 'A goblin lord gets a chair and responsibility for all the other chairs.',
  },
  {
    role: 6,
    gate: 17,
    room: 3,
    task: 'Evolve a hobgoblin',
    story: 'A volunteer wants to test a Garden tonic. The gardener suggests we take the roof off first.',
    result: 'Our first Fomirelin is very pleased. The roof has lodged an objection.',
  },
]
export function foundation(now: number) {
  return {
    seed: (now ^ (now / 4294967296)) >>> 0 || 321761,
    salvage: 0,
    finds: [0, 0, 0],
    misses: [0, 0, 0],
    crafted: [0, 0, 0],
    works: [0, 0, 0],
    charter: -1,
    kin: [0, 0, 0, 0],
    captain: 0,
    lastFind: '',
    farm: -1,
  }
}
export const region = (zone: number) => (zone < 8 ? 0 : zone < 14 ? 1 : 2)
export const limit = (s: Tribe) => (s.works[2] ? 20 : 40)
export function odds(s: Tribe, zone: number) {
  return (
    (routes[zone].boss ? 12 : zone === starts[region(zone)] ? 3 : 5) * (s.charter === 2 ? 2 : 1) +
    (s.shrine[2] === 22 ? 2 * s.crafted[2] : 0)
  )
}
// Keep rolls in the save so forecasts can simulate wins without consuming them.
export function scavenge(s: Tribe, n: number) {
  const k = region(n)
  const roll = () => {
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
    return s.seed / 4294967296
  }
  const scrap =
    1 +
    Number(s.heroes.gifts[3]) +
    Math.floor(roll() * 3) +
    (routes[n].boss ? 4 : 0) +
    2 * s.works[0] +
    s.studies[11]
  s.salvage += scrap
  const found = roll() * 100 < odds(s, n) || s.misses[k] + 1 >= limit(s)
  if (found) {
    s.finds[k]++
    s.misses[k] = 0
  } else s.misses[k]++
  s.lastFind = routes[n].enemy + ' · +' + scrap + ' salvage' + (found ? ' · ' + rare[k] : '')
  return found
}
export type Bill = { gold: number; stock: number[]; salvage: number; rare: number[]; lock: string }
export function price(s: Tribe, kind: Project, k: number): Bill {
  const bill = { gold: 0, stock: [0, 0, 0, 0, 0, 0, 0], salvage: 0, rare: [0, 0, 0], lock: '' }
  if (kind === 'standard') {
    bill.gold = [35, 320, 1250][k]
    bill.salvage = [8, 40, 100][k]
    bill.stock[1] = [8, 45, 120][k]
    bill.stock[3] = [0, 4, 12][k]
    bill.stock[6] = [0, 0, 10][k]
    if (k !== s.captain) bill.lock = 'Raise the previous standard'
    else if (s.front < standards[k].gate) bill.lock = 'Clear floor ' + standards[k].gate
  } else if (kind === 'build') {
    const site = host[k]
    bill.gold = [750, 1500, 2400][k]
    bill.stock = [
      [80, 150, 500, 0, 50, 0, 0],
      [240, 260, 800, 15, 0, 0, 0],
      [180, 300, 1000, 0, 0, 35, 25],
    ][k]
    bill.salvage = 60 + 40 * k
    bill.rare[k] = 1
    if (s.works[k]) bill.lock = 'Built'
    else if (s.upgrades[site] < 2) bill.lock = 'Requires stage III'
  } else if (kind === 'craft') {
    const rank = s.crafted[k] + 1
    bill.gold = [40, 180, 420][k] * rank
    bill.stock[3] = [2, 5, 9][k] * rank
    bill.stock[2] = [10, 40, 80][k] * rank
    bill.salvage = rank * 25
    bill.rare[k] = rank
    if (rank > 3) bill.lock = 'Masterwork'
    else if (!s.rooms[1]) bill.lock = 'Build the Foundry'
  } else {
    const path = kin[k]
    bill.gold = [10, 80, 200, 450][k]
    bill.stock[2] = [8, 60, 100, 180][k]
    if (k === 1) bill.stock[4] = 4
    if (k === 2) bill.stock[6] = 5
    if (k === 3) bill.stock[5] = 10
    if (s.kin[k]) bill.lock = 'Joined'
    else if (s.front < path.gate) bill.lock = 'Clear floor ' + path.gate
    else if (!s.rooms[path.room]) bill.lock = 'Room needed'
    else if (k === 2 && !s.rooms[4]) bill.lock = 'Build the Scriptorium'
    else if (k === 1 && !s.rooms[5]) bill.lock = 'Build the Drill yard'
    else if (k === 3 && !s.army[4]) bill.lock = 'Assign a hobgoblin'
    else if (k === 3 && free(s) < slots[6] - slots[4])
      bill.lock = 'Free one more goblin to help the Fomirelin'
  }
  return bill
}
export const ready = (s: Tribe, b: Bill) =>
  !b.lock &&
  s.gold >= b.gold &&
  s.salvage >= b.salvage &&
  b.stock.every((n, i) => s.stock[i] >= n) &&
  b.rare.every((n, i) => s.finds[i] >= n)
export function purchase(s: Tribe, kind: Project, k: number) {
  if (!Number.isInteger(k) || k < 0 || k >= (kind === 'kin' ? 4 : 3)) return false
  const b = price(s, kind, k)
  if (!ready(s, b)) return false
  s.gold -= b.gold
  s.salvage -= b.salvage
  b.stock.forEach((n, i) => (s.stock[i] -= n))
  b.rare.forEach((n, i) => (s.finds[i] -= n))
  if (kind === 'standard') s.captain++
  if (kind === 'build') s.works[k] = 1
  if (kind === 'craft') s.crafted[k]++
  if (kind === 'kin') {
    s.kin[k] = 1
    if (k === 3) {
      s.army[4]--
      s.army[6]++
    }
  }
  return true
}

export const known = (s: Tribe, k: number) => !!(s.finds[k] || s.crafted[k] || s.works[k])
export const chance = (s: Tribe, n: number) => (s.misses[region(n)] + 1 >= limit(s) ? 100 : odds(s, n))
export const clues = [
  'Something pearly rattles in the wash.',
  'A small chime answers the chapel bell.',
  'One flower in the garden opens after dark.',
]
