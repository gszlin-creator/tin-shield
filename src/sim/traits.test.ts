import { describe, expect, it } from 'vitest'
import { BARKS, INTRO } from '../data/lines'
import { TALK } from '../data/talk'
import { resetTalkCache } from './talk'
import { TRAITS } from '../data/balance'
import { QUIRKS, QUIRK_IDS } from '../data/traits'
import { nameInn, sendParty } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { traitTable } from './harness'
import { levelUp, makeHero } from './heroes'
import { parseSave, serialize } from './save'
import { gritOf, lastingMul, loseMorale, moraleFloor, othersMul, partyAdd, partyMul, quirkCandidates, quirkSlots, selfMul } from './traits'
import type { GameState, Hero } from './types'

function ready(seed: number): GameState {
  const state = createGame(seed)
  nameInn(state, 'The Test')
  state.flags.returnedOnce = true
  state.onboard = 'done'
  state.safeMode = false
  return state
}

function heroes(state: GameState, n: number): Hero[] {
  while (state.heroes.length < n) state.heroes.push(makeHero(state))
  return state.heroes.slice(0, n)
}

function fingerprint(state: GameState): string {
  return JSON.stringify({
    gold: state.gold,
    stock: state.stock,
    stats: state.stats,
    heroes: state.heroes.map((h) => [h.hp, h.xp, h.level, h.morale, h.quirks, h.injuries, h.status, h.record]),
  })
}

function delve(seed: number): GameState {
  const state = ready(seed)
  const team = heroes(state, 3)
  sendParty(
    state,
    team.map((h) => h.id),
    false,
    true,
  )
  advance(state, 4 * 60 * 60 * 1000, { offline: true })
  return state
}

describe('words never move the dice', () => {
  it('rewriting every line pool leaves the run identical', () => {
    const before = fingerprint(delve(77))
    const saved = {
      barks: structuredClone(BARKS),
      intro: structuredClone(INTRO),
      talk: [...TALK],
    }
    try {
      for (const set of Object.values(BARKS)) {
        for (const pool of Object.values(set)) {
          pool.reverse()
          pool.push('A brand new line nobody has heard.')
        }
      }
      for (const pool of Object.values(INTRO)) pool.push('{name} is new here.')
      TALK.reverse()
      TALK.push({ at: 'clear', when: '', text: 'A line that was not here before.' })
      resetTalkCache()
      expect(fingerprint(delve(77))).toBe(before)
    } finally {
      Object.assign(BARKS, saved.barks)
      Object.assign(INTRO, saved.intro)
      TALK.splice(0, TALK.length, ...saved.talk)
      resetTalkCache()
    }
  })

  it('a run leaves chatter for the dungeon panel, capped', () => {
    const state = ready(5)
    const team = heroes(state, 2)
    sendParty(
      state,
      team.map((h) => h.id),
      false,
    )
    let seen = 0
    for (let i = 0; i < 20 * 60 && state.parties.length; i++) {
      advance(state, 1000, { offline: false })
      const party = state.parties[0]
      if (party) {
        expect(party.chatter.length).toBeLessThanOrEqual(TRAITS.chatterCap)
        seen = Math.max(seen, party.chatter.length)
        for (const line of party.chatter) expect(team.some((h) => h.id === line.heroId)).toBe(true)
      }
    }
    expect(seen).toBeGreaterThan(0)
  })
})

