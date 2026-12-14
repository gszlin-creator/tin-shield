import { SEASONS, type SeasonId } from '../data/weather'
import { TIME } from '../data/balance'

export function hourOf(timeMs: number): number {
  const t = ((timeMs % TIME.dayMs) + TIME.dayMs) % TIME.dayMs
  return (t / TIME.dayMs) * 24
}

/** Guild days roll over at dawn, which is when the hall sleeps. */
export function dayIndex(timeMs: number): number {
  const shifted = timeMs - (TIME.dawnHour / 24) * TIME.dayMs
  return Math.floor(shifted / TIME.dayMs)
}

export function seasonNumber(timeMs: number): number {
  return Math.floor(dayIndex(timeMs) / TIME.seasonDays)
}

export function seasonOf(timeMs: number): SeasonId {
  const n = seasonNumber(timeMs)
  return SEASONS[((n % 4) + 4) % 4]
}

export function isNight(timeMs: number): boolean {
  const h = hourOf(timeMs)
  return h >= 18 || h < TIME.dawnHour
}

export function msUntilHour(timeMs: number, hour: number): number {
  const h = hourOf(timeMs)
  let delta = hour - h
  if (delta < 0.02) delta += 24
  return (delta / 24) * TIME.dayMs
}

export function clockLabel(timeMs: number): string {
  const h = hourOf(timeMs)
  const hh = Math.floor(h)
  const mm = Math.floor((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}
