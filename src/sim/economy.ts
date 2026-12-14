import { BUILDINGS, type BuildingId } from '../data/buildings'
import { ITEM_IDS, ITEMS, isGear, tierOf, type ItemId } from '../data/items'
import type { GameState, Recap } from './types'

export function addGold(state: GameState, amount: number, recap: Recap | null, source: 'loot' | 'tavern' | 'sell'): number {
  if (amount <= 0) return 0
  state.purse += amount
  const whole = Math.floor(state.purse + 1e-6)
  if (whole <= 0) return 0
  state.purse -= whole
  state.gold += whole
  state.stats.goldEarned += whole
  state.today.gold += whole
  if (source === 'tavern') state.today.tavern += whole
  if (recap && source !== 'sell') {
    recap.gold += whole
    if (source === 'tavern') recap.tavern += whole
  }
  return whole
}

export function spendGold(state: GameState, amount: number): boolean {
  const cost = Math.ceil(amount)
  if (cost <= 0) return true
  if (state.gold < cost) return false
  state.gold -= cost
  return true
}

export function qty(state: GameState, id: ItemId): number {
  return state.stock[id] ?? 0
}

export function addItem(state: GameState, id: ItemId, n: number, recap?: Recap | null): void {
  if (n <= 0) return
  state.stock[id] = qty(state, id) + n
  if (recap) recap.items[id] = (recap.items[id] ?? 0) + n
  if (id === 'crown') state.loreCrown = true
}

// A project holds its next upgrade costs as stock arrives. Earlier requests have priority.
export function available(s: GameState, id: ItemId, building?: BuildingId): number {
  let free = qty(s,id)
  for (const plot of s.projects) {
    if (plot === building) break
    const b = s.buildings[plot]
    if (!b.upgradingTo) free -= BUILDINGS[plot].materials[b.level+1]?.[id] ?? 0
  }
  return Math.max(0,free)
}

export function toggleProject(s: GameState, id: BuildingId) {
  if (s.projects.includes(id)) s.projects = s.projects.filter(p=>p!==id)
  else {
    const b = s.buildings[id]
    if (!b.upgradingTo && Object.keys(BUILDINGS[id].materials[b.level+1] ?? {}).length) s.projects.push(id)
  }
  s.rev++
}

export function takeItem(state: GameState, id: ItemId, n: number, building?: BuildingId): boolean {
  if (available(state, id, building) < n) return false
  state.stock[id] -= n
  return true
}

export function spareGear(state: GameState): ItemId | null {
  // The best spare piece goes down the stair: highest tier first, weapons and coats before hats.
  const order = ITEM_IDS.filter((id) => isGear(id) && tierOf(id)<10 && qty(state, id) > 0).sort(
    (a, b) => tierOf(b) - tierOf(a) || mainFirst(a) - mainFirst(b),
  )
  return order[0] ?? null
}

function mainFirst(id: ItemId): number {
  const kind = ITEMS[id].kind
  return kind === 'weapon' || kind === 'armour' ? 0 : 1
}
