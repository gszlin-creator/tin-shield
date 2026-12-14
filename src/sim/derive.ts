import { veteranLevel } from './classes'
import { formation, type Roles } from './formation'
import { PATHS, BONDS, GEAR, MOD, RUN, TIME, guildXpNeed } from '../data/balance'
import { BUILDINGS, STREET_ORDER, SYNERGIES, type BuildingId } from '../data/buildings'
import { GUILD_TITLES } from '../data/classes'
import { ABBESS_FLOOR, DUNGEONS, floorDef, type DungeonId } from '../data/dungeon'
import { ITEMS, RECIPES, type ItemId, type Recipe } from '../data/items'
import { ARCHETYPES } from '../data/personalities'
import { WEATHER_INFO, WEATHER_WEIGHTS, type WeatherId } from '../data/weather'
import { available, qty } from './economy'
import { kitReach, kitStats, setTier } from './gear'
import { findHero } from './heroes'
import { nextRand, type RngState } from './rng'
import { ctxFor, partyMul, selfAdd, selfMul, type TraitCtx } from './traits'
import { friendPower, hasRivals } from './ties'
import { dayIndex, isNight, seasonOf } from './time'
import type { GameState, GoalView, Hero, Party } from './types'
import { living } from './types'

export function rollWeather(rng: RngState, season: ReturnType<typeof seasonOf>): WeatherId {
  const weights = WEATHER_WEIGHTS[season]
  const entries = Object.entries(weights) as [WeatherId, number][]
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  let roll = nextRand(rng) * total
  for (const [id, w] of entries) {
    roll -= w
    if (roll <= 0 && w > 0) return id
  }
  return 'clear'
}

export function courierWeather(weather: WeatherId): number {
  if (weather === 'rain') return MOD.rainCourier
  if (weather === 'snow') return MOD.snowCourier
  if (weather === 'storm') return MOD.stormCourier
  if (weather === 'fog') return MOD.fogCourier
  if (weather === 'cloudy') return MOD.cloudyCourier
  return 1
}

export function incomeWeather(weather: WeatherId): number {
  if (weather === 'rain') return MOD.rainIncome
  if (weather === 'snow') return MOD.snowIncome
  if (weather === 'storm') return MOD.stormIncome
  return 1
}

export function threatWeather(weather: WeatherId): number {
  if (weather === 'fog') return MOD.fogThreat
  if (weather === 'storm') return MOD.stormThreat
  if (weather === 'rain') return MOD.rainThreat
  return 1
}

export function hearthLit(state: GameState): boolean {
  return state.buildings.guild.level >= 1 && state.buildings.tavern.level >= 1
}

export function tradeHeat(state: GameState): boolean {
  return state.buildings.forge.level >= 1 && state.buildings.market.level >= 1
}

export function activeSynergies(state: GameState): { name: string; detail: string }[] {
  return SYNERGIES.filter((s) => {
    if (s.a === 'guild') return hearthLit(state)
    if (s.a === 'forge') return tradeHeat(state)
    return state.buildings[s.a].level >= 1 && state.buildings[s.b].level >= 1
  }).map((s) => ({ name: s.name, detail: s.detail }))
}

export function sellPrice(state: GameState, id: ItemId): number {
  const item = ITEMS[id]
  if (!item.sell) return 0
  let price = item.sell
  const market = state.buildings.market.level
  price *= 1 + MOD.marketLevelSell * Math.max(0, market - 1)
  if (seasonOf(state.timeMs) === 'summer') price *= MOD.summerSell
  if (tradeHeat(state)) price *= MOD.forgeMarketSell
  price *= 1 + state.legacy.gold
  let rounded = Math.max(1, Math.round(price))
  if (state.marketNudgeDay === dayIndex(state.timeMs) && state.marketMod) {
    const shifted = Math.round(rounded * (1 + state.marketMod))
    rounded = state.marketMod > 0 ? Math.max(rounded + 1, shifted) : Math.max(1, Math.min(rounded - 1, shifted))
  }
  if (state.quay.cleared >= 4 && id === 'ore') rounded += 1
  // No profit loop from buying and immediately reselling supplies.
  return item.buy ? Math.min(rounded,buyPrice(state,id)-1) : rounded
}

