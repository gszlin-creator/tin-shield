import { traceWater } from './desk'
import { creditJob, tickWork } from './work'
import { tickWest } from './west'
import { discover, wave } from './training'
import { BONDS, MOD, RUN, floorXp, guildXpNeed } from '../data/balance'
import { BUILDINGS, STREET_ORDER } from '../data/buildings'
import { settleClasses, switchClass, pathName } from './classes'
import { GUILD_TITLES } from '../data/classes'
import { RUE_FLOOR, ABBESS_FLOOR, DUNGEONS, KING_FLOOR, firstFloor, floorDef, lastFloor } from '../data/dungeon'
import { ITEMS } from '../data/items'
import { ARCHETYPES } from '../data/personalities'
import { INJURIES, INJURY_IDS } from '../data/traits'
import { SEASON_INFO, WEATHER_INFO } from '../data/weather'
import { deathAllowed, floorDuration, foodCap, foodInterval, hasRope, hasSwift, lastingAllowed, livingParty, masteryLootMul, forecast, recruitGap, rosterCap, rosterSize, rollWeather, tavernPerMs, tolerate } from './derive'
import { addGold, addItem, qty } from './economy'
import { copeFlare, scheduleFlare, spawnFlare } from './flares'
import { rollKitDrop } from './gear'
import { tickOrders } from './orders'
import { tickBounties } from './bounties'
// actions imports advance too; only functions cross, so the cycle is safe.
import { sendParty } from './actions'
import { findHero, makeHero, remember } from './heroes'
import { chatter, say } from './journal'
import { earn } from './earn'
import { addBond, areClose, areFriends, areRivals, hasRivals, tiesOnClear } from './bonds'
import { talk } from './talk'
import { textPick } from './textrng'
import { ctxFor, lastingMul, loseMorale, othersMul, partyAdd, partyMul, selfAdd, selfMul } from './traits'
import { syncOnboard } from './onboard'
import { addPile, arriveHome, beginReturn, noteResult, shrinkLoot, who } from './party'
import { chance, intBetween, nextRand, pick } from './rng'
import { dayIndex, isNight, seasonNumber, seasonOf } from './time'
import { emptyRecap, type GameState, type Hero, type Party, type Recap } from './types'

export function advance(state: GameState, ms: number, opts: { offline: boolean }): Recap {
  const started = state.timeMs
  const recap = emptyRecap(opts.offline, Math.max(0, ms), started)
  let left = recap.ms
  while (left > 0) {
    const step = Math.min(1000, left)
    const before = dayIndex(state.timeMs)
    state.timeMs += step
    tickBuildings(state, recap)
    tickStreet(state, step, recap)
    tickWest(state,step,recap)
    tickWork(state,step,recap)
    for (const party of [...state.parties]) {
      if (state.parties.includes(party)) tickParty(state, party, step, recap)
    }
    if (dayIndex(state.timeMs) > before) sleep(state, recap)
    left -= step
  }
  recap.days = Math.max(0, dayIndex(state.timeMs) - dayIndex(started))
  return recap
}

function tickBuildings(state: GameState, recap: Recap): void {
  for (const id of STREET_ORDER) {
    const building = state.buildings[id]
    if (!building.upgradingTo || state.timeMs < building.upgradeDoneAt) continue
    building.level = building.upgradingTo
    building.upgradingTo = 0
    building.upgradeDoneAt = 0
    creditJob(state,'guild')
    state.stats.upgrades += 1
    state.season.raised += 1
    state.guild.xp += 10
    say(state, recap, `${BUILDINGS[id].name} is finished. The street looks different.`, 'street', {
      offlineToo: true,
      moment: true,
    })
    if (id === 'forge') state.flags.forgeStarted = true
    syncOnboard(state)
  }
}

