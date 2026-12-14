import type { ItemId } from './items'

export interface LootDrop {
  id: ItemId
  qty: number
  /** 0 to 1 chance, before greedy and rat-wise modifiers. */
  p: number
}

export interface FloorDef {
  n: number
  name: string
  threat: number
  gold: [number, number]
  boss?: boolean
  drops: LootDrop[]
  /** Shown on the gate board. */
  note: string
}

export type DungeonId = 'cellars' | 'chapel' | 'gardens'

export interface DungeonDef {
  id: DungeonId
  name: string
  blurb: string
  /** Floor n is a global depth: the Cellars are 1 to 8, the Chapel 9 to 14 and the Gardens 15 to 20. */
  floors: FloorDef[]
}

const CELLARS: DungeonDef = {
  id: 'cellars',
  name: 'The Drowned Cellars',
  blurb:
    'Flooded tunnels under the old warehouses. Giant rats, slimes, and smugglers’ traps. Something down there still wears a crown.',
  floors: [
    {
      n: 1,
      name: 'The Wet Stairs',
      threat: 13,
      gold: [2, 4],
      note: 'Rats, and steps that lie about being solid.',
      drops: [
        { id: 'leather', qty: 1, p: 0.45 },
        { id: 'ore', qty: 2, p: 0.375 },
        { id: 'mushroom', qty: 1, p: 0.225 },
      ],
    },
    {
      n: 2,
      name: 'Slime Vaults',
      threat: 20,
      gold: [2, 5],
      note: 'Old casks that are no longer casks.',
      drops: [
        { id: 'slime', qty: 1, p: 0.425 },
        { id: 'ore', qty: 1, p: 0.3 },
        { id: 'leather', qty: 1, p: 0.2 },
      ],
    },
    {
      n: 3,
      name: 'Smuggler Traps',
      threat: 26,
      gold: [3, 5],
      note: 'Wires at ankle height, and a hinge for every door.',
      drops: [
        { id: 'hinge', qty: 1, p: 0.3 },
        { id: 'ore', qty: 2, p: 0.25 },
        { id: 'slime', qty: 1, p: 0.175 },
      ],
    },
    {
      n: 4,
      name: 'The Drowned Stacks',
      threat: 37,
      gold: [4, 7],
      note: 'Crates from a city that is not on the map.',
      drops: [
        { id: 'hinge', qty: 1, p: 0.325 },
        { id: 'leather', qty: 2, p: 0.25 },
        { id: 'oil', qty: 1, p: 0.2 },
      ],
    },
    {
      n: 5,
      name: 'The Cellar King',
      threat: 105,
      gold: [8, 14],
      boss: true,
      note: 'A bloated rat-thing in a rusted crown.',
      drops: [
        { id: 'crown', qty: 1, p: 1 },
        { id: 'ore', qty: 3, p: 0.425 },
        { id: 'hinge', qty: 1, p: 0.25 },
      ],
    },
    {
      n: 6,
      name: 'The Understreet',
      threat: 180,
      gold: [6, 10],
      note: 'A road the crown remembers, under the king’s stair.',
      drops: [
        { id: 'ore', qty: 2, p: 0.35 },
        { id: 'hinge', qty: 1, p: 0.225 },
        { id: 'oil', qty: 1, p: 0.2 },
        { id: 'gloom', qty: 1, p: 0.275 },
      ],
    },
    {
      n: 7,
      name: 'The Broken Vault',
      threat: 255,
      gold: [8, 12],
      note: 'Doors that open onto streets Kesh built over.',
      drops: [
        { id: 'ore', qty: 2, p: 0.325 },
        { id: 'slime', qty: 1, p: 0.2 },
        { id: 'hinge', qty: 1, p: 0.25 },
        { id: 'gloom', qty: 1, p: 0.325 },
        { id: 'pearl', qty: 1, p: 0.05 },
      ],
    },
    {
      n: 8,
      name: 'The Old Gate',
      threat: 380,
      gold: [12, 18],
      note: 'The last arch before the city that fell.',
      drops: [
        { id: 'ore', qty: 3, p: 0.35 },
        { id: 'hinge', qty: 2, p: 0.225 },
        { id: 'gloom', qty: 2, p: 0.3 },
        { id: 'pearl', qty: 1, p: 0.075 },
      ],
    },
  ],
}

/**
 * Zone two, opened by the Cellar King's crown. A flooded chapel under the
 * old quarter: knee-deep water, stained glass, candles that never go out.
 * Monster ids for the dungeon panel: acolyte, candlewisp, bellmimic, pewcrab, abbess.
 */
