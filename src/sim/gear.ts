import { GARDEN_START, dungeonOfFloor } from '../data/dungeon'
import { GEAR } from '../data/balance'
import { GEAR_SLOTS, ITEM_IDS, ITEMS, RECIPES, gearForSlot, isGear, slotOf, tierOf, type GearSlot, type ItemId } from '../data/items'
import { addItem, qty, takeItem } from './economy'
import { chance, nextRand, pick } from './rng'
import type { ActionResult } from './flares'
import type { GameState, Hero } from './types'

export function attackSchool(hero: Hero) {
  if (!hero.weapon) return 'physical'
  switch (ITEMS[hero.weapon].family) {
    case 'staff': case 'wand': return 'magic'
    case 'bow': case 'crossbow': case 'knives': return 'ranged'
    case 'warhammer': case 'greatsword': return 'physical'
    default: return hero.attackSchool ?? 'physical'
  }
}

export function magicSchool(hero: Hero) {
  if (!hero.offhand || attackSchool(hero) !== 'magic') return null
  const focus = ITEMS[hero.offhand].family
  return focus === 'orb' ? 'Fire' : focus === 'book' ? 'Frost' : null
}

export function twoHanded(hero: Hero): boolean {
  return !!hero.weapon && ['greatsword','warhammer'].includes(ITEMS[hero.weapon].family ?? '')
}

export function fitsOffhand(hero: Hero, id: ItemId): boolean {
  const piece = ITEMS[id]
  if (piece.kind !== 'offhand') return false
  switch (hero.weapon && ITEMS[hero.weapon].family) {
    case 'warhammer': case 'greatsword': return false
    case 'bow': return piece.family === 'arrows'
    case 'crossbow': return piece.family === 'bolts'
    case 'knives': return piece.family === 'coating'
    case 'staff': case 'wand': return piece.family === 'book' || piece.family === 'orb'
    default: return !piece.family || (!!hero.weapon && piece.family === 'dagger')
  }
}

export function stockOptions(state: GameState, slot: GearSlot, hero?: Hero): ItemId[] {
  return ITEM_IDS.filter((id) => ITEMS[id].kind === slot && qty(state, id) > 0 &&
    (slot !== 'offhand' || !hero || fitsOffhand(hero, id)))
    .sort((a, b) => tierOf(a) - tierOf(b))
}

export function worn(hero: Hero, slot: GearSlot): ItemId | null {
  return hero[slot] ?? null
}

/** Everything the hero has on, in slot order. */
export function kitOf(hero: Hero): ItemId[] {
  return GEAR_SLOTS.map((slot) => worn(hero, slot)).filter((id): id is ItemId => id !== null)
}

/** The tier every slot shares, or 0 when the kit is mixed or has a gap. */
export function setTier(hero: Hero): number {
  const tiers = GEAR_SLOTS.filter((slot) => slot !== 'offhand' || !twoHanded(hero)).map((slot) => tierOf(worn(hero, slot)))
  return tiers.every((t) => t > 0 && t === tiers[0]) ? tiers[0] : 0
}

export function kitStats(hero: Hero): { strike: number; guard: number; heart: number } {
  let strike = 0
  let guard = 0
  let heart = 0
  for (const slot of GEAR_SLOTS) {
    const id = worn(hero, slot)
    if (!id) continue
    let s = ITEMS[id].strike
    let g = ITEMS[id].guard
    if (hero.classId === 'mage' && slot === 'weapon' && attackSchool(hero) === 'magic') s *= 1.25
    if (hero.classId === 'striker' && slot === 'weapon') s *= GEAR.strikerWeapon
    if (hero.classId === 'warden' && slot === 'offhand' && !ITEMS[id].family) g *= GEAR.wardenOffhand
    strike += s
    guard += g
    heart += ITEMS[id].heart ?? 0
  }
  return { strike: Math.round(strike), guard: Math.round(guard), heart }
}