function tickStreet(state: GameState, step: number, recap: Recap): void {
  addGold(state, tavernPerMs(state) * step, recap, 'tavern')
  tickOrders(state, (order) => sendParty(state, order.heroIds, order.bold, true, order.dungeon, order.roles), recap)
  tickBounties(state)
  state.foodAcc += step
  const every = foodInterval(state)
  while (state.foodAcc >= every && qty(state, 'meal') < foodCap(state)) {
    state.foodAcc -= every
    addItem(state, 'meal', 1)
  }
  if (qty(state, 'meal') >= foodCap(state)) state.foodAcc = Math.min(state.foodAcc, every)

  for (const hero of state.heroes) {
    if (hero.status === 'home' && hero.restUntil > 0 && state.timeMs >= hero.restUntil) {
      hero.hp = hero.heart
      hero.morale = Math.min(100, hero.morale + 12)
      hero.restUntil = 0
      if (hero.nextPath) {
        const path = hero.nextPath
        const result = switchClass(state,hero,path,true)
        delete hero.nextPath
        say(state,recap,result.ok ? hero.shortName+' returned to duty as '+pathName(path)+'.' :
          hero.shortName+' stayed in class. '+result.error,'level',{offlineToo:true,moment:true})
      }
      state.rev++
    }
  }

  state.recruitAcc += step
  if (state.recruitAcc >= recruitGap(state) && state.recruits.length < 2 && rosterSize(state) < rosterCap(state)) {
    state.recruitAcc = 0
    state.recruits.push(makeHero(state))
    state.rev++
  }
}

function tickParty(state: GameState, party: Party, step: number, recap: Recap): void {
  if (party.courier && state.timeMs >= party.courier.arrivesAt) deliverCourier(state, party, recap)
  if (party.phase === 'marching') {
    party.travelled += step / RUN.marchMs
    if (party.travelled >= 1) {
      party.phase = 'delving'
      party.floor = firstFloor(party.dungeon)
      discover(state,wave(party))
      party.progress = 0
      party.travelled = 0
      state.stats.deepest = Math.max(state.stats.deepest, party.floor)
      scheduleFlare(state, party)
      state.rev++
    }
    return
  }
  if (party.phase === 'returning') {
    party.travelled += step / (RUN.returnMs * partyMul(livingParty(state, party), 'returnTime'))
    if (party.travelled >= 1) arriveHome(state, party, recap)
    return
  }

  if(party.detourMs && party.detourMs>0) {
    const delay=Math.min(step,party.detourMs)
    party.detourMs-=delay
    step-=delay
    if(!party.detourMs) state.rev++
    if(!step) return
  }
  party.progress += step / floorDuration(state, party)
  discover(state,wave(party))
  if (party.flare && state.timeMs >= party.flare.expiresAt) copeFlare(state, party, recap)
  if (party.phase !== 'delving') return
  if (!party.flare && party.nextFlareAt >= 0 && party.progress >= party.nextFlareAt) spawnFlare(state, party, recap)
  if (party.flare && party.progress >= 1) copeFlare(state, party, recap)
  if (party.phase === 'delving' && party.progress >= 1) resolveFloor(state, party, recap)
}

function deliverCourier(state: GameState, party: Party, recap: Recap): void {
  const courier = party.courier
  if (!courier) return
  party.courier = null
  const label = ITEMS[courier.item].name.toLowerCase()
  if (party.phase !== 'delving') {
    addItem(state, courier.item, 1)
    noteResult(state, party, `${courier.fast ? 'Runner' : 'Cart'} missed them. ${label} came back. Haul unchanged.`, recap)
    return
  }
  const heroes = party.heroIds.map((id) => findHero(state, id)).filter((h): h is Hero => Boolean(h && h.status !== 'dead'))
  const bonus = courier.fast ? MOD.runnerSupplies : MOD.cartSupplies
  if (courier.kind === 'food') party.supplies.food += bonus
  else if (courier.kind === 'potion') party.supplies.potions += bonus
  else {
    party.supplies.gear += bonus
    party.mods.power += courier.fast ? MOD.gearPower : Math.ceil(MOD.gearPower / 2)
  }
  if (courier.fast) {
    party.story.runnerFloor = party.floor
    for (const hero of heroes) hero.record.runners += 1
    party.cope = Math.max(0, party.cope - 0.3)
    party.mods.loot += MOD.runnerLoot
    for (const hero of heroes) hero.morale = Math.min(100, hero.morale + MOD.foodHealMorale)
    noteResult(state, party, `Runner arrived: +${bonus} supplies, haul safe (+${Math.round(MOD.runnerLoot * 100)}% loot).`, recap)
  } else {
    party.mods.loot += MOD.cartLoot
    noteResult(state, party, `Cart arrived: +${bonus} ${label}. Haul +${Math.round(MOD.cartLoot * 100)}%.`, recap)
  }
}

