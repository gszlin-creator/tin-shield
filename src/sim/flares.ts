import { element } from './training'
import { MOD, POLLEN, RUN } from '../data/balance'
import { floorDef } from '../data/dungeon'
import type { ItemId } from '../data/items'
import { BARKS } from '../data/lines'
import { ARCHETYPES } from '../data/personalities'
import { ITEMS } from '../data/items'
import { buyPrice, courierMs, livingParty, rescueCost } from './derive'
import { addItem, qty, spareGear, spendGold, takeItem } from './economy'
import { findHero } from './heroes'
import { chatter, pushCoped, say } from './journal'
import { talk } from './talk'
import { syncOnboard } from './onboard'
import { beginReturn, noteResult, shaveHaul } from './party'
import { chance, nextRand } from './rng'
import { emptyRecap, type Flare, type FlareKind, type GameState, type Hero, type Party, type Recap, type SupplyWant } from './types'

export interface ActionResult {
  ok: boolean
  error?: string
}

export type FlareChoice =
  | { kind: 'wash' }
  | { kind: 'cope' }
  | { kind: 'supply'; fast: boolean }
  | { kind: 'rescue' }
  | { kind: 'retreat' }
  | { kind: 'push' }
  | { kind: 'merc' }
  | { kind: 'healer' }
  | { kind: 'scout' }

export function supplyItem(state: GameState, want: SupplyWant): ItemId | null {
  if (want === 'food') {
    if (qty(state, 'meal') > 0) return 'meal'
    if (qty(state, 'mushroom') > 0) return 'mushroom'
    return null
  }
  if (want === 'potion') return qty(state, 'tonic') > 0 ? 'tonic' : null
  return spareGear(state)
}

export function scheduleFlare(state: GameState, party: Party): void {
  const recent = party.hadFlare
  party.hadFlare = false
  party.nextFlareAt = -1
  party.planned = null
  if (party.tutorial && party.floor === 1) {
    party.nextFlareAt = 0.32
    party.planned = 'supply'
    return
  }
  if (party.tutorial && party.floor === 2 && !state.flags.firstExtractionDone) {
    party.nextFlareAt = 0.4
    party.planned = 'extraction'
    return
  }
  const heroes = livingParty(state, party)
  if(party.dungeon==='gardens' && POLLEN.floors.includes(party.floor)) {
    if(!party.frostUsed && heroes.some(h=>element(h)==='frost')) {
      party.frostUsed=true
      noteResult(state,party,'Frost settled the pollen. The path is clear.',null)
    } else {
      party.planned='support'
      party.nextFlareAt=POLLEN.progress
    }
    return
  }
  let odds = recent ? 0.14 : 0.32
  if (party.supplies.food <= 0 || party.supplies.potions <= 0) odds += 0.22
  if (party.floor >= 5) odds += 0.4
  if (heroes.some((h) => h.archetype === 'glory') && party.floor >= 4) odds += 0.25
  if (!chance(state, Math.min(0.85, odds))) return
  party.nextFlareAt = 0.26 + nextRand(state) * 0.36
}

function wantFor(state: GameState, party: Party, heroes: Hero[]): SupplyWant {
  if (party.supplies.food <= 0) return 'food'
  if (party.supplies.potions <= 0) return 'potion'
  if (heroes.some((h) => h.archetype === 'tinkerer') || chance(state, 0.34)) return 'gear'
  return chance(state, 0.55) ? 'food' : 'potion'
}

function chooseKind(state: GameState, party: Party, heroes: Hero[]): FlareKind {
  const avg = heroes.reduce((sum, h) => sum + h.hp / Math.max(1, h.heart), 0) / heroes.length
  const glory = heroes.some((h) => h.archetype === 'glory')
  if (party.floor >= 5 || (glory && party.floor >= 4 && chance(state, 0.65))) return 'support'
  if (avg < 0.45 || (party.floor >= 4 && chance(state, 0.5))) return 'extraction'
  return 'supply'
}

