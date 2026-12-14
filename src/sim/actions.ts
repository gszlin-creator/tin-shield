import { veteranLevel } from './classes'
import { creditJob } from './work'
import { DUNGEONS, firstFloor, type DungeonId } from '../data/dungeon'
import { availableSlot, roleOf, type Roles } from './formation'
import { MOD, RUN, TRAITS, PATHS } from '../data/balance'
import { BUILDINGS, type BuildingId } from '../data/buildings'
import { ITEMS, RECIPES, type ItemId } from '../data/items'
import { INJURIES, SCARS, SCAR_OF } from '../data/traits'
import { advance } from './advance'
import { buyPrice, dungeonOpen, partyCap, partySlotNote, recipeCost, recruitCost, rosterCap, rosterSize, sellPrice, upgradeQuote } from './derive'
import { addGold, addItem, available, qty, spendGold, takeItem } from './economy'
import { answerFlare, spawnFlare, type ActionResult, type FlareChoice } from './flares'
import { findHero, nextId, remember } from './heroes'
import { say } from './journal'
import { partyName } from './names'
import { syncOnboard } from './onboard'
import { who } from './party'
import { chance } from './rng'
import { dayIndex, msUntilHour } from './time'
import { emptyRecap, emptyStory, type GameState, type Hero, type Party } from './types'

export type { ActionResult, FlareChoice }
export { equip, unequip, kitOut, salvage, reforge } from './gear'
export { setRepeat, cancelOrder } from './orders'
export { claimBounty } from './bounties'
export { answerFlare }