function resolveFloor(state: GameState, party: Party, recap: Recap): void {
  const floor = floorDef(party.floor)
  const heroes = party.heroIds
    .map((id) => findHero(state, id))
    .filter((h): h is Hero => Boolean(h && h.status !== 'dead'))
  if (!heroes.length) {
    beginReturn(state, party, 'No one was left to hold the lamp.')
    return
  }
  const bottles=party.supplies.potions
  drinkIfNeeded(party, heroes)
  if(party.supplies.potions<bottles) creditJob(state,'alchemist')

  const {power,threat,members} = forecast(state, heroes, party.floor, party)
  const margin = (power * (0.9 + nextRand(state) * 0.22)) / Math.max(1, threat)
  const pressure = Math.min(1.3, Math.max(0, 1 - margin))
  // A bold run stays on a lethal floor. That is the opt-in, and the only way to die while away.
  const wantLeave = pressure > tolerate(heroes, ctxFor(state, party)) && !(party.bold && margin < 0.62)
  const offline = recap.offline

  const cleared = margin >= 0.78 && !wantLeave
  party.battles ??= []
  party.battles.push({ floor: party.floor, members, power, threat, margin, cleared })
  if (cleared) {
    if (margin < 1) bruise(state, party, heroes, floor.name, margin, recap, offline, false)
    grant(state, party, heroes, floor, recap)
    traceWater(state,party,recap)
    if (party.shield > 0) party.shield -= 1
    fadeBruises(party, heroes)
    if (floor.n === KING_FLOOR && !state.stats.king) {
      party.firstClear = true
      state.stats.king = true
      const line = `${who(heroes)} brought down the Cellar King.`
      const speaker = textPick(heroes, state.timeMs, 'boss')
      chatter(state, party, speaker.id, talk(state, speaker, 'boss', { party: heroes, floor: floor.n }), 'boss')
      say(state, recap, line, 'moment', { offlineToo: true, moment: true })
      beginReturn(state, party, 'The Cellar King is quiet.')
      return
    }
    if (floor.n === ABBESS_FLOOR && !state.stats.abbess) {
      party.firstClear = true
      state.stats.abbess = true
      const speaker = textPick(heroes, state.timeMs, 'boss')
      chatter(state, party, speaker.id, talk(state, speaker, 'boss', { party: heroes, floor: floor.n }), 'boss')
      say(state, recap, `${who(heroes)} silenced the Drowned Abbess. The river drops, revealing the Poison Gardens.`, 'moment', { offlineToo: true, moment: true })
      beginReturn(state, party, 'The bell has stopped.')
      return
    }
    if(party.dungeon==='gardens' && floor.n===18 && !state.stats.rue) {
      say(state,recap,'The cistern ledger names the keeper. For forty years Rue kept the foul water out of Kesh. Only the orchard sluice runs clean.','moment',{offlineToo:true})
    }
    if(floor.n===RUE_FLOOR) {
      const first=!state.stats.rue
      party.firstClear=first
      state.stats.rue=true
      const line=first?'Mother of Rue is free. The sluice runs clear. A cutting blooms by the apothecary.':'The guild cleared the roots from the sluice again.'
      say(state,recap,line,'moment',{offlineToo:true,moment:first})
      beginReturn(state,party,line)
      return
    }
    if (floor.n >= lastFloor(party.dungeon)) {
      const end = party.dungeon === 'chapel' ? 'the drowned apse' : 'the bottom of the understreet'
      say(state, recap, `${who(heroes)} turned back at ${end}.`, 'loot', { offlineToo: true })
      beginReturn(state, party, party.dungeon === 'chapel' ? 'The chapel ends at the bell.' : 'The understreet has an end.')
      return
    }
    party.floor += 1
    party.progress = 0
    discover(state,wave(party))
    party.mods.power = Math.floor(party.mods.power * 0.45)
    if (party.floor > state.stats.deepest) party.story.firstDeep = party.floor
    state.stats.deepest = Math.max(state.stats.deepest, party.floor)
    scheduleFlare(state, party)
    state.rev++
    return
  }

  if (margin < 0.5 && !wantLeave) {
    const canDie = deathAllowed(state, party, offline)
    const died = bruise(state, party, heroes, floor.name, margin, recap, offline, canDie)
    if (died) {
      shrinkLoot(party, 0.7)
      beginReturn(state, party, 'The party came home short one lantern.')
      return
    }
    const why =
      offline && !party.bold
        ? 'You were away, and this was not a bold run, so they turned back.'
        : 'They were pulled back before the Cellars could keep them.'
    retreat(state, party, heroes, floor.name, recap, why, margin)
    return
  }

  bruise(state, party, heroes, floor.name, margin, recap, offline, false)
  const voice = [...heroes].sort((a, b) => ARCHETYPES[a.archetype].retreat - ARCHETYPES[b.archetype].retreat)[0]
  retreat(state, party, heroes, floor.name, recap, `${voice.shortName} called the turn.`, margin)
}