function speakerFor(heroes: Hero[], kind: FlareKind): Hero {
  if (kind === 'supply') {
    return [...heroes].sort((a, b) => ARCHETYPES[a.archetype].retreat - ARCHETYPES[b.archetype].retreat)[0]
  }
  if (kind === 'support') return heroes.find((h) => h.archetype === 'glory') ?? heroes[0]
  return [...heroes].sort((a, b) => ARCHETYPES[b.archetype].risk - ARCHETYPES[a.archetype].risk)[0]
}

export function wanted(state: GameState, want: SupplyWant): { id: ItemId | null; label: string; stock: number } {
  if (want === 'potion') {
    const stock = qty(state, 'tonic')
    return { id: stock > 0 ? 'tonic' : null, label: 'a bitter tonic', stock }
  }
  if (want === 'gear') {
    const id = spareGear(state)
    return { id, label: id ? ITEMS[id].name.toLowerCase() : 'spare gear', stock: id ? qty(state, id) : 0 }
  }
  if (qty(state, 'meal') > 0) return { id: 'meal', label: 'a barley meal', stock: qty(state, 'meal') }
  if (qty(state, 'mushroom') > 0) return { id: 'mushroom', label: 'a damp mushroom', stock: qty(state, 'mushroom') }
  return { id: null, label: 'a barley meal', stock: 0 }
}

function barkFor(state: GameState, party: Party, hero: Hero, kind: FlareKind, ask: string, want: SupplyWant): string {
  const tags = [`want:${want}`]
  if (party.supplies.food <= 0) tags.push('hungry')
  const ctx = { party: livingParty(state, party), floor: party.floor, ask, tags: kind === 'supply' ? tags : tags.slice(1) }
  const line = talk(state, hero, kind, ctx) || BARKS[hero.archetype][kind][0].replaceAll('{ask}', ask)
  if (kind === 'supply') {
    const named = line.includes(ask) ? '' : `They want ${ask}. `
    return `${hero.shortName}: ${line} (${named}A cart is free and slow; a runner costs ${RUN.runnerCost} gold.)`
  }
  if (kind === 'support') return `${hero.shortName}: ${line}`
  return line
}

function standingOn(state: GameState, want: SupplyWant): boolean {
  if (want === 'food') return state.standing.food
  if (want === 'potion') return state.standing.potion
  return state.standing.gear
}

function markAnswered(state: GameState, standing: boolean): void {
  state.stats.flaresAnswered += 1
  state.today.flares += 1
  state.guild.xp += 4
  if (!standing) {
    state.flags.flareAnswered = true
    state.standing.unlocked = true
  }
}

function markShield(state: GameState, party: Party, flare: Flare): void {
  if (!flare.shield) return
  party.shield = Math.max(party.shield, 1)
  state.flags.firstExtractionDone = true
}

export function spawnFlare(state: GameState, party: Party, recap: Recap): void {
  const heroes = livingParty(state, party)
  if (!heroes.length) return
  const kind = party.planned ?? chooseKind(state, party, heroes)
  const speaker = speakerFor(heroes, kind)
  const want: SupplyWant = kind === 'supply' ? (party.tutorial && party.floor === 1 ? 'food' : wantFor(state, party, heroes)) : 'food'
  const asked = wanted(state, want)
  const pollen=party.dungeon==='gardens' && party.planned==='support'
  const bark = pollen?'Pollen! Wash or detour?':barkFor(state, party, speaker, kind, asked.label, want)
  const flare: Flare = {
    kind,
    want,
    heroId: speaker.id,
    bark,
    pollen,
    reason: pollen?'A cloud of pollen blocks the path.':kind === 'supply' ? `They asked for ${asked.label}.` : kind === 'extraction' ? 'They are cornered.' : 'The next room has a name.',
    expiresAt: state.timeMs + RUN.flareMs,
    floor: party.floor,
    shield: kind === 'extraction' && !state.flags.firstExtractionDone,
    tutorial: Boolean(party.tutorial && party.floor === 1 && kind === 'supply'),
    ask: asked.label,
  }
  party.hadFlare = true
  party.planned = null
  party.nextFlareAt = -1

  if (kind === 'supply' && !flare.tutorial && state.standing.unlocked && standingOn(state, flare.want) && supplyItem(state, flare.want)) {
    const sent = sendSupply(state, party, flare, false, recap, true)
    if (sent.ok) return
  }

  const rule = state.support
  const fee = rule.kind==='merc' ? RUN.mercCost : RUN.scoutCost
  if (kind==='support' && !pollen && party.repeat && state.standing.unlocked &&
      rule.spent+fee<=rule.cap && state.gold-fee>=rule.reserve) {
    if (resolveSupport(state,party,flare,rule.kind,heroes,true).ok) {
      rule.spent+=fee
      recap.supportGold=(recap.supportGold??0)+fee
      return
    }
  }
  party.flare = flare
  speaker.voice = bark
  chatter(state, party, speaker.id, bark, 'flare')
  recap.flareSpawned = true
  say(state, recap, `${speaker.shortName} sent a flare from ${floorDef(party.floor).name}. ${flare.reason}`, 'flare')
}

