import { describe, expect, it } from 'vitest'
import { QUIRKS } from '../data/traits'
import { nameInn, sendParty, tendHero } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { epithet } from './epithet'
import { makeHero } from './heroes'
import { beatsFor } from './story'
import { quirkCandidates, turnFlaws } from './traits'
import { emptyStory, type GameState, type Hero, type Party } from './types'

function ready(seed: number): GameState {
  const state = createGame(seed)
  nameInn(state, 'The Test')
  state.flags.returnedOnce = true
  state.onboard = 'done'
  state.safeMode = false
  return state
}

function team(state: GameState, n: number): Hero[] {
  while (state.heroes.length < n) state.heroes.push(makeHero(state))
  return state.heroes.slice(0, n)
}

function fakeParty(heroes: Hero[], floor: number): Party {
  return { heroIds: heroes.map((h) => h.id), floor, story: emptyStory() } as unknown as Party
}

describe('story beats', () => {
  it('a shield on a hurt friend is a story for both of them', () => {
    const state = ready(1)
    const [a, b] = team(state, 2)
    const party = fakeParty([a, b], 3)
    party.story.shielded.push({ by: a.id, for: b.id, floor: 3 })
    expect(beatsFor(party, a, [a, b]).map((t) => t.id)).toContain('shielded')
    expect(beatsFor(party, b, [a, b]).map((t) => t.id)).toContain('saved')
  })

  it('losing a partymate is the story survivors keep', () => {
    const state = ready(2)
    const [a, b] = team(state, 2)
    const party = fakeParty([a], 4)
    party.story.deaths.push({ id: b.id, name: b.shortName, floor: 4 })
    party.story.cleared = 5
    const told = beatsFor(party, a, [a])
    expect(told[0]?.id ?? '').not.toBe('')
    expect(told.map((t) => t.id)).toContain('lantern')
  })

  it('long Keep-delving runs fill history with beats, and the ledger with the best', () => {
    const state = ready(3)
    const heroes = team(state, 3)
    sendParty(
      state,
      heroes.map((h) => h.id),
      false,
      true,
    )
    advance(state, 6 * 60 * 60 * 1000, { offline: true })
    const lines = heroes.flatMap((h) => h.history)
    expect(lines.length).toBeGreaterThan(3)
    expect(lines.every((line) => !/[{}]/.test(line))).toBe(true)
    expect(state.ledger.some((entry) => entry.tag === 'moment')).toBe(true)
  })
})

describe('flaws', () => {
  it('a flaw turns into its virtue after enough days of runs, in the same slot', () => {
    const state = ready(4)
    const [a] = team(state, 1)
    a.quirks = ['ratshy', 'packrat']
    const turn = QUIRKS.ratshy.becomes
    expect(turn).toBeDefined()
    let turned = null
    // Many runs on one day count once.
    for (let i = 0; i < 20; i++) turned = turnFlaws(a, 1, false) ?? turned
    expect(turned).toBeNull()
    for (let day = 2; day <= (turn?.days ?? 0); day++) turned = turnFlaws(a, day, false) ?? turned
    expect(turned).toEqual({ from: 'ratshy', to: 'ratwise' })
    expect(a.quirks).toEqual(['ratwise', 'packrat'])
  })

  it('grief comes from a death, not from luck on a clear', () => {
    const state = ready(5)
    const [a] = team(state, 1)
    expect(quirkCandidates(a, { on: 'clear', floor: 2 })).not.toContain('grieving')
    expect(quirkCandidates(a, { on: 'death', floor: 2 })).toContain('grieving')
  })

  it('virtues wait a gap of days; flaws do not', () => {
    const state = ready(6)
    const [a] = team(state, 1)
    a.record.night = 99
    a.lastQuirkAt = state.timeMs
    expect(quirkCandidates(a, { on: 'clear', floor: 2 }, state.timeMs + 1000)).not.toContain('nighteyed')
    expect(quirkCandidates(a, { on: 'clear', floor: 2 }, state.timeMs + 5 * 24 * 3600 * 1000)).toContain('nighteyed')
    expect(quirkCandidates(a, { on: 'injury', floor: 1 })).toContain('ratshy')
  })
})

describe('the shrine', () => {
  it('level 1 leaves a scar, level 2 heals fully', () => {
    const state = ready(7)
    const [a] = team(state, 1)
    a.injuries = ['limp', 'cough']
    state.gold = 500
    expect(tendHero(state, a.id).ok).toBe(false)
    state.buildings.shrine.level = 1
    expect(tendHero(state, a.id).ok).toBe(true)
    expect(a.injuries).toEqual(['cough'])
    expect(a.scars).toEqual(['crookedknee'])
    state.buildings.shrine.level = 2
    a.restUntil = 0
    expect(tendHero(state, a.id).ok).toBe(true)
    expect(a.injuries).toEqual([])
    expect(a.scars).toEqual(['crookedknee'])
  })
})

describe('epithets', () => {
  it('come from the record', () => {
    const state = ready(8)
    const [a] = team(state, 1)
    expect(epithet(state, a)).toBe('')
    a.record.close = 2
    expect(epithet(state, a)).toBe('Twice-returned')
    a.quirks = ['kingbreaker']
    expect(epithet(state, a)).toBe('Kingbreaker')
  })
})