function fadeBruises(party: Party, heroes: Hero[]): void {
  for (const bruise of party.bruises ?? []) {
    bruise.left -= 1
    if (bruise.left <= 0) {
      const hero = heroes.find((one) => one.id === bruise.heroId)
      if (hero && hero.status !== 'dead') hero.hp = Math.min(hero.heart, hero.hp + Math.round(hero.heart * bruise.pct))
    }
  }
  party.bruises = (party.bruises ?? []).filter((bruise) => bruise.left > 0)
}

function drinkIfNeeded(party: Party, heroes: Hero[]): void {
  if (party.supplies.potions <= 0) return
  if (!heroes.some((h) => h.hp < h.heart * 0.5)) return
  party.supplies.potions -= 1
  for (const hero of heroes) hero.hp = Math.min(hero.heart, hero.hp + Math.round(hero.heart * 0.28))
}

function grant(
  state: GameState,
  party: Party,
  heroes: Hero[],
  floor: ReturnType<typeof floorDef>,
  recap: Recap,
): void {
  let mul = heroes.reduce((sum, hero) => sum + ARCHETYPES[hero.archetype].loot, 0) / heroes.length
  if (heroes.some((h) => h.archetype === 'greedy')) mul *= MOD.greedyLoot
  if (heroes.some((h) => h.archetype === 'glory') && !floor.boss) mul *= MOD.glorySkip
  if (isNight(state.timeMs)) mul *= MOD.nightLoot
  mul *= masteryLootMul(state.stats.floors)
  mul *= 1 + party.mods.loot
  mul *= Math.max(MOD.copeFloor, 1 - party.cope)
  const ctx = ctxFor(state, party, floor.n)
  mul *= partyMul(heroes, 'loot', ctx)
  if (hasRivals(heroes)) mul *= BONDS.rivalLoot
  party.gold += Math.max(1, Math.round(intBetween(state, floor.gold[0], floor.gold[1]) * mul))

  for (const drop of floor.drops) {
    if (drop.id === 'crown' && state.loreCrown) continue
    let p = drop.p
    if (heroes.some((h) => h.archetype === 'greedy')) p = Math.min(0.98, p * 1.15)
    if (chance(state, p)) addPile(party, drop.id, drop.qty)
  }
  if (floor.n === KING_FLOOR) addPile(party, 'seal', 1)
  if (floor.n === ABBESS_FLOOR) addPile(party, 'bellheart', 1)
  const kit = rollKitDrop(state, floor.n, floor.boss ?? false, partyMul(heroes, 'kitDrop', ctx))
  if (kit) {
    addPile(party, kit, 1)
    for (const hero of heroes) hero.record.kit += 1
    party.story.kit.push({ floor: floor.n, item: ITEMS[kit].name })
    say(state, recap, `${who(heroes)} found a ${ITEMS[kit].name.toLowerCase()} on ${floor.name}.`, 'loot', { offlineToo: true })
  }
  if (heroes.some((h) => h.archetype === 'greedy') && chance(state, MOD.packratExtra)) {
    addPile(party, 'leather', 1)
  }
  const extra = partyAdd(heroes, 'extraPile', ctx)
  const piles = floor.drops.filter((drop) => drop.id !== 'crown')
  if (extra > 0 && piles.length && chance(state, extra)) {
    const drop = pick(state, piles)
    addPile(party, drop.id, drop.qty)
  }
  const saved = party.supplies.food > 0 && chance(state, Math.min(0.6, partyAdd(heroes, 'foodSave', ctx)))
  if (saved) {
    // Someone made the meal last.
  } else if (party.supplies.food > 0) party.supplies.food -= 1
  else {
    party.story.hungry += 1
    for (const hero of heroes) {
      loseMorale(hero, MOD.hungryMorale, heroes, ctx)
      hero.record.hungry += 1
    }
  }

  const leader = [...heroes].sort((a, b) => ARCHETYPES[b.archetype].risk - ARCHETYPES[a.archetype].risk)[0]
  leader.record.firstDoor += 1
  for (const hero of heroes) {
    hero.record.clears += 1
    if (floor.n <= 2) hero.record.shallow += 1
    if (floor.n === 3 || floor.n >= 7) hero.record.traps += 1
    if (floor.n >= 6) hero.record.under += 1
    if (floor.boss) hero.record.kings += 1
    if (ctx.night) hero.record.night += 1
    if (state.weather === 'rain' || state.weather === 'fog' || state.weather === 'snow' || state.weather === 'storm') hero.record.storm += 1
    if (hero.nemesis && hero.nemesis.count >= 3 && hero.nemesis.floor === floor.n) {
      party.story.payback.push({ id: hero.id, floor: floor.n })
      hero.nemesis = undefined
    }
    hero.xp += Math.round(floorXp(floor.n, true) * selfMul(hero, 'xp', ctx))
    maybeQuirk(state, party, hero, floor.n, floor.boss ?? false, recap)
  }
  tiesOnClear(state, party, heroes, floor.boss ?? false, recap)
  party.story.cleared += 1
  if (floor.boss) party.story.boss = true
  if (party.story.runnerFloor === floor.n) party.story.runnerThenClear = true
  state.stats.floors += 1
  state.season.floors += 1
  state.stats.deepest = Math.max(state.stats.deepest, floor.n)
  say(state, recap, `${who(heroes)} cleared ${floor.name}.`, 'loot')
  if (!floor.boss) {
    const speaker = textPick(heroes, state.timeMs, 'clear')
    const tags = party.supplies.food <= 0 ? ['hungry'] : []
    const line = talk(state, speaker, 'clear', { party: heroes, floor: floor.n, tags })
    if (line) chatter(state, party, speaker.id, line, 'clear')
  }
}

