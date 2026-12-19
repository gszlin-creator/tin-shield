import { emptyWorld, tribute, activeCalling } from './frontier'
import * as fx from './effects'
const notebook = (enabled = true) => ({ enabled, read: [] as string[] })
import * as civic from './civic'
import { harbour, arrive, repeat, building } from './river'
import { free, strength, slots, fitRoster, drillBook, files, distribute, drillIndex } from './roster'
export { free, strength, slots } from './roster'
import * as heroes from './heroes'
import { discoveries } from './discoveries'
export { study } from './discoveries'
import { routes, treasures as trophies } from './campaign'
import * as w from './works'
export const treasures = [
  ...trophies,
  ...w.crafts.map((name, k) => ({
    name,
    id: 20 + k,
    clan: 5,
    slot: k,
    stat: '',
    value: 0,
    perk: ['power', 'protection', 'rare chance'][k],
    bonus: [5, 5, 2][k],
  })),
]
export const equipped = (s: Tribe, k: number) => (s.shrine[k] === 20 + k ? s.crafted[k] : 0)
export { routes }

export const beat = 2000,
  offlineLimit = 8 * 3600 * 1000
export const ranks = ['Outcast', 'Gang', 'Tribe', 'Warband', 'Swarm', 'Horde', 'Goblindom']
export const thresholds = [1, 2, 6, 21, 51, 151, 500]
export const bunks = [5, 12, 24, 48, 84, 150, 250, 400, 600]
export const supplies = ['Copper', 'Oak', 'Food', 'Steel', 'Stew', 'Tonic', 'Sigil']
export const work = ['Miners', 'Woodcutters', 'Fishers', 'Smiths', 'Cooks', 'Brewers', 'Runesmiths']
export const troops = [
  'Raiders',
  'Shields',
  'Archers',
  'Shamans',
  'Hobgoblins',
  'Bugbears',
  'Fomirelins',
  'Goblin Lords',
]
export function roleInfo(k: number) {
  return slots[k] + ' slot' + (slots[k] > 1 ? 's' : '') + ' · ' + roles[k]
}
export const drill = [0, 0, 0, 0, 5, 8, 17, 14]
export const roles = [
  '+3 power',
  '+2 guard · +4 HP',
  '+5 power',
  'Heal 3 every third beat',
  '+7 power · +2 guard',
  '+8 power · +8 HP · +1 guard with a hob',
  '+14 power · +10 HP',
  '+6 power · +3 guard',
]
export const tactics = ['Loose ranks', 'Goblin Stack', 'Swarm', 'Goblintide']
export const sizes = [1, 3, 12, 40]
export const tacticsText = [
  'Recover 5 extra HP per win',
  'Block 5 more damage',
  'Deal 20% more damage',
  'Every third attack deals double damage',
]
export const orders = ['Block', 'Charge', 'Heal']
export const buildings = [
  'Bunkhouse',
  'Foundry',
  'Kitchen',
  'Still',
  'Scriptorium',
  'Drill yard',
  'Infirmary',
  'Command tent',
]
export const benefits = [
  'More beds for new arrivals',
  'Smiths turn 2 Copper and 1 Oak into Steel',
  'Cooks turn 2 Food into 1 Stew. Spend 1 per win to heal 12 HP.',
  'Brewers turn 1 Food and 1 Oak into Tonic. Spend 1 to halve a heavy hit.',
  'Runesmiths turn 1 Steel into a Sigil for research',
  'Train Shields, Archers and advanced troops',
  'Wounded recover every 6s instead of 16s',
  'Set boss orders, train Shamans and convene Saff’s council',
]
export const costs = [
  [0, 0, 0, 0, 0],
  [8, 10, 20, 0, 1],
  [4, 10, 15, 0, 1],
  [12, 12, 40, 2, 4],
  [18, 24, 80, 6, 6],
  [6, 8, 20, 0, 2],
  [12, 18, 50, 3, 4],
  [24, 30, 100, 8, 5],
]
export const goals = [3, 4, 4, 5, 1, 6, 7, 1, 8, 9, 1, 10, 11, 1, 12, 13, 1, 14, 15, 1]
export const suggested = [1, 2, 3, 4, 5, 9, 14, 24, 36, 48, 65, 85, 108, 135, 165, 195, 235, 280, 340, 420]
const sum = (a: number[]) => a.reduce((n, x) => n + x, 0)
const zeros = (n: number) => Array<number>(n).fill(0)
export function found(now: number) {
  return {
    time: now,
    ...w.foundation(now),
    heroes: heroes.roll(),
    river: harbour(),
    guide: notebook(),
    world: emptyWorld(),
    effects: fx.clean(),
    civic: civic.town(),
    drills: drillBook(),
    ticks: 0,
    pop: 1,
    waiting: 0,
    army: zeros(8),
    intakeCarry: 0,
    crew: zeros(7),
    limits: Array<number>(7).fill(-1),
    pin: null as {
      kind: 'build' | 'upgrade' | 'study' | 'gift' | 'quay'
      index: number
      level: number
    } | null,
    wounds: zeros(8),
    stock: [0, 0, 14, 0, 0, 0, 0],
    gold: 0,
    rooms: zeros(8),
    upgrades: zeros(sites.length),
    depths: [] as number[],
    leaves: [] as string[],
    studies: zeros(discoveries.length),
    rally: { mode: 0, margin: 0, retries: 0, failures: 0, paused: false },
    xp: 0,
    zone: 0,
    front: 0,
    wins: zeros(routes.length),
    shrine: [-1, -1, -1],
    hp: 42,
    enemy: 22,
    turn: 0,
    rest: 0,
    losses: 0,
    streak: 0,
    formation: 0,
    order: -1,
    lastOrder: -1,
    policy: 2,
    intake: false,
    firstJob: 2,
    staffing: zeros(work.length),
    reserveFree: 0,
    destination: -1,
    contract: -1,
    seals: zeros(3),
    welcome: false,
    auto: false,
    patrol: true,
    damage: 0,
    taken: 0,
    last: 'Kesh announces a new dungeon beneath the city!',
    hungry: false,
  }
}
export type Tribe = ReturnType<typeof found>
export const rank = (s: Tribe) => thresholds.filter((n) => s.pop >= n).length - 1
export const beds = (s: Tribe) => bunks[s.rooms[0]]

