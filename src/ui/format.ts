import { ITEMS, type ItemId } from '../data/items'
import { SEASON_INFO } from '../data/weather'
import { clockLabel, dayIndex, seasonOf } from '../sim/time'
import type { GameState } from '../sim/types'
import { WEATHER_INFO } from '../data/weather'

export function coins(n: number): string {
  return Math.max(0, Math.floor(n)).toLocaleString('en-GB')
}

export function pillWhen(state: GameState): string {
  return `Day ${dayIndex(state.timeMs) + 1} · ${clockLabel(state.timeMs)}`
}

export function when(state: GameState): string {
  const season = SEASON_INFO[seasonOf(state.timeMs)].name
  const weather = WEATHER_INFO[state.weather].name
  return `${season} · Day ${dayIndex(state.timeMs) + 1} · ${clockLabel(state.timeMs)} · ${weather}`
}

export function itemLine(id: ItemId, qty: number): string {
  const name = ITEMS[id].name
  return qty === 1 ? name : `${qty} ${name}`
}

export function hoursAway(ms: number): string {
  const h = ms / (60 * 60 * 1000)
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`
  const rounded = Math.round(h * 10) / 10
  return `${rounded} h`
}

const CHANNEL_NAMES: Record<string, string> = {
  power: 'power', strike: 'strike', guard: 'guard', kitStrike: 'strike from kit', grit: 'grit', threat: 'threat met',
  loot: 'loot', kitDrop: 'kit drops', extraPile: 'extra loot piles', floorTime: 'time per floor', returnTime: 'walk home time',
  courierTime: 'courier time', injuryTaken: 'damage taken', lastingChance: 'chance of lasting hurt', tolerance: 'stays longer before retreating',
  moraleLoss: 'morale lost', homeMorale: 'morale on getting home', bruiseFirst: 'takes the first knock', rest: 'rest time',
  xp: 'experience', foodSave: 'chance a floor uses no food', retreatKeep: 'haul kept on a retreat',
}

/** One line per effect: "+12% loot (party, floors 1-4)". Reads the same data the sim does. */
export function describeEffects(effects: { channel: string; mul?: number; add?: number; scope: string; when?: { floorMin?: number; floorMax?: number; floors?: number[]; night?: boolean; weather?: string[] } }[]): string {
  const parts = effects.map((e) => {
    const name = CHANNEL_NAMES[e.channel] ?? e.channel
    let amount = ''
    if (e.mul !== undefined) {
      const pct = Math.round((e.mul - 1) * 100)
      amount = `${pct >= 0 ? '+' : '\u2212'}${Math.abs(pct)}% `
    } else if (e.add !== undefined) {
      amount = `${e.add >= 0 ? '+' : '\u2212'}${Math.abs(e.add)} `
    }
    const who = e.scope === 'party' ? 'whole party' : e.scope === 'others' ? 'partymates' : 'self'
    const w = e.when
    const when: string[] = []
    if (w?.floors?.length) when.push(`floor${w.floors.length > 1 ? 's' : ''} ${w.floors.join(', ')}`)
    if (w?.floorMin !== undefined) when.push(`floor ${w.floorMin}+`)
    if (w?.floorMax !== undefined) when.push(`up to floor ${w.floorMax}`)
    if (w?.night) when.push('at night')
    if (w?.weather?.length) when.push(`in ${w.weather.join(' / ')}`)
    return `${amount}${name} (${[who, ...when].join(', ')})`
  })
  return parts.join('; ')
}
