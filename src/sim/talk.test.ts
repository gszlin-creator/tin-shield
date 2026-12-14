import { describe, expect, it } from 'vitest'
import { ARCHETYPE_IDS } from '../data/personalities'
import { SPECIES_IDS } from '../data/species'
import type { Situation } from '../data/talk'
import { nameInn } from './actions'
import { createGame } from './create'
import { makeHero } from './heroes'
import { allLines, talk } from './talk'
import type { GameState } from './types'

const CORE: Situation[] = ['supply', 'extraction', 'support', 'retreat', 'cope', 'home', 'clear', 'boss', 'injured', 'quirk', 'levelup', 'mourn']

function game(): GameState {
  const state = createGame(3)
  nameInn(state, 'The Test')
  return state
}

describe('the line library', () => {
  it('has a line for every archetype in every situation, alone or in company', () => {
    const state = game()
    for (const archetype of ARCHETYPE_IDS) {
      const hero = makeHero(state, { archetype })
      const friend = makeHero(state)
      for (const at of CORE) {
        expect(talk(state, hero, at, { party: [hero] }), `${archetype} ${at} solo`).not.toBe('')
        expect(talk(state, hero, at, { party: [hero, friend], floor: 3 }), `${archetype} ${at}`).not.toBe('')
      }
    }
  })

  it('fills every slot and never names a missing friend', () => {
    const state = game()
    for (const species of SPECIES_IDS) {
      const hero = makeHero(state, { species })
      hero.quirks = ['brightkettle', 'kinguard']
      hero.injuries = ['cough']
      for (let t = 0; t < 40; t++) {
        state.timeMs += 61_000
        for (const at of CORE) {
          const solo = talk(state, hero, at, { party: [hero], floor: 1 + (t % 8), tags: ['hungry'] })
          expect(solo).not.toMatch(/[{}]/)
          expect(solo).not.toContain('the lamp,')
        }
      }
    }
  })

  it('a hero does not repeat their last few lines', () => {
    const state = game()
    const hero = makeHero(state, { archetype: 'sunny' })
    const said: string[] = []
    for (let i = 0; i < 6; i++) {
      state.timeMs += 1000
      said.push(talk(state, hero, 'home', { party: [hero] }))
    }
    expect(new Set(said).size).toBe(said.length)
  })

  it('quirks and floors show up in what heroes say', () => {
    const state = game()
    const hero = makeHero(state, { archetype: 'bold' })
    hero.quirks = ['ratwise']
    const quirkLines = new Set(allLines().filter((l) => l.when?.includes('quirk:ratwise')).map((l) => l.text))
    let heard = 0
    for (let i = 0; i < 60; i++) {
      state.timeMs += 7000
      if (quirkLines.has(talk(state, hero, 'clear', { party: [hero], floor: 1 }))) heard++
    }
    expect(heard).toBeGreaterThan(5)
  })

  it('is big', () => {
    expect(allLines().length).toBeGreaterThanOrEqual(450)
  })
})