export function buyPrice(state: GameState, id: ItemId): number {
  const item = ITEMS[id]
  if (!item.buy) return 0
  let price = item.buy
  if (id === 'meal' && seasonOf(state.timeMs) === 'autumn') price *= MOD.autumnMealCost
  return Math.max(1, Math.round(price))
}

export function recipeCost(state: GameState, recipe: Recipe): Partial<Record<ItemId, number>> {
  const cost: Partial<Record<ItemId, number>> = { ...recipe.cost }
  if (state.stats.crafts >= MOD.masteryEvery && cost.ore) {
    cost.ore = Math.max(1, cost.ore - MOD.craftMasteryOre)
  }
  return cost
}

export function canCraft(state: GameState, recipe: Recipe): boolean {
  if (state.buildings.forge.level < recipe.forge) return false
  if (recipe.crown && !state.loreCrown) return false
  const cost = recipeCost(state, recipe)
  for (const [id, n] of Object.entries(cost)) {
    if (available(state, id as ItemId) < (n ?? 0)) return false
  }
  return true
}

export function partyHeroes(state: GameState, party: Party): Hero[] {
  return party.heroIds.map((id) => findHero(state, id)).filter((h): h is Hero => Boolean(h && h.status !== 'retired'))
}

export function livingParty(state: GameState, party: Party): Hero[] {
  return partyHeroes(state, party).filter((h) => h.status !== 'dead')
}

function hasArch(heroes: Hero[], id: Hero['archetype']): boolean {
  return heroes.some((h) => h.archetype === id)
}

import { matchup, training } from './training'
import { wavesFor } from '../data/monsters'

export function heroPower(hero: Hero): number {
  const arch = ARCHETYPES[hero.archetype]
  let strike = hero.strike
  let guard = hero.guard
  const kit = kitStats(hero)
  strike += kit.strike * selfMul(hero, 'kitStrike')
  // Kit heart is toughness the hp bar does not track; it counts as half a point of guard.
  guard += kit.guard + kit.heart * 0.5
  strike += selfAdd(hero, 'strike')
  guard += selfAdd(hero, 'guard')
  const morale = 0.84 + (hero.morale / 100) * 0.26
  const set = setTier(hero) ? 1 + GEAR.setPower : 1
  return Math.max(1, (strike * 1.15 + guard * 0.8 + hero.level * 1.3) * morale * (0.92 + arch.loot * 0.08) * set * training(hero))
}

/**
 * The deepest floor these heroes should clear without a fight going against
 * them, on a plain day: their power against each floor's threat, with the
 * reach penalty. For the send form; the run itself rolls dice.
 */
export function steadyFloor(state: GameState, heroes: Hero[], dungeon: DungeonId = 'cellars', roles?:Roles): number {
  if (!heroes.length) return 0
  let best = 0
  for (const floor of DUNGEONS[dungeon].floors) {
    const {power,threat}=forecast(state,heroes,floor.n,undefined,roles)
    if (power >= threat) best = floor.n
    else break
  }
  return best
}

/** How deep this party can sensibly go. Level, gear and morale all count. */
export function partyReach(heroes: Hero[]): number {
  if (!heroes.length) return 0
  const level = heroes.reduce((sum, hero) => sum + hero.level, 0) / heroes.length
  const gear = heroes.reduce((sum, hero) => sum + kitReach(hero), 0) / heroes.length
  const morale = heroes.reduce((sum, hero) => sum + hero.morale, 0) / heroes.length / 100
  return level + gear + (morale - 0.65) * 0.9
}

