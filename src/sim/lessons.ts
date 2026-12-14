import { PATHS, xpToNext } from '../data/balance'
import { activePath, classLock } from './classes'
import { spendGold } from './economy'
import type { GameState, Hero } from './types'

// A tutor fills the current bar only. Dawn and the existing class book own settlement.
export function lessonQuote(state: GameState, hero: Hero) {
  if (!state.stats.king || state.buildings.guild.level < PATHS.lessonHall ||
      hero.level >= PATHS.promotion || hero.branch) return null
  const xp = Math.max(0, xpToNext(hero.level) - hero.xp)
  const gold = xp * PATHS.goldPerXp
  const reason = classLock(state, hero, activePath(hero)) ||
    (!xp ? 'Ready to level at dawn.' : state.gold < gold ? 'Not enough gold.' : '')
  return { xp, gold, reason }
}

export function bookLesson(state: GameState, hero: Hero) {
  const quote = lessonQuote(state, hero)
  if (!quote || quote.reason) return { ok: false, error: quote?.reason || 'No lesson available.' }
  if (!spendGold(state, quote.gold)) return { ok: false, error: 'Not enough gold.' }
  hero.xp += quote.xp
  state.rev++
  return { ok: true }
}