/** How much deeper the kit lets a hero go, in floors. */
export function kitReach(hero: Hero): number {
  let reach = 0
  for (const slot of GEAR_SLOTS) {
    const tier = tierOf(worn(hero, slot))
    if (!tier) continue
    if (slot === 'weapon' && twoHanded(hero)) reach += GEAR.reachSide[0] + GEAR.reachSide[1] * tier
    const [base, per] = slot === 'weapon' || slot === 'armour' ? GEAR.reachMain : GEAR.reachSide
    reach += base + per * tier
    if (hero.classId === 'scout' && (slot === 'helm' || slot === 'armour')) reach += GEAR.scoutReach * tier
  }
  return reach
}

function wear(state: GameState, hero: Hero, slot: GearSlot, id: ItemId | null): void {
  const old = worn(hero, slot)
  if (old) addItem(state, old, 1)
  hero[slot] = id
  if (slot === 'weapon') {
    delete hero.attackSchool
    if (hero.offhand && !fitsOffhand(hero, hero.offhand)) wear(state, hero, 'offhand', null)
  }
}

export function equip(state: GameState, heroId: string, itemId: ItemId): ActionResult {
  const hero = state.heroes.find((h) => h.id === heroId)
  if (!hero || hero.status !== 'home') return { ok: false, error: 'They need to be home to change kit.' }
  const slot = slotOf(itemId)
  if (!slot) return { ok: false, error: 'That is not something to wear.' }
  if (slot === 'offhand' && !fitsOffhand(hero, itemId)) return { ok: false, error: 'That does not fit the main hand.' }
  if (!takeItem(state, itemId, 1)) return { ok: false, error: 'It is not in the stockroom.' }
  wear(state, hero, slot, itemId)
  state.rev++
  return { ok: true }
}

export function unequip(state: GameState, heroId: string, slot: GearSlot): ActionResult {
  const hero = state.heroes.find((h) => h.id === heroId)
  if (!hero || hero.status !== 'home') return { ok: false, error: 'They need to be home to change kit.' }
  if (!worn(hero, slot)) return { ok: false, error: 'Nothing to take off.' }
  wear(state, hero, slot, null)
  state.rev++
  return { ok: true }
}

/** The best piece in the stockroom for a slot, or null. */
export function bestInStock(state: GameState, slot: GearSlot, hero?: Hero): ItemId | null {
  const options = stockOptions(state, slot, hero).filter((id) => {
    const current = hero && worn(hero, slot)
    return !current || (slot !== 'weapon' && slot !== 'offhand') || ITEMS[current].family === ITEMS[id].family
  })
  return options.length ? options[options.length - 1] : null
}

/**
 * Hand the best kit in the stockroom to the heroes at home, strongest first.
 * Only ever an upgrade; the old piece goes back on the shelf.
 * Returns how many pieces changed hands.
 */
export function kitOut(state: GameState, heroIds?: string[]): number {
  const heroes = state.heroes
    .filter((h) => h.status === 'home' && (!heroIds || heroIds.includes(h.id)))
    .sort((a, b) => b.level - a.level || b.xp - a.xp)
  let changed = 0
  // Whoever gets the most from a slot is served first: strikers for weapons, wardens for shields, scouts for helms.
  const fond: Partial<Record<GearSlot, Hero['classId']>> = { weapon: 'striker', offhand: 'warden', helm: 'scout' }
  for (const slot of GEAR_SLOTS) {
    const order = [...heroes].sort((a, b) => Number(b.classId === fond[slot]) - Number(a.classId === fond[slot]))
    for (const hero of order) {
      const best = bestInStock(state, slot, hero)
      if (!best || tierOf(best) <= tierOf(worn(hero, slot))) continue
      takeItem(state, best, 1)
      wear(state, hero, slot, best)
      changed += 1
    }
  }
  if (changed) state.rev++
  return changed
}

