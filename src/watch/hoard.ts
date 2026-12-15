import { routes } from './campaign'
import type { Idle } from './idle'

export const branches = [
  { name: 'Kin', ids: [5, 6, 7] },
  { name: 'Hobs', ids: [1, 8, 9] },
  { name: 'Wild', ids: [2, 10] },
  { name: 'Crown', ids: [3, 4] },
]
export const clans = ['Guild', ...branches.map((b) => b.name)]
export const clanOf = (i: Idle) => 1 + branches.findIndex((b) => b.ids.includes(i.body))
export const sockets = ['Claw', 'Shell', 'Spark']
type Stat = 'power' | 'armour' | 'HP' | 'skill damage' | 'gold per win' | 'HP per win' | 'base XP'
type Treasure = [string, number, number, Stat, number, Stat, number, number]
// One keepsake per patrol, in campaign order. Last column is extra wins
// beyond the clear. A targeted hunt holds the patrol until the find.
const catalogue: Treasure[] = [
  ['Bilge fang', 0, 0, 'power', 1, 'power', 1, 0],
  ['Bottled wobble', 1, 1, 'armour', 1, 'HP', 8, 0],
  ['Smuggler’s plume', 1, 0, 'HP', 6, 'power', 2, 2],
  ['Snagglelock', 2, 1, 'armour', 1, 'armour', 2, 0],
  ['Crooked crown', 4, 2, 'power', 1, 'gold per win', 4, 0],
  ['Storm coil', 0, 2, 'HP', 6, 'skill damage', 5, 0],
  ['Ghost wick', 1, 2, 'base XP', 2, 'HP per win', 3, 4],
  ['Sluice key', 0, 1, 'armour', 1, 'armour', 2, 0],
  ['Stolen hymns', 4, 1, 'skill damage', 2, 'HP', 12, 3],
  ['Pew pincer', 2, 0, 'power', 1, 'power', 3, 0],
  ['Everwick', 3, 2, 'HP', 6, 'HP per win', 5, 0],
  ['Bent cuirass', 2, 1, 'HP', 8, 'HP', 14, 5],
  ['Cracked bell', 2, 2, 'skill damage', 2, 'skill damage', 7, 4],
  ['Abbess beads', 4, 0, 'armour', 1, 'skill damage', 8, 0],
  ['Sunwing', 0, 0, 'gold per win', 2, 'base XP', 5, 6],
  ['Moss spiral', 3, 1, 'armour', 1, 'armour', 3, 0],
  ['Porter’s stomp', 1, 0, 'power', 1, 'skill damage', 8, 0],
  ['Dusk lily', 3, 2, 'HP per win', 1, 'skill damage', 9, 6],
  ['Orchard copper', 4, 2, 'base XP', 3, 'HP per win', 5, 8],
  ['Heart of Rue', 3, 0, 'power', 1, 'power', 4, 0],
]
export const treasures = catalogue.map(([name, clan, slot, stat, value, perk, bonus, extra], id) => ({
  id,
  name,
  clan,
  slot,
  stat,
  value,
  perk,
  bonus,
  need: routes[id].goal + extra,
}))
export const found = (i: Idle, id: number) => !!treasures[id] && i.progress[id] >= treasures[id].need
export function display(i: Idle, id: number) {
  if (!found(i, id)) return
  const { slot } = treasures[id]
  i.shrine[slot] = i.shrine[slot] === id ? -1 : id
}
export function matching(i: Idle, clan = clanOf(i)) {
  return i.shrine.filter((id, k) => found(i, id) && treasures[id].slot === k && treasures[id].clan === clan)
    .length
}
export function boon(i: Idle, stat: Stat) {
  let value = 0
  for (const item of treasures) {
    if (!found(i, item.id)) continue
    if (item.stat === stat) value += item.value
    if (item.perk === stat && i.shrine[item.slot] === item.id && item.clan === clanOf(i)) value += item.bonus
  }
  return value
}
