import { describe, expect, it } from 'vitest'
import { MOD, TIME } from '../data/balance'
import { BUILDINGS } from '../data/buildings'
import { answerFlare } from '../sim/flares'
import { wanted } from '../sim/flares'
import { nameInn, nudgePrice, sell, sendParty, upgradeBuilding, craft, equip, hire } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { masteryLootMul, partyReach, sellPrice } from './derive'
import { dayIndex } from './time'
import type { GameState, Party } from './types'

function dayOf(state: GameState): number {
  return dayIndex(state.timeMs) + 1
}

function answerOpen(state: GameState): void {
  for (const party of state.parties) {
    if (!party.flare) continue
    if (party.flare.kind === 'supply') {
      const asked = wanted(state, party.flare.want)
      if (asked.id) answerFlare(state, party.id, { kind: 'supply', fast: false })
      else answerFlare(state, party.id, { kind: 'cope' })
    } else if (party.flare.kind === 'extraction') {
      const reach = partyReach(state.heroes.filter((hero) => party.heroIds.includes(hero.id)))
      if (party.floor > reach + 1.25) answerFlare(state, party.id, { kind: 'retreat' })
      else answerFlare(state, party.id, { kind: 'push' })
    } else if (state.gold >= 6) answerFlare(state, party.id, { kind: 'scout' })
    else answerFlare(state, party.id, { kind: 'cope' })
  }
}

function tendStreet(state: GameState): void {
  for (const id of ['leather', 'slime', 'hinge', 'mushroom', 'oil'] as const) {
    if (state.stock[id] > 1) sell(state, id, state.stock[id] - 1)
  }
  if (state.buildings.forge.level >= 1 && state.stock.knife < 1 && state.stock.ore >= 2) craft(state, 'knife')
  const bearer = state.heroes
    .filter((hero) => hero.status === 'home')
    .sort((a, b) => b.level - a.level)[0]
  if (bearer && state.stock.knife > 0 && bearer.weapon !== 'knife') equip(state, bearer.id, 'knife')
  if (state.buildings.forge.level === 0 && !state.buildings.forge.upgradingTo && state.gold >= BUILDINGS.forge.gold[1] && state.stock.ore >= 2) {
    upgradeBuilding(state, 'forge')
  }
  if (state.buildings.market.level === 1 && !state.buildings.market.upgradingTo && state.gold >= BUILDINGS.market.gold[2] && state.buildings.forge.level >= 1) {
    upgradeBuilding(state, 'market')
  }
  const livingNow = state.heroes.filter((hero) => hero.status === 'home' || hero.status === 'away').length
  if (state.buildings.guild.level < 2 && !state.buildings.guild.upgradingTo && livingNow >= 2 && state.gold >= BUILDINGS.guild.gold[2]) {
    upgradeBuilding(state, 'guild')
  }
  const living = state.heroes.filter((hero) => hero.status === 'home' || hero.status === 'away').length
  if (living < 2 && state.recruits[0] && state.gold >= 50 && state.buildings.forge.level >= 1) hire(state, state.recruits[0].id)
}

function sendReady(state: GameState): void {
  if (state.parties.length > 0) return
  if (state.buildings.forge.upgradingTo || state.buildings.market.upgradingTo) return
  const ready = state.heroes
    .filter((hero) => hero.status === 'home' && hero.restUntil <= state.timeMs)
    .sort((a, b) => b.level - a.level)
  if (!ready.length) return
  const canPair = state.buildings.guild.level >= 2
  if (canPair && ready.length < 2) return
  const count = canPair ? 2 : 1
  sendParty(state, ready.slice(0, count).map((hero) => hero.id), false)
}

function playReasonable(seed: number, untilDay: number): GameState {
  const state = createGame(seed)
  nameInn(state, 'The Last Lantern')
  const start = state.timeMs
  let steps = 0
  while (!state.stats.king && dayOf(state) <= untilDay && steps++ < 20000) {
    answerOpen(state)
    tendStreet(state)
    sendReady(state)
    advance(state, 15_000, { offline: false })
    if (state.timeMs - start > TIME.dayMs * untilDay) break
  }
  return state
}

