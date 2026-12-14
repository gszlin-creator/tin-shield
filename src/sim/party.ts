import { archive } from './desk'
import { creditJob } from './work'
import { ITEMS, type ItemId } from '../data/items'
import { addGold, addItem, qty, takeItem } from './economy'
import { kitOut } from './gear'
import { queueOrder } from './orders'
import { remember, findHero } from './heroes'
import { say } from './journal'
import { syncOnboard } from './onboard'
import { talk } from './talk'
import { earn } from './earn'
import { tellStory } from './story'
import { QUIRKS } from '../data/traits'
import { selfMul, turnFlaws } from './traits'
import { dayIndex } from './time'
import { loseMorale, partyAdd } from './traits'
import { restDuration } from './derive'
import type { GameState, Hero, Party, Recap } from './types'

export function who(heroes: Hero[]): string {
  const alive = heroes.filter((h) => h.status !== 'dead')
  const list = alive.length ? alive : heroes
  if (!list.length) return 'The party'
  if (list.length === 1) return list[0].shortName
  if (list.length === 2) return `${list[0].shortName} and ${list[1].shortName}`
  return `${list[0].shortName}'s party`
}

export function addPile(party: Party, id: ItemId, n: number): void {
  if (n <= 0) return
  const found = party.loot.find((stack) => stack.id === id)
  if (found) found.qty += n
  else party.loot.push({ id, qty: n })
}

export function shrinkLoot(party: Party, keep: number): void {
  party.gold = Math.max(0, Math.round(party.gold * keep))
  for (const stack of party.loot) {
    if (ITEMS[stack.id].kind === 'relic') continue
    if (keep >= 0.5) continue
    stack.qty = Math.floor(stack.qty * keep)
  }
  party.loot = party.loot.filter((stack) => stack.qty > 0)
}

export function refundCourier(state: GameState, party: Party): void {
  if (!party.courier) return
  addItem(state, party.courier.item, 1)
  party.courier = null
}

export function noteResult(state: GameState, party: Party, text: string, recap: Recap | null): void {
  party.notice = text
  say(state, recap, text, 'flare', { offlineToo: Boolean(recap?.offline) })
}

export function shaveHaul(party: Party, lose: number): number {
  const before = party.gold
  party.gold = Math.max(0, Math.round(party.gold * (1 - lose)))
  for (const stack of party.loot) {
    if (ITEMS[stack.id].kind === 'relic') continue
    stack.qty = Math.max(0, Math.floor(stack.qty * (1 - lose)))
  }
  party.loot = party.loot.filter((stack) => stack.qty > 0)
  return before - party.gold
}

export function beginReturn(state: GameState, party: Party, why: string): void {
  if (party.phase === 'returning') return
  refundCourier(state, party)
  party.phase = 'returning'
  party.travelled = 0
  party.progress = 0
  party.flare = null
  party.why = why
  state.rev++
}

function lootWords(party: Party): string {
  if (!party.loot.length) return ''
  const bits = party.loot.map((stack) => `${stack.qty} ${ITEMS[stack.id].name.toLowerCase()}`)
  return ` and ${bits.join(', ')}`
}

export function arriveHome(state: GameState, party: Party, recap: Recap): void {
  archive(state,party)
  addGold(state, party.gold, recap, 'loot')
  const freshCrown = party.loot.some((stack) => stack.id === 'crown') && !state.loreCrown
  for (const stack of party.loot) addItem(state, stack.id, stack.qty, recap)

  const members = party.heroIds
    .map((id) => findHero(state, id))
    .filter((h): h is Hero => Boolean(h))
  const fed = qty(state, 'meal') > 0 && members.some((h) => h.status !== 'dead')
  if (fed) takeItem(state, 'meal', 1)

  const alive = members.filter((h) => h.status !== 'dead' && h.status !== 'retired')
  const warmth = partyAdd(alive, 'homeMorale')
  for (const hero of alive) {
    hero.status = 'home'
    hero.restUntil = state.timeMs + restDuration(state, fed) * selfMul(hero, 'rest')
    hero.record.runs += 1
    if (fed) hero.morale = Math.min(100, hero.morale + 8)
    else loseMorale(hero, 8, alive)
    if (warmth) hero.morale = Math.min(100, hero.morale + warmth)
    hero.voice = talk(state, hero, 'home', { party: alive }) || hero.voice
    earn(state, null, hero, { on: 'home', unfed: !fed }, recap)
    if (party.story.cleared > 0) {
      const turned = turnFlaws(hero, dayIndex(state.timeMs), party.story.boss)
      if (turned) {
        say(state, recap, `${hero.shortName} is not ${QUIRKS[turned.from].name.toLowerCase()} any more: ${QUIRKS[turned.to].name}.`, 'moment', { offlineToo: true, moment: true })
        remember(hero, `Got over being ${QUIRKS[turned.from].name.toLowerCase()}, and came out ${QUIRKS[turned.to].name.toLowerCase()}.`)
      }
    }
    if (hero.record.clears >= 5) remember(hero, 'Knows the Cellars better than the street.')
    if (hero.record.firstDoor >= 3) remember(hero, 'Often first through the door.')
    if (hero.record.retreats >= 3) remember(hero, 'Turned back three times, and gave a reason each time.')
  }

  tellStory(state, party, alive, recap)

  if (state.flags.autoKit) {
    const handed = kitOut(state, members.map((h) => h.id))
    if (handed) say(state, recap, `${party.name} raided the stockroom for better kit (${handed} piece${handed === 1 ? '' : 's'}).`, 'street')
  }

  if(party.story.cleared) creditJob(state,'gate')
  state.stats.runs += 1
  state.today.runs += 1
  state.flags.returnedOnce = true
  if (freshCrown) {
    const clue =
      'The rusted crown is stamped with a street that is not on any map of Kesh. The cellars were a city, once.'
    say(state, recap, clue, 'moment', { offlineToo: true, moment: true })
  }
  const line = `${party.name} came home with ${party.gold} gold${lootWords(party)}.`
  recap.homes.push(line)
  say(state, recap, line, 'loot', { offlineToo: true })
  state.parties = state.parties.filter((p) => p.id !== party.id)
  queueOrder(state, party, recap)
  syncOnboard(state)
  state.rev++
}