// Contributions precede shared bonuses, supply penalties and the encounter roll.
export function forecast(state: GameState, heroes: Hero[], floor: number, party?: Party, roles=party?.roles) {
  const ctx = ctxFor(state, party, floor)
  const foes = wavesFor(floor).flat()
  const positions=formation(heroes,roles)
  const members = heroes.map((h,i) => ({
    ...positions[i],
    name: h.shortName,
    power: heroPower(h) * matchup(h,foes,floor) * selfMul(h, 'power', ctx) * friendPower(h, heroes) * (1+positions[i].bonus),
  }))
  let power = members.reduce((sum, h) => sum + h.power, 0)
  power *= partyMul(heroes, 'power', ctx)
  power += party?.mods.power ?? 0
  if (hasArch(heroes, 'glory') && floor >= 5) power *= MOD.gloryBoss
  if (hasArch(heroes, 'sunny')) power *= 1.04
  if ((party?.supplies.food ?? qty(state,'meal')) <= 0) power *= MOD.noFoodPower
  return { members, power, threat: encounterThreat(state,heroes,floor) }
}

export function floorThreat(state: GameState, party: Party, floorN: number): number {
  return encounterThreat(state,livingParty(state,party),floorN)
}

function encounterThreat(state: GameState, heroes: Hero[], floorN: number) {
  const floor = floorDef(floorN)
  let threat = floor.threat
  if (isNight(state.timeMs)) threat *= MOD.nightThreat
  threat *= threatWeather(state.weather)
  if (seasonOf(state.timeMs) === 'winter') threat *= MOD.winterThreat
  if (hasArch(heroes, 'tinkerer')) threat *= MOD.tinkererThreat
  threat *= partyMul(heroes, 'threat', ctxFor(state, null, floorN))
  const behind = Math.max(0, Math.min(ABBESS_FLOOR,floorN) - partyReach(heroes))
  threat *= 1 + behind * MOD.reachGap
  return threat
}

export function floorDuration(state: GameState, party: Party): number {
  const floor = floorDef(party.floor)
  let ms = floor.boss ? RUN.bossFloorMs : party.floor > 5 ? RUN.understreetMs : RUN.floorMs
  const heroes = livingParty(state, party)
  const speed = heroes.length
    ? heroes.reduce((sum, h) => sum + ARCHETYPES[h.archetype].speed, 0) / heroes.length
    : 1
  ms /= Math.max(0.45, speed)
  if (state.weather === 'snow') ms *= MOD.snowDelve
  ms *= partyMul(heroes, 'floorTime', ctxFor(state, party))
  if (hasRivals(heroes)) ms *= BONDS.rivalFloorTime
  return ms
}

export function tolerate(heroes: Hero[], ctx: TraitCtx = {}): number {
  if (!heroes.length) return 0.5
  let sum = 0
  for (const hero of heroes) {
    let t = ARCHETYPES[hero.archetype].retreat + selfAdd(hero, 'tolerance', ctx)
    if (hero.archetype === 'loyal' && heroes.some((other) => other.id !== hero.id && other.hp < other.heart * 0.55)) {
      t += 0.18
    }
    sum += t
  }
  return sum / heroes.length
}

export function deathAllowed(state: GameState, party: Party, offline: boolean): boolean {
  if (state.safeMode || party.shield > 0) return false
  if (offline && !party.bold) return false
  return true
}

export function lastingAllowed(state: GameState, party: Party): boolean {
  return !state.safeMode && party.shield <= 0
}

export function restDuration(state: GameState, fed: boolean): number {
  const level = Math.max(1, state.buildings.tavern.level)
  let ms = RUN.restMs / (0.7 + level * 0.3)
  if (hearthLit(state)) ms *= MOD.hearthRest
  ms *= Math.max(0.7, 1 - state.legacy.rest)
  if (!fed) ms *= 1.65
  return ms
}

