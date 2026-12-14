import { describe, expect, it } from 'vitest'
import { floorXp } from '../data/balance'
import { ABBESS_FLOOR, ALL_FLOORS, DUNGEONS, dungeonOfFloor, floorDef } from '../data/dungeon'
import { GEAR_SLOTS, gearForSlot, tierOf } from '../data/items'
import { nameInn, sendParty } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { dungeonOpen, nextPartySlotLevel, partyCap, partySlotNote, steadyFloor } from './derive'
import { makeHero } from './heroes'
import { parseSave, serialize } from './save'
import type { GameState } from './types'

function veteran(seed: number): GameState {
  const state = createGame(seed)
  nameInn(state, 'The Bell')
  state.flags.returnedOnce = true
  state.onboard = 'done'
  while (state.heroes.length < 4) state.heroes.push(makeHero(state))
  for (const hero of state.heroes) {
    hero.level = 40
    hero.morale = 100
    for (const slot of GEAR_SLOTS) hero[slot] = gearForSlot(slot).find((id) => tierOf(id) === 5) ?? null
  }
  return state
}

describe('the Sunken Chapel', () => {
  it('rewards Chapel training without buffing retreats, the boss or adjacent regions', () => {
    for (let n=8; n<=15; n++) {
      const base=4+n
      expect(floorXp(n,true)).toBe(base+(n>=9 && n<=13 ? 5 : 0))
      expect(floorXp(n,false)).toBe(Math.ceil(base*.4))
    }
  })

  it('numbers its floors after the Cellars, ending at the Abbess', () => {
    expect(ALL_FLOORS.map((f) => f.n)).toEqual(ALL_FLOORS.map((_, i) => i + 1))
    expect(DUNGEONS.chapel.floors[0].n).toBe(9)
    expect(floorDef(ABBESS_FLOOR).boss).toBe(true)
    expect(dungeonOfFloor(8)).toBe('cellars')
    expect(dungeonOfFloor(9)).toBe('chapel')
  })

  it('stays shut until the Cellar King falls', () => {
    const state = veteran(31)
    const ids = [state.heroes[0].id]
    expect(dungeonOpen(state, 'chapel')).toBe(false)
    expect(sendParty(state, ids, false, false, 'chapel').ok).toBe(false)
    state.stats.king = true
    expect(sendParty(state, ids, false, false, 'chapel').ok).toBe(true)
    expect(state.parties[0].dungeon).toBe('chapel')
    expect(state.parties[0].floor).toBe(9)
  })

  it('a strong party starts at the narthex and silences the Abbess', () => {
    const state = veteran(32)
    state.stats.king = true
    const heroes = state.heroes.filter((h) => h.status === 'home')
    expect(steadyFloor(state, heroes, 'chapel')).toBeGreaterThanOrEqual(9)
    sendParty(state, heroes.map((h) => h.id), false, false, 'chapel')
    advance(state, 2 * 60 * 60 * 1000, { offline: false })
    expect(state.stats.abbess).toBe(true)
    expect(state.stats.deepest).toBe(ABBESS_FLOOR)
  })

  it('a standing order remembers the zone', () => {
    const state = veteran(33)
    state.stats.king = true
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false, true, 'chapel')
    advance(state, 4 * 60 * 60 * 1000, { offline: true })
    const out = state.parties.find((p) => p.heroIds.includes(hero.id))
    const order = state.orders.find((o) => o.heroIds.includes(hero.id))
    expect(out?.dungeon ?? order?.dungeon).toBe('chapel')
    expect(state.stats.runs).toBeGreaterThanOrEqual(2)
  })

  it('old saves default parties and orders to the Cellars', () => {
    const state = veteran(34)
    sendParty(state, [state.heroes[0].id], false)
    const raw = JSON.parse(serialize(state, 0)) as { state: { parties: Record<string, unknown>[]; stats: Record<string, unknown> } }
    delete raw.state.parties[0].dungeon
    delete raw.state.stats.abbess
    const back = parseSave(JSON.stringify(raw), 0)
    expect(back?.state.parties[0].dungeon).toBe('cellars')
    expect(back?.state.stats.abbess).toBe(false)
  })
})

describe('party slots', () => {
  it('a third party slot comes with the top guild hall, and the refusal says so', () => {
    const state = createGame(41)
    nameInn(state, 'Slots')
    expect(partyCap(state)).toBe(1)
    expect(nextPartySlotLevel(state)).toBe(2)
    state.buildings.guild.level = 2
    expect(partyCap(state)).toBe(2)
    expect(partySlotNote(state)).toMatch(/level 3/)
    state.buildings.guild.level = 3
    expect(partyCap(state)).toBe(3)
    expect(nextPartySlotLevel(state)).toBeNull()
    state.buildings.guild.level = 1
    while (state.heroes.length < 2) state.heroes.push(makeHero(state))
    expect(sendParty(state, [state.heroes[0].id], false).ok).toBe(true)
    const refused = sendParty(state, [state.heroes[1].id], false)
    expect(refused.ok).toBe(false)
    expect(refused.ok ? '' : refused.error).toMatch(/guild hall to level 2/)
  })
})