const CHAPEL: DungeonDef = {
  id: 'chapel',
  name: 'The Sunken Chapel',
  blurb:
    'Below the King’s stair, a chapel the river took. The candles still burn under the water, and something still rings the bell.',
  floors: [
    {
      n: 9,
      name: 'The Flooded Narthex',
      threat: 268,
      gold: [14, 20],
      note: 'Barnacled acolytes, still waiting at the door.',
      drops: [
        { id: 'wax', qty: 1, p: 0.4 },
        { id: 'ore', qty: 2, p: 0.3 },
        { id: 'pearl', qty: 1, p: 0.12 },
      ],
    },
    {
      n: 10,
      name: 'The Pew Rows',
      threat: 294,
      gold: [15, 22],
      note: 'Some of the pews walk sideways.',
      drops: [
        { id: 'glass', qty: 1, p: 0.3 },
        { id: 'gloom', qty: 1, p: 0.3 },
        { id: 'pearl', qty: 1, p: 0.14 },
      ],
    },
    {
      n: 11,
      name: 'The Candle Choir',
      threat: 320,
      gold: [16, 24],
      note: 'Wisps that sing in a key nobody likes.',
      drops: [
        { id: 'wax', qty: 2, p: 0.4 },
        { id: 'glass', qty: 1, p: 0.25 },
        { id: 'pearl', qty: 1, p: 0.16 },
      ],
    },
    {
      n: 12,
      name: 'The Reliquary',
      threat: 353,
      gold: [18, 27],
      note: 'Every box is a gift. Some of them bite.',
      drops: [
        { id: 'glass', qty: 1, p: 0.35 },
        { id: 'gloom', qty: 2, p: 0.3 },
        { id: 'pearl', qty: 1, p: 0.18 },
      ],
    },
    {
      n: 13,
      name: 'The Bell Stair',
      threat: 391,
      gold: [20, 30],
      note: 'A spiral up into the flooded tower. The rope still moves.',
      drops: [
        { id: 'wax', qty: 2, p: 0.35 },
        { id: 'glass', qty: 2, p: 0.25 },
        { id: 'pearl', qty: 1, p: 0.2 },
      ],
    },
    {
      n: 14,
      name: 'The Drowned Abbess',
      threat: 465,
      gold: [30, 45],
      boss: true,
      note: 'She tolls the great bell, and the water answers.',
      drops: [
        { id: 'pearl', qty: 2, p: 0.6 },
        { id: 'glass', qty: 2, p: 0.5 },
        { id: 'gloom', qty: 2, p: 0.4 },
      ],
    },
  ],
}

export const RUE_FLOOR = 20
export const GARDEN_START = 15
const GARDENS: DungeonDef = {
  id:'gardens', name:'Poison Gardens',
  blurb:'The river fell with the last bell. Beneath the cracked roof, the Chapel’s physic garden still guards the city water. Frost settles the first pollen cloud.',
  floors:[
    {n:15,name:'Cracked Glasshouse',threat:390,gold:[21,29],note:'Violet pollen. Bring frost, a tonic or time for the sheltered path.',
      drops:[{id:'mushroom',qty:3,p:.65},{id:'glass',qty:2,p:.45}]},
    {n:16,name:'Dyers’ Beds',threat:470,gold:[22,32],note:'Indigo snails have eaten through the copper pipes.',
      drops:[{id:'ore',qty:3,p:.55},{id:'amber',qty:1,p:.24}]},
    {n:17,name:'Hanging Nursery',threat:541,gold:[24,33],note:'Wicker porters carry the last living seedlings.',
      drops:[{id:'hinge',qty:2,p:.5},{id:'wax',qty:3,p:.42}]},
    {n:18,name:'Warm Cistern',threat:574,gold:[25,36],note:'A ledger beside the lilies records forty years of diverted water. Pollen gathers.',
      drops:[{id:'pearl',qty:2,p:.45},{id:'tonic',qty:1,p:.52}]},
    {n:19,name:'The Shut Orchard',threat:594,gold:[28,39],note:'Behind the masks, the keepers still watch the last clean pool.',
      drops:[{id:'gloom',qty:3,p:.5},{id:'amber',qty:1,p:.42}]},
    {n:20,name:'Mother of Rue',threat:610,gold:[42,58],boss:true,note:'The last cloud hides the wheel. Free the keeper and turn the sluice.',
      drops:[{id:'glass',qty:3,p:.7},{id:'amber',qty:2,p:1}]},
  ],
}

export const DUNGEONS: Record<DungeonId, DungeonDef> = { cellars: CELLARS, chapel: CHAPEL, gardens: GARDENS }
export const DUNGEON_IDS: DungeonId[] = ['cellars', 'chapel', 'gardens']
/** The first zone. Kept for code that only knows the Cellars. */
export const DUNGEON = CELLARS
export const ALL_FLOORS: FloorDef[] = [...CELLARS.floors, ...CHAPEL.floors, ...GARDENS.floors]
/** Global depth of the Cellar King and the Drowned Abbess. */
export const KING_FLOOR = 5
export const ABBESS_FLOOR = 14

export function floorDef(n: number): FloorDef {
  return ALL_FLOORS[Math.min(Math.max(n, 1), ALL_FLOORS.length) - 1]
}

export function dungeonOfFloor(n: number): DungeonId {
  if(n>=GARDEN_START) return 'gardens'
  return n > CELLARS.floors.length ? 'chapel' : 'cellars'
}

export function firstFloor(id: DungeonId): number {
  return DUNGEONS[id].floors[0].n
}

export function lastFloor(id: DungeonId): number {
  const floors = DUNGEONS[id].floors
  return floors[floors.length - 1].n
}