function sendSupply(
  state: GameState,
  party: Party,
  flare: Flare,
  fast: boolean,
  recap: Recap | null,
  standing: boolean,
  purchase = 0,
): ActionResult {
  const asked = wanted(state, flare.want)
  if (!asked.id) return { ok: false, error: `No ${asked.label} in the stockroom.` }
  if (fast && state.gold < RUN.runnerCost) return { ok: false, error: `A runner costs ${RUN.runnerCost} gold.` }
  if (!takeItem(state, asked.id, 1)) return { ok: false, error: `No ${asked.label} in the stockroom.` }
  if (fast && !spendGold(state, RUN.runnerCost)) {
    addItem(state, asked.id, 1)
    return { ok: false, error: 'Not enough gold.' }
  }
  party.courier = {
    arrivesAt: state.timeMs + courierMs(state, fast, livingParty(state, party)),
    leftAt: state.timeMs,
    fast,
    kind: flare.want,
    item: asked.id,
  }
  party.flare = null
  state.stats.supplyRuns += 1
  markAnswered(state, standing)
  const text = purchase
    ? `Bought ${asked.label} and sent a ${fast ? 'runner' : 'cart'} (−${purchase + (fast ? RUN.runnerCost : 0)} gold).`
    : fast
    ? `Runner sent with ${asked.label} (−${RUN.runnerCost}g). Fast. Haul is safer if they arrive in time.`
    : standing
      ? `Standing order: a cart left with ${asked.label} (free, slow).`
      : `Cart sent with ${asked.label} (free, slow). It may miss them if the weather turns.`
  noteResult(state, party, text, recap)
  syncOnboard(state)
  state.rev++
  return { ok: true }
}

export function copeFlare(state: GameState, party: Party, recap: Recap): void {
  const flare = party.flare
  if (!flare) return
  if(flare.pollen) {
    party.flare=null
    party.detourMs=POLLEN.detourMs
    state.stats.flaresCoped++
    noteResult(state,party,`The sheltered path adds ${POLLEN.detourMs/1000} seconds. Everyone and the haul are safe.`,recap)
    state.rev++
    return
  }
  const speaker = findHero(state, flare.heroId)
  const bark = speaker ? talk(state, speaker, 'cope', { party: livingParty(state, party), floor: party.floor }) || 'They made do.' : 'They made do.'
  if (speaker) {
    speaker.voice = bark
    speaker.record.copes += 1
    chatter(state, party, speaker.id, bark, 'cope')
  }
  party.flare = null
  state.stats.flaresCoped += 1
  markShield(state, party, flare)
  const name = speaker?.shortName ?? party.name

  if (flare.kind === 'extraction' && recap.offline && !party.bold) {
    const lost = shaveHaul(party, MOD.retreatHaul)
    const text = `${name} came up while you were away, rather than press the dark. Lost ${lost}g.`
    noteResult(state, party, text, recap)
    beginReturn(state, party, 'You were away, so they turned back.')
    return
  }

  const lose = flare.kind === 'support' ? MOD.supportLeave : MOD.leaveHaul
  const lost = shaveHaul(party, lose)
  const pct = Math.round(lose * 100)
  const text =
    flare.kind === 'supply'
      ? `Left it: lost ${lost}g, ${pct}% of the haul.`
      : flare.kind === 'extraction'
        ? `Left it: they are staying. Lost ${lost}g, ${pct}% of the haul.`
        : `Left the support call: no gold spent. Lost ${lost}g, ${pct}% of the haul.`
  pushCoped(recap, flare.kind)
  noteResult(state, party, text, recap)
  state.rev++
}

