import { BEATS, PIN_SCORE, type BeatId } from '../data/beats'
import { ABBESS_FLOOR, KING_FLOOR, RUE_FLOOR, floorDef } from '../data/dungeon'
import { remember } from './heroes'
import { say } from './journal'
import { textPick, textRand } from './textrng'
import type { GameState, Hero, Party, Recap } from './types'

interface Told {
  id: BeatId
  floor?: number
  friend?: string
  fallen?: string
  item?: string
}

function nameOf(heroes: Hero[], id: string): string {
  return heroes.find((h) => h.id === id)?.shortName ?? 'a friend'
}

/** Which beats this run gave this hero. Pure: reads the run story and the hero. */
export function beatsFor(party: Party, hero: Hero, members: Hero[]): Told[] {
  const story = party.story
  const out: Told[] = []
  const deepest = party.floor
  if (story.boss) {
    if (party.dungeon === 'gardens') out.push({ id: 'sluice', floor: RUE_FLOOR })
    else if (party.dungeon === 'chapel') out.push({ id: 'lastbell', floor: ABBESS_FLOOR })
    else out.push({ id: 'kingfall', floor: KING_FLOOR })
  }
  const lost = story.deaths.find((d) => d.id !== hero.id)
  if (lost) out.push({ id: 'lantern', fallen: lost.name, floor: lost.floor })
  const shield = story.shielded.find((s) => s.by === hero.id)
  if (shield) out.push({ id: 'shielded', friend: nameOf(members, shield.for), floor: shield.floor })
  const saved = story.shielded.find((s) => s.for === hero.id)
  if (saved) out.push({ id: 'saved', friend: nameOf(members, saved.by), floor: saved.floor })
  if ((story.low[hero.id] ?? 1) < 0.1) out.push({ id: 'breath', floor: deepest })
  if (story.retreat && story.retreat.caller === hero.id && story.retreat.margin < 0.5) out.push({ id: 'calledit', floor: story.retreat.floor })
  const payback = story.payback.find((p) => p.id === hero.id)
  if (payback) out.push({ id: 'payback', floor: payback.floor })
  if (story.nemesis.includes(hero.id) && hero.nemesis) out.push({ id: 'nemesis', floor: hero.nemesis.floor })
  if (story.firstDeep >= 3) out.push({ id: 'firstdeep', floor: story.firstDeep })
  if (story.cleared >= 5 && story.bruises === 0) out.push({ id: 'cleansweep' })
  const kit = story.kit[story.kit.length - 1]
  if (kit) out.push({ id: 'thefind', floor: kit.floor, item: kit.item })
  if (story.runnerThenClear) out.push({ id: 'runner', floor: story.runnerFloor })
  if (story.hungry >= 3) out.push({ id: 'onempty' })
  if (story.rough && story.cleared >= 3) out.push({ id: 'rough' })
  if (members.length === 1 && story.cleared >= 4) out.push({ id: 'solo', floor: Math.max(1, deepest - 1) })
  if (deepest >= 8 && story.cleared >= 7) out.push({ id: 'longhaul' })
  if (hero.record.runs === 1) out.push({ id: 'firstrun' })
  return out
}

function fill(text: string, hero: Hero, told: Told): string {
  return text
    .replaceAll('{name}', hero.name)
    .replaceAll('{short}', hero.shortName)
    .replaceAll('{friend}', told.friend ?? 'a friend')
    .replaceAll('{fallen}', told.fallen ?? 'a friend')
    .replaceAll('{floor}', told.floor ? floorDef(told.floor).name : 'the stair')
    .replaceAll('{item}', (told.item ?? 'trinket').toLowerCase())
}

/**
 * At home: each hero keeps their best beat of the run in their history, a
 * dramatic one is pinned, and the run's best beat goes in the ledger and the
 * away recap. Uses the text RNG only.
 */
export function tellStory(state: GameState, party: Party, members: Hero[], recap: Recap): void {
  let best: { hero: Hero; text: string; score: number } | null = null
  for (const hero of members) {
    const told = beatsFor(party, hero, members)
    if (!told.length) continue
    const top = told.reduce((a, b) =>
      BEATS[b.id].score > BEATS[a.id].score ||
      (BEATS[b.id].score === BEATS[a.id].score && textRand(hero.seed, state.timeMs, b.id) > textRand(hero.seed, state.timeMs, a.id))
        ? b
        : a,
    )
    const def = BEATS[top.id]
    const text = fill(textPick(def.texts, hero.seed, state.timeMs, top.id), hero, top)
    remember(hero, text)
    if (def.score >= PIN_SCORE && def.score >= (hero.pinnedScore ?? 0)) {
      hero.pinned = text
      hero.pinnedScore = def.score
    }
    if (!best || def.score > best.score) best = { hero, text, score: def.score }
  }
  if (best && best.score >= 4) {
    say(state, recap, `${best.hero.shortName}: ${best.text}`, 'moment', { offlineToo: true, moment: true })
  }
}
