export type ClassId = 'scout' | 'striker' | 'warden' | 'mage'

export interface ClassDef {
  id: ClassId
  name: string
  strike: number
  guard: number
  heart: number
  grit: number
  abilities: [string, string, string]
  about: string
}

export const CLASSES: Record<ClassId, ClassDef> = {
  mage: {
    id: 'mage', name: 'Mage', strike: 10, guard: 3, heart: 17, grit: 11,
    abilities: ['Kindle', 'Starfall', 'Afterglow'],
    about: 'Reads the sparks left in the air after a spell.',
  },
  scout: {
    id: 'scout',
    name: 'Ranger',
    strike: 7,
    guard: 5,
    heart: 20,
    grit: 12,
    abilities: ['Evade', 'Pinning shot', 'Keen eye'],
    about: 'First through a door, and often the one who comes back to tell of it.',
  },
  striker: {
    id: 'striker',
    name: 'Rogue',
    strike: 9,
    guard: 4,
    heart: 18,
    grit: 10,
    abilities: ['Strike', 'Cleave', 'Push'],
    about: 'Makes a short fight shorter, and a long fight expensive.',
  },
  warden: {
    id: 'warden',
    name: 'Warrior',
    strike: 6,
    guard: 8,
    heart: 24,
    grit: 11,
    abilities: ['Guard', 'Anchor', 'Rally'],
    about: 'Stands in the wet and lets the others work.',
  },
}

export const CLASS_IDS = Object.keys(CLASSES) as ClassId[]

export const GUILD_TITLES = ['', 'Caretaker', 'Keeper', 'Street Warden', 'Guildmaster']
