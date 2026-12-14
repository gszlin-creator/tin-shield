export type ArchetypeId =
  | 'bold'
  | 'cautious'
  | 'greedy'
  | 'loyal'
  | 'glory'
  | 'hothead'
  | 'tinkerer'
  | 'sunny'

export interface ArchetypeDef {
  id: ArchetypeId
  name: string
  /** How they behave underground, in plain words. */
  dungeon: string
  /** What they tend to ask for. */
  request: string
  /** Higher means they stay when a floor turns ugly. 0 to 1. */
  retreat: number
  loot: number
  injury: number
  /** Below 1 is slower. */
  speed: number
  /** Used to pick who walks in front. */
  risk: number
  protect: number
  morale: number
}

export const ARCHETYPES: Record<ArchetypeId, ArchetypeDef> = {
  bold: {
    id: 'bold',
    name: 'Bold',
    dungeon: 'Pushes deeper and comes home bruised more often.',
    request: 'Calls for extraction late.',
    retreat: 0.9,
    loot: 1,
    injury: 1.3,
    speed: 1.05,
    risk: 0.8,
    protect: 0,
    morale: 0,
  },
  cautious: {
    id: 'cautious',
    name: 'Cautious',
    dungeon: 'Turns back early. Rarely the one who is hurt.',
    request: 'Asks for supplies before the lamp fails.',
    retreat: 0.42,
    loot: 0.92,
    injury: 0.55,
    speed: 0.94,
    risk: 0.15,
    protect: 0.05,
    morale: 0,
  },
  greedy: {
    id: 'greedy',
    name: 'Greedy',
    dungeon: 'Finds extra loot and extra traps.',
    request: 'Will mention a chest before a wound.',
    retreat: 0.72,
    loot: 1.05,
    injury: 1.12,
    speed: 1,
    risk: 0.45,
    protect: 0,
    morale: -2,
  },
  loyal: {
    id: 'loyal',
    name: 'Loyal',
    dungeon: 'Shields the rest of the party.',
    request: 'Will not leave while someone is still down the stair.',
    retreat: 0.7,
    loot: 0.96,
    injury: 0.8,
    speed: 1,
    risk: 0.4,
    protect: 0.35,
    morale: 2,
  },
  glory: {
    id: 'glory',
    name: 'Glory-hound',
    dungeon: 'Hurries toward the boss and skips side rooms.',
    request: 'Asks for support before a named fight.',
    retreat: 0.78,
    loot: 0.88,
    injury: 1.12,
    speed: 1.08,
    risk: 0.7,
    protect: 0,
    morale: 0,
  },
  hothead: {
    id: 'hothead',
    name: 'Hothead',
    dungeon: 'Hits hard, starts arguments, takes the ugly risks.',
    request: 'Rarely asks until things are already loud.',
    retreat: 0.86,
    loot: 1,
    injury: 1.35,
    speed: 1.1,
    risk: 0.9,
    protect: -0.05,
    morale: -4,
  },
  tinkerer: {
    id: 'tinkerer',
    name: 'Tinkerer',
    dungeon: 'Disarms traps and moves slowly.',
    request: 'Asks for odd bits: hinges, oil, wire.',
    retreat: 0.58,
    loot: 1.06,
    injury: 0.7,
    speed: 0.84,
    risk: 0.3,
    protect: 0,
    morale: 0,
  },
  sunny: {
    id: 'sunny',
    name: 'Sunny',
    dungeon: 'Keeps the party’s spirits up on wet stairs.',
    request: 'Asks for meals more than for blades.',
    retreat: 0.6,
    loot: 1,
    injury: 0.88,
    speed: 1,
    risk: 0.35,
    protect: 0.1,
    morale: 8,
  },
}

export const ARCHETYPE_IDS = Object.keys(ARCHETYPES) as ArchetypeId[]