export function answerFlare(state: GameState, partyId: string, choice: FlareChoice, recap?: Recap): ActionResult {
  const party = state.parties.find((p) => p.id === partyId)
  if (!party?.flare) return { ok: false, error: 'That flare has already gone out.' }
  const flare = party.flare
  const heroes = livingParty(state, party)
  if (choice.kind === 'cope') {
    copeFlare(state, party, recap ?? emptyRecap(false, 0))
    return { ok: true }
  }
  if(flare.pollen || choice.kind==='wash') {
    if(!flare.pollen || choice.kind!=='wash' || party.supplies.potions<1) return {ok:false,error:'This needs a pollen cloud and one packed tonic.'}
    party.supplies.potions--
    party.flare=null
    markAnswered(state,false)
    noteResult(state,party,'A packed tonic washed away the pollen.',recap??null)
    state.rev++
    return {ok:true}
  }
  if (choice.kind === 'supply') {
    if (flare.kind !== 'supply') return { ok: false, error: 'They did not ask for supplies.' }
    return sendSupply(state, party, flare, choice.fast, recap ?? null, false)
  }
  if (choice.kind === 'rescue' || choice.kind === 'retreat' || choice.kind === 'push') {
    if (flare.kind !== 'extraction') return { ok: false, error: 'They are not asking to come up.' }
    return resolveExtraction(state, party, flare, choice.kind, heroes)
  }
  if (flare.kind !== 'support') return { ok: false, error: 'They did not ask for support.' }
  return resolveSupport(state, party, flare, choice.kind, heroes)
}

function resolveExtraction(
  state: GameState,
  party: Party,
  flare: Flare,
  kind: 'retreat' | 'rescue' | 'push',
  heroes: Hero[],
): ActionResult {
  const cost = kind === 'rescue' ? rescueCost(state, party) : 0
  if (kind === 'rescue' && state.gold < cost) return { ok: false, error: `A rescue costs ${cost} gold.` }

  if (kind === 'rescue') spendGold(state, cost)
  markShield(state, party, flare)
  party.flare = null
  state.stats.flaresAnswered += 1
  state.today.flares += 1
  state.stats.extractions += 1
  state.guild.xp += 5
  state.flags.flareAnswered = true
  state.standing.unlocked = true

  if (kind === 'rescue') {
    for (const hero of heroes) hero.hp = Math.min(hero.heart, hero.hp + Math.round(hero.heart * 0.3))
    noteResult(state, party, `Rescue: −${cost}g, haul kept, +30% HP. They are coming home.`, null)
    beginReturn(state, party, 'A rescue brought them up.')
  } else if (kind === 'retreat') {
    const lost = shaveHaul(party, MOD.retreatHaul)
    for (const hero of heroes) hero.record.retreats += 1
    noteResult(state, party, `Retreat: no gold spent, lost ${lost}g (${Math.round(MOD.retreatHaul * 100)}% of the haul). They are coming home safe.`, null)
    beginReturn(state, party, 'You ordered the retreat.')
  } else {
    const victim = [...heroes].sort((a, b) => a.hp / a.heart - b.hp / b.heart)[0]
    const hit = Math.max(1, Math.round(victim.heart * MOD.trustHp))
    if (!flare.shield) victim.hp = Math.max(1, victim.hp - hit)
    party.bruises.push({ heroId: victim.id, left: MOD.trustFloors, pct: MOD.trustHp })
    party.mods.loot += MOD.pushLoot
    party.mods.injury += flare.shield ? 0 : MOD.pushInjury
    const hurt = flare.shield ? `${victim.shortName} is shaken, not hurt` : `${victim.shortName} hurt (−${Math.round(MOD.trustHp * 100)}% HP for ${MOD.trustFloors} floors)`
    noteResult(state, party, `Trusted them: ${hurt}, +${Math.round(MOD.pushLoot * 100)}% loot.`, null)
  }
  syncOnboard(state)
  state.rev++
  return { ok: true }
}

