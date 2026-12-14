import { TIER_NAMES, type Tier } from '../data/items'
import { claimBounty } from '../sim/bounties'
import { bountyDone, bountyProgress, bountyText } from '../sim/bounties'
import type { GameState } from '../sim/types'
import { btn, el } from './dom'

const CLOCK_LABEL = { short: 'Quick job', daily: 'Today', season: 'This season' } as const

/** The bounty board on the guild card: three notices on staggered clocks. */
export function bountyBoard(card: HTMLElement, ui: { state: GameState; act(result?: { ok: boolean; error?: string } | void): void }): void {
  const state = ui.state
  if (!state.bounties.length) return
  card.append(el('h3', '', 'Bounty board'))
  const list = el('div', 'bounty-list')
  for (const bounty of state.bounties) {
    const row = el('div', 'bounty')
    row.dataset.testid = 'bounty'
    row.dataset.clock = bounty.clock
    const left = el('div', 'bounty-text')
    left.append(el('span', 'bounty-clock', CLOCK_LABEL[bounty.clock]))
    left.append(el('strong', '', bountyText(bounty)))
    const reward = bounty.kit ? `${bounty.gold}g + ${bounty.kit} ${TIER_NAMES[bounty.tier as Tier].toLowerCase()} kit` : `${bounty.gold}g`
    left.append(el('span', 'dim', reward))
    const bar = el('div', 'bar')
    const fill = el('span')
    fill.style.width = `${(bountyProgress(state, bounty) / bounty.target) * 100}%`
    bar.append(fill)
    left.append(bar)
    row.append(left)
    if (bounty.claimed) row.append(el('span', 'bounty-paid', 'Paid'))
    else row.append(btn('Claim', 'small', () => ui.act(claimBounty(state, bounty.id)), !bountyDone(state, bounty)))
    list.append(row)
  }
  card.append(list)
}
