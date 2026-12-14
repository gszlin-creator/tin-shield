import { RUN, TRAITS } from '../data/balance'
import { dayIndex } from './time'
import type { ChatterKind, GameState, LedgerTag, Party, Recap } from './types'

/** Record a line a hero said on a run, for the dungeon panel. Never read by the sim. */
export function chatter(state: GameState, party: Party, heroId: string, text: string, kind: ChatterKind): void {
  party.chatter ??= []
  party.chatter.push({ id: ++state.seq, at: state.timeMs, heroId, text, kind })
  if (party.chatter.length > TRAITS.chatterCap) party.chatter.splice(0, party.chatter.length - TRAITS.chatterCap)
}

export function say(
  state: GameState,
  recap: Recap | null,
  text: string,
  tag: LedgerTag,
  opts?: { offlineToo?: boolean; moment?: boolean },
): void {
  const offline = recap?.offline ?? false
  if (!offline || opts?.offlineToo) {
    const top = state.ledger[0]
    if (top && top.text === text && top.tag === tag) {
      top.count = (top.count ?? 1) + 1
      top.at = state.timeMs
    } else {
      state.ledger.unshift({
        id: `l${++state.seq}`,
        at: state.timeMs,
        day: dayIndex(state.timeMs),
        text,
        tag,
        count: 1,
      })
    }
    if (state.ledger.length > RUN.ledgerCap) state.ledger.length = RUN.ledgerCap
    state.rev++
  }
  if (opts?.moment && recap && recap.moments.length < 6 && !recap.moments.includes(text)) recap.moments.push(text)
}

function copeLine(kind: 'supply' | 'extraction' | 'support', n: number): string {
  if (kind === 'supply') {
    return n === 1 ? 'Coped with 1 thin-supply flare. Haul −30%.' : `Coped with ${n} thin-supply flares. Haul −30% each.`
  }
  if (kind === 'extraction') {
    return n === 1 ? 'Coped with 1 extraction call. Haul −30%.' : `Coped with ${n} extraction calls. Haul −30% each.`
  }
  return n === 1 ? 'Coped with 1 support call. Haul −15%.' : `Coped with ${n} support calls. Haul −15% each.`
}

/** Collapse repeated cope lines into counts instead of a stack of the same sentence. */
export function pushCoped(recap: Recap, kind: 'supply' | 'extraction' | 'support'): void {
  recap.copeTally[kind] += 1
  recap.coped = (['supply', 'extraction', 'support'] as const)
    .filter((key) => recap.copeTally[key] > 0)
    .map((key) => copeLine(key, recap.copeTally[key]))
}
