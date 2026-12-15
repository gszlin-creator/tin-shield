import { ALL_FLOORS, DUNGEONS, dungeonOfFloor, KING_FLOOR, ABBESS_FLOOR } from '../data/dungeon'
import { MONSTERS, type MonsterId } from '../data/monsters'

// Guild Street atlas order. Cells 13–15 are effects, not opponents.
const cells: Record<MonsterId, number> = {
  rat: 0,
  slime: 1,
  smuggler: 2,
  mimic: 3,
  eel: 4,
  king: 5,
  wisp: 6,
  warden: 7,
  acolyte: 8,
  candlewisp: 9,
  bellmimic: 10,
  pewcrab: 11,
  abbess: 12,
  bellmoth: 16,
  snail: 17,
  porter: 18,
  lily: 19,
  gardener: 20,
  rue: 21,
}
export function opponent(id: MonsterId) {
  return { enemy: MONSTERS[id].name.replace(/^The /, ''), art: cells[id] }
}

// One representative from the original floor waves per solo encounter.
// Each row is creature, backdrop, HP, reward, victories to clear and signature.
const patrols: [MonsterId, string, number, number, number, string][] = [
  ['rat', 'wet', 22, 5, 5, ''],
  ['slime', 'wet', 32, 7, 4, ''],
  ['smuggler', 'wet', 38, 9, 4, ''],
  ['mimic', 'wet', 42, 11, 5, 'Snap shut'],
  ['king', 'wet', 122, 45, 1, 'Royal crush'],
  ['eel', 'sluice', 66, 23, 8, 'Live wire'],
  ['wisp', 'sluice', 90, 29, 11, 'Cold flare'],
  ['warden', 'sluice', 260, 85, 1, 'Gate slam'],
  ['acolyte', 'vault', 106, 42, 11, 'Undertow'],
  ['pewcrab', 'vault', 120, 50, 14, 'Pincer lock'],
  ['candlewisp', 'vault', 370, 155, 1, 'Last light'],
  ['pewcrab', 'vault', 144, 69, 14, 'Shell burst'],
  ['bellmimic', 'vault', 156, 80, 17, 'False toll'],
  ['abbess', 'way', 480, 224, 1, 'Death knell'],
  ['bellmoth', 'green', 184, 100, 17, 'Cinder dust'],
  ['snail', 'green', 205, 113, 20, 'Acid trail'],
  ['porter', 'green', 580, 300, 1, 'Kiln burst'],
  ['lily', 'bloom', 233, 142, 20, 'Briar lash'],
  ['gardener', 'root', 260, 160, 23, 'Thorn rake'],
  ['rue', 'root', 750, 480, 1, 'Final bloom'],
]
export const milestones = [0, KING_FLOOR, 8, 11, ABBESS_FLOOR, 17, ALL_FLOORS.length]
export const regions = [
  'Drowned Cellars',
  'Understreet',
  'Sunken Chapel',
  'Bell Tower',
  'Poison Gardens',
  'The Orchard',
]
export const routes = ALL_FLOORS.map(({ n, name, note }, index) => {
  const [id, room, hp, reward, goal, signature] = patrols[index]
  const region = milestones.findIndex((end) => end >= n) - 1
  return {
    name,
    note,
    room,
    hp,
    reward,
    goal,
    region,
    ...opponent(id),
    signature,
    dungeon: DUNGEONS[dungeonOfFloor(n)].name,
    boss: n === milestones[region + 1],
    // Preserve the original combat curve after expanding the first chapter.
    difficulty: [0, 1, 1, 1][index] ?? index - 2,
    element: ['Strike', 'Crush', 'Tide', 'Silence', 'Scorch', 'Venom'][region],
  }
})
