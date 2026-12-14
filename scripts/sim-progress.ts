// npm run sim:progress [seeds] [days]
// Plays a whole save with a simple player bot on a real-time schedule and prints
// when each milestone lands, per player style. Offline catch-up is capped as in
// the game (TIME.offlineCapMs), so a long sleep loses the hours past the cap.
import { STREET_ORDER } from '../src/data/buildings'
import { BUILDINGS } from '../src/data/buildings'
import { GEAR_SLOTS, tierOf } from '../src/data/items'
import { MOD, RUN, TIME } from '../src/data/balance'
import { nameInn, sendParty } from '../src/sim/actions'
import { advance } from '../src/sim/advance'
import { manageTown, tally } from './sim-town'
import { createGame } from '../src/sim/create'
import { partyCap, steadyFloor, upgradeQuote } from '../src/sim/derive'
import { findHero } from '../src/sim/heroes'
import { setTier, worn } from '../src/sim/gear'
import { quirkSlots } from '../src/sim/traits'
import type { GameState } from '../src/sim/types'

interface Style {
  name: string
  /** Real hours of the day (0-24) when the player opens the game. */
  checks: number[]
  /** Minutes the game stays open on each visit. */
  session: number
}

const STYLES: Style[] = [
  { name: 'Idle (3 visits a day)', checks: [8, 13, 21], session: 5 },
  { name: 'Regular (8 visits a day)', checks: [7, 9, 11, 13, 15, 17, 19, 22], session: 5 },
  { name: 'Keen (hourly, 7-23)', checks: Array.from({ length: 17 }, (_, i) => 7 + i), session: 10 },
]

const H = 3_600_000
function visit(state: GameState): void {
  manageTown(state)
  // Go to the Chapel once a party can hold its first floor.
  const zoneFor = (ids: string[]) => {
    const heroes = ids.map((id) => findHero(state, id)).filter((h): h is NonNullable<typeof h> => Boolean(h))
    return state.stats.king && steadyFloor(state, heroes, 'chapel') >= 9 ? 'chapel' : 'cellars'
  }
  for (const order of state.orders) order.dungeon = zoneFor(order.heroIds)
  // Everyone at home and not on a standing order goes out on Keep delving.
  const busy = new Set([...state.parties.flatMap((p) => p.heroIds), ...state.orders.flatMap((o) => o.heroIds)])
  const free = state.heroes.filter((h) => h.status === 'home' && !busy.has(h.id))
  while (free.length && state.parties.length + state.orders.length < partyCap(state)) {
    const group = free.splice(0, 4)
    const ids = group.map((h) => h.id)
    if (!sendParty(state, ids, false, true, zoneFor(ids)).ok) break
  }
}

interface Marks {
  [label: string]: number | null
}

function run(seed: number, style: Style, days: number): { marks: Marks; end: GameState } {
  const state = createGame(seed)
  nameInn(state, 'The Sim')
  sendParty(state, [state.heroes[0].id], false, false)
  const marks: Marks = {}
  const mark = (label: string, ok: boolean, t: number) => {
    if (ok && marks[label] == null) marks[label] = t
  }
  const watch = (t: number) => {
    const s = state
    const heroes = s.heroes.filter((h) => h.status !== 'dead' && h.status !== 'retired')
    const best = Math.max(0, ...heroes.map((h) => Math.max(...GEAR_SLOTS.map((slot) => tierOf(worn(h, slot))))))
    const topLevel = Math.max(0, ...heroes.map((h) => h.level))
    mark('Forge lit', s.buildings.forge.level >= 1, t)
    mark('Floor 3 reached', s.stats.deepest >= 3, t)
    mark('Cellar King down', s.stats.king, t)
    mark('Floor 8 reached', s.stats.deepest >= 8, t)
    mark('Chapel entered', s.stats.deepest >= 9, t)
    mark('Chapel floor 12', s.stats.deepest >= 12, t)
    mark('Drowned Abbess down', s.stats.abbess, t)
    mark('Second party slot', partyCap(s) >= 2, t)
    mark('Third party slot', partyCap(s) >= 3, t)
    mark('4 heroes', heroes.length >= 4, t)
    mark('8 heroes', heroes.length >= 8, t)
    mark('A hero at level 5', topLevel >= 5, t)
    mark('A hero at level 8', topLevel >= 8, t)
    mark('A hero at level 12 (cap)', topLevel >= RUN.maxLevel, t)
    mark('All heroes level 12', heroes.length >= 4 && heroes.every((h) => h.level >= RUN.maxLevel), t)
    mark('Tier 3 kit worn', best >= 3, t)
    mark('Tier 4 kit worn', best >= 4, t)
    mark('Tier 5 kit worn', best >= 5, t)
    mark('Full tier 5 set', heroes.some((h) => setTier(h) === 5), t)
    mark('Every building maxed', STREET_ORDER.every((id) => s.buildings[id].level >= BUILDINGS[id].maxLevel), t)
    mark('First quirk slot full', heroes.some((h) => h.quirks.length >= 1), t)
    mark('A hero with all quirk slots full', heroes.some((h) => h.quirks.length >= quirkSlots(h)), t)
    mark('Half the heroes full of quirks', heroes.length >= 2 && heroes.filter((h) => h.quirks.length >= quirkSlots(h)).length * 2 >= heroes.length, t)
  }
  let t = 0
  // The first session: 20 minutes, the player answers nothing but sends the first goblin.
  for (let m = 0; m < 20; m++) {
    advance(state, 60_000, { offline: false })
    if (state.parties.length === 0) visit(state)
  }
  t = 20 * 60_000
  watch(t)
  const end = days * 24 * H
  // Visits start at the next check hour after the first session (which begins at 18:00 real).
  const startHour = 18
  const times: number[] = []
  for (let d = 0; d < days + 1; d++) for (const h of style.checks) times.push(d * 24 * H + (h - startHour) * H)
  for (const at of times.filter((x) => x > t && x < end).sort((a, b) => a - b)) {
    const gap = at - t
    // Away: the game only catches up to the offline cap.
    const ms = Math.min(gap, TIME.offlineCapMs)
    for (let done = 0; done < ms; done += H) advance(state, Math.min(H, ms - done), { offline: true })
    t = at
    watch(t)
    visit(state)
    for (let m = 0; m < style.session; m++) {
      advance(state, 60_000, { offline: false })
      if (m % 5 === 4) visit(state)
    }
    t += style.session * 60_000
    watch(t)
  }
  return { marks, end: state }
}

