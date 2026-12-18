import { activeCalling } from './frontier'
import type { Tribe } from './tribe'
export const ailments = {
  Poison: 'Extra damage each turn equal to 1% of maximum HP.',
  Burn: 'The next two hits hurt 20% more.',
  Shock: 'Next hit hurts 35% more.',
  Paralysis: 'Attack power halved next turn.',
  Stun: 'Miss the next ordinary attack.',
}
type Kind = keyof typeof ailments
type Condition = { kind: Kind; left: number } | null
export const clean = () => ({ band: null as Condition, foe: null as Condition })
export const threats: (Kind | null)[] = [
  null,
  null,
  null,
  'Paralysis',
  'Stun',
  'Shock',
  'Burn',
  'Stun',
  null,
  'Paralysis',
  'Burn',
  'Shock',
  'Stun',
  'Shock',
  'Burn',
  'Poison',
  'Burn',
  'Paralysis',
  'Poison',
  'Poison',
]
const strikes: Partial<Record<number, Kind>> = {
  0: 'Poison',
  1: 'Paralysis',
  5: 'Shock',
  9: 'Paralysis',
  10: 'Burn',
  16: 'Stun',
  17: 'Poison',
  19: 'Poison',
  22: 'Burn',
}
export const inflicts = (i: number) => strikes[i]
export function enchantment(i: number) {
  if (i === 21) return 'Catch the first heavy blow each fight. Take no damage and save your Tonic.'
  if (i === 12) return 'On a patrol win, ring one wounded fighter back to duty.'
  if (i === 20) return 'A finishing blow on turn three of a cycle tears off three extra salvage.'
  const k = strikes[i]
  return k ? 'Inflict ' + k + ' after an opening hit. ' + ailments[k] : ''
}
const apply = (kind: Kind): Condition => ({ kind, left: kind === 'Poison' || kind === 'Burn' ? 2 : 1 })
const age = (x: Condition) => (x && x.left > 1 ? { kind: x.kind, left: x.left - 1 } : null)
export function exchange(s: Tribe, exposed: boolean) {
  const e = s.effects
  e.band = age(e.band)
  e.foe = age(e.foe)
  const k = threats[s.zone]
  if (exposed && k) e.band = apply(k)
  // Rotate the opening relic between occupied slots. Never stun during a wind-up.
  if (s.turn % 3 === 0 && s.damage) {
    const list = s.shrine.flatMap((i) => (strikes[i] ? [strikes[i]!] : []))
    if (!s.turn && activeCalling(s) === 2 && !list.length) e.foe = apply('Stun')
    if (list.length) e.foe = apply(list[Math.floor(s.turn / 3) % list.length])
  }
}
export const attack = (x: Condition) => (x?.kind === 'Stun' ? 0 : x?.kind === 'Paralysis' ? 0.5 : 1)
export const exposed = (x: Condition) => (x?.kind === 'Burn' ? 1.2 : x?.kind === 'Shock' ? 1.35 : 1)
export const poison = (x: Condition, hp: number) => (x?.kind === 'Poison' ? Math.ceil(hp / 100) : 0)
export function tag(x: Condition) {
  return x
    ? '<small class="ailment" title="' +
        ailments[x.kind] +
        '">' +
        x.kind +
        ' · ' +
        x.left +
        (x.left === 1 ? ' turn' : ' turns') +
        '</small>'
    : ''
}
