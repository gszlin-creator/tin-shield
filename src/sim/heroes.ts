import { CLASSES, CLASS_IDS, type ClassId } from '../data/classes'
import { INTRO } from '../data/lines'
import { ARCHETYPE_IDS, ARCHETYPES, type ArchetypeId } from '../data/personalities'
import { SPECIES, SPECIES_IDS, type SpeciesId } from '../data/species'
import { burrowName, corviName, goblinName, humanName, mireName, stoneName } from './names'
import { intBetween, nextRand, pick } from './rng'
import { textPick } from './textrng'
import { emptyRecord, type GameState, type Hero } from './types'

export function nextId(state: GameState, prefix: string): string {
  state.seq += 1
  return `${prefix}${state.seq}`
}

function weightedSpecies(state: GameState): SpeciesId {
  const total = SPECIES_IDS.reduce((sum, id) => sum + SPECIES[id].weight, 0)
  let roll = nextRand(state) * total
  for (const id of SPECIES_IDS) {
    roll -= SPECIES[id].weight
    if (roll <= 0) return id
  }
  return 'human'
}

export function rollName(state: GameState, species: SpeciesId): { name: string; shortName: string } {
  if (species === 'goblin') {
    const name = goblinName(state)
    return { name, shortName: name }
  }
  if (species === 'human') return humanName(state)
  if (species === 'burrowkin') return burrowName(state)
  if (species === 'corvi') {
    const name = corviName(state)
    return { name, shortName: name }
  }
  if (species === 'mirefolk') {
    const name = mireName(state)
    return { name, shortName: name }
  }
  if (species !== 'stonebound') {
    const shortName = pick(state, {
      elf: ['Ael','Sil','Oriel','Ryn','Elow','Fenn','Ysra','Rill'],
      dwarf: ['Brun','Dorra','Hild','Tor','Bram','Gunn','Edda','Korr'],
      drake: ['Vyss','Cairn','Rusk','Syth','Keshra','Orra','Soot','Azri'],
    }[species])
    return { shortName, name: shortName + ' ' + pick(state, ['of the Bell','Reed','Ember','Glass','Brightwater','Vale']) }
  }
  return stoneName(state)
}

function taken(state: GameState, name: string): boolean {
  return [...state.heroes, ...state.recruits].some((h) => h.name === name)
}

export function makeHero(
  state: GameState,
  opts?: { species?: SpeciesId; classId?: ClassId; archetype?: ArchetypeId; starter?: boolean },
): Hero {
  const species = opts?.species ?? weightedSpecies(state)
  let named = rollName(state, species)
  for (let i = 0; i < 6 && taken(state, named.name); i++) named = rollName(state, species)
  const classId = opts?.classId ?? pick(state, CLASS_IDS)
  const archetype = opts?.archetype ?? pick(state, ARCHETYPE_IDS)
  const kit = CLASSES[classId]
  const arch = ARCHETYPES[archetype]
  const seed = intBetween(state, 1, 999983)
  const intro = textPick(INTRO[species], seed, 'intro').replaceAll('{name}', named.name)
  const hero: Hero = {
    id: nextId(state, 'h'),
    name: named.name,
    shortName: named.shortName,
    species,
    archetype,
    classId,
    level: 1,
    xp: 0,
    strike: kit.strike,
    guard: kit.guard,
    heart: kit.heart,
    hp: kit.heart,
    grit: kit.grit,
    morale: Math.max(20, Math.min(100, 68 + arch.morale)),
    quirks: [],
    injuries: [],
    history: [],
    voice: intro,
    weapon: opts?.starter ? 'chipped' : null,
    armour: null,
    helm: null,
    offhand: null,
    status: 'home',
    restUntil: 0,
    record: emptyRecord(),
    seed,
  }
  return hero
}

export function levelUp(hero: Hero): void {
  hero.level += 1
  if (hero.classId === 'striker' || hero.classId === 'mage') hero.strike += 2
  else if (hero.classId === 'warden') hero.guard += 2
  else {
    hero.strike += 1
    hero.guard += 1
  }
  hero.heart += 2
  hero.hp += 2
  if (hero.level % 2 === 0) hero.grit += 1
}

export function remember(hero: Hero, text: string): void {
  if (hero.history.includes(text)) return
  hero.history.push(text)
  if (hero.history.length > 10) hero.history.shift()
}

export function findHero(state: GameState, id: string): Hero | undefined {
  return state.heroes.find((h) => h.id === id)
}
