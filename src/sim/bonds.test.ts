import { describe, expect, it } from 'vitest'
import { BONDS } from '../data/balance'
import { nameInn, sendParty } from './actions'
import { advance } from './advance'
import { addBond, addRivalry, areClose, areFriends, areRivals, friendPower, hasRivals } from './bonds'
import { createGame } from './create'
import { makeHero } from './heroes'
import { talk } from './talk'
import type { GameState, Hero } from './types'

function ready(seed: number): GameState {
  const state = createGame(seed)
  nameInn(state, 'The Test')
  state.flags.returnedOnce = true
  state.onboard = 'done'
  return state
}

function team(state: GameState, n: number, archetype?: Hero['archetype']): Hero[] {
  while (state.heroes.length < n) state.heroes.push(makeHero(state, archetype ? { archetype } : undefined))
  return state.heroes.slice(0, n)
}

describe('bonds and rivalries', () => {
  it('heroes who delve together become friends', () => {
    const state = ready(1)
    const heroes = team(state, 2)
    sendParty(
      state,
      heroes.map((h) => h.id),
      false,
      true,
    )
    advance(state, 4 * 60 * 60 * 1000, { offline: true })
    expect(areFriends(heroes[0], heroes[1])).toBe(true)
    expect(state.ledger.some((l) => l.text.includes('friends'))).toBe(true)
  })

  it('friends add power; close friends are announced once', () => {
    const state = ready(2)
    const [a, b] = team(state, 2)
    expect(friendPower(a, [a, b])).toBe(1)
    addBond(state, null, a, b, BONDS.friend, null)
    expect(friendPower(a, [a, b])).toBeCloseTo(1 + BONDS.friendPower)
    addBond(state, null, a, b, BONDS.close, null)
    expect(areClose(a, b)).toBe(true)
    expect(a.history.filter((h) => h.includes('walk into the dark'))).toHaveLength(1)
  })

  it('rivals race and tease, and nobody loses morale for it', () => {
    const state = ready(3)
    const [a, b] = team(state, 2)
    const morale = [a.morale, b.morale]
    addRivalry(state, null, a, b, BONDS.rival, null)
    expect(areRivals(a, b)).toBe(true)
    expect(hasRivals([a, b])).toBe(true)
    expect([a.morale, b.morale]).toEqual(morale)
    const said = talk(state, a, 'clear', { party: [a, b], floor: 2 })
    expect(said.length).toBeGreaterThan(0)
  })

  it('a friend is the one named in lines', () => {
    const state = ready(4)
    const [a, b, c] = team(state, 3)
    addBond(state, null, a, c, BONDS.friend, null)
    let named = 0
    for (let i = 0; i < 30; i++) {
      state.timeMs += 5000
      const line = talk(state, a, 'clear', { party: [a, b, c], floor: 2 })
      if (line.includes(c.shortName)) named++
      expect(line.includes(b.shortName) && !line.includes(c.shortName) && line.includes('{')).toBe(false)
    }
    expect(named).toBeGreaterThan(3)
  })
})