describe('pacing', () => {
  it('does not let a fresh pair fell the Cellar King on day 1', () => {
    const state = createGame(4)
    nameInn(state, 'Too Soon')
    const second = state.recruits[0]
    state.gold = 80
    hire(state, second.id)
    const ids = state.heroes.filter((hero) => hero.status === 'home').map((hero) => hero.id)
    sendParty(state, ids, false)
    advance(state, TIME.dayMs, { offline: false })
    expect(state.stats.king).toBe(false)
    expect(state.stats.deepest).toBeLessThan(5)
  })

  it('an attentive player meets the Cellar King between game day 5 and day 24', () => {
    // Building gold rose x4 and the deep floors got harder (economy pass), so a
    // player who tends the street every few seconds lands the King on day 5-7.
    const state = playReasonable(11, 24)
    expect(state.stats.king).toBe(true)
    expect(dayOf(state)).toBeGreaterThanOrEqual(5)
    expect(dayOf(state)).toBeLessThanOrEqual(24)
  })
})

describe('floor mastery loot', () => {
  it('grows with floors cleared but stops at the cap', () => {
    expect(masteryLootMul(0)).toBe(1)
    expect(masteryLootMul(MOD.masteryLootEvery)).toBeCloseTo(1 + MOD.masteryLoot)
    expect(masteryLootMul(100_000)).toBeCloseTo(1 + MOD.masteryLootCap)
  })
})

describe('market', () => {
  it('changes the sell price when the rats are mentioned, and the change can hurt', () => {
    const up = createGame(1)
    const down = createGame(2)
    nameInn(up, 'Up')
    nameInn(down, 'Down')
    up.stock.leather = 2
    down.stock.leather = 2
    const beforeUp = sellPrice(up, 'leather')
    const beforeDown = sellPrice(down, 'leather')
    let sawUp = false
    let sawDown = false
    for (let seed = 1; seed < 40 && (!sawUp || !sawDown); seed++) {
      const state = createGame(seed)
      nameInn(state, 'Stall')
      state.stock.leather = 2
      const before = sellPrice(state, 'leather')
      expect(nudgePrice(state).ok).toBe(true)
      const after = sellPrice(state, 'leather')
      expect(after).not.toBe(before)
      if (state.marketMod > 0) sawUp = true
      if (state.marketMod < 0) sawDown = true
      expect(state.ledger[0].text).toMatch(/15%|10%/)
    }
    expect(sawUp).toBe(true)
    expect(sawDown).toBe(true)
    expect(beforeUp).toBeGreaterThan(0)
    expect(beforeDown).toBeGreaterThan(0)
  })

  it('spends gold and raises the market when the upgrade finishes', () => {
    const state = createGame(3)
    nameInn(state, 'Market')
    const quoted = BUILDINGS.market.gold[2]
    state.gold = quoted
    const before = state.gold
    expect(upgradeBuilding(state, 'market').ok).toBe(true)
    expect(state.gold).toBe(before - quoted)
    expect(state.buildings.market.upgradingTo).toBe(2)
    advance(state, 60_000, { offline: false })
    expect(state.buildings.market.level).toBe(2)
    expect(state.buildings.market.upgradingTo).toBe(0)
  })
})

describe('parties and flares', () => {
  it('keeps a party name until the roster changes', () => {
    const state = createGame(6)
    nameInn(state, 'Names')
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false)
    const name = state.parties[0].name
    advance(state, TIME.dayMs, { offline: false })
    hero.restUntil = 0
    hero.status = 'home'
    sendParty(state, [hero.id], false)
    expect(state.parties[0].name).toBe(name)
  })

  it('names the stockroom item on a supply flare', () => {
    const state = createGame(8)
    nameInn(state, 'Tonic')
    state.stock.tonic = 3
    state.stock.meal = 3
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false)
    const party = state.parties[0] as Party
    party.phase = 'delving'
    party.floor = 2
    party.tutorial = false
    party.supplies.potions = 0
    party.supplies.food = 2
    party.planned = 'supply'
    party.nextFlareAt = 0
    party.progress = 0.5
    advance(state, 1000, { offline: false })
    expect(party.flare?.kind).toBe('supply')
    expect(party.flare?.want).toBe('potion')
    expect(party.flare?.bark).toMatch(/bitter tonic/i)
    expect(party.flare?.bark).not.toMatch(/meal/i)
    const result = answerFlare(state, party.id, { kind: 'supply', fast: true })
    expect(result.ok).toBe(true)
    expect(state.stock.tonic).toBe(1)
    expect(party.notice).toMatch(/Runner sent with a bitter tonic/)
  })
})
