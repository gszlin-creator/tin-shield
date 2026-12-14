import { BURROW, CORVI, GOBLIN, HUMAN, MIRE, PARTY, STONE } from '../data/names'
import { chance, nextRand, pick, tidyName, type RngState } from './rng'

export function goblinName(rng: RngState): string {
  for (let i = 0; i < 12; i++) {
    let n = pick(rng, GOBLIN.onset) + pick(rng, GOBLIN.vowel) + pick(rng, GOBLIN.coda)
    if (nextRand(rng) < 0.72) n += pick(rng, GOBLIN.end)
    n = tidyName(n)
    if (n.length >= 3 && n.length <= 9) return n
  }
  return 'Snik'
}

export function humanName(rng: RngState): { name: string; shortName: string } {
  const given = tidyName(pick(rng, HUMAN.givenA) + pick(rng, HUMAN.givenB))
  let sur = tidyName(pick(rng, HUMAN.surA) + pick(rng, HUMAN.surB))
  if (sur.length < 3) sur = tidyName(pick(rng, HUMAN.surA))
  return { name: `${given} ${sur}`, shortName: given }
}

export function burrowName(rng: RngState): { name: string; shortName: string } {
  const first = chance(rng, 0.45)
    ? tidyName(pick(rng, ['Bram', 'Cob', 'Fern', 'Moss', 'Rud', 'Hazel']) + pick(rng, BURROW.firstB))
    : tidyName(pick(rng, BURROW.firstA))
  const family = tidyName(pick(rng, BURROW.famA) + pick(rng, BURROW.famB))
  const safeFirst = first.length >= 3 ? first : 'Bramble'
  return { name: `${safeFirst} ${family}`, shortName: safeFirst }
}

export function corviName(rng: RngState): string {
  let n = pick(rng, CORVI.a) + pick(rng, CORVI.b)
  if (n.length > 8) n = pick(rng, CORVI.a)
  if (n.length < 4) n = `${pick(rng, CORVI.a)}k`
  return tidyName(n).slice(0, 8)
}

export function mireName(rng: RngState): string {
  const soft = ['Ploo', 'Oo', 'Gloo', 'Nee', 'Ruu', 'Moo', 'Loo']
  let n = tidyName((chance(rng, 0.7) ? pick(rng, soft) : pick(rng, MIRE.a)) + pick(rng, MIRE.b))
  if (!/[aeiou]{2}/i.test(n)) n = tidyName(pick(rng, soft) + pick(rng, MIRE.b))
  return n.length >= 4 ? n : `${n}mi`
}

export function stoneName(rng: RngState): { name: string; shortName: string } {
  let n = pick(rng, STONE.a) + pick(rng, STONE.b)
  if (n.length < 9) n += pick(rng, STONE.b)
  const name = tidyName(n)
  const short = tidyName(name.slice(0, 5))
  return { name, shortName: short.length >= 3 ? short : name.slice(0, 4) }
}

export function partyName(rng: RngState): string {
  return `${pick(rng, PARTY.a)} ${pick(rng, PARTY.b)}`
}