export function foodInterval(state: GameState): number {
  const level = Math.max(1, state.buildings.tavern.level)
  let ms = RUN.foodEveryMs / level
  if (seasonOf(state.timeMs) === 'autumn') ms /= MOD.autumnFood
  return ms
}

export function foodCap(state: GameState): number {
  return RUN.foodCapBase + Math.max(0, state.buildings.tavern.level - 1) * 4
}

export function tavernPerMs(state: GameState): number {
  const level = Math.max(1, state.buildings.tavern.level)
  let perDay = RUN.tavernGoldPerDay * (0.65 + level * 0.4)
  if (isNight(state.timeMs)) perDay *= MOD.nightIncome
  perDay *= incomeWeather(state.weather)
  if (seasonOf(state.timeMs) === 'winter') perDay *= MOD.winterIncome
  perDay *= 1 + state.legacy.gold
  return perDay / TIME.dayMs
}

export function recruitGap(state: GameState): number {
  let ms = RUN.recruitMs
  if (seasonOf(state.timeMs) === 'spring') ms *= MOD.springRecruitTime
  return ms
}

export function recruitCost(state: GameState): number {
  let cost = RUN.recruitCost
  if (seasonOf(state.timeMs) === 'spring') cost *= MOD.springRecruit
  return Math.round(cost)
}

export function hasSwift(state: GameState): boolean {
  return state.guild.level >= 2 && state.stats.supplyRuns >= 3
}

export function hasRope(state: GameState): boolean {
  return state.guild.level >= 3 && state.stats.extractions >= 2
}

export function courierMs(state: GameState, fast: boolean, heroes: Hero[] = []): number {
  let ms = fast ? RUN.courierFastMs : RUN.courierSlowMs
  ms *= partyMul(heroes, 'courierTime')
  ms *= courierWeather(state.weather)
  if (fast && hasSwift(state)) ms *= MOD.swiftCourier
  return ms
}

export function rescueCost(state: GameState, party: Party): number {
  let cost = RUN.rescueCost
  const heroes = livingParty(state, party)
  if (heroes.some((h) => h.species === 'burrowkin')) cost *= MOD.burrowRescue
  if (hasRope(state)) cost *= MOD.ropeRescue
  if (state.guild.level >= 3) cost *= MOD.guildRescue
  return Math.max(4, Math.round(cost))
}

export function rosterSize(state: GameState): number {
  return activeHeroes(state).length
}

export function rosterCap(state: GameState): number {
  return Math.max(RUN.heroCap, partyCap(state) * PATHS.formationSize)
}

export function partyCap(state: GameState): number {
  const table = RUN.partyCapByGuild
  const base=table[Math.min(state.buildings.guild.level, table.length - 1)] ?? RUN.partyCapBase
  return base + Number(state.buildings.guild.level>=PATHS.charterHall && state.quay.cleared>=PATHS.charterJobs)
}

/** The guild hall level that adds the next party slot, or null when the hall is at its most. */
export function nextPartySlotLevel(state: GameState): number | null {
  const cap = partyCap(state)
  const table = RUN.partyCapByGuild
  for (let level = state.buildings.guild.level + 1; level < table.length; level++) if (table[level] > cap) return level
  return null
}

export const charterHint = 'Escort the Salt Road caravan for a fourth party and four more recruits.'

/** One line on how many parties can be out, and what raises it. */
export function partySlotNote(state: GameState): string {
  const next = nextPartySlotLevel(state)
  const cap = partyCap(state)
  const now = `The hall can field ${cap === 1 ? 'one party' : `${cap} parties`} at once.`
  if(!next && state.quay.cleared<PATHS.charterJobs) return now+' '+charterHint
  return next ? `${now} Raise the guild hall to level ${next} for another.` : `${now} That is as many as it can hold.`
}

export function guildTitle(state: GameState): string {
  return GUILD_TITLES[state.guild.level] ?? 'Caretaker'
}