function retreat(state: GameState, party: Party, heroes: Hero[], floorName: string, recap: Recap, why: string, margin: number): void {
  shrinkLoot(party, Math.min(1, MOD.retreatKeep * partyMul(heroes, 'retreatKeep')))
  if (party.gold < MOD.retreatMinGold) party.gold = MOD.retreatMinGold
  for (const hero of heroes) {
    if (hero.status === 'dead') continue
    hero.record.retreats += 1
    hero.xp += floorXp(party.floor, false)
    if (hero.record.retreats === 3) remember(hero, 'Turned back three times, and gave a reason each time.')
    if (hero.nemesis?.floor === party.floor) hero.nemesis.count += 1
    else if (!hero.nemesis || hero.nemesis.count < 3) hero.nemesis = { floor: party.floor, count: 1 }
    if (hero.nemesis.count === 3) party.story.nemesis.push(hero.id)
    earn(state, party, hero, { on: 'retreat', floor: party.floor }, recap)
  }
  const voice = [...heroes].sort((a, b) => ARCHETYPES[a.archetype].retreat - ARCHETYPES[b.archetype].retreat)[0]
  const reason = talk(state, voice, 'retreat', { party: heroes, floor: party.floor })
  voice.voice = reason
  party.story.retreat = { floor: party.floor, caller: voice.id, margin }
  if (margin < 0.5) for (const hero of heroes) addBond(state, party, voice, hero, BONDS.retreatBond, recap)
  chatter(state, party, voice.id, reason, 'retreat')
  say(state, recap, `${who(heroes)} turned back at ${floorName}. ${reason}`, 'loot', { moment: true, offlineToo: true })
  if (party.shield > 0) party.shield -= 1
  beginReturn(state, party, why)
}

