import { PATHS } from '../data/balance'
import { firstFloor, type DungeonId } from '../data/dungeon'
import { forecast } from './derive'
import { roleOf, type Roles, type Role } from './formation'
import type { GameState, Hero } from './types'

export function readyForParty(s: GameState, h: Hero) {
  return h.status === 'home' && !h.post && h.restUntil <= s.timeMs &&
    h.hp >= h.heart / 2 && !s.orders.some(o => o.heroIds.includes(h.id))
}

// Keep the player's opening picks. Rank additions by first-floor power, including
// current weaknesses, supplies and bonds. The caller still chooses whether to send.
export function completeParty(s: GameState, zone: DungeonId, picks: Hero[], roles: Roles) {
  const team = [...picks]
  const plan = {...roles}
  const free = s.heroes.filter(h => !team.includes(h) && readyForParty(s,h))
  while (team.length < PATHS.formationSize && free.length) {
    const last = team.at(-1)
    const role: Role = !last ? 'Guard' : roleOf(last, plan) === 'Strike' ? 'Aid' : 'Strike'
    const powers = free.map(h => forecast(s,[...team,h],firstFloor(zone),undefined,{...plan,[h.id]:role}).power)
    const [chosen] = free.splice(powers.indexOf(Math.max(...powers)),1)
    plan[chosen.id] = role
    team.push(chosen)
  }
  return {ids:team.map(h=>h.id),roles:plan}
}
