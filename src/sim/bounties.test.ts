import { describe, expect, it } from 'vitest'
import { BOUNTY } from '../data/balance'
import { tierOf, isGear, ITEM_IDS } from '../data/items'
import { claimBounty, nameInn } from './actions'
import { advance } from './advance'
import { bountyDone, bountyProgress, tickBounties } from './bounties'
import { createGame } from './create'

function ready(seed: number) {
  const state = createGame(seed)
  nameInn(state, 'The Test')
  state.onboard = 'done'
  state.flags.returnedOnce = true
  return state
}

describe('bounty board', () => {
  it('posts one notice per clock, all in the future', () => {
    const state = ready(31)
    tickBounties(state)
    expect(state.bounties.map((b) => b.clock).sort()).toEqual(['daily', 'season', 'short'])
    for (const b of state.bounties) expect(b.expiresAt).toBeGreaterThan(state.timeMs)
    const daily = state.bounties.find((b) => b.clock === 'daily')
    const season = state.bounties.find((b) => b.clock === 'season')
    expect(season && daily && season.expiresAt >= daily.expiresAt).toBe(true)
  })

  it('waits for the street to be set up', () => {
    const state = createGame(32)
    tickBounties(state)
    expect(state.bounties).toHaveLength(0)
  })

  it('counts from when it was posted, and pays gold and kit once', () => {
    const state = ready(33)
    tickBounties(state)
    const daily = state.bounties.find((b) => b.clock === 'daily')
    expect(daily).toBeDefined()
    if (!daily) return
    expect(bountyProgress(state, daily)).toBe(0)
    expect(claimBounty(state, daily.id).ok).toBe(false)
    if (daily.kind === 'floors') state.stats.floors += daily.target
    if (daily.kind === 'gold') state.stats.goldEarned += daily.target
    if (daily.kind === 'runs') state.stats.runs += daily.target
    if (daily.kind === 'flares') state.stats.flaresAnswered += daily.target
    if (daily.kind === 'crafts') state.stats.crafts += daily.target
    expect(bountyDone(state, daily)).toBe(true)
    const gold = state.gold
    const kitBefore = ITEM_IDS.filter(isGear).reduce((n, id) => n + state.stock[id], 0)
    expect(claimBounty(state, daily.id).ok).toBe(true)
    expect(state.gold).toBeGreaterThanOrEqual(gold + BOUNTY.dailyGold)
    const kitAfter = ITEM_IDS.filter(isGear).filter((id) => state.stock[id] > 0)
    expect(kitAfter.length).toBeGreaterThan(0)
    expect(tierOf(kitAfter[0])).toBe(daily.tier)
    expect(ITEM_IDS.filter(isGear).reduce((n, id) => n + state.stock[id], 0)).toBe(kitBefore + daily.kit)
    expect(claimBounty(state, daily.id).ok).toBe(false)
  })

  it('replaces the short notice when its half hour is up', () => {
    const state = ready(34)
    tickBounties(state)
    const first = state.bounties.find((b) => b.clock === 'short')
    advance(state, BOUNTY.shortMs + 2000, { offline: false })
    const next = state.bounties.find((b) => b.clock === 'short')
    expect(next?.id).not.toBe(first?.id)
    expect(state.bounties).toHaveLength(3)
  })
})
