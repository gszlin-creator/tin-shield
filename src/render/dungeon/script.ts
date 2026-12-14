import { dungeonOfFloor, type DungeonId } from '../../data/dungeon'
import { MONSTERS, wavesFor, type MonsterId } from '../../data/monsters'
import type { Party } from '../../sim/types'

/**
 * Turns a party's sim state into what the dungeon panel shows. Pure and
 * deterministic: the same party state always gives the same picture, so the
 * panel can be opened, closed, or skipped ahead without keeping any history.
 *
 * A floor is split evenly between its waves. Each wave is a walk up to the
 * monsters, a fight, then a moment to pick up the loot.
 */

export const BEAT = {
  /** Share of a wave spent walking up to it. */
  walk: 0.34,
  /** Share of a wave where the last foe falls. The rest is the loot moment. */
  fightEnd: 0.9,
  /** Corridor length of one wave, in world units. */
  waveLength: 6,
  /** Walking units covered by the march from the street to the stair. */
  marchLength: 10,
  /** Share of a floor spent fading in from the stair. */
  arrive: 0.025,
} as const

export type BeatMode = 'march' | 'walk' | 'fight' | 'loot' | 'return'

export interface FoeBeat {
  id: MonsterId
  /** Slot in the wave, front first. */
  slot: number
  /** 1 is unhurt, 0 is down. */
  hp: number
  /** 0 to 1 once it is down, for the fall. */
  fallen: number
  /** True while this foe is the one being fought. */
  engaged: boolean
}

export interface Beat {
  mode: BeatMode
  zone: DungeonId
  floor: number
  waveIndex: number
  waveCount: number
  foes: FoeBeat[]
  /** How far ahead of the party the front foe stands, in world units. 0 is close enough to strike. */
  gap: number
  /** Distance walked on this leg, for scrolling the corridor. */
  scroll: number
  /** Heroes are walking (legs moving). */
  walking: boolean
  /** Heroes face back toward the street. */
  homeward: boolean
  /** Time since the loot moment began, 0 to 1. */
  loot: number
  /** A boss is in the corridor. */
  boss: boolean
  /** 0 just off the stair onto a new floor, 1 once settled in. Drives the fade-in. */
  arrive: number
}

type PartyView = Pick<Party, 'phase' | 'floor' | 'progress' | 'travelled'>

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

export function beatFor(party: PartyView): Beat {
  const zone = dungeonOfFloor(party.floor)
  if (party.phase === 'marching' || party.phase === 'returning') {
    const homeward = party.phase === 'returning'
    const t = clamp01(party.travelled)
    return {
      mode: homeward ? 'return' : 'march',
      zone,
      floor: party.floor,
      waveIndex: 0,
      waveCount: 0,
      foes: [],
      gap: Number.POSITIVE_INFINITY,
      scroll: (homeward ? -t : t) * BEAT.marchLength,
      walking: true,
      homeward,
      loot: 0,
      boss: false,
      arrive: homeward ? clamp01((1 - t) / 0.08) : clamp01(t / 0.08),
    }
  }

  const waves = wavesFor(party.floor)
  const p = clamp01(party.progress)
  const waveIndex = Math.min(waves.length - 1, Math.floor(p * waves.length))
  const local = clamp01(p * waves.length - waveIndex)
  const wave = waves[waveIndex]
  const walkT = clamp01(local / BEAT.walk)
  const fightT = clamp01((local - BEAT.walk) / (BEAT.fightEnd - BEAT.walk))
  const lootT = clamp01((local - BEAT.fightEnd) / (1 - BEAT.fightEnd))

  const total = wave.reduce((sum, id) => sum + MONSTERS[id].toughness, 0)
  let before = 0
  let engagedSet = false
  const foes: FoeBeat[] = wave.map((id, slot) => {
    const tough = MONSTERS[id].toughness
    const dealt = fightT * total - before
    before += tough
    const hp = clamp01(1 - dealt / tough)
    // The fall plays over the next quarter-toughness of damage, or the loot moment for the last one.
    const fallen = hp > 0 ? 0 : clamp01((dealt - tough) / Math.max(0.25, total * 0.08)) || (lootT > 0 ? 1 : 0.0001)
    const engaged = hp > 0 && !engagedSet && fightT > 0
    if (engaged) engagedSet = true
    return { id, slot, hp, fallen, engaged }
  })

  const mode: BeatMode = local < BEAT.walk ? 'walk' : local < BEAT.fightEnd ? 'fight' : 'loot'
  return {
    mode,
    zone,
    floor: party.floor,
    waveIndex,
    waveCount: waves.length,
    foes,
    gap: (1 - walkT) * BEAT.waveLength,
    scroll: (waveIndex + walkT) * BEAT.waveLength,
    walking: mode === 'walk' || (mode === 'loot' && lootT > 0.6),
    homeward: false,
    loot: lootT,
    boss: wave.some((id) => MONSTERS[id].toughness >= 3),
    arrive: clamp01(p / BEAT.arrive),
  }
}

/** Strike clip: wind-up (w) to 0.38, snap forward to contact at 0.5 (l), then recoil with a small overshoot. */
export function strikeEnvelope(t: number): { w: number; l: number } {
  if (t <= 0) return { w: 0, l: 0 }
  if (t < 0.38) {
    const u = t / 0.38
    return { w: 1 - (1 - u) ** 3, l: 0 }
  }
  if (t < 0.5) {
    const u = (t - 0.38) / 0.12
    return { w: 1 - u * u, l: u * u }
  }
  const u = (t - 0.5) / 0.5
  return { w: -0.2 * Math.sin(u * Math.PI), l: (1 - u) ** 2 }
}

export type ThemeId = 'cellar' | 'hall' | 'understreet' | 'gate' | 'chapel' | 'apse'
export function themeForFloor(floor: number): ThemeId {
  if (floor >= 14) return 'apse'
  if (floor >= 9) return 'chapel'
  if (floor === 5) return 'hall'
  if (floor >= 8) return 'gate'
  if (floor >= 6) return 'understreet'
  return 'cellar'
}
