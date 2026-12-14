import { ABBESS_FLOOR, firstFloor } from './dungeon'

/**
 * Guild Street balance knobs.
 * Times are real milliseconds. Gold is whole coins.
 * One in-game day is two real hours. A season is twelve in-game days.
 * Offline progress uses these same numbers, at 1x, and never the debug clock.
 */
export const TIME = {
  dayMs: 2 * 60 * 60 * 1000,
  seasonDays: 12,
  /** Dawn is when the guild sleeps and levels are announced. */
  dawnHour: 5,
  /** First launch sits in the lilac hour before night. */
  startHour: 16.75,
  offlineCapMs: 8 * 60 * 60 * 1000,
  /** Shorter absences catch up quietly, with no ledger ceremony. */
  offlineIgnoreMs: 3 * 60 * 1000,
}

export const POLLEN = {
  floors: [15, 18, 20],
  progress: 0.35,
  detourMs: 20_000,
}

export const RUN = {
  floorMs: 300_000,
  bossFloorMs: 400_000,
  understreetMs: 360_000,
  marchMs: 20_000,
  returnMs: 25_000,
  flareMs: 50_000,
  courierFastMs: 8_000,
  courierSlowMs: 70_000,
  upgradeMs: 45_000,
  restMs: 200_000,
  recruitMs: 12 * 60 * 1000,
  foodEveryMs: 90_000,
  runnerCost: 12,
  rescueCost: 36,
  mercCost: 22,
  healerGold: 8,
  scoutCost: 6,
  recruitCost: 36,
  startGold: 12,
  tavernGoldPerDay: 4,
  foodCapBase: 6,
  heroCap: 12,
  maxLevel: 12,
  maxGuildLevel: 4,
  ledgerCap: 80,
  partyCapBase: 1,
  /** Parties out at once, by guild hall level (index = level). */
  partyCapByGuild: [1, 1, 2, 3] as const,
}

export const chapelTraining = {
  start: firstFloor('chapel'),
  end: ABBESS_FLOOR - 1,
  bonus: 5,
}

/** XP before personal modifiers. Only successful training floors earn the bonus. */
export function floorXp(floor: number, cleared: boolean): number {
  const base = 4 + floor
  if (cleared && floor >= chapelTraining.start && floor <= chapelTraining.end) return base + chapelTraining.bonus
  return cleared ? base : Math.max(2, Math.ceil(base * 0.4))
}

export function xpToNext(level: number): number {
  return Math.round(80 * Math.pow(1.45, level - 1))
}

export function guildXpNeed(level: number): number {
  return [0, 24, 60, 120][level] ?? 999
}

export const MOD = {
  nightThreat: 1.2,
  nightLoot: 1.12,
  nightIncome: 1.35,
  snowDelve: 1.1,
  winterThreat: 1.08,
  summerSell: 1.1,
  autumnFood: 1.35,
  autumnMealCost: 0.75,
  springRecruit: 0.85,
  springRecruitTime: 0.75,
  winterIncome: 1.25,
  nudgeUp: 0.15,
  nudgeDown: 0.1,
  /** How hard a floor gets for each level of reach the party is short. */
  reachGap: 0.35,
  forgeMarketSell: 1.08,
  hearthRest: 0.85,
  copeStep: 0.18,
  copeFloor: 0.55,
  retreatKeep: 0.55,
  rescueKeep: 0.9,
  retreatMinGold: 2,
  noFoodPower: 0.84,
  hungryMorale: 6,
  masteryEvery: 5,
  masteryLoot: 0.05,
  /** Loot bonus from floors cleared: +masteryLoot every this many floors, up to the cap. It had no cap and ran to x20. */
  masteryLootEvery: 40,
  masteryLootCap: 0.25,
  craftMasteryOre: 1,
  rainCourier: 1.45,
  snowCourier: 1.7,
  stormCourier: 1.85,
  fogCourier: 1.15,
  cloudyCourier: 1.05,
  rainIncome: 1.25,
  snowIncome: 1.35,
  stormIncome: 1.4,
  fogThreat: 1.1,
  stormThreat: 1.12,
  rainThreat: 1.05,
  marketLevelSell: 0.06,
  swiftCourier: 0.85,
  ropeRescue: 0.8,
  guildRescue: 0.9,
  burrowRescue: 0.75,
  foodHealMorale: 8,
  potionHeal: 0.4,
  gearPower: 6,
  mercPower: 8,
  scoutLoot: 0.1,
  pushInjury: 0.2,
  pushLoot: 0.4,
  trustHp: 0.2,
  trustFloors: 2,
  leaveHaul: 0.3,
  retreatHaul: 0.45,
  supportLeave: 0.15,
  runnerSupplies: 3,
  cartSupplies: 1,
  runnerLoot: 0.12,
  cartLoot: 0.05,
  sunnyMorale: 8,
  loyalInjury: 0.72,
  gloryBoss: 1.15,
  glorySkip: 0.82,
  greedyLoot: 1.22,
  tinkererThreat: 0.88,
  /** Greedy heroes pocket an extra rat leather this often. */
  packratExtra: 0.35,
}

