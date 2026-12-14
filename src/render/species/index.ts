import type { SpeciesId } from '../../data/species'
import { BURROWKIN } from './burrowkin'
import { CORVI } from './corvi'
import { GOBLIN } from './goblin'
import { HUMAN } from './human'
import type { SpeciesDef } from './kit'
import { MIREFOLK } from './mirefolk'
import { STONEBOUND } from './stonebound'

/** The six sculpted species (docs/ART-STYLE.md), built from the approved mocks. */
export const SPECIES_DEFS: Record<SpeciesId, SpeciesDef> = {
  goblin: GOBLIN,
  human: HUMAN, elf: {...HUMAN,id:'elf'}, dwarf: {...BURROWKIN,id:'dwarf'}, drake: {...MIREFOLK,id:'drake'},
  burrowkin: BURROWKIN,
  corvi: CORVI,
  mirefolk: MIREFOLK,
  stonebound: STONEBOUND,
}
