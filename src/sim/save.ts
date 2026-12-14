import { defaultSupport } from './create'
import { DESK } from '../data/balance'
import { STREET_ORDER } from '../data/buildings'
import { availableSlot } from './formation'
import { TIME } from '../data/balance'
import { emptyStock, ITEM_IDS } from '../data/items'
import { emptyRecord, emptyStory, type GameState } from './types'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const SAVE_KEY = 'tin-shield-save-v1'

interface SaveBlob {
  version: 1
  savedAt: number
  state: GameState
}

export function serialize(state: GameState, now: number): string {
  const blob: SaveBlob = { version: 1, savedAt: now, state }
  return JSON.stringify(blob)
}

export function writeSave(storage: StorageLike, state: GameState, now: number): void {
  storage.setItem(SAVE_KEY, serialize(state, now))
}

/** How much of a real-world absence should be simulated, and whether it deserves the ledger. */
export function offlinePlan(gapMs: number): { ms: number; celebrate: boolean; capped: boolean } {
  if (gapMs < 1500) return { ms: 0, celebrate: false, capped: false }
  if (gapMs < TIME.offlineIgnoreMs) return { ms: gapMs, celebrate: false, capped: false }
  return {
    ms: Math.min(gapMs, TIME.offlineCapMs),
    celebrate: true,
    capped: gapMs > TIME.offlineCapMs,
  }
}

function repair(state: GameState): GameState {
  const stock = emptyStock()
  for (const id of ITEM_IDS) stock[id] = state.stock?.[id] ?? 0
  state.stock = stock
  state.ledger ??= []
  for (const entry of state.ledger) entry.count ??= 1
  state.parties ??= []
  state.history = (state.history ?? (state.lastBattle ? [state.lastBattle] : [])).slice(0,DESK.reports)
  state.victories ??= []
  state.contract ??= 'offer'
  state.projects = [...new Set((state.projects ?? []).filter(id=>STREET_ORDER.includes(id)))]
  state.support ??= defaultSupport()
  if (!DESK.supportCaps.some(n=>n===state.support.cap) || !DESK.reserves.some(n=>n===state.support.reserve)
    || !['merc','scout'].includes(state.support.kind) || !Number.isSafeInteger(state.support.spent) || state.support.spent<0)
    state.support = defaultSupport()
  state.quay ??= { cleared: 0, baskets: 0 }
  state.seen ??= []
  state.tips ??= []
  state.orders ??= []
  for (const order of state.orders) order.dungeon ??= 'cellars'
  state.bounties ??= []
  for (const party of state.parties) {
    party.slot ??= availableSlot(state.parties)
    party.repeat ??= false
    party.dungeon ??= 'cellars'
    party.notice ??= null
    party.detourMs ??= 0
    party.frostUsed ??= false
    if (party.flare) party.flare.pollen ??= false
    party.bruises ??= []
    party.chatter ??= []
    party.story = { ...emptyStory(), ...party.story }
    if (party.flare && !party.flare.ask) party.flare.ask = 'a barley meal'
  }
  state.rosterNames ??= {}
  state.pendingLevels ??= []
  state.marketMod ??= 0
  if (state.marketFace === ('curious' as GameState['marketFace'])) state.marketFace = 'pleased'
  state.heroes ??= []
  state.recruits ??= []
  state.legacy ??= { rest: 0, gold: 0, plaques: [] }
  state.flags ??= {
    flareAnswered: false,
    bellDismissed: false,
    firstExtractionDone: false,
    forgeStarted: false,
    returnedOnce: false,
    notifyFlares: false,
    autoKit: true,
  }
  state.flags.autoKit ??= true
  state.stats.rue ??= false
  state.stats.abbess ??= false
  for (const hero of [...state.heroes, ...state.recruits]) {
    if (!['physical','ranged','magic'].includes(hero.attackSchool ?? '')) delete hero.attackSchool
    if (![0,1,2,3].includes(hero.outfit ?? 0)) delete hero.outfit
    hero.classes ??= {}
    hero.skills ??= []
    hero.practice ??= {}
    hero.helm ??= null
    hero.offhand ??= null
    hero.record = { ...emptyRecord(), ...hero.record }
  }
  return state
}

export function parseSave(raw: string, now: number): { state: GameState; gapMs: number } | null {
  try {
    const data = JSON.parse(raw) as Partial<SaveBlob>
    if (!data || data.version !== 1 || !data.state) return null
    if (typeof data.state.timeMs !== 'number' || !Array.isArray(data.state.heroes) || !data.state.buildings) return null
    const state = repair(data.state)
    const savedAt = typeof data.savedAt === 'number' ? data.savedAt : now
    return { state, gapMs: Math.max(0, now - savedAt) }
  } catch {
    return null
  }
}

export function readSave(storage: StorageLike, now: number): { state: GameState; gapMs: number } | null {
  const raw = storage.getItem(SAVE_KEY)
  if (!raw) return null
  return parseSave(raw, now)
}