export const field = (s: Tribe) => 1 + sum(s.army)
export const wounded = (s: Tribe) => sum(s.wounds)
export const chief = (s: Tribe) => Math.min(50, 1 + Math.floor(Math.sqrt(s.xp / 16)))
export const active = (s: Tribe) => (sizes[s.formation] <= field(s) ? s.formation : 0)
export const has = (s: Tribe, n: number) => s.wins[n] >= goals[n]
export const family = ['Guild', 'Kin', 'Hobs', 'Wild', 'Crown', 'Warren']
export const synergy = (s: Tribe) =>
  s.shrine.some(
    (n) => n >= 0 && s.shrine.filter((k) => k >= 0 && treasures[k].clan === treasures[n].clan).length >= 2,
  )
export function boon(s: Tribe, stat: string) {
  let value = 0
  for (const t of trophies)
    if (has(s, t.id)) {
      if (t.stat === stat) value += t.value
      if (s.shrine[t.slot] === t.id && t.perk === stat) value += t.bonus
    }
  return value
}
export const pairs = (s: Tribe) => Math.min(s.army[4], s.army[5])
export const maxHP = (s: Tribe) =>
  38 +
  (s.captain ? 12 : 0) +
  12 * s.seals[0] +
  4 * s.upgrades[0] +
  4 * chief(s) +
  strength(s) * 2 -
  2 +
  s.army[1] * 4 +
  s.army[5] * (8 + 4 * s.studies[10]) +
  s.army[6] * 10 +
  boon(s, 'HP')
export const guard = (s: Tribe) =>
  heroes.watch(s, 'guard') +
  pairs(s) +
  s.upgrades[10] +
  8 * s.seals[1] +
  s.army[7] * 3 +
  s.army[1] * 2 +
  s.army[4] * 2 +
  4 * s.studies[1] +
  (active(s) === 1 ? 5 : 0) +
  boon(s, 'armour')
export const power = (s: Tribe) =>
  Math.floor(
    (6 +
      heroes.watch(s, 'power') +
      chief(s) * 2 +
      2 * s.upgrades[8] +
      boon(s, 'power') +
      s.army[4] * s.studies[9] +
      s.army.reduce((v, n, j) => v + n * [3, 1, 5, 1, 7, 8, 14, 6][j], 0)) *
      (1 +
        0.08 * s.seals[2] +
        0.1 * s.works[1] +
        0.05 * equipped(s, 0) +
        0.25 * s.studies[3] +
        (active(s) === 2 ? 0.2 : 0) +
        (synergy(s) ? 0.1 : 0)) *
      (s.hungry ? 0.7 : 1),
  )
