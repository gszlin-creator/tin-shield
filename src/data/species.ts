export type SpeciesId = 'goblin' | 'human' | 'burrowkin' | 'corvi' | 'mirefolk' | 'stonebound' | 'elf' | 'dwarf' | 'drake'

export interface SpeciesDef {
  id: SpeciesId
  name: string
  plural: string
  /** One line a new player can read. */
  about: string
  /** Weight when a recruit is rolled. */
  weight: number
}

export const SPECIES: Record<SpeciesId, SpeciesDef> = {
  elf: { id:'elf', name:'Elf', plural:'Elves', weight:12, about:'Reed archers who hear the change in pitch before a ferry rope snaps.' },
  dwarf: { id:'dwarf', name:'Dwarf', plural:'Dwarves', weight:12, about:'Bell founders from the basalt hills. Every apprentice learns to hear cracks.' },
  drake: { id:'drake', name:'Drake', plural:'Drakes', weight:8, about:'Warm-blooded kiln keepers. A sneeze once cost them the west granary.' },
  goblin: {
    id: 'goblin',
    name: 'Goblin',
    plural: 'Goblins',
    about: 'The town’s underdogs. Scrappy in tight tunnels, and loyal once the street is kind.',
    weight: 20,
  },
  human: {
    id: 'human',
    name: 'Human',
    plural: 'Humans',
    about: 'Traders and settlers. The most common faces on the street.',
    weight: 30,
  },
  burrowkin: {
    id: 'burrowkin',
    name: 'Burrowkin',
    plural: 'Burrowkin',
    about: 'Badger-like miners. Blunt, fond of meals, and slow to leave anyone behind.',
    weight: 16,
  },
  corvi: {
    id: 'corvi',
    name: 'Corvi',
    plural: 'Corvi',
    about: 'Crow-feathered scouts. Terrible gossips, and they notice anything that shines.',
    weight: 14,
  },
  mirefolk: {
    id: 'mirefolk',
    name: 'Mirefolk',
    plural: 'Mirefolk',
    about: 'Frog-like folk from the marshes. Calm, odd, and easy around potions.',
    weight: 12,
  },
  stonebound: {
    id: 'stonebound',
    name: 'Stonebound',
    plural: 'Stonebound',
    about: 'Living stone, centuries slow. Some of them remember the city under Kesh.',
    weight: 8,
  },
}

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[]