function fmt(ms: number | null): string {
  if (ms == null) return '   -   '
  const h = ms / H
  if (h < 24) return `${h.toFixed(1)} h`.padStart(7)
  return `d${(h / 24 + 1).toFixed(1)}`.padStart(7)
}

// VARIANT=nomastery turns off the floor-count loot bonus, to see the curve without it.
if (process.env.VARIANT?.includes('nomastery')) MOD.masteryLoot = 0
const seeds = Number(process.argv[2] ?? 6)
const days = Number(process.argv[3] ?? 7)
for (const style of STYLES) {
  const all: Marks[] = []
  const ends: GameState[] = []
  for (let i = 0; i < seeds; i++) {
    const { marks, end } = run(4000 + i * 131, style, days)
    all.push(marks)
    ends.push(end)
  }
  const labels = [...new Set(all.flatMap((m) => Object.keys(m)))]
  console.log(`\n${style.name}: ${seeds} seeds, ${days} real days. Median real time from first launch ("d2.0" = start of day 2).`)
  const order = [
    'Forge lit', 'Floor 3 reached', 'Cellar King down', 'Second party slot', 'Third party slot', '4 heroes', 'Tier 3 kit worn', 'A hero at level 5',
    'First quirk slot full', 'A hero with all quirk slots full', 'Half the heroes full of quirks', 'Floor 8 reached', 'Tier 4 kit worn',
    '8 heroes', 'A hero at level 8', 'Every building maxed', 'Tier 5 kit worn', 'Full tier 5 set', 'A hero at level 12 (cap)', 'All heroes level 12', 'Chapel entered', 'Chapel floor 12', 'Drowned Abbess down',
  ]
  for (const label of order.filter((l) => labels.includes(l) || true)) {
    const times = all.map((m) => m[label] ?? null)
    const hit = times.filter((x): x is number => x != null).sort((a, b) => a - b)
    const median = hit.length * 2 >= times.length ? hit[Math.floor((times.length - 1) / 2)] ?? hit[hit.length - 1] : null
    console.log(`  ${label.padEnd(34)} ${fmt(median)}   (${hit.length}/${times.length} saves)`)
  }
  const avg = (f: (s: GameState) => number) => (ends.reduce((a, s) => a + f(s), 0) / ends.length).toFixed(1)
  console.log(`  buildings (save 1): ${STREET_ORDER.map((id) => `${id} ${ends[0].buildings[id].level}/${BUILDINGS[id].maxLevel}${upgradeQuote(ends[0], id)?.locked ? ' locked: ' + upgradeQuote(ends[0], id)?.note : ''}`).join(', ')}`)
  console.log(`  tally ${JSON.stringify(tally)}`)
  console.log(`  end: gold earned ${avg((s) => s.stats.goldEarned)}, floors ${avg((s) => s.stats.floors)}, runs ${avg((s) => s.stats.runs)}, deaths ${avg((s) => s.heroes.filter((h) => h.status === 'dead').length)}, injuries ${avg((s) => s.heroes.reduce((n, h) => n + h.injuries.length, 0))}`)
}
