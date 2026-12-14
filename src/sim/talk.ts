import { veteranLevel } from './classes'
import { ABBESS_FLOOR, floorDef } from '../data/dungeon'
import { BARKS } from '../data/lines'
import { PHRASES, TALK, type Situation, type TalkLine } from '../data/talk'
import { WEATHER_INFO } from '../data/weather'
import { textPick, textRand } from './textrng'
import { isNight, seasonOf } from './time'
import { tieInParty } from './ties'
import type { GameState, Hero } from './types'

/**
 * Tag-based line selection. Lines in `src/data/talk` name the situation they
 * fit and the tags they need; the most specific lines win more often, generic
 * ones still come up, and a hero does not repeat one of their last few lines.
 * Picks use `textrng`, never the sim RNG. See docs/HERO-STORIES.md, "Lines".
 */
export interface TalkCtx {
  /** Everyone in the party, the speaker included. */
  party?: Hero[]
  floor?: number
  /** Filled into {ask}. */
  ask?: string
  /** Extra tags the caller knows about, e.g. 'hungry'. */
  tags?: string[]
  /** Makes two calls at the same moment differ. */
  salt?: string
}

interface Compiled extends TalkLine {
  id: number
  need: string[]
  not: string[]
}

function textId(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return h >>> 0
}

let compiled: Compiled[] | null = null
let compiledFrom: unknown = null

/** BARKS stay the generic archetype lines; TALK adds everything tagged. */
function library(): Compiled[] {
  if (compiled && compiledFrom === TALK) return compiled
  const out: Compiled[] = []
  for (const [arch, set] of Object.entries(BARKS)) {
    for (const [at, pool] of Object.entries(set)) {
      for (const text of pool) out.push({ at: at as Situation, when: `arch:${arch}`, text, id: textId(text), need: [`arch:${arch}`], not: [] })
    }
  }
  for (const line of TALK) {
    const parts = (line.when ?? '').split(/\s+/).filter(Boolean)
    out.push({
      ...line,
      id: textId(line.text),
      need: parts.filter((t) => !t.startsWith('!')),
      not: parts.filter((t) => t.startsWith('!')).map((t) => t.slice(1)),
    })
  }
  compiled = out
  compiledFrom = TALK
  return out
}

/** Everything that is true about this hero right now, as tags. */
export function tagsFor(state: GameState, hero: Hero, ctx: TalkCtx = {}): Set<string> {
  const tags = new Set<string>([
    `arch:${hero.archetype}`,
    `species:${hero.species}`,
    `class:${hero.classId}`,
    `weather:${state.weather}`,
    `season:${seasonOf(state.timeMs)}`,
    ...hero.quirks.map((q) => `quirk:${q}`),
    ...hero.injuries.map((i) => `injury:${i}`),
    ...(ctx.tags ?? []),
  ])
  if (hero.injuries.length) tags.add('injured')
  if (isNight(state.timeMs)) tags.add('night')
  if (hero.morale < 35) tags.add('morale:low')
  if (hero.morale >= 85) tags.add('morale:high')
  if (hero.hp < hero.heart * 0.35) tags.add('hp:low')
  if (veteranLevel(hero) >= 8) tags.add('veteran')
  if (veteranLevel(hero) <= 2) tags.add('green')
  if (state.stats.king) tags.add('kingdead')
  if (ctx.floor) {
    tags.add(`floor:${ctx.floor}`)
    tags.add(ctx.floor <= 2 ? 'band:shallow' : ctx.floor <= 4 ? 'band:mid' : ctx.floor === 5 ? 'band:boss' : ctx.floor <= 8 ? 'band:under' : ctx.floor<=ABBESS_FLOOR?'band:chapel':'band:gardens')
    if (ctx.floor === ABBESS_FLOOR) tags.add('band:abbess')
  }
  const others = (ctx.party ?? []).filter((h) => h.id !== hero.id && h.status !== 'dead')
  tags.add(others.length ? 'company' : 'solo')
  const tie = tieInParty(hero, others)
  if (tie) tags.add(tie.kind === 'rival' ? 'rival' : 'bond')
  if (tie?.kind === 'close') tags.add('close')
  if (others.length >= 3) tags.add('full')
  for (const other of others) {
    tags.add(`with:${other.archetype}`)
    tags.add(`with:${other.species}`)
  }
  return tags
}

function fill(state: GameState, text: string, hero: Hero, ctx: TalkCtx, seed: number): string {
  const others = (ctx.party ?? []).filter((h) => h.id !== hero.id && h.status !== 'dead')
  const tie = tieInParty(hero, others)
  const friend = tie ? tie.other.shortName : others.length ? textPick(others, seed, 'friend').shortName : 'the lamp'
  let out = text.replace(/\{\[(\w+)\]\}/g, (_, key: string) => {
    const pool = PHRASES[key]
    return pool ? textPick(pool, seed, key) : key
  })
  out = out
    .replaceAll('{name}', hero.name)
    .replaceAll('{short}', hero.shortName)
    .replaceAll('{friend}', friend)
    .replaceAll('{ask}', ctx.ask ?? 'a meal')
    .replaceAll('{weather}', WEATHER_INFO[state.weather].name.toLowerCase())
    .replaceAll('{floor}', ctx.floor ? floorDef(ctx.floor).name : 'the stair')
  return out
}

/** How many of their own recent lines a hero will not repeat. */
const MEMORY = 6

/** Pick what this hero says. Returns '' only when nothing fits, which the coverage test forbids for core situations. */
export function talk(state: GameState, hero: Hero, at: Situation, ctx: TalkCtx = {}): string {
  const tags = tagsFor(state, hero, ctx)
  const hasFriend = tags.has('company')
  const recent = hero.recentLines ?? []
  // The King's boss lines would be wrong at the Abbess, so her floor only takes her own.
  const abbess = at === 'boss' && tags.has('band:abbess')
  const fits = library().filter(
    (line) =>
      line.at === at &&
      (!abbess || line.need.includes('band:abbess')) &&
      line.need.every((t) => tags.has(t)) &&
      !line.not.some((t) => tags.has(t)) &&
      (hasFriend || !line.text.includes('{friend}')),
  )
  if (!fits.length) return ''
  const fresh = fits.filter((line) => !recent.includes(line.id))
  const pool = fresh.length ? fresh : fits
  const seed = Math.floor(textRand(hero.seed, state.timeMs, at, ctx.salt ?? '') * 1e9)
  const total = pool.reduce((sum, line) => sum + (line.weight ?? 1) * (1 + 0.6 * line.need.length), 0)
  let roll = textRand(seed, 'pick') * total
  let chosen = pool[pool.length - 1]
  for (const line of pool) {
    roll -= (line.weight ?? 1) * (1 + 0.6 * line.need.length)
    if (roll <= 0) {
      chosen = line
      break
    }
  }
  hero.recentLines = [...recent.filter((id) => id !== chosen.id), chosen.id].slice(-MEMORY)
  return fill(state, chosen.text, hero, ctx, seed)
}

/** Forget the compiled library, after a test edits the pools in place. */
export function resetTalkCache(): void {
  compiled = null
}

/** Every line, for tests and tooling. */
export function allLines(): readonly TalkLine[] {
  return library()
}