export function nameInn(state: GameState, raw: string): ActionResult {
  const name = raw.replace(/\s+/g, ' ').replace(/[^\p{L}\p{N} '&-]/gu, '').trim().slice(0, 28)
  if (name.length < 2) return { ok: false, error: 'Give the inn at least two letters.' }
  state.innName = name
  if (state.onboard === 'name') state.onboard = 'meet'
  say(state, null, `You hung a new sign: ${name}.`, 'street')
  state.rev++
  return { ok: true }
}

export function acknowledgeMeet(state: GameState): void {
  if (state.onboard === 'meet') {
    state.onboard = 'send'
    state.rev++
  }
}

export function dismissBell(state: GameState, notify: boolean): void {
  state.flags.bellDismissed = true
  state.flags.notifyFlares = notify
  syncOnboard(state)
  say(
    state,
    null,
    notify
      ? 'The lantern will remember that you want to be rung. This prototype only stores the choice.'
      : 'The lantern stays quiet. You can still read every flare on the board.',
    'street',
  )
  state.rev++
}

export function sendParty(state: GameState, heroIds: string[], bold: boolean, repeat = false, dungeon: DungeonId = 'cellars', roles?: Roles): ActionResult {
  if (state.onboard === 'name') return { ok: false, error: 'Hang the sign first.' }
  if (!dungeonOpen(state, dungeon)) return { ok: false, error: dungeon==='gardens'?'Silence the Drowned Abbess to enter the Poison Gardens.':'The Sunken Chapel opens once the Cellar King has fallen.' }
  const unique = [...new Set(heroIds)]
  if (unique.length < 1 || unique.length > PATHS.formationSize) return { ok: false, error: 'A party is one to four heroes.' }
  if (state.parties.length >= partyCap(state)) {
    return { ok: false, error: partySlotNote(state) }
  }
  const heroes: Hero[] = []
  for (const id of unique) {
    const hero = findHero(state, id)
    if (!hero || hero.post || hero.status !== 'home') return { ok: false, error: 'Someone in that party is not at home.' }
    if (hero.nextPath) return {ok:false,error:'Wait for '+hero.shortName+' to change class or cancel it in the class book.'}
    heroes.push(hero)
  }
  const food = Math.min(2, qty(state, 'meal'))
  const potions = Math.min(1, qty(state, 'tonic'))
  if (food) takeItem(state, 'meal', food)
  if (potions) takeItem(state, 'tonic', potions)
  for (const hero of heroes) {
    hero.status = 'away'
    hero.restUntil = 0
  }
  const tutorial = !state.flags.returnedOnce && !state.parties.some((p) => p.tutorial)
  const party: Party = {
    slot: availableSlot(state.parties),
    id: nextId(state, 'p'),
    name: freshPartyName(state, heroes.map((h) => h.id)),
    heroIds: heroes.map((h) => h.id),
    roles: Object.fromEntries(heroes.map(h=>[h.id,roleOf(h,roles)])),
    bold: bold && !state.safeMode,
    tutorial,
    phase: 'marching',
    floor: firstFloor(dungeon),
    progress: 0,
    travelled: 0,
    supplies: { food, potions, gear: 0 },
    loot: [],
    gold: 0,
    flare: null,
    nextFlareAt: -1,
    planned: null,
    hadFlare: false,
    courier: null,
    mods: { power: 0, loot: 0, injury: 0 },
    cope: 0,
    shield: 0,
    why: '',
    notice: null,
    bruises: [],
    chatter: [],
    story: { ...emptyStory(), rough: ['rain', 'fog', 'snow', 'storm'].includes(state.weather) },
    repeat,
    dungeon,
  }
  state.orders = state.orders.filter((order) => !order.heroIds.some((id) => party.heroIds.includes(id)))
  state.parties.push(party)
  if (state.onboard === 'meet' || state.onboard === 'send') state.onboard = 'flare'
  say(state, null, `${party.name} left for ${DUNGEONS[dungeon].name.replace(/^The /, 'the ')}: ${who(heroes)}.`, 'moment')
  state.rev++
  return { ok: true }
}

function rosterKey(ids: string[]): string {
  return [...ids].sort().join('|')
}

function freshPartyName(state: GameState, ids: string[]): string {
  const key = rosterKey(ids)
  const kept = state.rosterNames[key]
  if (kept) return kept
  const used = new Set([...state.parties.map((p) => p.name), ...Object.values(state.rosterNames)])
  let name = partyName(state)
  for (let i = 0; i < 8 && used.has(name); i++) name = partyName(state)
  state.rosterNames[key] = name
  return name
}

export function upgradeBuilding(state: GameState, id: BuildingId): ActionResult {
  const quote = upgradeQuote(state, id)
  if (!quote) return { ok: false, error: 'That building is as tall as it gets.' }
  if (quote.locked) return { ok: false, error: quote.note || 'That plot is locked.' }
  if (state.gold < quote.gold) return { ok: false, error: 'Not enough gold.' }
  for (const [item, n] of Object.entries(quote.materials)) {
    if (available(state, item as ItemId, id) < (n ?? 0)) return { ok: false, error: 'Check materials and reservations in Stock.' }
  }
  spendGold(state, quote.gold)
  for (const [item, n] of Object.entries(quote.materials)) takeItem(state, item as ItemId, n ?? 0, id)
  state.projects = state.projects.filter(p=>p!==id)
  const building = state.buildings[id]
  building.upgradingTo = quote.next
  building.upgradeDoneAt = state.timeMs + RUN.upgradeMs
  if (id === 'forge') state.flags.forgeStarted = true
  say(state, null, `Scaffolding went up on the ${BUILDINGS[id].name.toLowerCase()}.`, 'street')
  syncOnboard(state)
  state.rev++
  return { ok: true }
}

export function craft(state: GameState, recipeId: string): ActionResult {
  const recipe = RECIPES.find((r) => r.id === recipeId)
  if (!recipe) return { ok: false, error: 'No such recipe.' }
  if (state.buildings.forge.level < recipe.forge) return { ok: false, error: 'The forge is not hot enough for that.' }
  if (recipe.crown && !state.loreCrown) return { ok: false, error: 'Drowned kit needs the rusted crown in the hall.' }
  const cost = recipeCost(state, recipe)
  for (const [item, n] of Object.entries(cost)) {
    if (available(state, item as ItemId) < (n ?? 0)) return { ok: false, error: 'Short on materials.' }
  }
  for (const [item, n] of Object.entries(cost)) takeItem(state, item as ItemId, n ?? 0)
  addItem(state, recipe.item, 1)
  creditJob(state,'forge')
  state.stats.crafts += 1
  state.guild.xp += 2
  say(state, null, `The forge turned out a ${ITEMS[recipe.item].name.toLowerCase()}.`, 'street')
  state.rev++
  return { ok: true }
}

export function sell(state: GameState, id: ItemId, count: number): ActionResult {
  const price = sellPrice(state, id)
  if (!price) return { ok: false, error: 'The market will not buy that.' }
  const n = Math.max(1, Math.floor(count))
  if (!takeItem(state, id, n)) return { ok: false, error: 'Not enough in the stockroom.' }
  addGold(state, price * n, null, 'sell')
  creditJob(state,'market')
  state.rev++
  return { ok: true }
}

export function buy(state: GameState, id: ItemId, count: number): ActionResult {
  const price = buyPrice(state, id)
  if (!price) return { ok: false, error: 'The market does not stock that.' }
  const n = Math.max(1, Math.floor(count))
  const total = price * n
  if (!spendGold(state, total)) return { ok: false, error: 'Not enough gold.' }
  addItem(state, id, n)
  state.rev++
  return { ok: true }
}

export function nudgePrice(state: GameState): ActionResult {
  const today = dayIndex(state.timeMs)
  if (state.marketNudgeDay === today) return { ok: false, error: 'You already had a word with the stall today.' }
  state.marketNudgeDay = today
  const up = chance(state, 0.55)
  state.marketMod = up ? MOD.nudgeUp : -MOD.nudgeDown
  state.marketFace = up ? 'pleased' : 'put-off'
  const pct = Math.round(Math.abs(state.marketMod) * 100)
  say(
    state,
    null,
    up
      ? `You mentioned the rats. Buyers are paying ${pct}% more until dawn.`
      : `You mentioned the rats. Buyers walked off. Prices are ${pct}% lower until dawn.`,
    'street',
  )
  state.rev++
  return { ok: true }
}

export function clearNotice(state: GameState, partyId: string): void {
  const party = state.parties.find((p) => p.id === partyId)
  if (!party) return
  party.notice = null
  state.rev++
}

export function dismissLevels(state: GameState): void {
  state.pendingLevels = []
  state.rev++
}

export function hire(state: GameState, heroId: string): ActionResult {
  const index = state.recruits.findIndex((h) => h.id === heroId)
  if (index < 0) return { ok: false, error: 'That recruit has moved on.' }
  if (rosterSize(state) >= rosterCap(state)) {
    return { ok: false, error: 'The hall is full.' }
  }
  const cost = recruitCost(state)
  if (!spendGold(state, cost)) return { ok: false, error: `Hiring costs ${cost} gold.` }
  const [hero] = state.recruits.splice(index, 1)
  state.heroes.push(hero)
  creditJob(state,'tavern')
  state.stats.hires += 1
  state.season.hired += 1
  state.guild.xp += 6
  say(state, null, `${hero.name} took a stool and a key to the side door.`, 'moment')
  state.rev++
  return { ok: true }
}

export function retire(state: GameState, heroId: string): ActionResult {
  const hero = findHero(state, heroId)
  if (!hero || hero.post || hero.status !== 'home') return { ok: false, error: 'They need to be home.' }
  if (veteranLevel(hero) < 4 && hero.injuries.length < 2) {
    return { ok: false, error: 'Retirement waits on a few levels, or on hurts that will not heal.' }
  }
  hero.status = 'retired'
  hero.restUntil = 0
  state.legacy.plaques.push({ name: hero.name, note: 'Hung up the lantern and took a stool by the fire.' })
  if (state.legacy.plaques.length % 2 === 0) state.legacy.gold += 0.02
  else state.legacy.rest += 0.03
  say(state, null, `${hero.name} retired into the guild hall. The street is a little steadier.`, 'moment')
  state.rev++
  return { ok: true }
}

export function setStanding(state: GameState, key: 'food' | 'potion' | 'gear', on: boolean): void {
  if (!state.standing.unlocked) return
  state.standing[key] = on
  state.rev++
}

export function debugGold(state: GameState, amount: number): void {
  state.gold = Math.max(0, state.gold + amount)
  state.rev++
}

export function debugCrown(state: GameState): void {
  state.stats.king = true
  state.stats.deepest = Math.max(state.stats.deepest, 5)
  state.loreCrown = true
  state.stock.crown = Math.max(1, state.stock.crown)
  state.rev++
}

export function debugStock(state: GameState): void {
  state.stock.meal += 4
  state.stock.tonic += 3
  state.stock.ore += 4
  state.stock.leather += 3
  state.rev++
}

export function jumpToHour(state: GameState, hour: number) {
  return advance(state, msUntilHour(state.timeMs, hour), { offline: false })
}

export function simulateHours(state: GameState, hours: number) {
  const ms = Math.max(0, hours) * 60 * 60 * 1000
  return advance(state, ms, { offline: true })
}

export function forceFlare(state: GameState): boolean {
  const party = state.parties.find((p) => p.phase === 'delving') ?? state.parties[0]
  if (!party) return false
  if (party.phase !== 'delving') {
    party.phase = 'delving'
    party.floor = Math.max(1, party.floor || 1)
    party.progress = 0.45
  }
  party.flare = null
  party.planned = null
  party.nextFlareAt = -1
  spawnFlare(state, party, emptyRecap(false, 0))
  state.rev++
  return Boolean(party.flare)
}

/** What tending this hero at the shrine would do now, or why it cannot. */
export function tendQuote(state: GameState, hero: Hero): { ok: boolean; gold: number; full: boolean; note: string } {
  const level = state.buildings.shrine.level
  const gold = TRAITS.tendGold[Math.min(level, TRAITS.tendGold.length - 1)] ?? 0
  const full = level >= 2
  if (!hero.injuries.length) return { ok: false, gold, full, note: 'Nothing lasting to tend.' }
  if (level < 1) return { ok: false, gold, full, note: 'The old shrine is not built yet.' }
  if (hero.status !== 'home') return { ok: false, gold, full, note: 'Only a hero at home can be tended.' }
  if (state.gold < gold) return { ok: false, gold, full, note: `Tending costs ${gold} gold.` }
  return { ok: true, gold, full, note: full ? 'Heals one lasting hurt fully.' : 'Heals one lasting hurt, leaving a scar.' }
}

/** Shrine tending: level 1 turns a lasting injury into a scar, level 2 heals it fully. Costs gold and a rest. */
export function tendHero(state: GameState, heroId: string): ActionResult {
  const hero = findHero(state, heroId)
  if (!hero) return { ok: false, error: 'No such hero.' }
  const quote = tendQuote(state, hero)
  if (!quote.ok) return { ok: false, error: quote.note }
  if (!spendGold(state, quote.gold)) return { ok: false, error: `Tending costs ${quote.gold} gold.` }
  const id = hero.injuries.shift()
  if (!id) return { ok: false, error: 'Nothing lasting to tend.' }
  creditJob(state,'shrine')
  let text = `The shrine took ${INJURIES[id].name.toLowerCase()} off ${hero.shortName}.`
  if (!quote.full) {
    const scar = SCAR_OF[id]
    hero.scars = [...(hero.scars ?? []).filter((s) => s !== scar), scar]
    text = `The shrine eased ${hero.shortName}'s ${INJURIES[id].name.toLowerCase()}. It left a mark: ${SCARS[scar].name}.`
  }
  hero.restUntil = Math.max(hero.restUntil, state.timeMs + TRAITS.tendRestMs)
  remember(hero, quote.full ? `Was healed at the old shrine.` : `Was tended at the old shrine, and kept the scar.`)
  say(state, null, text, 'street')
  state.rev++
  return { ok: true }
}
