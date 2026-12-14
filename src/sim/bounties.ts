import { BOUNTY, TIME } from '../data/balance'
import { GEAR_SLOTS, gearForSlot, ITEMS, tierOf, type ItemId } from '../data/items'
import { addGold, addItem } from './economy'
import type { ActionResult } from './flares'
import { say } from './journal'
import { pick } from './rng'
import { dayIndex, msUntilHour, seasonNumber } from './time'
import type { Bounty, BountyClock, BountyKind, GameState } from './types'

/**
 * The bounty board on the guild: one short notice (half an hour), one for the
 * day, one for the season. Each tracks a stat from the moment it is posted and
 * pays gold, and the longer ones pay kit. Staggered clocks give a reason to
 * look in now, tonight, and next week.
 */

const KINDS: Record<BountyKind, { stat: (s: GameState) => number; text: (n: number) => string }> = {
  floors: { stat: (s) => s.stats.floors, text: (n) => `Clear ${n} cellar floor${n === 1 ? '' : 's'}` },
  flares: { stat: (s) => s.stats.flaresAnswered, text: (n) => `Answer ${n} flare${n === 1 ? '' : 's'}` },
  gold: { stat: (s) => s.stats.goldEarned, text: (n) => `Earn ${n} gold` },
  runs: { stat: (s) => s.stats.runs, text: (n) => `Bring ${n} part${n === 1 ? 'y' : 'ies'} home` },
  crafts: { stat: (s) => s.stats.crafts, text: (n) => `Forge ${n} piece${n === 1 ? '' : 's'} of kit` },
}

export function bountyText(bounty: Bounty): string {
  return KINDS[bounty.kind].text(bounty.target)
}

export function bountyProgress(state: GameState, bounty: Bounty): number {
  return Math.min(bounty.target, Math.max(0, KINDS[bounty.kind].stat(state) - bounty.base))
}

export function bountyDone(state: GameState, bounty: Bounty): boolean {
  return bountyProgress(state, bounty) >= bounty.target
}

/** Deepest floor reached, as a rough measure of where the player is. */
function depth(state: GameState): number {
  return Math.max(1, state.stats.deepest)
}

function rewardTier(state: GameState, clock: BountyClock): number {
  const base = Math.min(5, 1 + Math.floor(depth(state) / 2))
  // Drowned kit is a Chapel prize: the board only pays it once someone has been down there.
  const top = state.stats.deepest >= 9 ? 5 : 4
  return Math.min(top, clock === 'season' ? base + 1 : base)
}

function makeBounty(state: GameState, clock: BountyClock): Bounty {
  const d = depth(state)
  const forge = state.buildings.forge.level > 0
  const options: BountyKind[] = ['floors', 'gold', 'runs', 'flares']
  if (forge) options.push('crafts')
  const kind = pick(state, options)
  // Targets follow measured rates with one party on Keep delving (sim:progress,
  // after the 2026-12-10 slow-down): about 10 floors, 6 runs and 15 + 8 x depth gold an hour. A notice asks for a bit over half of
  // what its clock allows, so it is reachable without living in the game.
  const hours = BOUNTY.hours[clock]
  const parties = Math.max(1, state.parties.length + state.orders.length)
  const want = (perHour: number) => Math.max(1, Math.round(perHour * hours * BOUNTY.share))
  const target =
    kind === 'floors' ? want(10 * parties)
      : kind === 'gold' ? want((15 + 8 * d) * parties)
        : kind === 'runs' ? want(6 * parties)
          : kind === 'flares' ? want(1.6)
            : want(0.8)
  const gold = (clock === 'short' ? BOUNTY.shortGold : clock === 'daily' ? BOUNTY.dailyGold : BOUNTY.seasonGold) + d * BOUNTY.goldPerDepth * (clock === 'short' ? 1 : 2)
  const kit = clock === 'short' ? 0 : clock === 'daily' ? 1 : 2
  const expiresAt =
    clock === 'short' ? state.timeMs + BOUNTY.shortMs
      : clock === 'daily' ? state.timeMs + msUntilHour(state.timeMs, TIME.dawnHour)
        : (seasonNumber(state.timeMs) + 1) * TIME.seasonDays * TIME.dayMs + (TIME.dawnHour / 24) * TIME.dayMs
  return {
    id: `b${state.seq++}`,
    clock,
    kind,
    target,
    base: KINDS[kind].stat(state),
    gold,
    kit,
    tier: rewardTier(state, clock),
    expiresAt,
    day: dayIndex(state.timeMs),
  }
}

const CLOCKS: BountyClock[] = ['short', 'daily', 'season']

/** Drop expired notices and post fresh ones. Runs once a sim step. */
export function tickBounties(state: GameState): void {
  // The board goes up once the first party is home.
  if (!state.flags.returnedOnce) return
  const before = state.bounties.length
  state.bounties = state.bounties.filter((b) => state.timeMs < b.expiresAt)
  for (const clock of CLOCKS) {
    if (!state.bounties.some((b) => b.clock === clock)) state.bounties.push(makeBounty(state, clock))
  }
  if (state.bounties.length !== before) state.rev++
}

function kitPiece(state: GameState, tier: number): ItemId | null {
  const slot = pick(state, GEAR_SLOTS)
  return gearForSlot(slot).find((id) => tierOf(id) === tier) ?? null
}

export function claimBounty(state: GameState, id: string): ActionResult {
  const bounty = state.bounties.find((b) => b.id === id)
  if (!bounty) return { ok: false, error: 'That notice came down.' }
  if (bounty.claimed) return { ok: false, error: 'Already paid.' }
  if (!bountyDone(state, bounty)) return { ok: false, error: 'Not done yet.' }
  addGold(state, bounty.gold, null, 'loot')
  const kit: string[] = []
  for (let i = 0; i < bounty.kit; i++) {
    const piece = kitPiece(state, bounty.tier)
    if (piece) {
      addItem(state, piece, 1)
      kit.push(ITEMS[piece].name.toLowerCase())
    }
  }
  state.guild.xp += bounty.clock === 'short' ? 2 : bounty.clock === 'daily' ? 5 : 12
  // A claimed notice stays down until its clock comes round again.
  bounty.claimed = true
  const extra = kit.length ? ` and ${kit.join(', ')}` : ''
  say(state, null, `The board paid ${bounty.gold} gold${extra}.`, 'loot')
  state.rev++
  return { ok: true }
}
