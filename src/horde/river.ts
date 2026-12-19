import { standing } from './civic'
import type { Tribe } from './tribe'
import { free, slots } from './roster'

export const stages = ['The leaky tub', 'Borrowed pier', 'Rib yard', 'Eel market', 'Moon harbour']
export const ships = ['Wash tub', 'Punt', 'Cutter', 'Market sloop', 'Moon barque']
export const building = [
  { gate: 8, oak: 40, steel: 4, gold: 55, runs: 1 },
  { gate: 11, oak: 120, steel: 16, gold: 180, runs: 3 },
  { gate: 14, oak: 240, steel: 36, gold: 440, runs: 5 },
  { gate: 20, oak: 480, steel: 80, gold: 950, runs: 8 },
]
export const ports = [
  {
    name: 'Laundry steps',
    level: 0,
    ticks: 10,
    crew: 1,
    goods: 2,
    load: 6,
    gold: 20,
    scrap: 4,
    hero: 0,
    story:
      'The laundress paid us to fetch the shirts. She paid us again to leave the owners where they were.',
  },
  {
    name: 'Lock Nine',
    level: 1,
    ticks: 16,
    crew: 2,
    goods: 0,
    load: 36,
    gold: 45,
    scrap: 10,
    hero: 1,
    story: 'The ninth lock is a chain stretched across a puddle. The first eight are on the toll box.',
  },
  {
    name: 'The salt stairs',
    level: 2,
    ticks: 24,
    crew: 3,
    goods: 4,
    load: 8,
    gold: 95,
    scrap: 15,
    hero: 2,
    story:
      'We sold hot stew to the salt cutters. One sent back a warm bowl for the goblin who had washed it.',
  },
  {
    name: 'The paper mill',
    level: 3,
    ticks: 30,
    crew: 4,
    goods: 6,
    load: 12,
    gold: 145,
    scrap: 25,
    hero: 3,
    story: 'They offered to pulp our debts. We stayed to watch. Our creditors ordered a fresh ream.',
  },
  {
    name: 'Rue’s soundings',
    level: 4,
    ticks: 45,
    crew: 6,
    goods: 5,
    load: 18,
    gold: 240,
    scrap: 38,
    hero: 2,
    story:
      'The shipping chart grew roots in the shallows. They pointed past the last bridge, towards salt water.',
  },
  {
    name: 'The outer light',
    level: 4,
    ticks: 60,
    crew: 8,
    goods: 3,
    load: 42,
    gold: 380,
    scrap: 55,
    hero: 3,
    story: 'The keeper lit a second lamp for us. Far out to sea another lamp answered. Nobody here owns it.',
  },
]
export const letters = [
  {
    title: 'An odd pair',
    text: 'Pip has found a basket of single socks. The wash house will pay for pairs. Pip has a very liberal view of pairs.',
    choices: ['Sell the pairs', 'Make sail patches'],
    effects: ['+15 gold per trip', 'Cut journey time by 10%'],
    ends: [
      'We sold them as left and other left. The laundry has asked for another dozen.',
      'The first sail has a heel. In a following wind it kicks.',
    ],
  },
  {
    title: 'The toll dispute',
    text: 'Fen claims the bridge owes us money. We brought it six new rivets last week and it still has all six.',
    choices: ['Take payment in iron', 'Open a crew lane'],
    effects: ['+4 salvage per trip', 'One fewer hand per boat, minimum one'],
    ends: [
      'The bridge paid in rust. Our smith says it can be persuaded.',
      'Fen drew a little gate on the big gate. Somebody opened it.',
    ],
  },
  {
    title: 'Soup at low tide',
    text: 'Brindle has a second kettle. One queue leads to the oars. The other leads to the infirmary.',
    choices: ['Feed the crews', 'Feed the ward'],
    effects: ['Halve food packed at departure', 'Treat one more fighter each visit'],
    ends: [
      'The boat came back with a clean pot. A spoon followed on the next tide.',
      'A patient sent back his crutches. Brindle is using them to stir.',
    ],
  },
  {
    title: 'A marginal sea',
    text: 'Saff has found an inch of blank paper beyond Kesh. There is room for a price list or a coastline.',
    choices: ['List the buyers', 'Trace the islands'],
    effects: ['+20% base voyage gold', 'Rare cargo every second visit instead of third'],
    ends: [
      'The buyer for used anchors is still at the bottom of the list.',
      'Saff drew a small island. A fisherman leaned over and wrote home.',
    ],
  },
]
const blank = () => ports.map(() => 0)
type Trip = {
  cargo?: number
  vessel: string
  port: number
  crew: number
  duration: number
  remaining: number
  count: number
  gold: number
  scrap: number
  rare: number
  stock: number[]
  mode: number
}
export function harbour() {
  return {
    order: null as { port: number; mode: number; count: number } | null,
    hands: 0,
    pantry: 0,
    protect: true,
    stamps: blank(),
    imports: blank(),
    fittings: [false, false, false],
    specialist: 0,
    level: 0,
    beacon: false,
    name: 0,
    visits: blank(),
    choices: letters.map(() => -1),
    trip: null as Trip | null,
    receipts: [] as Trip[],
    unread: false,
    selected: 0,
    mode: 0,
    count: 1,
  }
}
export const names = ['Old Plug', 'Probably Dry', 'Mild Peril', 'Kettle of Fish', 'Her Majesty’s Expense']
export const vessel = (s: Tribe) => (s.river.name ? names[s.river.name - 1] : ships[s.river.level])
export function beaconLock(s: Tribe) {
  if (s.river.beacon) return 'Lamp lit'
  if (!s.river.visits[5]) return 'Reach the outer light'
  const i = s.river.visits.findIndex((v) => v < 3)
  if (i >= 0) return 'Make three trips to ' + ports[i].name
  if (s.seals.some((n) => !n)) return 'Earn all three contract seals'
  if (s.gold < 1800 || s.salvage < 240 || s.stock[6] < 60) return 'Gather the lamp materials'
  return ''
}
export function light(s: Tribe) {
  if (beaconLock(s)) return
  s.gold -= 1800
  s.salvage -= 240
  s.stock[6] -= 60
  s.river.beacon = true
}
export const runs = (s: Tribe) => s.river.visits.reduce((n, v) => n + v, 0)
export function lock(s: Tribe, i: number) {
  const r = s.river,
    p = ports[i]
  if (!p || s.front < 8) return 'Clear the Old Gate'
  if (p.level > r.level) return 'Build ' + stages[p.level]
  if (i && !r.visits[i - 1]) return 'Visit ' + ports[i - 1].name
  if (i === 5 && !s.studies[5]) return 'Forge the Crown of Kesh'
  return ''
}
export function improveLock(s: Tribe) {
  const b = building[s.river.level]
  if (!b) return 'Harbour complete'
  if (s.front < b.gate) return 'Clear floor ' + b.gate
  if (runs(s) < b.runs)
    return 'Complete ' + (b.runs - runs(s)) + (b.runs - runs(s) === 1 ? ' more trip' : ' more trips')
  if (!s.river.visits[s.river.level]) return 'Visit ' + ports[s.river.level].name
  if (s.stock[1] < b.oak || s.stock[3] < b.steel || s.gold < b.gold) return 'Gather materials'
  return ''
}
export function improve(s: Tribe) {
  if (improveLock(s)) return
  const b = building[s.river.level++]
  s.stock[1] -= b.oak
  s.stock[3] -= b.steel
  s.gold -= b.gold
}
export const capacity = (s: Tribe) => [1, 1, 2, 3, 5][s.river.level]
export function quote(s: Tribe, i = s.river.selected, mode = s.river.mode, count = s.river.count) {
  const r = s.river,
    p = ports[i],
    c = r.choices
  const crew =
    Math.max(1, p.crew - Number(c[1] === 1) - Number(r.fittings[0])) +
    (mode === 1 ? 1 : 0) +
    Number(r.specialist !== 0)
  const food = Math.ceil((crew * 2) / (c[2] === 0 ? 2 : 1))
  const duration =
    Math.ceil(
      p.ticks *
        (r.specialist === 1 ? 0.85 : 1) *
        (r.fittings[1] ? 0.9 : 1) *
        (r.beacon ? 0.8 : 1) *
        (c[0] === 1 ? 0.9 : 1) *
        (mode === 2 ? 0.7 : 1),
    ) * count
  const stock = Array(7).fill(0) as number[]
  stock[2] = food * count
  stock[p.goods] += p.load * count
  const rate =
    1 + 0.1 * Math.min(3, r.stamps[i]) + 0.05 * Math.min(6, standing(s)) + (r.specialist === 2 ? 0.25 : 0)
  const base = p.gold * [1, 1.4, 2, 2.5, 3, 3.5][i] * rate * (c[3] === 0 ? 1.2 : 1)
  const gold = (Math.round(base * (mode === 1 ? 0.6 : mode === 2 ? 0.75 : 1)) + (c[0] === 0 ? 15 : 0)) * count
  const scrap = (p.scrap * (mode === 1 ? 2 : 1) + (c[1] === 0 ? 4 : 0)) * count
  const every = c[3] === 1 ? 2 : 3
  const rare = Math.floor((r.visits[i] + count) / every) - Math.floor(r.visits[i] / every)
  return {
    cargo: count * (r.fittings[2] ? 2 : 1),
    vessel: vessel(s),
    port: i,
    mode,
    count,
    crew,
    duration,
    remaining: duration,
    gold,
    scrap,
    rare,
    stock,
  }
}
export function blocked(s: Tribe, trip: Trip, meal: number) {
  if (s.river.trip) return 'Boat away'
  const gate = lock(s, trip.port)
  if (gate) return gate
  if (s.stock[2] < trip.stock[2] + meal) return 'Keep ' + meal + ' food for supper'
  if (trip.stock.some((v, k) => s.stock[k] < v)) return 'Short of cargo'
  if (free(s) < trip.crew) return 'Free ' + (trip.crew - free(s)) + ' more for the crew'

  return ''
}
export function depart(s: Tribe, meal: number) {
  const { selected, mode, count } = s.river
  if (
    !Number.isInteger(selected) ||
    !ports[selected] ||
    ![0, 1, 2].includes(mode) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > capacity(s)
  )
    return
  const trip = quote(s)
  if (blocked(s, trip, meal)) return
  launch(s, trip)
}
function launch(s: Tribe, trip: Trip) {
  trip.stock.forEach((v, k) => (s.stock[k] -= v))
  s.river.trip = trip
  s.intakeCarry = Math.min(s.intakeCarry, Math.max(0, free(s) - s.reserveFree))
}
export function arrive(s: Tribe) {
  const r = s.river,
    t = r.trip
  if (!t || --t.remaining > 0) return
  r.trip = null
  r.visits[t.port] += t.count
  r.imports[t.port] += t.cargo ?? t.count
  s.gold += t.gold
  s.salvage += t.scrap
  s.finds[Math.floor(t.port / 2)] += t.rare
  r.receipts = [t, ...r.receipts].slice(0, 5)
  r.unread = true
}
export function answer(s: Tribe, i: number, choice: number) {
  const r = s.river
  if (r.visits[i] && s.heroes.joined[i] && r.choices[i] === -1 && [0, 1].includes(choice))
    r.choices[i] = choice
}
export function leaves(s: Tribe) {
  const r = s.river
  if (s.front < 8) return []
  return [
    {
      name: 'A draught beneath the Kettle',
      story:
        'We followed the draught. It led to a river, a tub and the discovery that the plug was on the other bank.',
      id: 'quay',
    },
    ...building.flatMap((_, i) =>
      i < r.level && i < 3
        ? [
            {
              name: stages[i + 1],
              id: 'yard',
              story: [
                'The boards were borrowed from a fence. The owner now has an excellent view of the river.',
                'We fitted the last rib. The shipwright stopped holding his breath. The boat did not.',
                'Brindle opened the eel market. By noon the merchandise had opened a second one downstream.',
              ][i],
            },
          ]
        : [],
    ),
    ...ports.flatMap((p, i) => (r.visits[i] ? [{ name: p.name, story: p.story, id: 'port' + i }] : [])),
    ...letters.flatMap((p, i) =>
      r.choices[i] >= 0 ? [{ name: p.title, story: p.ends[r.choices[i]], id: 'letter' + i }] : [],
    ),
    ...(r.beacon
      ? [
          {
            name: 'The answering lamp',
            story:
              'We lit the lamp. Three short flashes came back. I asked Saff what they meant. “Mostly,” she said, “that somebody stayed up.”',
            id: 'yard',
          },
        ]
      : []),
    ...(r.level === 4
      ? [
          {
            name: 'Moon harbour',
            story:
              'They have put Kesh on the harbour map in very small letters. There was a long argument about which side of the river we own.',
            id: 'quay',
          },
        ]
      : []),
  ]
}

