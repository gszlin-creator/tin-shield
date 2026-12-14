export type BuildingId = 'guild' | 'tavern' | 'alchemist' | 'forge' | 'market' | 'shrine' | 'gate'

export interface BuildingDef {
  id: BuildingId
  name: string
  /** What this place is for, in one or two sentences. */
  blurb: string
  maxLevel: number
  /** Gold to reach this level. Index 0 is unused. Index 1 is the cost of level 1. */
  gold: number[]
  /** Extra materials to reach that level. */
  materials: Partial<Record<string, number>>[]
  locked?: boolean
  lockNote?: string
}

export const STREET_ORDER: BuildingId[] = ['guild', 'tavern', 'alchemist', 'forge', 'market', 'shrine', 'gate']

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  guild: {
    id: 'guild',
    name: 'Guild hall',
    blurb: 'A leaky hall, a lantern, and the book where the street keeps its names.',
    maxLevel: 3,
    gold: [0, 0, 540, 1200],
    materials: [{}, {}, {}, { ore: 3 }],
  },
  tavern: {
    id: 'tavern',
    name: 'Tavern',
    blurb: 'Meals, a few stools, and the only reliable income when the Cellars are quiet.',
    maxLevel: 3,
    gold: [0, 0, 432, 960],
    materials: [{}, {}, {}, { mushroom: 2 }],
  },
  alchemist: {
    id: 'alchemist',
    name: 'Alchemist',
    blurb: 'A plot for a brewer from the marshes. The ground is still sour.',
    maxLevel: 3,
    gold: [0, 90, 1680, 2400],
    materials: [{}, { slime: 6 }, {}, {}],
    locked: true,
    lockNote: 'A brewer comes once the rusted crown is in the hall and the market has been raised.',
  },
  forge: {
    id: 'forge',
    name: 'Forge',
    blurb: 'Turns cellar ore and salvaged leather into blades and coats.',
    maxLevel: 3,
    gold: [0, 32, 1008, 1680],
    materials: [{}, { ore: 2 }, { ore: 4 }, { ore: 4, hinge: 2 }],
  },
  market: {
    id: 'market',
    name: 'Market',
    blurb: 'Sells what the Cellars cough up. Prices can be nudged, never must be.',
    maxLevel: 3,
    gold: [0, 0, 576, 1320],
    materials: [{}, {}, {}, {}],
  },
  shrine: {
    id: 'shrine',
    name: 'Old shrine',
    blurb: 'A locked plot where the stone still hums if you put a hand on it.',
    maxLevel: 2,
    gold: [0, 80, 1680],
    materials: [{}, { hinge: 3 }, {}],
    locked: true,
    lockNote: 'The stone answers when three living heroes are in the book and one of them has reached level 4.',
  },
  gate: {
    id: 'gate',
    name: 'Cellar gate',
    blurb: 'The watch keeps two gates. Upgrades improve both posts. The west road leads into the plains.',
    maxLevel: 3,
    gold: [0, 0, 380, 1050],
    materials: [{}, {}, { hinge: 3 }, { hinge: 6, amber: 4 }],
  },
}

export interface SynergyDef {
  a: BuildingId
  b: BuildingId
  name: string
  detail: string
}

export const SYNERGIES: SynergyDef[] = [
  { a: 'guild', b: 'tavern', name: 'Shared hearth', detail: 'Heroes rest a little faster between these two doors.' },
  { a: 'forge', b: 'market', name: 'Trade heat', detail: 'The market pays a little more while the forge is lit.' },
]

export function plotNeighbours(id: BuildingId): BuildingId[] {
  const i = STREET_ORDER.indexOf(id)
  return [STREET_ORDER[i - 1], STREET_ORDER[i + 1]].filter((x): x is BuildingId => Boolean(x))
}
