import { describe, expect, it } from 'vitest'
import { TIME } from '../data/balance'
import { hire, nameInn, sell, sendParty, upgradeBuilding, answerFlare } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { burrowName, corviName, goblinName, humanName, mireName, stoneName } from './names'
import { offlinePlan, parseSave, serialize } from './save'
import { dayIndex } from './time'

describe('names', () => {
  it('builds names in each species’ shape', () => {
    const rng = { rng: 2 }
    const goblins = new Set<string>()
    const humans = new Set<string>()
    for (let i = 0; i < 40; i++) {
      const g = goblinName(rng)
      expect(g).toMatch(/^[A-Z][a-z]{2,8}$/)
      goblins.add(g)
      const h = humanName(rng)
      expect(h.name.split(' ')).toHaveLength(2)
      humans.add(h.name)
      const b = burrowName(rng)
      expect(b.name.split(' ')).toHaveLength(2)
      expect(b.shortName.length).toBeGreaterThan(2)
      const c = corviName(rng)
      expect(c.includes(' ')).toBe(false)
      expect(c.length).toBeLessThanOrEqual(8)
      const m = mireName(rng)
      expect(m.length).toBeGreaterThanOrEqual(4)
      expect(/[aeiou]{2}/i.test(m)).toBe(true)
      const s = stoneName(rng)
      expect(s.name.length).toBeGreaterThanOrEqual(9)
      expect(s.shortName.length).toBeLessThan(s.name.length)
    }
    expect(goblins.size).toBeGreaterThan(8)
    expect(humans.size).toBeGreaterThan(8)
  })
})

describe('the core loop', () => {
  it('names the inn, answers a flare, brings loot home, and lights the forge', () => {
    const state = createGame(7)
    expect(nameInn(state, '  The Last Lantern  ').ok).toBe(true)
    expect(state.innName).toBe('The Last Lantern')
    expect(state.onboard).toBe('meet')
    const hero = state.heroes[0]
    expect(hero.species).toBe('goblin')
    expect(sendParty(state, [hero.id], true).ok).toBe(true)
    expect(state.parties[0].bold).toBe(false)

    let guard = 0
    while (!state.parties[0]?.flare && guard++ < 120) advance(state, 1000, { offline: false })
    const flare = state.parties[0]?.flare
    expect(flare?.kind).toBe('supply')
    const before = state.stock.meal
    const answered = answerFlare(state, state.parties[0].id, { kind: 'supply', fast: false })
    expect(answered.ok).toBe(true)
    expect(state.stock.meal).toBeLessThan(before)
    expect(state.onboard).not.toBe('bell')
    expect(state.parties[0].notice ?? '').toMatch(/Cart sent/)
    expect(state.ledger.some((line) => line.text.includes('Cart sent'))).toBe(true)
    expect(state.parties[0].courier).toBeTruthy()

    while (state.parties.length && guard++ < 800) advance(state, 5000, { offline: false })
    expect(state.flags.returnedOnce).toBe(true)
    expect(hero.status).not.toBe('dead')
    expect(state.gold).toBeGreaterThan(0)

    if (state.stock.leather > 0) sell(state, 'leather', state.stock.leather)
    if (state.stock.slime > 0) sell(state, 'slime', state.stock.slime)
    if (state.stock.hinge > 0) sell(state, 'hinge', state.stock.hinge)
    if (state.stock.mushroom > 0) sell(state, 'mushroom', state.stock.mushroom)
    state.stock.ore = Math.max(2, state.stock.ore)
    state.gold = Math.max(32, state.gold)
    const purse = state.gold
    const forged = upgradeBuilding(state, 'forge')
    expect(forged.ok).toBe(true)
    expect(state.gold).toBe(purse - 32)
    expect(state.buildings.forge.upgradingTo).toBe(1)
    expect(state.safeMode).toBe(false)
  })
})