function resolveSupport(
  state: GameState,
  party: Party,
  flare: Flare,
  kind: 'merc' | 'healer' | 'scout',
  heroes: Hero[],
  standing = false,
): ActionResult {
  if (kind === 'merc' && state.gold < RUN.mercCost) return { ok: false, error: `A mercenary costs ${RUN.mercCost} gold.` }
  if (kind === 'healer' && qty(state, 'tonic') < 1) return { ok: false, error: 'No tonic to send.' }
  if (kind === 'healer' && state.gold < RUN.healerGold) return { ok: false, error: `The healer’s fee is ${RUN.healerGold} gold.` }
  if (kind === 'scout' && state.gold < RUN.scoutCost) return { ok: false, error: `A report costs ${RUN.scoutCost} gold.` }

  if (kind === 'merc') {
    spendGold(state, RUN.mercCost)
    party.mods.power += MOD.mercPower
    if (!standing) noteResult(state, party, `Mercenary: −${RUN.mercCost}g, +${MOD.mercPower} power this floor. No extra loot.`, null)
  } else if (kind === 'healer') {
    spendGold(state, RUN.healerGold)
    takeItem(state, 'tonic', 1)
    for (const hero of heroes) hero.hp = Math.min(hero.heart, hero.hp + Math.round(hero.heart * MOD.potionHeal))
    noteResult(state, party, `Healer: −${RUN.healerGold}g and a bitter tonic, +${Math.round(MOD.potionHeal * 100)}% HP.`, null)
  } else {
    spendGold(state, RUN.scoutCost)
    party.mods.loot += MOD.scoutLoot
    party.mods.injury -= 0.1
    if (!standing) noteResult(state, party, `Scout report: −${RUN.scoutCost}g, +${Math.round(MOD.scoutLoot * 100)}% loot, fewer traps this floor.`, null)
  }
  party.flare = null
  markShield(state, party, flare)
  markAnswered(state, standing)
  syncOnboard(state)
  state.rev++
  return { ok: true }
}

/** What the market sells for a supply call, or null when it only comes from the stockroom (spare gear). */
function marketItem(want: SupplyWant): ItemId | null {
  if (want === 'food') return 'meal'
  if (want === 'potion') return 'tonic'
  return null
}

/** Total gold for buying the asked item (if the stockroom lacks it) and sending it, or null if it cannot be bought. */
export function buyAndSendCost(state: GameState, flare: Flare, fast: boolean): number | null {
  if (flare.kind !== 'supply') return null
  const id = marketItem(flare.want)
  if (!id) return null
  const buy = wanted(state, flare.want).id ? 0 : buyPrice(state, id)
  return buy + (fast ? RUN.runnerCost : 0)
}

/** Buy the asked-for supply at the market (if needed) and send it, all from the flare window. */
export function buyAndSend(state: GameState, partyId: string, fast: boolean, recap?: Recap): ActionResult {
  const party = state.parties.find((p) => p.id === partyId)
  const flare = party?.flare
  if (!party || !flare) return { ok: false, error: 'That flare has already gone out.' }
  if (flare.kind !== 'supply') return { ok: false, error: 'They did not ask for supplies.' }
  const cost = buyAndSendCost(state, flare, fast)
  const id = marketItem(flare.want)
  if (cost === null || !id) return { ok: false, error: 'The market does not stock that.' }
  if (state.gold < cost) return { ok: false, error: `That costs ${cost} gold.` }
  const need = wanted(state, flare.want).id ? 0 : buyPrice(state, id)
  if (need > 0) {
    if (!spendGold(state, need)) return { ok: false, error: 'Not enough gold.' }
    addItem(state, id, 1)
  }
  return sendSupply(state, party, flare, fast, recap ?? null, false, need)
}
