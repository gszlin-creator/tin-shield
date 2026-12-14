import { findHero } from './heroes'
import { say } from './journal'
import type { ActionResult } from './flares'
import type { GameState, Order, Party, Recap } from './types'

/**
 * Standing orders: a party marked to keep going walks back into the Cellars
 * on its own once everyone is home and rested. This is what lets the street
 * run while the player is away.
 */

/** Called by arriveHome. Keeps the order if everyone came back. */
export function queueOrder(state: GameState, party: Party, recap: Recap | null): void {
  if (!party.repeat) return
  const lost = party.heroIds.some((id) => {
    const hero = findHero(state, id)
    return !hero || hero.status === 'dead' || hero.status === 'retired'
  })
  if (lost) {
    say(state, recap, `${party.name} will not go back down on its own. Someone is missing.`, 'moment', { offlineToo: true })
    return
  }
  state.orders = state.orders.filter((order) => order.name !== party.name)
  state.orders.push({ roles: party.roles, heroIds: [...party.heroIds], bold: party.bold, name: party.name, dungeon: party.dungeon })
}

/** Send every order whose heroes are home and rested, while there is room on the board. */
export function tickOrders(state: GameState, send: (order: Order) => ActionResult, recap: Recap | null): void {
  if (!state.orders.length) return
  for (const order of [...state.orders]) {
    const heroes = order.heroIds.map((id) => findHero(state, id))
    if (heroes.some((h) => !h || h.status === 'dead' || h.status === 'retired')) {
      state.orders = state.orders.filter((o) => o !== order)
      continue
    }
    if (heroes.some((h) => !h || h.status !== 'home' || h.restUntil > 0)) continue
    if (heroes.some((h) => h && h.hp < h.heart * 0.5)) continue
    const result = send(order)
    if (!result.ok) continue
    const party = state.parties[state.parties.length - 1]
    if (party) party.repeat = true
    if (recap) recap.moments.push(`${order.name} went back down on its own.`)
  }
}

export function setRepeat(state: GameState, partyId: string, on: boolean): ActionResult {
  const party = state.parties.find((p) => p.id === partyId)
  if (!party) return { ok: false, error: 'That party is not out.' }
  party.repeat = on
  state.rev++
  return { ok: true }
}

export function cancelOrder(state: GameState, name: string): ActionResult {
  const before = state.orders.length
  state.orders = state.orders.filter((order) => order.name !== name)
  if (state.orders.length === before) return { ok: false, error: 'No such standing order.' }
  state.rev++
  return { ok: true }
}