export function guildNeed(state: GameState): number {
  return guildXpNeed(state.guild.level)
}

export interface UpgradeQuote {
  next: number
  gold: number
  materials: Partial<Record<ItemId, number>>
  locked: boolean
  note: string
  affordable: boolean
}

export function upgradeQuote(state: GameState, id: BuildingId): UpgradeQuote | null {
  const def = BUILDINGS[id]
  const building = state.buildings[id]
  if (building.upgradingTo) return null
  if (building.level >= def.maxLevel) return null
  const next = building.level + 1
  const materials = (def.materials[next] ?? {}) as Partial<Record<ItemId, number>>
  const gold = def.gold[next] ?? 0
  let affordable = state.gold >= gold
  for (const [item, n] of Object.entries(materials)) {
    if (available(state, item as ItemId, id) < (n ?? 0)) affordable = false
  }
  const lock = plotLock(state, id)
  return {
    next,
    gold,
    materials,
    locked: lock.locked,
    note: lock.locked ? lock.how : '',
    affordable: affordable && !lock.locked,
  }
}

export function plotLock(state: GameState, id: BuildingId): { locked: boolean; how: string } {
  if (id === 'alchemist') {
    const open = state.loreCrown && state.buildings.market.level >= 2
    return {
      locked: !open,
      how: 'A brewer comes once the rusted crown is in the hall and the market has been raised to level 2.',
    }
  }
  if (id === 'shrine') {
    const roster = state.heroes.filter((hero) => hero.status === 'home' || hero.status === 'away')
    const open = roster.length >= 3 && roster.some((hero) => veteranLevel(hero) >= 4)
    return {
      locked: !open,
      how: 'The stone answers when three living heroes are in the book and one of them has reached level 4.',
    }
  }
  return { locked: false, how: '' }
}

function streetGoal(state: GameState): GoalView | undefined {
  const livingHeroes = state.heroes.filter((hero) => hero.status === 'home' || hero.status === 'away')
  if (state.stats.crafts < 1) return { destination: 'forge', kicker: 'Street', label: 'Forge a weapon or a coat', progress: 0, target: 1 }
  if (livingHeroes.length < 3) return { destination: 'tavern', kicker: 'Street', label: 'Hire a third hero', progress: livingHeroes.length, target: 3 }
  if (state.buildings.market.level < 2) {
    return { destination: 'market', kicker: 'Street', label: 'Raise the market', progress: state.buildings.market.level, target: 2 }
  }
  if (state.buildings.shrine.level < 1) {
    const open = !plotLock(state, 'shrine').locked
    return { destination: 'shrine', kicker: 'Street', label: open ? 'Build the old shrine' : 'Unlock the old shrine', progress: 0, target: 1 }
  }
  if (state.buildings.alchemist.level < 1) {
    const open = !plotLock(state, 'alchemist').locked
    return { destination: 'alchemist', kicker: 'Street', label: open ? 'Raise the alchemist' : 'Unlock the alchemist', progress: open ? 0 : state.buildings.market.level, target: open ? 1 : 2 }
  }
  return undefined
}

function campaignGoal(state: GameState): GoalView {
  if (state.stats.deepest < 7) return { destination: 'cellars', kicker: 'Understreet', label: 'Reach floor 7', progress: state.stats.deepest, target: 7 }
  if (state.stats.deepest < 9) return { destination: 'chapel', kicker: 'Chapel', label: 'Enter the Sunken Chapel', progress: 0, target: 1 }
  if (state.stats.deepest < 12) return { destination: 'chapel', kicker: 'Chapel', label: 'Reach the Reliquary', progress: state.stats.deepest - 8, target: 4 }
  if (!state.stats.abbess) return { destination: 'chapel', kicker: 'Chapel', label: 'Silence the Drowned Abbess', progress: 0, target: 1 }
  return { destination: 'gardens', kicker:'Gardens',label:state.stats.rue?'The water runs clear':'Free Mother of Rue',progress:Number(state.stats.rue),target:1 }
}

