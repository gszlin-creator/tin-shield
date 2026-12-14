import { ITEM_IDS } from '../data/items'
import { QUIRK_IDS, type QuirkId } from '../data/traits'
import { nameInn, sendParty } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { sellPrice } from './derive'
import { levelUp, makeHero } from './heroes'
import type { GameState } from './types'

/**
 * Headless trait harness. Plays seeded rosters on Keep delving while away
 * (flares are coped, nobody dies because the runs are not bold) and measures
 * what one quirk on one hero changes. See docs/HERO-STORIES.md, "The harness".
 */
export interface Outcome {
  /** Gold earned plus the sell value of everything that came home. */
  gold: number
  floors: number
  deepest: number
  injuries: number
  quirks: number
  /** Which quirks the party held at the end. */
  held: Partial<Record<QuirkId, number>>
}

export interface HarnessOpts {
  seeds: number
  hours: number
  /** Party heroes get this many level-ups first, so deeper floors come into play. */
  levels: number
  partySize: number
}

export function rosterRun(seed: number, opts: HarnessOpts, quirk: QuirkId | null): Outcome {
  const state: GameState = createGame(seed)
  nameInn(state, 'The Harness')
  state.flags.returnedOnce = true
  state.onboard = 'done'
  // Past the gentle start: lasting hurts can happen. Runs are not bold, so nobody dies while away.
  state.safeMode = false
  while (state.heroes.length < opts.partySize) state.heroes.push(makeHero(state))
  const party = state.heroes.slice(0, opts.partySize)
  for (const hero of party) {
    for (let i = 0; i < opts.levels; i++) levelUp(hero)
    hero.hp = hero.heart
  }
  if (quirk) party[0].quirks = [quirk]
  const worth = () => state.gold + ITEM_IDS.reduce((sum, id) => sum + state.stock[id] * sellPrice(state, id), 0)
  const gold0 = worth()
  sendParty(
    state,
    party.map((h) => h.id),
    false,
    true,
  )
  advance(state, opts.hours * 60 * 60 * 1000, { offline: true })
  return {
    gold: worth() - gold0,
    floors: state.stats.floors,
    deepest: state.stats.deepest,
    injuries: party.reduce((n, h) => n + h.injuries.length, 0),
    quirks: party.reduce((n, h) => n + h.quirks.length, 0),
    held: Object.fromEntries(QUIRK_IDS.map((id) => [id, party.filter((h) => h.quirks.includes(id)).length])),
  }
}

export interface TraitRow {
  quirk: QuirkId
  /** Mean change against the same seeds with no quirk, as a share (0.05 is +5%). */
  gold: number
  floors: number
  injuries: number
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
}

export function traitTable(opts: HarnessOpts, quirks: readonly QuirkId[] = QUIRK_IDS): { control: Outcome; rows: TraitRow[] } {
  const seeds = Array.from({ length: opts.seeds }, (_, i) => 1000 + i * 7919)
  const base = seeds.map((seed) => rosterRun(seed, opts, null))
  const control: Outcome = {
    gold: mean(base.map((o) => o.gold)),
    floors: mean(base.map((o) => o.floors)),
    deepest: mean(base.map((o) => o.deepest)),
    injuries: mean(base.map((o) => o.injuries)),
    quirks: mean(base.map((o) => o.quirks)),
    held: Object.fromEntries(QUIRK_IDS.map((id) => [id, mean(base.map((o) => o.held[id] ?? 0))])),
  }
  const rows = quirks.map((quirk) => {
    const runs = seeds.map((seed) => rosterRun(seed, opts, quirk))
    return {
      quirk,
      gold: mean(runs.map((o) => o.gold)) / Math.max(1, control.gold) - 1,
      floors: mean(runs.map((o) => o.floors)) / Math.max(1, control.floors) - 1,
      injuries: mean(runs.map((o) => o.injuries)) - control.injuries,
    }
  })
  return { control, rows }
}