describe('risk', () => {
  it('lets an ignored flare mean a smaller win, not a death', () => {
    const state = createGame(3)
    nameInn(state, 'Quiet Bell')
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false)
    let guard = 0
    while (!state.parties[0]?.flare && guard++ < 120) advance(state, 1000, { offline: false })
    const party = state.parties[0]
    expect(party.flare).toBeTruthy()
    advance(state, 50_000, { offline: false })
    expect(hero.status).not.toBe('dead')
    expect(state.stats.flaresCoped + state.stats.flaresAnswered).toBeGreaterThan(0)
    expect(state.gold).toBeGreaterThanOrEqual(0)
  })

  it('refuses death while you are away unless the party is bold', () => {
    const state = preparedDanger(false)
    const hero = state.heroes[0]
    advance(state, 80_000, { offline: true })
    expect(hero.status).not.toBe('dead')
  })

  it('can lose a hero on a bold run while you are away', () => {
    const state = preparedDanger(true)
    const hero = state.heroes[0]
    advance(state, 90_000, { offline: true })
    expect(hero.status).toBe('dead')
    expect(state.legacy.plaques.some((p) => p.name === hero.name)).toBe(true)
  })

  it('keeps the first extraction from causing a lasting loss', () => {
    const state = createGame(11)
    nameInn(state, 'Trial Lamp')
    state.safeMode = false
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false)
    let guard = 0
    while (state.parties[0] && state.parties[0].flare?.kind !== 'extraction' && guard++ < 2000) {
      advance(state, 1000, { offline: false })
    }
    const party = state.parties[0]
    expect(party?.flare?.kind).toBe('extraction')
    expect(party.flare?.shield).toBe(true)
    hero.hp = 2
    hero.strike = 1
    hero.guard = 0
    const pushed = answerFlare(state, party.id, { kind: 'push' })
    expect(pushed.ok).toBe(true)
    advance(state, 80_000, { offline: false })
    expect(hero.status).not.toBe('dead')
    expect(hero.injuries).toHaveLength(0)
  })
})

describe('time and saves', () => {
  it('announces a level when the guild sleeps', () => {
    const state = createGame(4)
    nameInn(state, 'Dawn House')
    const hero = state.heroes[0]
    hero.xp = 80
    const before = dayIndex(state.timeMs)
    advance(state, TIME.dayMs, { offline: false })
    expect(dayIndex(state.timeMs)).toBeGreaterThan(before)
    expect(hero.level).toBeGreaterThan(1)
    expect(state.ledger.some((line) => line.tag === 'level' && line.text.includes(hero.name))).toBe(true)
  })

  it('caps the celebratory ledger at eight hours and ignores a blink', () => {
    expect(offlinePlan(1000).ms).toBe(0)
    expect(offlinePlan(60_000).celebrate).toBe(false)
    expect(offlinePlan(60_000).ms).toBe(60_000)
    const long = offlinePlan(TIME.offlineCapMs + TIME.dayMs)
    expect(long.ms).toBe(TIME.offlineCapMs)
    expect(long.capped).toBe(true)
    expect(long.celebrate).toBe(true)
  })

  it('round-trips a save', () => {
    const state = createGame(9)
    nameInn(state, 'Pocket Ledger')
    hire(state, state.recruits[0].id)
    state.gold = 80
    expect(hire(state, state.recruits[0].id).ok).toBe(true)
    const raw = serialize(state, 1_000)
    const loaded = parseSave(raw, 1_000 + 10 * 60 * 1000)
    expect(loaded?.state.innName).toBe('Pocket Ledger')
    expect(loaded?.state.heroes).toHaveLength(2)
    expect(loaded?.gapMs).toBe(10 * 60 * 1000)
  })
})

function preparedDanger(bold: boolean) {
  const state = createGame(21)
  nameInn(state, 'Bold Test')
  const hero = state.heroes[0]
  sendParty(state, [hero.id], false)
  const party = state.parties[0]
  party.phase = 'delving'
  party.floor = 5
  party.progress = 0.97
  party.bold = bold
  party.tutorial = false
  party.shield = 0
  state.safeMode = false
  state.flags.firstExtractionDone = true
  hero.strike = 1
  hero.guard = 0
  hero.hp = 2
  hero.archetype = 'bold'
  return state
}