export const contracts = [
  {
    zone: 7,
    name: 'The night watch',
    rule: 'Gate slam hits twice as hard unless you Brace or auto-block.',
    prize: '+12 max HP',
  },
  {
    zone: 13,
    name: 'A bell for the drowned',
    rule: 'The Abbess halves your damage unless two shrine treasures share a family.',
    prize: '+8 guard',
  },
  {
    zone: 19,
    name: 'The last cutting',
    rule: 'Every third turn, pollen triples incoming damage without Tonic or a block.',
    prize: '+8% power',
  },
]
export function targetHP(n: number, trial = false) {
  if (!n) return 22
  const depth = Math.max(0, n - 5)
  // The Abbess already amplifies heavy attacks with chapel echoes.
  const bulk = 1 + depth * (n === 13 ? 0.015 : routes[n].boss ? 0.045 : 0.068)
  return Math.ceil((16 + suggested[n] * 12 + n * 4) * (routes[n].boss ? 3.5 : 1) * bulk * (trial ? 1.5 : 1))
}
export const heavy = (s: Tribe) => s.turn % 3 === 2
export function incoming(s: Tribe) {
  const depth = Math.max(0, s.zone - 5)
  const hit = Math.round(
    (2 + s.zone + suggested[s.zone] * 0.85) *
      (routes[s.zone].boss ? 1.35 : 1) *
      (heavy(s) ? 2 : 1) *
      (1 + depth * 0.035),
  )
  return hit - Math.min(Math.floor(hit * 0.65), guard(s))
}
export function hazard(s: Tribe) {
  if (s.contract === 2) return 'Pollen · Brew Tonic or Brace to avoid triple damage.'
  if (s.zone < 5) return ''
  if (s.zone < 8)
    return active(s) === 1
      ? 'Stack active · Heavy hits reduced by 25%.'
      : 'Narrow tunnels · Stack cuts heavy damage by 25%.'
  if (s.zone < 14)
    return synergy(s)
      ? 'Shrine pair active · Chapel echoes silenced.'
      : 'Chapel echoes · Match a shrine pair to prevent 40% extra heavy damage.'
  return 'Pollen · Heavy hits deal 50% extra without Tonic or a block. ' + s.stock[5] + ' Tonic stored.'
}
export function startContract(s: Tribe, k: number) {
  const c = contracts[k]
  if (!c || !has(s, c.zone) || s.seals[k] || s.contract >= 0 || s.rest) return
  s.farm = -1
  s.zone = c.zone
  s.contract = k
  s.patrol = true
  s.streak = 0
  reset(s)
  s.last = c.name + ' · Contract started'
}
export function leaveContract(s: Tribe) {
  if (s.contract < 0) return
  s.contract = -1
  reset(s)
  s.last = 'Contract ended · Back on patrol'
}
export const feast = (s: Tribe) => Math.max(1, Math.ceil(s.pop / 6) - Number(s.heroes.gifts[0]))
export function recruitable(s: Tribe) {
  return Math.min(s.waiting, beds(s) - s.pop, Math.floor(s.stock[2] / 2))
}
export function recruit(s: Tribe) {
  const n = recruitable(s)
  if (n <= 0) return
  s.stock[2] -= n * 2
  s.pop += n
  s.waiting -= n
  if (s.intake) applyStaffing(s, n)
}
export function required(j: number, combat: boolean) {
  return combat ? [0, 5, 5, 7, 5, 5, 5, 7][j] : [0, 0, 0, 1, 2, 3, 4][j]
}
export function assign(s: Tribe, combat: boolean, j: number, delta: number) {
  const group = combat ? s.army : s.crew
  if (!Number.isInteger(delta) || group[j] === undefined || !unlocked(s, combat, j)) return
  const room = Math.floor(Math.max(0, free(s)) / (combat ? slots[j] : 1))
  group[j] += Math.max(-group[j], Math.min(delta, room))
  s.intakeCarry = Math.min(s.intakeCarry, Math.max(0, free(s) - s.reserveFree))
  if (!combat && group[j]) excavate(s, j + 1)
  s.hp = Math.min(maxHP(s), s.hp)
}
// Keep manual releases free. Automatic intake may place only the latest arrivals.
export const priorities = [2, 0, 1, 3, 4, 5, 6]
export function unlocked(s: Tribe, combat: boolean, k: number) {
  if (combat && k >= 4 && !s.kin[w.kin.findIndex((x) => x.role === k)]) return false
  const building = required(k, combat)
  return (!building || !!s.rooms[building]) && (!combat || drill[k] <= s.front)
}
export function jobOrder(s: Tribe) {
  return [s.firstJob, ...priorities.filter((k) => k !== s.firstJob)]
}
export function applyStaffing(s: Tribe, limit = free(s)) {
  let left = Math.min(limit + s.intakeCarry, Math.max(0, free(s) - s.reserveFree))
  s.intakeCarry = 0
  for (const k of jobOrder(s)) {
    if (!left) break
    if (!unlocked(s, false, k)) continue
    const add = Math.min(left, Math.max(0, s.staffing[k] - s.crew[k]))
    if (add) assign(s, false, k, add)
    left -= add
  }
  const file = files[s.destination - drillIndex]
  if (left && file && file.pattern.every((k) => unlocked(s, true, k))) {
    const result = distribute(s.army, left, file.pattern, s.drills.cursor % file.pattern.length)
    s.intakeCarry = result.left
    s.drills.cursor = result.cursor
    return
  }
  if (left && s.destination >= 0 && unlocked(s, true, s.destination)) {
    const size = slots[s.destination]
    assign(s, true, s.destination, Math.floor(left / size))
    s.intakeCarry = left % size
  }
}
export function price(s: Tribe, j: number) {
  if (j) return costs[j]
  const k = s.rooms[0] + 1
  return [4 * k * k, 6 * k * k, 10 * k * k + 100 * Math.max(0, k - 6) ** 2, Math.max(0, k - 2) * 3, 0]
}
export function build(s: Tribe, j: number) {
  if (!costs[j] || s.rooms[j] >= (j ? 1 : bunks.length - 1)) return
  const [c, w, g, m, f] = price(s, j)
  if (s.stock[0] < c || s.stock[1] < w || s.gold < g || s.stock[3] < m || s.front < f) return
  s.stock[0] -= c
  s.stock[1] -= w
  s.gold -= g
  s.stock[3] -= m
  s.rooms[j]++
  if (j > 0) excavate(s, j + 3)
}
export function display(s: Tribe, n: number) {
  if (!treasures[n] || !(n >= 20 ? s.crafted[n - 20] : has(s, n))) return
  const k = treasures[n].slot
  s.shrine[k] = s.shrine[k] === n ? -1 : n
  s.hp = Math.min(s.hp, maxHP(s))
}
function reset(s: Tribe) {
  s.effects = fx.clean()
  s.enemy = targetHP(s.zone, s.contract >= 0)
  s.turn = 0
  s.order = -1
}
// Orders cover only the undefeated campaign boss and the floor directly below it.
export const nextBoss = (s: Tribe) => routes.findIndex((r, i) => i >= s.front && r.boss)
export const rallyTarget = (s: Tribe, n = nextBoss(s)) => Math.min(600, (suggested[n] ?? 0) + s.rally.margin)
export function rallyReady(s: Tribe) {
  return strength(s) >= rallyTarget(s) && s.hp >= Math.ceil(maxHP(s) * 0.8) && !s.hungry
}
export function setRally(s: Tribe, mode: number) {
  if (!s.rooms[7] || ![0, 1, 2].includes(mode)) return
  s.rally.mode = mode
  s.rally.failures = 0
  s.rally.paused = false
}
function commandAt(s: Tribe, n: number) {
  return (
    !!s.rooms[7] && s.rally.mode !== 0 && s.contract < 0 && s.farm < 0 && s.front === n && routes[n]?.boss
  )
}
export function travel(s: Tribe, n: number) {
  if (!routes[n] || n > s.front) return
  leaveContract(s)
  s.farm = -1
  if (s.zone !== n) {
    s.zone = n
    reset(s)
    s.streak = 0
  }
  s.patrol = true
}
export function farm(s: Tribe, n: number) {
  if (!routes[n] || n > s.front || s.contract >= 0) return
  travel(s, n)
  s.farm = n
}
// The saved choice belongs to one enemy wind-up, never the next enemy.
export const impact = (s: Tribe) => s.ticks + 3 - (s.turn % 3)
export function respond(s: Tribe, choice: number, deadline: number) {
  if (!s.patrol || s.rest || deadline !== impact(s) || ![0, 1].includes(choice)) return
  s.order = s.order === choice ? -1 : choice
}
export function nextOrder(s: Tribe) {
  if (!s.patrol || s.rest || !heavy(s)) return -1
  if (s.order >= 0) return s.order
  if (s.policy === 2 && s.hp < maxHP(s) * 0.45) return 2
  return s.policy === 3 ? 1 : 0
}
export const recipes = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [2, 1, 0, 0],
  [0, 0, 2, 0],
  [0, 1, 1, 0],
  [0, 0, 0, 1],
]
// Keep construction and meals viable even with a full shift of artisans.
export function protectedStock(s: Tribe, k: number) {
  const p = s.pin
  if (!s.river.protect || !p) return 0
  if (p.kind === 'quay' && s.river.level === p.index) {
    const b = building[p.index]
    return b ? (k === 1 ? b.oak : k === 3 ? b.steel : 0) : 0
  }
  if (p.kind === 'upgrade' && s.upgrades[p.index] === p.level) {
    const b = plan(s, p.index)
    return k === 0 ? b.ore : k === 1 ? b.oak : 0
  }
  if (p.kind === 'build' && s.rooms[p.index] === p.level && [0, 1, 3].includes(k)) return price(s, p.index)[k]
  return 0
}
export function reserve(s: Tribe, k: number) {
  if (k === 2) return 2 * feast(s) + 4
  const minimum = Math.max(protectedStock(s, k), k === 3 ? 8 : 30)
  if (s.rooms[0] >= bunks.length - 1) return minimum
  return Math.max(minimum, price(s, 0)[k])
}
export function output(s: Tribe, j: number) {
  const capacity = s.crew[j] ? s.crew[j] + s.upgrades[j + 1] + (j === 3 ? s.studies[6] : 0) : 0
  if (j < 3) return capacity * (1 + s.studies[0]) * (j === 2 ? 2 : 1)
  return Math.min(
    s.limits[j] < 0 ? capacity : Math.min(capacity, Math.max(0, s.limits[j] - s.stock[j])),
    ...recipes[j].map((qty, k) =>
      qty ? Math.max(0, Math.floor((s.stock[k] - reserve(s, k)) / qty)) : Infinity,
    ),
  )
}
function produce(s: Tribe, made?: number[]) {
  // The founder forages enough to recover from an empty pantry.
  if (s.ticks % 5 === 0) {
    s.stock[2]++
    if (made) made[2]++
  }
  for (let j = 0; j < 7; j++) {
    const count = output(s, j) + (j < 3 && s.ticks % 10 === 0 ? heroes.hearth(s, j) + civic.bonus(s, j) : 0)
    if (!count) continue
    if (j >= 3) recipes[j].forEach((n, k) => (s.stock[k] -= n * count))
    s.stock[j] += count
    if (made) made[j] += count
  }
  if (s.ticks % 10 === 0) {
    const need = feast(s)
    s.hungry = s.stock[2] < need
    s.stock[2] = Math.max(0, s.stock[2] - need)
  }
  if (s.stock[2] >= feast(s)) s.hungry = false
  if (s.ticks % treatmentInterval(s) === 0) {
    let bedsLeft = treatment(s)
    for (let k = 0; k < s.wounds.length && bedsLeft; k++) {
      const healed = Math.min(bedsLeft, s.wounds[k])
      s.wounds[k] -= healed
      s.army[k] += healed
      bedsLeft -= healed
    }
  }
}
export const treatmentInterval = (s: Tribe) => (s.rooms[6] ? 3 : 8)
export const treatment = (s: Tribe) =>
  Number(s.river.choices[2] === 1) +
  Number(s.heroes.gifts[1]) +
  Math.ceil(s.pop / 18) +
  s.upgrades[9] +
  (s.rooms[6] ? 2 * s.studies[8] : 0)