// Offer a single-role release. Never choose a worker, a patient or a second role silently.
export function volunteers(s: Tribe, role: number) {
  const need = quote(s).crew - free(s)
  if (s.river.trip || need <= 0 || !s.army[role]) return 0
  return Math.min(s.army[role], Math.ceil(need / slots[role]))
}

export const cargoNames = ['Linen', 'Rivets', 'Salt', 'Vellum', 'Rue oil', 'Lens glass']
export const fittings = [
  { name: 'Padded yoke', effect: 'One fewer base hand, minimum one' },
  { name: 'Waxed charts', effect: '10% shorter passages' },
  { name: 'Lamp hold', effect: 'Double imported goods' },
]
export const specialists = ['Deckhands', 'Pilots', 'Brokers']
export const reserveHands = [0, 2, 5, 10],
  reserveFood = [0, 20, 60, 150]
export function equip(s: Tribe, i: number) {
  const r = s.river
  if (
    !fittings[i] ||
    r.fittings[i] ||
    s.salvage < 40 ||
    s.stock[1] < 40 ||
    r.imports[i * 2] < 2 ||
    r.imports[i * 2 + 1] < 2
  )
    return
  r.imports[i * 2] -= 2
  r.imports[i * 2 + 1] -= 2
  s.salvage -= 40
  s.stock[1] -= 40
  r.fittings[i] = true
}
export function commission(s: Tribe, i: number) {
  const r = s.river,
    p = ports[i],
    round = r.stamps[i],
    qty = 2 + round
  const load = p.load * qty
  const pay = Math.round(p.gold * qty * (i + 2))
  return { qty, load, pay, ready: round < 3 && r.imports[i] >= qty && s.stock[p.goods] >= load }
}
export function deliver(s: Tribe, i: number, meal: number) {
  if (lock(s, i)) return
  const { qty, load, pay, ready } = commission(s, i)
  const k = ports[i].goods
  if (!ready || (k === 2 && s.stock[k] < load + meal)) return
  s.stock[k] -= load
  s.river.imports[i] -= qty
  s.gold += pay
  s.river.stamps[i]++
}
type Reserve = (s: Tribe, k: number) => number
export function hold(s: Tribe, t: Trip, meal: number, reserve: Reserve) {
  const r = s.river
  return (
    blocked(s, t, meal) ||
    (free(s) < t.crew + r.hands
      ? 'Keeping free hands'
      : s.stock[2] < t.stock[2] + meal + r.pantry
        ? 'Keeping food back'
        : t.stock.some((v, k) => v && s.stock[k] - v < reserve(s, k))
          ? 'Keeping building supplies'
          : '')
  )
}
export function repeat(s: Tribe, meal: number, reserve: Reserve) {
  const o = s.river.order
  if (
    !o ||
    lock(s, o.port) ||
    ![0, 1, 2].includes(o.mode) ||
    !Number.isInteger(o.count) ||
    o.count < 1 ||
    o.count > capacity(s)
  )
    return
  const t = quote(s, o.port, o.mode, o.count)
  if (!hold(s, t, meal, reserve)) launch(s, t)
}