function bruise(
  state: GameState,
  party: Party,
  heroes: Hero[],
  floorName: string,
  margin: number,
  recap: Recap,
  offline: boolean,
  allowDeath: boolean,
): boolean {
  if (margin >= 1.05) return false
  // A Door-first hero takes the first knock while they can stand it; otherwise the frailest does.
  const first = heroes.find((h) => selfAdd(h, 'bruiseFirst') > 0 && h.hp > h.heart * 0.35)
  const victim = first ?? [...heroes].sort((a, b) => a.hp / a.heart - b.hp / b.heart)[0]
  const arch = ARCHETYPES[victim.archetype]
  let dmg = Math.max(1, Math.round(victim.heart * 0.16 * arch.injury * Math.max(0.4, 1 + party.mods.injury)))
  if (margin < 0.7) dmg = Math.round(dmg * 1.45)
  if (margin < 0.4) dmg = Math.round(victim.heart * 0.62 * arch.injury)
  const ctx = { ...ctxFor(state, party), victimHpShare: victim.hp / victim.heart }
  let guarded = othersMul(heroes, victim, 'injuryTaken', ctx)
  // Loyal and Kin-guard do not stack; the stronger one holds.
  // Loyal heroes, and close friends, shield the hurt one.
  const shield = (h: Hero) => h.id !== victim.id && (h.archetype === 'loyal' || areClose(h, victim))
  if (heroes.some(shield)) guarded = Math.min(guarded, MOD.loyalInjury)
  if (guarded < 1) {
    dmg = Math.max(1, Math.round(dmg * guarded))
    const by = heroes.find((h) => shield(h) || (h.id !== victim.id && h.quirks.includes('kinguard')))
    if (by && victim.hp < victim.heart * 0.5) {
      party.story.shielded.push({ by: by.id, for: victim.id, floor: party.floor })
      addBond(state, party, by, victim, BONDS.shieldBond, recap)
    }
  }
  dmg = Math.max(1, Math.round(dmg * selfMul(victim, 'injuryTaken', ctx)))
  party.story.bruises += 1
  const lethal = victim.hp - dmg <= 0 && margin < 0.55 && allowDeath && deathAllowed(state, party, offline)
  if (lethal) {
    victim.hp = 0
    victim.status = 'dead'
    state.legacy.plaques.push({ name: victim.name, note: `Lost in ${DUNGEONS[party.dungeon].name.replace(/^The /, 'the ')}, on ${floorName}.${victim.pinned ? ` ${victim.pinned}` : ''}` })
    party.story.deaths.push({ id: victim.id, name: victim.shortName, floor: party.floor })
    const text = `The Cellars kept ${victim.name}. The guild lantern burns for them tonight.`
    chatter(state, party, victim.id, `${victim.shortName} is down, and not getting up.`, 'death')
    const survivors = heroes.filter((h) => h.id !== victim.id && h.status !== 'dead')
    if (survivors.length) {
      const mourner = textPick(survivors, state.timeMs, 'mourn')
      const tags = areFriends(mourner, victim) ? ['bond'] : areRivals(mourner, victim) ? ['rival'] : []
      const line = talk(state, mourner, 'mourn', { party: survivors, floor: party.floor, tags })
      if (line) chatter(state, party, mourner.id, line, 'mourn')
    }
    for (const survivor of survivors) earn(state, party, survivor, { on: 'death', floor: party.floor, bonded: areFriends(survivor, victim) }, recap)
    recap.deaths.push(text)
    say(state, recap, text, 'harm', { offlineToo: true, moment: true })
    return true
  }
  victim.hp = Math.max(1, victim.hp - dmg)
  const share = victim.hp / victim.heart
  party.story.low[victim.id] = Math.min(party.story.low[victim.id] ?? 1, share)
  if (share < 0.1) victim.record.close += 1
  if (
    lastingAllowed(state, party) &&
    victim.injuries.length < 2 &&
    victim.hp < victim.heart * 0.48 &&
    margin < 0.95 &&
    chance(state, 0.22 * arch.injury * lastingMul(victim, ctx))
  ) {
    const options = INJURY_IDS.filter((id) => !victim.injuries.includes(id))
    if (options.length) {
      const id = pick(state, options)
      victim.injuries.push(id)
      const text = `${victim.name} came away with a lasting hurt: ${INJURIES[id].name}.`
      recap.injuries.push(text)
      say(state, recap, `${text} ${INJURIES[id].text}`, 'harm', { offlineToo: true })
      chatter(state, party, victim.id, talk(state, victim, 'injured', { party: heroes, floor: party.floor }) || `${INJURIES[id].name}. That one will stay.`, 'injury')
      earn(state, party, victim, { on: 'injury', floor: party.floor }, recap)
    }
  }
  return false
}