export function wardTime(s: Tribe) {
  const cycle = treatmentInterval(s)
  return wounded(s) ? Math.ceil(wounded(s) / treatment(s)) * cycle - (s.ticks % cycle) : 0
}
export const regroup = (s: Tribe) => (s.rest ? Math.max(s.rest, s.drills.wait ? wardTime(s) : 0) : 0)
function heal(s: Tribe, n: number) {
  s.hp = Math.min(maxHP(s), s.hp + n)
}
// The last win pays the full bounty. Once the floor is cleared, it pays
// patrol wages even if the player leaves and comes back.
export function patrolPay(s: Tribe, n = s.zone) {
  const reward = routes[n].reward
  const left = goals[n] - s.wins[n]
  const base =
    left <= 0
      ? Math.min(reward, Math.min(5 + 2 * n, 24) + (routes[n].boss ? 10 : 0))
      : left === 1 || n < 11
        ? reward
        : Math.round(reward * 0.55)
  const crown = s.studies[5] ? Math.floor(base / 4) : 0
  const bonus = heroes.watch(s, 'gold per win') + boon(s, 'gold per win')
  const total = Math.floor((base + crown + bonus) * (s.charter === 0 ? 1.3 : 1))
  return { base, crown, bonus, total, left }
}
function victory(s: Tribe) {
  if (s.drills.loss?.zone === s.zone) s.drills.loss = null
  if (s.contract >= 0) {
    const k = s.contract
    s.seals[k] = 1
    w.scavenge(s, s.zone)
    leaveContract(s)
    s.last = contracts[k].name + ' · ' + contracts[k].prize
    return
  }
  const n = s.zone,
    r = routes[n],
    paid = patrolPay(s, n).total,
    first = ++s.wins[n] === goals[n]
  s.gold += paid
  const foundRare = w.scavenge(s, n)
  s.xp += Math.max(1, r.reward + boon(s, 'base XP'))
  const rescued = Math.ceil((n + 1) / 8) * (1 + s.studies[2]) * (r.boss ? 2 : 1)
  s.waiting = Math.min(600 - s.pop, s.waiting + rescued + (r.boss ? civic.arrivals(s) : 0))
  if (!n && s.pop === 1) {
    s.pop++
    s.waiting--
  }
  if (s.welcome && s.stock[2] >= feast(s) + recruitable(s) * 2) recruit(s)
  if (first && r.boss) {
    s.rally.failures = 0
    s.rally.paused = false
  }
  if (first) s.front = Math.max(s.front, n + 1)
  s.streak = 0
  const stew = s.stock[4] > 0
  if (stew) s.stock[4]--
  heal(
    s,
    10 +
      Math.ceil(strength(s) * (n >= 14 ? 0.55 : n >= 8 ? 0.75 : 1)) +
      (active(s) === 0 ? 5 : 0) +
      3 * Number(s.heroes.gifts[2]) +
      heroes.watch(s, 'HP per win') +
      boon(s, 'HP per win') +
      (s.captain >= 2 ? Math.ceil(maxHP(s) * 0.05) : 0) +
      (stew ? 12 + 12 * s.studies[7] : 0),
  )
  s.last = first
    ? r.name + ' cleared · +' + paid + ' gold · ' + treasures[n].name
    : n === 0 && s.wins[0] === 1
      ? 'Pip joined! Give your first recruit a job.'
      : r.enemy + ' · +' + paid + ' gold'
  if (foundRare && !first && s.wins.reduce((a, b) => a + b, 0) > 1)
    s.last = 'Rare find · ' + w.rare[w.region(n)]
  if (s.shrine[0] === 20 && heavy(s)) {
    s.salvage += 3
    s.last += ' · Claw +3 salvage'
  }
  if (s.shrine[2] === 12 && wounded(s)) {
    const k = s.wounds.findIndex(Boolean)
    s.wounds[k]--
    s.army[k]++
    s.last += ' · Bell returned a fighter'
  }
  if (commandAt(s, n + 1) && s.rally.mode === 2 && !s.rally.paused && rallyReady(s)) {
    s.zone = n + 1
    s.last = 'Fen marches on ' + routes[s.zone].enemy
  } else if (first && s.farm < 0 && s.auto && routes[n + 1] && !routes[n + 1].boss) s.zone++
  reset(s)
}

