import type { GameState, Hero } from './types'

/**
 * A title earned from the record, shown under the hero's name. Derived, never
 * stored, so it changes as the hero does. Empty when nothing stands out yet.
 */
export function epithet(state: GameState, hero: Hero): string {
  const r = hero.record
  const others = state.heroes.filter((h) => h.id !== hero.id && h.status !== 'retired')
  if (hero.quirks.includes('kingbreaker')) return 'Kingbreaker'
  if (hero.quirks.includes('lanternsworn')) return 'the Lantern-sworn'
  if (r.kings >= 5) return 'Bane of Kings'
  if (r.under >= 40) return 'of the Understreet'
  if (r.close >= 2) return 'Twice-returned'
  if (r.firstDoor >= 20 && others.every((h) => h.record.firstDoor < r.firstDoor)) return 'the Door-first'
  if (r.runs >= 20 && !hero.injuries.length && !(hero.scars ?? []).length) return 'the Unbitten'
  if (r.copes >= 10) return 'Make-do'
  if (r.runners >= 10) return 'Runner’s friend'
  if (r.clears >= 150) return 'the Old Hand'
  if (r.night >= 60) return 'of the Night Stair'
  if ((hero.scars ?? []).length >= 2) return 'the Patched'
  return ''
}