function maybeQuirk(state: GameState, party: Party, hero: Hero, floor: number, boss: boolean, recap: Recap): void {
  earn(state, party, hero, { on: 'clear', floor, boss }, recap)
}

function sleep(state: GameState, recap: Recap): void {
  recap.sleeps += 1
  for (const hero of state.heroes) {
    if (hero.status === 'dead' || hero.status === 'retired') continue
    const gained = settleClasses(hero)
    if (gained.length) hero.voice = talk(state, hero, 'levelup') || hero.voice
    if (gained.length) {
      const line = `${hero.name} reached ${gained.join(', ')} while the guild slept.`
      recap.levels.push(line)
      state.pendingLevels.push(line)
      say(state, recap, line, 'level', { offlineToo: true })
    }
  }
  while (state.guild.level < RUN.maxGuildLevel && state.guild.xp >= guildXpNeed(state.guild.level)) {
    state.guild.level += 1
    const line = `The guild slept, and you woke as ${GUILD_TITLES[state.guild.level]}.`
    recap.levels.push(line)
    say(state, recap, line, 'level', { offlineToo: true })
  }
  const skills: string[] = []
  if (hasSwift(state)) skills.push('swift')
  if (hasRope(state)) skills.push('rope')
  for (const id of skills) {
    if (!state.guild.skills.includes(id)) {
      const line =
        id === 'swift'
          ? 'Swift Errand: runners you pay for are a little faster.'
          : 'Rope and Lantern: rescues cost less.'
      recap.levels.push(line)
      say(state, recap, line, 'level', { offlineToo: true })
    }
  }
  state.guild.skills = skills

  state.support.spent = 0
  const nextSeason = seasonNumber(state.timeMs)
  if (nextSeason !== state.season.index) {
    state.season = { hired: 0, raised: 0, floors: 0, index: nextSeason }
    say(state, recap, `${SEASON_INFO[seasonOf(state.timeMs)].name} came in over the roofs.`, 'sleep', {
      offlineToo: true,
      moment: true,
    })
  }
  state.weather = rollWeather(state, seasonOf(state.timeMs))
  if (!recap.offline) {
    const weather = WEATHER_INFO[state.weather]
    say(state, recap, `Dawn. ${weather.name}. ${weather.note}`, 'sleep')
    if (state.today.tavern > 0) say(state, recap, `The tavern took in ${state.today.tavern} gold.`, 'street')
  }
  state.today = { gold: 0, tavern: 0, flares: 0, runs: 0, day: dayIndex(state.timeMs) }
  state.rev++
}
