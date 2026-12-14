import { QUIRKS } from '../data/traits'
import { livingParty } from './derive'
import { chatter, say } from './journal'
import { talk } from './talk'
import { rollQuirk, type EarnEvent } from './traits'
import type { GameState, Hero, Party, Recap } from './types'

/** Roll for a quirk or flaw on this event, and announce it in the ledger and, mid-run, the party's chatter. */
export function earn(state: GameState, party: Party | null, hero: Hero, ev: EarnEvent, recap: Recap | null): void {
  const id = rollQuirk(state, hero, ev)
  if (!id) return
  const def = QUIRKS[id]
  say(state, recap, `${hero.shortName} ${def.flaw ? 'has picked up a flaw' : 'has a new quirk'}: ${def.name}.`, 'moment', { moment: true })
  if (!party || !state.parties.includes(party)) return
  const ctx = { party: livingParty(state, party), floor: ev.floor }
  chatter(state, party, hero.id, talk(state, hero, 'quirk', ctx) || `${hero.shortName} picked up a habit: ${def.name}.`, 'quirk')
}