/** Kit: tiers, drops, salvage. */
export const GEAR = {
  /** Reach a filled weapon or armour slot adds: base + perTier * tier. */
  reachMain: [0.2, 0.08] as const,
  /** Reach a filled helm or offhand slot adds. */
  reachSide: [0.05, 0.04] as const,
  /** All four slots at the same tier. */
  setPower: 0.08,
  /** Chance per cleared floor that a piece of kit is in the haul. */
  dropBase: 0.03,
  dropPerFloor: 0.006,
  dropBoss: 0.25,
  /** Tier found on each floor (index 0 is floor 1). */
  dropTier: [1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5] as const,
  /** Chance the find is one tier better, from floor 6 down. */
  dropLucky: 0.15,
  /** Class affinity: strikers hit harder with their weapon, wardens hold their shield better, scouts go further in light kit. */
  strikerWeapon: 1.3,
  wardenOffhand: 1.5,
  scoutReach: 0.06,
  /** Share of the recipe returned when kit is broken down. */
  salvageKeep: 0.5,
  /** Reforging stops at this tier: drowned kit is forged from Chapel materials or found there. */
  reforgeMaxTier: 4,
}

/** The bounty board: three notices on staggered clocks, each paying out on claim. */
export const BOUNTY = {
  /** A short notice lasts this long, real time. */
  shortMs: 30 * 60 * 1000,
  /** Gold for a short notice, before the depth bonus. */
  shortGold: 10,
  /** Each floor of depth reached adds this much to every gold reward. */
  goldPerDepth: 3,
  dailyGold: 20,
  seasonGold: 60,
  /** Real hours of play each clock's target is sized for. */
  hours: { short: 0.5, daily: 2, season: 10 },
  /** Share of a clock's measured output a notice asks for. */
  share: 0.6,
}

/** Hero traits (quirks and injuries). Effects live in `src/data/traits.ts`; see docs/HERO-STORIES.md. */
export const TRAITS = {
  /** Quirk slots, and the level that opens the third. */
  slots: 2,
  thirdSlotLevel: 6,
  /** Game days between two virtues (flaws ignore this). Paced by time, not floors, so faster delving does not fill slots faster. */
  quirkGapDays: 7,
  /** Shrine tending: gold by shrine level (level 1 leaves a scar, level 2 heals fully), and the rest it costs. */
  tendGold: [0, 30, 60],
  tendRestMs: 30 * 60 * 1000,
  /** Clamp on the combined trait effect per channel, after stacking. Archetypes and kit are outside this. */
  caps: {
    loot: [0.75, 1.35],
    threat: [0.8, 1.15],
    power: [0.9, 1.15],
    floorTime: [0.8, 1.3],
    returnTime: [0.8, 1.5],
    courierTime: [0.75, 1.3],
    injuryTaken: [0.5, 1.5],
    kitDrop: [0.75, 1.5],
    moraleLoss: [0.4, 1.6],
    tolerance: [-0.15, 0.15],
  } as Record<string, readonly [number, number]>,
  /** Classes start with 10 to 12 grit. Grit is measured from here. */
  gritBase: 10,
  /** Each point of grit above the base lowers the chance of a lasting hurt by this share (below it, raises it)... */
  gritLasting: 0.04,
  /** ...within these multipliers. */
  gritLastingRange: [0.6, 1.3] as const,
  /** Morale never drops below (grit - gritMoraleFrom) times this. */
  gritMoraleFrom: 8,
  gritMoraleFloor: 3,
  /** Lines a party keeps for the dungeon panel. */
  chatterCap: 8,
}

/** Bonds and light rivalries between heroes who delve together. See docs/HERO-STORIES.md. */
export const BONDS = {
  /** Bond score to be friends, and close friends. About one point per floor cleared together. */
  friend: 25,
  close: 60,
  /** Rivalry score to be rivals. */
  rival: 20,
  /** Bond for a shield, a boss together, a retreat that got everyone home. */
  shieldBond: 3,
  bossBond: 5,
  retreatBond: 2,
  /** Each friend in the party adds this much power to a hero, up to the cap. */
  friendPower: 0.03,
  friendPowerCap: 0.09,
  /** Rivals racing each other: party loot and floor time when any rival pair is in it. */
  rivalLoot: 1.04,
  rivalFloorTime: 0.97,
  /** Archetypes that pick up rivalries with each other. */
  rivalArchetypes: ['bold', 'glory', 'hothead', 'greedy'] as readonly string[],
  /** Ties a hero keeps. */
  keep: 5,
}

export const PATHS = {
  promotion: 6,
  lessonHall: 3,
  goldPerXp: 1,
  branchBonus: .10,
  positionBonus: .04,
  formationSize: 4,
  charterHall: 3,
  charterJobs: 4,
}

export const DESK = {
  reports: 8,
  supportCaps: [0, 24, 48, 96],
  reserves: [0, 50, 100, 500],
  defaultReserve: 100,
  reliquary: 12,
  bellStair: 13,
  contractReward: { hinge: 3, slime: 6 },
} as const
