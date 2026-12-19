import type { Tribe } from './tribe'

// Stable IDs 0–5 are the discoveries in the original Kesh saves.
export const branches = [
  {
    name: 'Industry',
    icon: 'hammer',
    path: [0, 6, 7, 11],
    intro: 'Pip has a list of things the guild throws away. It begins with the list.',
  },
  {
    name: 'Military',
    icon: 'crest',
    path: [1, 3, 8, 4, 13],
    intro: 'Fen’s first lesson is getting home with everyone who came out.',
  },
  {
    name: 'Kin lab',
    icon: 'oil',
    path: [2, 9, 10, 12],
    intro:
      'The Kin Hall has agreed to experiments. The volunteers insist on knowing which end of the spoon they get.',
  },
]
type Discovery = {
  name: string
  effect: string
  floor: number
  gold: number
  sigils: number
  room?: number
  kin?: number
}
export const discoveries: Discovery[] = [
  { name: 'Deep baskets', effect: 'Double Copper, Oak and fish yields.', floor: 2, gold: 50, sigils: 0 },
  { name: 'Shield drills', effect: '+4 guard for the warband.', floor: 4, gold: 100, sigils: 3 },
  {
    name: 'Signal fires',
    effect: 'Double arrivals on every patrol victory.',
    floor: 5,
    gold: 150,
    sigils: 6,
  },
  { name: 'Long march', effect: '+25% warband power.', floor: 8, gold: 200, sigils: 9 },
  {
    name: 'War songs',
    effect: 'Balanced heals 50% of maximum HP instead of 30%.',
    floor: 12,
    gold: 250,
    sigils: 12,
  },
  {
    name: 'Crown of Kesh',
    effect: 'Gain 25% more base patrol gold and lead as Goblin King.',
    floor: 20,
    gold: 1200,
    sigils: 15,
  },
  {
    name: 'Twin bellows',
    effect: 'Staffed Foundry can smelt one extra Steel per beat. Uses normal inputs.',
    floor: 6,
    gold: 110,
    sigils: 2,
    room: 1,
  },
  {
    name: 'Travel stew',
    effect: 'Each Stew heals 12 extra HP after a win.',
    floor: 6,
    gold: 90,
    sigils: 2,
    room: 2,
  },
  {
    name: 'Stretcher drill',
    effect: 'Treat two extra wounded per Infirmary visit.',
    floor: 7,
    gold: 125,
    sigils: 4,
    room: 6,
  },
  {
    name: 'Fen’s long reach',
    effect: '+1 power per marching hobgoblin.',
    floor: 7,
    gold: 140,
    sigils: 4,
    kin: 0,
  },
  {
    name: 'Winter coat',
    effect: '+4 maximum HP per marching bugbear.',
    floor: 8,
    gold: 140,
    sigils: 4,
    kin: 1,
  },
  {
    name: 'Salvage crews',
    effect: '+1 salvage on every win, including contracts.',
    floor: 11,
    gold: 400,
    sigils: 10,
    room: 4,
  },
  {
    name: 'Pollen trials',
    effect: 'Tonic stops 65% of incoming heavy damage instead of 50%.',
    floor: 15,
    gold: 550,
    sigils: 14,
    room: 3,
  },
  {
    name: 'Candle Choir',
    effect:
      'Fen charts the first three blows of each boss. Compare battle lines and shrine pairs at the Command tent.',
    floor: 8,
    gold: 120,
    sigils: 3,
    room: 7,
  },
]
export const branchOf = (k: number) => branches.findIndex((b) => b.path.includes(k))
export function requirement(s: Tribe, k: number) {
  const d = discoveries[k]
  if (s.studies[k]) return 'Learned'
  const path = branches[branchOf(k)]?.path
  if (path && k !== path[0]) {
    if (!s.studies[path[0]]) return 'Learn ' + discoveries[path[0]].name
    if (k === path[3] && !s.studies[path[1]] && !s.studies[path[2]]) return 'Learn either route above'
  }
  if (s.front < d.floor) return 'Clear floor ' + d.floor
  if (k === 5 && s.pop < 500) return 'Reach 500 goblins'
  if (d.room && !s.rooms[d.room]) return 'room'
  if (d.kin !== undefined && !s.kin[d.kin]) return 'kin'
  if (s.gold < d.gold || s.stock[6] < d.sigils) return 'cost'
  return ''
}
export function study(s: Tribe, k: number) {
  if (!Number.isInteger(k) || !discoveries[k] || requirement(s, k)) return false
  const d = discoveries[k]
  s.gold -= d.gold
  s.stock[6] -= d.sigils
  s.studies[k] = 1
  return true
}