export function clearRaid(s: Tribe, stage: number) {
  const n = [7, 13, 19][stage]
  if (s.front !== n || has(s, n)) return
  travel(s, n)
  victory(s)
}
export const healing = (s: Tribe) =>
  Math.min(maxHP(s) - s.hp, Math.ceil(maxHP(s) * (0.3 + 0.2 * s.studies[4])))
export function forecast(s: Tribe, order = nextOrder(s)) {
  const manual = heavy(s) && s.order >= 0 && s.order === order
  const damage =
    fx.poison(s.effects.foe, targetHP(s.zone, s.contract >= 0)) +
    Math.floor(
      fx.attack(s.effects.band) *
        fx.exposed(s.effects.foe) *
        (power(s) *
          (activeCalling(s) === 0 && heavy(s) ? 1.12 : 1) *
          (s.captain >= 3 && heavy(s) ? 1.1 : 1) *
          (order === 1 ? (manual ? 3 : 2) : 1) *
          (active(s) === 3 && heavy(s) ? 2 : 1) +
          (heavy(s) ? boon(s, 'skill damage') : 0)) *
        (s.contract === 1 && !synergy(s) ? 0.5 : 1),
    )
  const caught = s.turn === 2 && s.shrine[1] === 21
  const tonic = !caught && heavy(s) && s.stock[5] > 0 && !(manual && order === 0)
  let multiplier = (s.charter === 1 ? 0.85 : 1) * (1 - 0.05 * equipped(s, 1))
  if (heavy(s)) {
    if (activeCalling(s) === 1) multiplier *= 0.8
    if (s.zone >= 5 && s.zone < 8 && active(s) === 1) multiplier *= 0.75
    if (s.zone >= 8 && s.zone < 14 && !synergy(s)) multiplier *= 1.4
    if (s.zone >= 14 && !tonic && order !== 0) multiplier *= s.contract === 2 ? 3 : 1.5
    if (s.contract === 0 && order !== 0) multiplier *= 2
  }
  const taken =
    damage >= s.enemy || caught
      ? 0
      : fx.poison(s.effects.band, maxHP(s)) +
        Math.ceil(
          fx.attack(s.effects.foe) *
            fx.exposed(s.effects.band) *
            incoming(s) *
            multiplier *
            (order === 0 ? (manual ? 0 : 0.2) : 1) *
            (tonic ? (s.studies[12] ? 0.35 : 0.5) : 1),
        )
  return { damage, taken, tonic, caught }
}
function tick(s: Tribe, made?: number[]) {
  // Complete the holiday's last shift and fight before the bells fall silent.
  advance(s, made)
  if (s.civic.remaining) s.civic.remaining--
}
function advance(s: Tribe, made?: number[]) {
  s.ticks++
  arrive(s)
  produce(s, made)
  tribute(s)
  if (s.river.order && !s.river.trip) repeat(s, feast(s), protectedStock)
  const host = heroes.people[s.heroes.posts[1]]
  heroes.shift(s, !!host && !!s.crew[host.job])
  s.damage = s.taken = 0
  if (s.world.fight) {
    s.last = 'Patrol paused · expedition in progress'
    return
  }
  if (s.rest || !s.patrol) {
    if (s.rest) s.rest = Math.max(s.rest - 1, s.drills.wait && wounded(s) ? 1 : 0)
    heal(s, Math.ceil(maxHP(s) / 4))
    s.last = s.rest
      ? 'Regrouping · ' + regroup(s) * 2 + 's'
      : s.patrol
        ? 'Ready to march'
        : 'Resting in the Den'
    return
  }
  const order = nextOrder(s)
  s.lastOrder = order
  const manual = heavy(s) && s.order >= 0
  const restored = order === 2 ? healing(s) : 0
  heal(s, restored)
  if (heavy(s)) heal(s, s.army[3] * 3)
  const hit = forecast(s, order)
  if (heavy(s)) s.order = -1
  s.damage = hit.damage
  s.enemy -= s.damage
  if (s.enemy <= 0) {
    victory(s)
    return
  }
  if (hit.tonic) s.stock[5]--
  fx.exchange(s, heavy(s) && order !== 0 && !hit.tonic && hit.taken > 0)
  s.taken = hit.taken
  s.hp = Math.max(0, s.hp - s.taken)
  s.turn++
  s.last =
    (manual
      ? order === 0
        ? 'Braced'
        : 'Counter'
      : restored
        ? '+' + restored + ' HP'
        : (orders[order] ?? 'Auto')) +
    ' · ' +
    s.damage +
    ' dealt · −' +
    s.taken +
    ' HP'
  if (hit.caught) s.last = 'Carapace caught the blow · ' + s.damage + ' dealt'
  if (s.hp) return
  s.drills.loss = {
    zone: s.zone,
    turn: s.turn,
    hit: s.taken,
    heavy: s.turn % 3 === 0,
    order,
    left: s.enemy,
    hungry: s.hungry,
    guard: guard(s),
    medics: s.army[3],
    formation: active(s),
  }
  s.losses++
  if (s.contract >= 0) {
    leaveContract(s)
    s.rest = 4
    s.last = 'Contract failed · Regrouping for 8s'
    return
  }
  s.streak++
  s.order = -1
  s.rest = 4
  for (let j = 0; j < s.army.length; j++) {
    const hurt = Math.floor(s.army[j] / 5)
    s.wounds[j] += hurt
    s.army[j] -= hurt
  }
  if (!wounded(s) && field(s) > 1) {
    const k = s.army.findIndex(Boolean)
    s.army[k]--
    s.wounds[k]++
  }
  s.last = 'Driven back · Regrouping for 8s'
  if (commandAt(s, s.zone)) {
    const r = s.rally
    r.failures++
    r.paused = r.mode === 2 && r.failures > r.retries
    s.zone--
    s.streak = 0
    s.last = r.paused
      ? 'Retry limit reached · Holding the previous floor'
      : 'Fen called a retreat · Reinforcing'
  } else if (s.streak >= 3 && s.zone) {
    s.farm = -1
    s.zone--
    s.streak = 0
    s.auto = false
    s.last = 'Fell back · Recruit or train more fighters'
  }
  reset(s)
}
// Preview complete ticks, including production, wounds and standing tactics.
export function lookout(s: Tribe) {
  const copy = structuredClone(s)
  return Array.from({ length: 3 }, () => {
    const zone = copy.zone,
      heavyHit = heavy(copy),
      resting = !!copy.rest
    tick(copy)
    return {
      zone,
      heavy: heavyHit && !resting && (copy.turn > 0 || !copy.hp),
      hp: copy.hp,
      resting,
      order: resting ? -1 : copy.lastOrder,
      dealt: copy.damage,
      taken: copy.taken,
      down: !resting && !copy.hp,
      won: !resting && copy.turn === 0 && copy.hp > 0,
    }
  })
}
// Forecast one supper cycle using the real patrol, recipes and intake.
export function ledger(s: Tribe) {
  const copy = structuredClone(s),
    made = zeros(supplies.length)
  let hearth = zeros(3)
  for (let i = 0; i < 10; i++) {
    if ((copy.ticks + 1) % 10 === 0) hearth = hearth.map((_, j) => heroes.hearth(copy, j))
    tick(copy, made)
  }
  return made.map((n, k) => ({
    made: n,
    hearth: hearth[k] ?? 0,
    used: s.stock[k] + n - copy.stock[k],
    net: copy.stock[k] - s.stock[k],
  }))
}
export function settle(s: Tribe, now: number) {
  const count = Math.floor(Math.min(offlineLimit, Math.max(0, now - s.time)) / beat)
  for (let n = 0; n < count; n++) tick(s)
  if (now < s.time) s.time = now
  else if (count) s.time = now - ((now - s.time) % beat)
  return count
}
export function stockLabel(s: Tribe, j: number) {
  return supplies[j] + ' · ' + s.stock[j] + ' stored · +' + output(s, j) + ' every 2s'
}

