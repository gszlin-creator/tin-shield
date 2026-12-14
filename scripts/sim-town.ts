// Shared visit policy for the original progression bot and campaign comparisons.
import { STREET_ORDER } from '../src/data/buildings'
import { GEAR_SLOTS, ITEMS, ITEM_IDS, RECIPES, isGear, tierOf, type ItemId } from '../src/data/items'
import { claimBounty, craft, hire, sell, upgradeBuilding } from '../src/sim/actions'
import { bountyDone } from '../src/sim/bounties'
import { canCraft, partyCap, recruitCost, upgradeQuote } from '../src/sim/derive'
import { kitOut, reforge, reforgeInto, worn } from '../src/sim/gear'
import type { GameState } from '../src/sim/types'

const keep: Partial<Record<ItemId, number>> = { mushroom: 8, ore: 14, leather: 8, hinge: 6, slime: 4, gloom: 12, pearl: 16, glass: 8, meal: 99, tonic: 99, oil: 4 }

export const tally = { sell: 0, bounty: 0, sellKit: 0 }

export function manageTown(state: GameState, reserveAmber = 0): void {
  let g0 = state.gold
  for (const b of state.bounties) if (!b.claimed && bountyDone(state, b)) claimBounty(state, b.id)
  tally.bounty += state.gold - g0
  // Build and raise, forge first.
  for (const id of ['forge', 'guild', 'tavern', 'market', ...STREET_ORDER] as const) {
    const q = upgradeQuote(state, id)
    if (q?.affordable) upgradeBuilding(state, id)
  }
  // Recruit for unlocked parties.
  const alive = state.heroes.filter((h) => h.status === 'home' || h.status === 'away')
  if (alive.length < partyCap(state) * 4 && state.recruits.length && state.gold >= recruitCost(state)) hire(state, state.recruits[0].id)
  // Forge the best kit someone lacks, then reforge spares and hand it out.
  for (let pass = 0; pass < 6; pass++) {
    for (const slot of GEAR_SLOTS) {
      const need = Math.min(...state.heroes.filter((h) => h.status !== 'dead' && h.status !== 'retired').map((h) => tierOf(worn(h, slot))))
      const recipe = [...RECIPES].reverse().find((r) => ITEMS[r.item].kind === slot && tierOf(r.item) > need && canCraft(state, r))
      if (recipe) craft(state, recipe.id)
    }
  }
  for (const id of ITEM_IDS) if (isGear(id) && reforgeInto(id)) while (state.stock[id] >= 3 && reforge(state, id).ok) { /* melt */ }
  kitOut(state)
  // Sell surplus loot and spare kit below what everyone wears.
  for (const id of ITEM_IDS) {
    const item = ITEMS[id]
    if (!item.sell) continue
    const over = state.stock[id] - (isGear(id) ? 0 : id === 'amber' ? reserveAmber : keep[id] ?? 0)
    g0 = state.gold
    if (over > 0 && !(isGear(id) && state.stock[id] < 3)) sell(state, id, over)
    if (isGear(id)) tally.sellKit += state.gold - g0
    else tally.sell += state.gold - g0
  }
}
