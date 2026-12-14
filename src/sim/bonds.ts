import { BONDS } from '../data/balance'
import { chatter, say } from './journal'
import { remember } from './heroes'
import { talk } from './talk'
import { bondWith, rivalryWith } from './ties'
import type { GameState, Hero, Party, Recap, Tie } from './types'

export * from './ties'

/**
 * Bonds grow between heroes who clear floors together; light rivalries grow
 * between competitive heroes in the same party. Friends fight a little harder
 * together, close friends shield each other, rivals race (a touch more loot,
 * a touch faster) and tease. No morale penalty: rivalry is meant to be fun.
 */
function tieOf(hero: Hero, otherId: string): Tie {
  hero.ties ??= []
  let tie = hero.ties.find((t) => t.id === otherId)
  if (!tie) {
    tie = { id: otherId, bond: 0, rival: 0 }
    hero.ties.push(tie)
    if (hero.ties.length > BONDS.keep) {
      hero.ties.sort((a, b) => b.bond + b.rival - (a.bond + a.rival))
      hero.ties.length = BONDS.keep
      if (!hero.ties.includes(tie)) return { id: otherId, bond: 0, rival: 0 }
    }
  }
  return tie
}

function announce(state: GameState, party: Party | null, a: Hero, b: Hero, what: 'friend' | 'close' | 'rival', recap: Recap | null): void {
  const text =
    what === 'rival'
      ? `${a.shortName} and ${b.shortName} have a rivalry going. Nobody is quite sure who is winning.`
      : what === 'close'
        ? `${a.shortName} and ${b.shortName} would walk into the dark for each other now.`
        : `${a.shortName} and ${b.shortName} have become friends on the stairs.`
  say(state, recap, text, 'moment', { offlineToo: true, moment: true })
  remember(a, what === 'rival' ? `Has a friendly rivalry with ${b.shortName}.` : what === 'close' ? `Would walk into the dark for ${b.shortName}.` : `Became friends with ${b.shortName} on the stairs.`)
  remember(b, what === 'rival' ? `Has a friendly rivalry with ${a.shortName}.` : what === 'close' ? `Would walk into the dark for ${a.shortName}.` : `Became friends with ${a.shortName} on the stairs.`)
  if (party && state.parties.includes(party)) {
    const line = talk(state, a, 'clear', { party: [a, b], tags: [what === 'rival' ? 'rival' : 'bond'], salt: 'tie' })
    if (line) chatter(state, party, a.id, line, what === 'rival' ? 'rivalry' : 'bond')
  }
}

/** Add bond both ways, and announce a new friendship or a close one. */
export function addBond(state: GameState, party: Party | null, a: Hero, b: Hero, n: number, recap: Recap | null): void {
  if (a.id === b.id) return
  const before = bondWith(a, b)
  tieOf(a, b.id).bond += n
  tieOf(b, a.id).bond += n
  const after = bondWith(a, b)
  if (before < BONDS.close && after >= BONDS.close) announce(state, party, a, b, 'close', recap)
  else if (before < BONDS.friend && after >= BONDS.friend) announce(state, party, a, b, 'friend', recap)
}

export function addRivalry(state: GameState, party: Party | null, a: Hero, b: Hero, n: number, recap: Recap | null): void {
  if (a.id === b.id) return
  const before = rivalryWith(a, b)
  tieOf(a, b.id).rival += n
  tieOf(b, a.id).rival += n
  if (before < BONDS.rival && rivalryWith(a, b) >= BONDS.rival) announce(state, party, a, b, 'rival', recap)
}

/** After a cleared floor: everyone bonds a little; competitive pairs also spar. */
export function tiesOnClear(state: GameState, party: Party, heroes: Hero[], boss: boolean, recap: Recap): void {
  for (let i = 0; i < heroes.length; i++) {
    for (let j = i + 1; j < heroes.length; j++) {
      const a = heroes[i]
      const b = heroes[j]
      addBond(state, party, a, b, boss ? BONDS.bossBond : 1, recap)
      if (BONDS.rivalArchetypes.includes(a.archetype) && BONDS.rivalArchetypes.includes(b.archetype)) addRivalry(state, party, a, b, 1, recap)
    }
  }
}