describe('trait channels', () => {
  it('conditions pick the floors they name', () => {
    const state = ready(1)
    const [a] = heroes(state, 1)
    a.quirks = ['ratwise']
    expect(partyMul([a], 'loot', { floor: 2 })).toBeCloseTo(QUIRKS.ratwise.effects[0].mul ?? 1)
    expect(partyMul([a], 'loot', { floor: 6 })).toBe(1)
  })

  it('a party trait counts once, however many hold it', () => {
    const state = ready(2)
    const [a, b] = heroes(state, 2)
    a.quirks = ['packrat']
    b.quirks = ['packrat']
    expect(partyAdd([a, b], 'extraPile')).toBeCloseTo(partyAdd([a], 'extraPile'))
  })

  it('Kin-guard shields a hurt friend, not itself', () => {
    const state = ready(3)
    const [guard, friend] = heroes(state, 2)
    guard.quirks = ['kinguard']
    expect(othersMul([guard, friend], friend, 'injuryTaken', { victimHpShare: 0.3 })).toBeLessThan(1)
    expect(othersMul([guard, friend], friend, 'injuryTaken', { victimHpShare: 0.9 })).toBe(1)
    expect(othersMul([guard, friend], guard, 'injuryTaken', { victimHpShare: 0.3 })).toBe(1)
  })

  it('Crown-bitter only matters below the King', () => {
    const state = ready(4)
    const [a] = heroes(state, 1)
    a.quirks = ['crownbitter']
    expect(selfMul(a, 'power', { floor: 3 })).toBe(1)
    expect(selfMul(a, 'power', { floor: 6 })).toBeGreaterThan(1)
  })

  it('stacking is clamped per channel', () => {
    const state = ready(6)
    const [a, b, c] = heroes(state, 3)
    a.quirks = ['lockear']
    b.injuries = ['ear']
    c.quirks = ['shinyeye']
    const [lo, hi] = TRAITS.caps.threat
    const v = partyMul([a, b, c], 'threat', { floor: 3 })
    expect(v).toBeGreaterThanOrEqual(lo)
    expect(v).toBeLessThanOrEqual(hi)
  })

  it('Bright kettle softens hunger, and grit sets a floor', () => {
    const state = ready(7)
    const [a, b] = heroes(state, 2)
    a.morale = 60
    b.morale = 60
    loseMorale(a, 10, [a])
    b.quirks = ['brightkettle']
    loseMorale(b, 10, [b])
    expect(b.morale).toBeGreaterThan(a.morale)
    a.morale = 5
    loseMorale(a, 50, [a])
    expect(a.morale).toBe(Math.min(5, moraleFloor(a)))
  })

  it('injuries cost grit, which makes the next lasting hurt likelier', () => {
    const state = ready(8)
    const [a] = heroes(state, 1)
    const fresh = lastingMul(a)
    a.injuries = ['limp', 'cough']
    expect(gritOf(a)).toBe(a.grit - 2)
    expect(lastingMul(a)).toBeGreaterThan(fresh)
  })

  it('the third quirk slot opens at level 6', () => {
    const state = ready(9)
    const [a] = heroes(state, 1)
    expect(quirkSlots(a)).toBe(2)
    while (a.level < TRAITS.thirdSlotLevel) levelUp(a)
    expect(quirkSlots(a)).toBe(3)
  })

  it('earn rules wait for the record', () => {
    const state = ready(10)
    const [a] = heroes(state, 1)
    expect(quirkCandidates(a, { on: 'clear', floor: 1 })).not.toContain('ratwise')
    a.record.shallow = QUIRKS.ratwise.earn?.need?.shallow ?? 0
    expect(quirkCandidates(a, { on: 'clear', floor: 1 })).toContain('ratwise')
    expect(quirkCandidates(a, { on: 'clear', floor: 6 })).not.toContain('ratwise')
    a.quirks = ['packrat', 'shinyeye']
    expect(quirkCandidates(a, { on: 'clear', floor: 1 })).toHaveLength(0)
  })
})

describe('old saves', () => {
  it('load without the new record fields or chatter', () => {
    const state = ready(11)
    sendParty(state, [state.heroes[0].id], false)
    const blob = JSON.parse(serialize(state, 0)) as { state: GameState }
    const hero = blob.state.heroes[0] as unknown as { record: Record<string, number> }
    hero.record = { clears: 1, retreats: 0, firstDoor: 0 }
    delete (blob.state.parties[0] as Partial<GameState['parties'][number]>).chatter
    const loaded = parseSave(JSON.stringify(blob), 0)
    expect(loaded?.state.heroes[0].record.shallow).toBe(0)
    expect(loaded?.state.parties[0].chatter).toEqual([])
  })
})

describe('trait balance (small harness)', () => {
  it('no single quirk moves a veteran party far outside its band', () => {
    // A blow-up guard only: at this size seed noise is large. Tune with `npm run sim:traits`.
    // Floors cleared is the steadier measure at this size; value swings more with loot rolls.
    const { rows } = traitTable({ seeds: 12, hours: 2, levels: 6, partySize: 3 })
    expect(rows).toHaveLength(QUIRK_IDS.length)
    for (const row of rows) {
      expect(Math.abs(row.floors), row.quirk).toBeLessThan(0.12)
      expect(Math.abs(row.gold), row.quirk).toBeLessThan(0.35)
    }
  }, 60_000)
})
