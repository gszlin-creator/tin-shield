import { describe, expect, it } from 'vitest'
import { advance } from './advance'
import { sendParty, nameInn } from './actions'
import { createGame } from './create'
import { buyAndSend, buyAndSendCost } from './flares'

function flareState() {
  const state = createGame(7)
  nameInn(state, 'The Last Lantern')
  sendParty(state, [state.heroes[0].id], true)
  let guard = 0
  while (!state.parties[0]?.flare && guard++ < 120) advance(state, 1000, { offline: false })
  return state
}

describe('buying supplies from the flare window', () => {
  it('buys the missing meal and sends the cart in one tap', () => {
    const state = flareState()
    const party = state.parties[0]
    state.stock.meal = 0
    state.stock.mushroom = 0
    state.gold = 50
    const cost = buyAndSendCost(state, party.flare!, false)
    expect(cost).toBeGreaterThan(0)
    const res = buyAndSend(state, party.id, false)
    expect(res.ok).toBe(true)
    expect(state.gold).toBe(50 - (cost ?? 0))
    expect(party.flare).toBeNull()
    expect(party.courier).toBeTruthy()
  })
  it('refuses when gold is short and changes nothing', () => {
    const state = flareState()
    const party = state.parties[0]
    state.stock.meal = 0
    state.stock.mushroom = 0
    state.gold = 0
    expect(buyAndSend(state, party.id, true).ok).toBe(false)
    expect(party.flare).toBeTruthy()
    expect(state.gold).toBe(0)
  })
})

it('buys a tonic with the last of the runner fare and rejects a repeated tap', () => {
  const state=flareState()
  const party=state.parties[0]
  party.flare!.want='potion'
  state.stock.tonic=0
  const fare=buyAndSendCost(state,party.flare!,true)!
  expect(fare).toBeGreaterThan(buyAndSendCost(state,party.flare!,false)!)
  state.gold=fare
  expect(buyAndSend(state,party.id,true).ok).toBe(true)
  expect(party.courier).toMatchObject({fast:true,item:'tonic'})
  expect(state.stock.tonic).toBe(0)
  expect(state.gold).toBe(0)
  expect(buyAndSend(state,party.id,true).ok).toBe(false)
  expect(state.stats.supplyRuns).toBe(1)
})

it('never buys spare gear from a supply call',()=>{
  const state=flareState()
  const party=state.parties[0]
  party.flare!.want='gear'
  const before=structuredClone(state)
  expect(buyAndSendCost(state,party.flare!,true)).toBeNull()
  expect(buyAndSend(state,party.id,true).ok).toBe(false)
  expect(state).toEqual(before)
})