// Stable locations. The bunkhouse keeps its independent nine capacity steps.
export const sites = [
  'Hearth',
  'Mine',
  'Timber yard',
  'Fishing pool',
  'Forge',
  'Kitchen',
  'Still',
  'Scriptorium',
  'Drill yard',
  'Infirmary',
  'Command tent',
]
export const stageNames = [
  ['Stolen tarp', 'Cookfire', 'Patchwork camp', 'Common hall', 'Great hearth'],
  ['Test pit', 'Ore cart', 'Rope hoist', 'Deep shafts', 'Copper exchange'],
  ['Stump', 'Log pile', 'Sawbench', 'Timber mill', 'Shipwrights’ yard'],
  ['Puddle', 'Fish baskets', 'Net line', 'Stilt pier', 'Underground docks'],
  ['Coals', 'Anvil', 'Kiln', 'Smeltery', 'Ironworks'],
  ['Soup stone', 'Larder', 'Bread oven', 'Bakehouse', 'Feasting hall'],
  ['Old bottle', 'Tasting bench', 'Copper still', 'Vapour lab', 'Distillery'],
  ['Ink stain', 'Book heap', 'Rotating shelf', 'Bindery', 'Grand archive'],
  ['Chalk circle', 'Sparring pit', 'Barracks', 'Training hall', 'War college'],
  ['Clean rag', 'Straw cot', 'Ward', 'Surgery', 'House of healing'],
  ['Flagpole', 'Map table', 'Watch post', 'Strategy tent', 'Council chamber'],
]
function excavate(s: Tribe, i: number) {
  if (i > 0 && !s.depths.includes(i)) s.depths.push(i)
}
export function restore(tribe: Tribe) {
  const s = {
    ...found(tribe.time),
    ...tribe,
    world: { ...emptyWorld(), ...tribe.world },
    guide: tribe.guide ?? notebook(false),
    river: { ...harbour(), ...tribe.river },
    heroes: { ...heroes.roll(), ...tribe.heroes },
  }
  s.studies = discoveries.map((_, k) => tribe.studies?.[k] ?? 0)
  // Keep access to every folk already encountered on older campaigns.
  if (!tribe.policy) s.policy = 2
  if (!tribe.kin) s.order = -1
  if (!tribe.kin)
    s.kin = w.kin.map((p) => Number(s.front >= p.gate || !!s.army[p.role] || !!s.wounds[p.role]))
  if (tribe.intakeCarry === undefined) {
    s.army = tribe.army.slice()
    s.wounds = tribe.wounds.slice()
    fitRoster(s)
    s.hp = Math.min(s.hp, maxHP(s))
  }
  // Preserve damage already earned on saves made before the deeper floors grew.
  if (tribe.seals === undefined && s.zone > 5) {
    const oldHP = (16 + suggested[s.zone] * 12 + s.zone * 4) * (routes[s.zone].boss ? 3.5 : 1)
    s.enemy = Math.ceil(targetHP(s.zone) * Math.min(1, s.enemy / oldHP))
  }
  for (let j = 0; j < 7; j++)
    if (s.crew[j] || (s.stock[j] && j < 2) || (j >= 3 && s.rooms[j - 2])) excavate(s, j + 1)
  for (let i = 8; i < sites.length; i++) if (available(s, i)) excavate(s, i)
  return s
}
export function available(s: Tribe, i: number) {
  return i >= 0 && i < sites.length && (i < 4 || !!s.rooms[i - 3])
}
export function plan(s: Tribe, i: number) {
  const level = s.upgrades[i]
  const scale = [1, 4, 12, 32][level] ?? 0
  const ore = 6 * scale,
    oak = 8 * scale,
    gold = 15 * scale,
    gate = [1, 4, 9, 15][level] ?? 0
  const ready =
    available(s, i) && !!scale && s.front >= gate && s.gold >= gold && s.stock[0] >= ore && s.stock[1] >= oak
  return { ore, oak, gold, gate, ready }
}
export function improve(s: Tribe, i: number) {
  if (!Number.isInteger(i)) return
  const p = plan(s, i)
  if (!p.ready) return
  s.gold -= p.gold
  s.stock[0] -= p.ore
  s.stock[1] -= p.oak
  s.upgrades[i]++
  excavate(s, i)
}
