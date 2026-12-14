import { DESK, RUN, TIME } from '../data/balance'
import type { BuildingId } from '../data/buildings'
import { emptyStock } from '../data/items'
import { rollWeather } from './derive'
import { makeHero } from './heroes'
import { dayIndex, seasonNumber, seasonOf } from './time'
import type { BuildingState, GameState } from './types'

function plot(level: number): BuildingState {
  return { level, upgradingTo: 0, upgradeDoneAt: 0 }
}

const LEVELS: Record<BuildingId, number> = {
  guild: 1,
  tavern: 1,
  alchemist: 0,
  forge: 0,
  market: 1,
  shrine: 0,
  gate: 1,
}

export function defaultSupport(): GameState['support'] {
  return {kind:'scout',cap:0,reserve:DESK.defaultReserve,spent:0}
}

export function createGame(seed: number): GameState {
  const timeMs = (TIME.startHour / 24) * TIME.dayMs
  const state: GameState = {
    history: [], victories: [], projects: [], contract: 'offer', support: defaultSupport(),
    version: 1,
    rng: seed >>> 0 || 1,
    seq: 0,
    rev: 1,
    timeMs,
    innName: '',
    onboard: 'name',
    safeMode: true,
    gold: RUN.startGold,
    purse: 0,
    quay: { cleared: 0, baskets: 0 },
    stock: emptyStock(),
    buildings: {
      guild: plot(LEVELS.guild),
      tavern: plot(LEVELS.tavern),
      alchemist: plot(LEVELS.alchemist),
      forge: plot(LEVELS.forge),
      market: plot(LEVELS.market),
      shrine: plot(LEVELS.shrine),
      gate: plot(LEVELS.gate),
    },
    heroes: [],
    recruits: [],
    recruitAcc: 0,
    foodAcc: 0,
    parties: [],
    orders: [],
    bounties: [],
    ledger: [],
    weather: 'clear',
    standing: { unlocked: false, food: false, potion: false, gear: false },
    marketNudgeDay: -1,
    marketMod: 0,
    marketFace: null,
    rosterNames: {},
    pendingLevels: [],
    loreCrown: false,
    guild: { xp: 0, level: 1, skills: [] },
    legacy: { rest: 0, gold: 0, plaques: [] },
    stats: {
      goldEarned: 0,
      floors: 0,
      runs: 0,
      deepest: 0,
      king: false,
      abbess: false,
      rue: false,
      flaresAnswered: 0,
      flaresCoped: 0,
      extractions: 0,
      supplyRuns: 0,
      hires: 0,
      crafts: 0,
      upgrades: 0,
    },
    today: { gold: 0, tavern: 0, flares: 0, runs: 0, day: dayIndex(timeMs) },
    season: { hired: 0, raised: 0, floors: 0, index: seasonNumber(timeMs) },
    flags: {
      flareAnswered: false,
      bellDismissed: false,
      firstExtractionDone: false,
      forgeStarted: false,
      returnedOnce: false,
      notifyFlares: false,
      autoKit: true,
    },
  }
  state.stock.meal = 4
  state.stock.tonic = 2
  state.stock.ore = 1
  state.weather = rollWeather(state, seasonOf(timeMs))
  state.heroes.push(makeHero(state, { species: 'goblin', classId: 'scout', starter: true }))
  let recruit = makeHero(state)
  for (let i = 0; i < 4 && recruit.species === 'goblin'; i++) recruit = makeHero(state)
  state.recruits.push(recruit)
  return state
}