export function goalStrip(state: GameState): { today: GoalView; season: GoalView; dungeon: GoalView; street?: GoalView } {
  const out = state.parties.length > 0 || state.today.runs > 0
  let today: GoalView
  if (!out) {
    today = { destination: 'cellars', kicker: 'Today', label: 'Enter the Cellars', progress: 0, target: 1 }
  } else if (state.buildings.forge.level < 1 && !state.buildings.forge.upgradingTo) {
    today = { destination: 'forge', kicker: 'Today', label: 'Light the forge', progress: 0, target: 1 }
  } else if (state.today.flares < 1) {
    today = { destination: 'flares', kicker: 'Today', label: 'Answer a flare', progress: 0, target: 1 }
  } else if (state.today.gold < 18) {
    today = { destination: 'market', kicker: 'Today', label: 'Earn 18 gold', progress: Math.min(18, state.today.gold), target: 18 }
  } else {
    today = { destination: 'guild', kicker: 'Today', label: 'The lantern can rest', progress: 1, target: 1 }
  }

  const seasonKind = state.season.index % 3
  let season: GoalView
  const upgrade = STREET_ORDER.find(id => upgradeQuote(state,id)?.affordable) ??
    STREET_ORDER.find(id => {const q=upgradeQuote(state,id);return q && !q.locked})
  if (seasonKind === 0 && (state.season.hired || rosterSize(state)<rosterCap(state))) {
    season = { destination: 'tavern', kicker: 'Season', label: 'Hire a hero', progress: Math.min(1, state.season.hired), target: 1 }
  } else if (seasonKind === 1 && (upgrade || state.season.raised)) {
    season = { destination: upgrade ?? 'guild', kicker: 'Season', label: 'Raise a building', progress: Math.min(1, state.season.raised), target: 1 }
  } else {
    season = { destination: 'cellars', kicker: 'Season', label: 'Clear 6 floors', progress: Math.min(6, state.season.floors), target: 6 }
  }

  let dungeon: GoalView
  if (state.stats.deepest < 3) {
    dungeon = { destination: 'cellars', kicker: 'Cellars', label: 'Reach floor 3', progress: state.stats.deepest, target: 3 }
  } else if (!state.stats.king) {
    dungeon = { destination: 'cellars', kicker: 'Cellars', label: 'Defeat the Cellar King', progress: 0, target: 1 }
  } else if (!state.loreCrown) {
    dungeon = { destination: 'guild', kicker: 'Cellars', label: 'The crown is in the hall', progress: 0, target: 1 }
  } else {
    dungeon = campaignGoal(state)
  }
  return { today, season, dungeon, street: state.stats.king ? streetGoal(state) : undefined }
}

export function recipesFor(state: GameState): Recipe[] {
  return RECIPES.filter((r) => r.forge <= Math.max(1, state.buildings.forge.level) || true)
}

export function weatherBlurb(weather: WeatherId): string {
  return WEATHER_INFO[weather].note
}

export function homeHeroes(state: GameState): Hero[] {
  return state.heroes.filter((h) => h.status === 'home')
}

export function activeHeroes(state: GameState): Hero[] {
  return state.heroes.filter(living)
}

/** Loot multiplier from total floors cleared: +MOD.masteryLoot per MOD.masteryLootEvery floors, capped. */
export function masteryLootMul(floors: number): number {
  return 1 + Math.min(MOD.masteryLootCap, MOD.masteryLoot * Math.floor(floors / MOD.masteryLootEvery))
}

/** Whether a party may be sent to this zone. The Chapel opens with the Cellar King's crown. */
export function dungeonOpen(state: GameState, id: DungeonId): boolean {
  return id === 'gardens' ? state.stats.abbess : id === 'cellars' || state.stats.king
}
