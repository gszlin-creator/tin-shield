import { describe, expect, it } from 'vitest'
import { cancelOrder, nameInn, sendParty, setRepeat } from './actions'
import { advance } from './advance'
import { createGame } from './create'
import { parseSave, serialize } from './save'

function ready(seed: number) {
  const state = createGame(seed)
  nameInn(state, 'The Test')
  state.flags.returnedOnce = true
  state.onboard = 'done'
  return state
}

describe('standing orders', () => {
  it('a repeating party goes back down on its own while you are away', () => {
    const state = ready(21)
    const hero = state.heroes[0]
    expect(sendParty(state, [hero.id], false, true).ok).toBe(true)
    advance(state, 3 * 60 * 60 * 1000, { offline: true })
    expect(state.stats.runs).toBeGreaterThanOrEqual(3)
    expect(hero.status === 'away' || state.orders.length === 1).toBe(true)
  })

  it('a normal party comes home and stays', () => {
    const state = ready(22)
    sendParty(state, [state.heroes[0].id], false)
    advance(state, 3 * 60 * 60 * 1000, { offline: true })
    expect(state.stats.runs).toBe(1)
    expect(state.orders).toHaveLength(0)
  })

  it('can be switched off mid-run, or cancelled at home', () => {
    const state = ready(23)
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false, true)
    const party = state.parties[0]
    expect(setRepeat(state, party.id, false).ok).toBe(true)
    advance(state, 2 * 60 * 60 * 1000, { offline: true })
    expect(state.stats.runs).toBe(1)

    sendParty(state, [hero.id], false, true)
    let guard = 0
    while (!state.orders.length && guard++ < 4 * 60 * 60) advance(state, 1000, { offline: true })
    expect(state.orders).toHaveLength(1)
    expect(cancelOrder(state, state.orders[0].name).ok).toBe(true)
    const runs = state.stats.runs
    advance(state, 60 * 60 * 1000, { offline: true })
    expect(state.stats.runs).toBe(runs)
  })

  it('drops the order when a hero is lost', () => {
    const state = ready(24)
    const hero = state.heroes[0]
    sendParty(state, [hero.id], false, true)
    let guard = 0
    while (!state.orders.length && guard++ < 4 * 60 * 60) advance(state, 1000, { offline: true })
    hero.status = 'dead'
    advance(state, 5000, { offline: true })
    expect(state.orders).toHaveLength(0)
  })

  it('old saves load with no orders', () => {
    const state = ready(25)
    const raw = JSON.parse(serialize(state, 0)) as { state: Record<string, unknown> }
    delete raw.state.orders
    const loaded = parseSave(JSON.stringify(raw), 0)
    expect(loaded?.state.orders).toEqual([])
  })
})
