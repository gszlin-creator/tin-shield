import { BONDS } from '../data/balance'
import type { Hero } from './types'

/** Read-only questions about bonds and rivalries. The writing side is src/sim/bonds.ts. */
export function bondWith(hero: Hero, other: Hero): number {
  return hero.ties?.find((t) => t.id === other.id)?.bond ?? 0
}

export function rivalryWith(hero: Hero, other: Hero): number {
  return hero.ties?.find((t) => t.id === other.id)?.rival ?? 0
}

export function areFriends(a: Hero, b: Hero): boolean {
  return bondWith(a, b) >= BONDS.friend
}

export function areClose(a: Hero, b: Hero): boolean {
  return bondWith(a, b) >= BONDS.close
}

export function areRivals(a: Hero, b: Hero): boolean {
  return rivalryWith(a, b) >= BONDS.rival
}

/** Power share from friends in the same party. */
export function friendPower(hero: Hero, party: Hero[]): number {
  const friends = party.filter((h) => h.id !== hero.id && areFriends(hero, h)).length
  return 1 + Math.min(BONDS.friendPowerCap, friends * BONDS.friendPower)
}

export function hasRivals(party: Hero[]): boolean {
  return party.some((a) => party.some((b) => a.id !== b.id && areRivals(a, b)))
}

/** The friend or rival worth naming in a line, if one is in the party. */
export function tieInParty(hero: Hero, party: Hero[]): { other: Hero; kind: 'close' | 'friend' | 'rival' } | null {
  let best: { other: Hero; kind: 'close' | 'friend' | 'rival'; score: number } | null = null
  for (const other of party) {
    if (other.id === hero.id || other.status === 'dead') continue
    const bond = bondWith(hero, other)
    const rival = rivalryWith(hero, other)
    const kind = bond >= BONDS.close ? 'close' : rival >= BONDS.rival && rival >= bond ? 'rival' : bond >= BONDS.friend ? 'friend' : null
    if (kind && (!best || bond + rival > best.score)) best = { other, kind, score: bond + rival }
  }
  return best ? { other: best.other, kind: best.kind } : null
}