/** What breaking a piece down returns: half its recipe, at least one ore. */
export function salvageYield(id: ItemId): Partial<Record<ItemId, number>> {
  const recipe = RECIPES.find((r) => r.item === id)
  const out: Partial<Record<ItemId, number>> = {}
  if (recipe) {
    for (const [mat, n] of Object.entries(recipe.cost) as [ItemId, number][]) {
      const back = Math.floor(n * GEAR.salvageKeep)
      if (back > 0) out[mat] = back
    }
  }
  if (!Object.keys(out).length) out.ore = 1
  return out
}

export function salvage(state: GameState, id: ItemId): ActionResult {
  if (!isGear(id)) return { ok: false, error: 'Only kit can be broken down.' }
  if (state.buildings.forge.level < 1) return { ok: false, error: 'Light the forge first.' }
  if (!takeItem(state, id, 1)) return { ok: false, error: 'It is not in the stockroom.' }
  for (const [mat, n] of Object.entries(salvageYield(id)) as [ItemId, number][]) addItem(state, mat, n)
  state.rev++
  return { ok: true }
}

export const REFORGE_COUNT = 3

/** The piece three of `id` reforge into: same slot, one tier up. */
export function reforgeInto(id: ItemId): ItemId | null {
  const slot = slotOf(id)
  if (!slot) return null
  // Drowned kit needs Chapel pearls and saint-glass at the forge; melting crown kit will not make it.
  if (tierOf(id) + 1 > GEAR.reforgeMaxTier) return null
  return gearForSlot(slot, ITEMS[id].family).find((other) => tierOf(other) === tierOf(id) + 1) ?? null
}

/** Melt three pieces of one kind into one piece of the next tier. Uses up spare drops. */
export function reforge(state: GameState, id: ItemId): ActionResult {
  const next = reforgeInto(id)
  if (!next) return { ok: false, error: 'That is as good as it gets.' }
  const recipe = RECIPES.find((r) => r.item === next)
  if (recipe && state.buildings.forge.level < recipe.forge) return { ok: false, error: `Needs forge level ${recipe.forge}.` }
  if (recipe?.crown && !state.loreCrown) return { ok: false, error: 'Drowned kit needs the rusted crown in the hall.' }
  if (qty(state, id) < REFORGE_COUNT) return { ok: false, error: `Reforging takes ${REFORGE_COUNT}.` }
  takeItem(state, id, REFORGE_COUNT)
  addItem(state, next, 1)
  state.stats.crafts += 1
  state.rev++
  return { ok: true }
}

/** Debug: put the first living hero in the next tier's full set (1 to 10, then round again). */
export function debugDress(state: GameState): void {
  const hero = state.heroes.find((h) => h.status !== 'dead' && h.status !== 'retired')
  if (!hero) return
  const next = (setTier(hero) % 10) + 1
  for (const slot of GEAR_SLOTS) hero[slot] = gearForSlot(slot).find((id) => tierOf(id) === next) ?? null
  state.rev++
}

/** Maybe a piece of kit turns up on a cleared floor. */
/** mul scales the drop chance (Shiny-eye and the like). */
export function rollKitDrop(state: GameState, floor: number, boss: boolean, mul = 1): ItemId | null {
  const p = Math.min(0.95, (boss ? GEAR.dropBoss : GEAR.dropBase + GEAR.dropPerFloor * floor) * mul)
  if (!chance(state, p)) return null
  const index = Math.min(GEAR.dropTier.length, Math.max(1, floor)) - 1
  let tier: number = GEAR.dropTier[index]
  if (floor >= GARDEN_START) {
    tier = Math.min(8, 6 + Math.floor((floor - GARDEN_START) / 2))
  } else {
    if (floor >= 6 && nextRand(state) < GEAR.dropLucky) tier += 1
    tier = Math.min(dungeonOfFloor(floor) === 'chapel' ? 5 : 4, tier)
  }
  if (floor>=11 && nextRand(state)<.28) tier=Math.min(9,floor-5)
  const slot = pick(state, GEAR_SLOTS)
  const options = ITEM_IDS.filter((id) => ITEMS[id].kind === slot && tierOf(id) === tier)
  return options.length > 1 ? pick(state, options) : options[0] ?? null
}
