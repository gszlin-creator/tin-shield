import { ARCHETYPE_LINES } from './archetypes'
import type { TalkLine } from './dsl'
import { TIE_LINES } from './ties'
import { TRAIT_LINES } from './traits'
import { PHRASES, WORLD_LINES } from './world'

export type { Situation, TalkLine } from './dsl'
export { PHRASES }

/** Every tagged line. The generic archetype lines in `../lines.ts` (BARKS) are added by the selector. */
export const TALK: TalkLine[] = [...ARCHETYPE_LINES, ...TRAIT_LINES, ...TIE_LINES, ...WORLD_LINES]
