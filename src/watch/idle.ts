import { milestones, routes } from './campaign'
export { regions, routes, milestones } from './campaign'
import type { Wear } from './rig'
import { atHome, type Shift } from './shift'
export const classes = [
  {
    name: 'Warden',
    skill: 'Shield echo',
    alt: 'Iron bell',
    paths: ['Bulwark', 'Vanguard'],
    perks: ['Block 3 · retaliate 3', '+5 damage per hit'],
    hue: '#78cff5',
  },
  {
    name: 'Ranger',
    skill: 'Quickstep',
    alt: 'Briar rush',
    paths: ['Pathfinder', 'Falconer'],
    perks: ['Dodge every third · +1 light', 'Hawk +4 per hit · +4 gold'],
    hue: '#82e6b4',
  },
  {
    name: 'Mystic',
    skill: 'Starfall',
    alt: 'Moon pulse',
    paths: ['Oracle', 'Invoker'],
    perks: ['Heal 5 on cast · +2 rescue HP', '+12 skill damage'],
    hue: '#d8a8ff',
  },
]
export const resources = ['Guard', 'Focus', 'Mana']
export const evolutions = ['Tin goblin', 'Ironhide', 'Mosskin', 'Emberblood', 'Moonmarked']
export const traits = [
  'Natural green',
  '+2 armour',
  'Heal 2 per cast',
  '+3 attack',
  '+2 starting Mana, Guard or Focus',
]
// Save field "form" holds the original bloodline palette. Body is independent.
export const forms = [
  {
    name: 'Goblin',
    gold: 1,
    floor: 0,
    passive: 'Scrounger',
    perk: '+1 gold per victory',
    active: 'Pocket sand',
    boost: 8,
    cost: 3,
    effect: 3,
    detail: 'Evade this hit',
  },
  {
    name: 'Hobgoblin',
    armour: 1,
    floor: 5,
    passive: 'Drilled',
    perk: '+1 armour',
    active: 'Gate stance',
    boost: 12,
    cost: 3,
    effect: 2,
    detail: 'Block 12',
  },
  {
    name: 'Bugbear',
    hp: 16,
    heal: 6,
    floor: 8,
    passive: 'Thick hide',
    perk: '+16 max HP',
    active: 'Bear hug',
    boost: 24,
    cost: 4,
    effect: 1,
    detail: 'Recover 6 HP',
  },
  {
    name: 'Goblin Lord',
    victory: 3,
    throws: 1,
    floor: 14,
    passive: 'Rally',
    perk: 'Heal 3 per victory',
    active: 'Goblin toss',
    boost: 26,
    cost: 4,
    effect: 0,
    detail: 'Launch one goblin',
  },
  {
    name: 'Goblin King',
    gold: 3,
    throws: 2,
    floor: 20,
    passive: 'Royal levy',
    perk: '+3 gold per victory',
    active: 'Goblin volley',
    boost: 42,
    cost: 5,
    effect: 5,
    detail: 'Order two goblins to charge',
  },
  {
    name: 'Goblin Stack',
    floor: 2,
    passive: 'Lookout',
    perk: '+1 power',
    power: 1,
    active: 'High drop',
    boost: 12,
    cost: 3,
    effect: 1,
    detail: 'Strike from above',
  },
  {
    name: 'Goblin Swarm',
    floor: 8,
    passive: 'Foragers',
    perk: '+2 gold per victory',
    gold: 2,
    active: 'Scramble',
    boost: 17,
    cost: 4,
    effect: 3,
    detail: 'Evade this hit',
  },
  {
    name: 'Goblintide',
    floor: 17,
    passive: 'Chorus',
    perk: '+2 power',
    power: 2,
    active: 'Rolling tide',
    boost: 33,
    cost: 5,
    effect: 5,
    detail: 'Rush in two waves',
  },
  {
    name: 'Big Hob',
    floor: 11,
    passive: 'Well fed',
    perk: '+24 max HP',
    hp: 24,
    active: 'Belly brace',
    boost: 15,
    cost: 4,
    effect: 2,
    detail: 'Block 18',
  },
  {
    name: 'Fomirelin',
    floor: 17,
    passive: 'Mighty grip',
    perk: '+3 power',
    power: 3,
    active: 'Pillar breaker',
    boost: 38,
    cost: 5,
    effect: 1,
    detail: 'Crush with both arms',
  },
  {
    name: 'Thornback',
    floor: 17,
    passive: 'Briar pelt',
    perk: '+2 armour',
    armour: 2,
    heal: 9,
    active: 'Rue balm',
    boost: 19,
    cost: 4,
    effect: 4,
    detail: 'Recover 9 HP',
  },
].map((f) => ({ power: 0, hp: 0, armour: 0, heal: 0, gold: 0, victory: 0, throws: 0, ...f }))
export const branches = [
  { name: 'Kin', ids: [5, 6, 7] },
  { name: 'Hobs', ids: [1, 8, 9] },
  { name: 'Wild', ids: [2, 10] },
  { name: 'Crown', ids: [3, 4] },
]
export function heritage(n: number) {
  const ids = branches.find((b) => b.ids.includes(n))?.ids ?? []
  return [0, ...ids.slice(0, ids.indexOf(n) + 1)]
}
export function toggleKin(i: Idle, n: number) {
  if (!i.body || !heritage(i.body).includes(n)) return
  const list = i.kinLoad[i.body],
    idx = list.indexOf(n)
  if (idx < 0) list.push(n)
  else if (list.length > 1) list.splice(idx, 1)
  i.rotation = i.charge = 0
}
export const formSkill = 6
// Slot 3 follows the equipped form. Slots 0–2 resolve against the current class.
export function castQueue(i: Idle, a = i.active) {
  if (i.body) return i.kinLoad[i.body].map((id) => id + formSkill)
  return i.castOrder.flatMap((slot) => (slot === 3 ? [formSkill] : i.load[a].slice(slot, slot + 1)))
}
export function toggleFormSkill(i: Idle) {
  const slot = 3
  const k = i.castOrder.indexOf(slot)
  if (k < 0) i.castOrder.push(slot)
  else i.castOrder.splice(k, 1)
  i.rotation = i.charge = 0
}
export function moveCast(i: Idle, a: number, position: number) {
  if (i.body) {
    const list = i.kinLoad[i.body]
    if (position > 0 && position < list.length) {
      list.splice(position - 1, 0, ...list.splice(position, 1))
      i.rotation = i.charge = 0
    }
    return
  }
  const slots = i.castOrder.filter((slot) => slot === 3 || slot < i.load[a].length)
  if (position < 1 || position >= slots.length) return
  const prev = i.castOrder.indexOf(slots[position - 1]),
    next = i.castOrder.indexOf(slots[position])
  i.castOrder[prev] = slots[position]
  i.castOrder[next] = slots[position - 1]
  i.rotation = i.charge = 0
}
export const resourceTips = ['Brace for extra Guard', 'Extra Focus every 6 hits', 'Extra Mana on a surge']
export const passives = ['Hard shell', 'Fleet foot', 'Second wind', 'Keen edge', 'Lucky find', 'Deep well']
export const passiveLevel = (a: number, k: number) => (k === a ? 1 : k + 1)
export const gifts = [
  '+2 armour',
  'Extra hit every 5 turns',
  'Heal 5 after victory',
  '+3 attack',
  '+3 gold each win',
  '+12 HP',
]
export const abilities = [
  ['Shield echo', 'Iron bell', 'Hold fast', 'Ram', 'Reprisal', 'Break line'],
  ['Quickstep', 'Briar rush', 'Snare', 'Twin shot', 'Trail mist', 'Sky talon'],
  ['Starfall', 'Moon pulse', 'Ward', 'Comet', 'Renew', 'Nova'],
]
export const effects = ['Strike', 'Heavy hit', 'Block 8', 'Stagger', 'Recover 8', 'Double strike']

export const jobs = [
  'Mining',
  'Woodcutting',
  'Fishing',
  'Smithing',
  'Cooking',
  'Alchemy',
  'Runecrafting',
].map((name, j) => ({
  name,
  room: ['mine', 'timber', 'pier', 'forge', 'kitchen', 'laboratory', 'runes'][j],
  tool: ['Pick', 'Axe', 'Rod', 'Hammer', 'Pan', 'Flask', 'Chisel'][j],
  cost: [[], [], [], [2, 1], [0, 1, 2], [0, 2, 1], [1, 0, 0, 1]][j],
}))
export const goods = [
  ['Copper', 'Oak', 'Perch', 'Bronze', 'Stew', 'Tonic', 'Sigil'],
  ['Iron', 'Yew', 'Pike', 'Steel', 'Feast', 'Antidote', 'Glyph'],
  ['Silver', 'Ash', 'Koi', 'Moonsteel', 'Banquet', 'Elixir', 'Star rune'],
  ['Crystal', 'Heartwood', 'Ray', 'Star alloy', 'Ambrosia', 'Panacea', 'Elder rune'],
]
export const shortSites = ['Quay', 'Works', 'Chapel', 'Gardens']
export const sites = ['Kettle quay', 'Copperworks', 'Sunken Chapel', 'Glasshouse']
export const gates = [0, milestones[1], milestones[3], milestones[5]]
export const period = 2000,
  limit = 8 * 3600000
export const rank = (xp: number) => 1 + Math.floor((Math.sqrt(1 + xp / 5) - 1) / 2)
export const floor = (lv: number) => 20 * lv * (lv - 1)
function zeros(n: number) {
  return Array<number>(n).fill(0)
}
export type Order = { job: number; tier: number; left: number }
export function makeIdle(now = Date.now()) {
  return {
    version: 3,
    time: now,
    job: 0,
    active: 0,
    xp: zeros(3),
    paths: [-1, -1, -1],
    wear: [0, 0, 0] as Wear,
    extras: [0, 0, 0] as Wear,
    kits: Array<{ wear: Wear; extras: Wear } | null>(3).fill(null),
    trade: zeros(7),
    rooms: zeros(7),
    bag: zeros(28),
    gold: 0,
    wins: 0,
    zone: 0,
    hp: 22,
    hits: 0,
    bonus: 0,
    crafted: [false, false],
    last: 'First experiment · find paid work in Kesh.',
    damage: 0,
    progress: zeros(routes.length),
    front: 0,
    life: 36,
    turn: 0,
    rest: 0,
    losses: 0,
    defeatStreak: 0,
    healed: 0,
    charge: 0,
    rotation: 0,
    cast: -1,
    incoming: 0,
    guard: false,
    ward: 0,
    meal: 0,
    spec: zeros(6),
    load: [[0], [0], [0]],
    passive: [[0], [1], [2]],
    form: 0,
    resonance: '',
    bodyXP: zeros(forms.length),
    body: 0,
    kinXP: -1,
    kinLoad: forms.map((_, id) => [id]),
    kinKit: null as { wear: Wear; extras: Wear } | null,
    castOrder: [0, 1, 2],
    hybrid: -1,
    tier: 0,
    queue: [] as Order[],
    tools: zeros(7),
    owned: zeros(7),
    parts: zeros(9),
    plus: zeros(3),
    runes: zeros(3),
    claims: zeros(6),
    auto: false,
  }
}
export type Idle = ReturnType<typeof makeIdle>
export function restore(raw: Idle) {
  const i = { ...makeIdle(), ...raw }
  if (raw.version === 2) {
    // The former second patrol corresponds to the Drowned Stacks. Grant the
    // intervening floors only to saves that had already cleared that patrol.
    const moved = (n: number) => (n < 2 ? n : n + 2)
    i.version = 3
    const reachedTraps = raw.front === 1 && raw.progress[1] >= routes[1].goal
    i.front = reachedTraps ? 2 : moved(raw.front)
    i.zone = raw.zone === 1 ? Math.min(i.front, 3) : moved(raw.zone)
    i.progress = routes.map((route, n) => {
      if (n === 1 || n === 2)
        return n < i.front ? route.goal : Math.max(0, raw.progress[1] - (n === 2 ? routes[1].goal : 0))
      if (n === 3 && raw.front < 2) return 0
      return raw.progress[n ? n - 2 : 0]
    })
    i.hp = Math.min(i.hp, cap(i))
    i.last = 'Watch resumed · ' + routes[i.zone].name
  } else if (raw.version !== 3) {
    i.version = 3
    i.bag = Array.from({ length: 28 }, (_, k) => raw.bag[k] || 0)
    i.trade = Array.from({ length: 7 }, (_, k) => raw.trade[k] || 0)
    i.load = ((raw as Idle & { skills?: number[] }).skills ?? [0, 0, 0]).map((k) => [k])
    i.front = i.wins >= 15 ? 2 : i.wins >= 5 ? 1 : 0
    for (let n = 0; n < i.front; n++) i.progress[n] = routes[n].goal
    i.hp = cap(i)
    i.life = maxLife(i)
    i.time = Date.now()
  }
  if (i.body && i.kinXP < 0) {
    i.kinXP = Math.max(...i.xp)
    i.cast = -1
    i.charge = i.rotation = 0
  }
  if (i.body) i.life = Math.min(i.life, maxLife(i))
  return i
}
// Class-local choices, shared inventory. First visit inherits the current kit.
export function switchKit(i: Idle, next: number) {
  if (!classes[next]) return
  if (i.body) chooseForm(i, 0)
  if (next === i.active) return
  i.kits[i.active] = { wear: [...i.wear], extras: [...i.extras] }
  const target = i.kits[next]
  if (target) {
    i.wear = [...target.wear]
    i.extras = [...target.extras]
  }
  i.active = next
  i.hybrid = -1
  i.cast = -1
  i.rotation = i.charge = 0
  i.life = Math.min(i.life, maxLife(i))
}
export const identity = (i: Idle) =>
  i.body ? forms[i.body].name : (classes[i.active].paths[i.paths[i.active]] ?? classes[i.active].name)
export const artOf = (i: Idle) =>
  i.body || (i.paths[i.active] < 0 ? 0 : 11 + 2 * i.active + i.paths[i.active])
export function implement(i: Idle) {
  const id = artOf(i)
  return id
    ? [
        '',
        'Gate spear',
        'Claw',
        'Sceptre',
        'Sceptre',
        'Handwrap',
        'Band',
        'Band',
        'Gauntlet',
        'Gauntlet',
        'Bud',
        'Hammer',
        'Lance',
        'Bow',
        'Jess',
        'Moonstone',
        'Prism',
      ][id]
    : ['Shield', 'Bow', 'Staff'][i.active]
}
export const combatXP = (i: Idle) => (i.body ? i.kinXP : i.xp[i.active])
export const styleOf = (i: Idle) => (i.body ? [0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 2][i.body] : i.active)
export const level = (i: Idle) => rank(combatXP(i))
export const path = (i: Idle, id: number, branch: number) =>
  !i.body && i.active === id && i.paths[id] === branch
export const specId = (i: Idle, a = i.active) => (i.body || i.paths[a] < 0 ? -1 : a * 2 + i.paths[a])
const has = (i: Idle, p: number) => !i.body && i.passive[i.active].includes(p)
export const mastery = (i: Idle) => i.xp.filter((x) => rank(x) >= 10).length
export const maxLife = (i: Idle) =>
  32 + forms[i.body].hp + Math.min(level(i), 25) * 4 + i.wear[1] * 8 + i.plus[1] * 5 + (has(i, 5) ? 12 : 0)
export const armour = (i: Idle) =>
  i.wear[1] +
  i.wear[2] +
  i.plus[1] +
  i.runes[1] +
  (i.body || has(i, 0) ? 2 : 0) +
  (i.form === 1 ? 2 : 0) +
  forms[i.body].armour +
  (activeResonance(i)?.armour ?? 0) +
  (path(i, 0, 0) ? 3 : 0)
export const branchLevel = (i: Idle) => (specId(i) < 0 ? 0 : rank(i.spec[specId(i)]))
export const cap = (i: Idle) => routes[i.zone].hp
export const hit = (i: Idle) =>
  4 +
  Number(i.extras[0] === 1) +
  Math.min(level(i), 30) +
  (i.body ? 2 + Math.min(10, Math.floor(level(i) / 2)) : i.active === 0 ? 2 : 0) +
  (path(i, 0, 1) ? 5 : path(i, 1, 1) ? 4 : 0) +
  i.wear[1] +
  i.wear[2] +
  mastery(i) +
  i.plus[2] * 2 +
  i.runes[2] * 2 +
  (has(i, 3) ? 3 : 0) +
  forms[i.body].power +
  (i.form === 3 ? 3 : 0) +
  Math.min(10, branchLevel(i))
export const unlockedZone = (i: Idle) => Math.min(routes.length - 1, i.front)
export const aInterval = (id: number) => [3, 2, 4][id]
export function available(i: Idle, a: number, k: number) {
  const lv = rank(i.xp[a])
  return k < 4 ? lv >= [1, 3, 4, 7][k] : i.paths[a] === k - 4
}
export function skill(i: Idle, k?: number) {
  if (k === undefined) {
    const sequence = castQueue(i)
    k = sequence[i.rotation % sequence.length]
  }
  if (k >= formSkill) {
    const f = forms[k - formSkill]
    return { id: k, name: f.active, interval: f.cost, boost: f.boost + i.runes[0] * 2 }
  }
  const a = i.active
  return {
    id: k,
    name: abilities[a][k],
    interval: [aInterval(a), 5, 3, 4, 3, 5][k],
    boost:
      [
        [8, 18, 5, 10, 8, 16],
        [8, 23, 6, 12, 9, 19],
        [20, 28, 10, 16, 12, 23],
      ][a][k] +
      (path(i, 2, 1) ? 12 : 0) +
      i.runes[0] * 2,
  }
}
export function changePath(i: Idle, a: number, n: number) {
  if (rank(i.xp[a]) < 5 || i.front < 2) return
  if (i.paths[a] === n) return
  i.paths[a] = n
  i.load[a] = i.load[a].filter((k) => available(i, a, k))
  if (!i.load[a].length) i.load[a] = [0]
  if (a === i.active) {
    i.rotation = i.charge = 0
    i.hybrid = -1
  }
}
export function chooseForm(i: Idle, n: number) {
  if (!forms[n] || i.front < forms[n].floor || i.body === n) return
  if (!i.body) {
    i.kits[i.active] = { wear: [...i.wear], extras: [...i.extras] }
    if (i.kinXP < 0) i.kinXP = Math.max(...i.xp)
    if (i.kinKit) {
      i.wear = [...i.kinKit.wear]
      i.extras = [...i.kinKit.extras]
    }
  } else if (!n) {
    i.kinKit = { wear: [...i.wear], extras: [...i.extras] }
    const kit = i.kits[i.active]
    if (kit) {
      i.wear = [...kit.wear]
      i.extras = [...kit.extras]
    }
  }
  i.body = n
  i.cast = -1
  i.life = Math.min(i.life, maxLife(i))
  i.rotation = i.charge = 0
}
export function threat(i: Idle) {
  const r = routes[i.zone],
    heavy = i.turn % 3 === 2
  const base = 2 + Math.floor(r.difficulty * 1.05) + (r.boss && r.region > 0 ? 2 : 0)
  return { heavy, power: base * (heavy ? 2 : 1), label: heavy ? r.element + ' surge' : 'Strike' }
}
function resetFight(i: Idle) {
  i.turn = 0
  i.hp = cap(i)
  i.guard = false
  i.charge = Math.max(i.charge, i.form === 4 ? 2 : 0)
}
export function travel(i: Idle, z: number) {
  if (!routes[z] || z > unlockedZone(i)) return
  if (i.zone !== z) {
    i.zone = z
    i.defeatStreak = 0
    resetFight(i)
  }
  i.job = 0
  i.queue = []
  i.last = 'Training · ' + routes[z].name
}
export const stock = (j: number, t: number) => 7 * t + j
export const yieldCount = (i: Idle, j: number) =>
  1 + Number(rank(i.trade[j]) >= 5) + Number(rank(i.trade[j]) >= 15) + i.tools[j]
export function canWork(i: Idle, j: number, t = i.tier) {
  return i.front >= gates[t] && jobs[j].cost.every((n, k) => i.bag[stock(k, t)] >= n)
}
// Reserve inputs on a virtual inventory. Each queued order counts cycles, not output.
export function plan(i: Idle, j: number, t: number, count: number) {
  const bag = [...i.bag],
    out: Order[] = []
  function need(job: number, amount: number) {
    const cycles = Math.ceil(amount / yieldCount(i, job))
    jobs[job].cost.forEach((n, k) => {
      const id = stock(k, t),
        missing = n * cycles - bag[id]
      if (missing > 0) need(k, missing)
      bag[id] -= n * cycles
    })
    bag[stock(job, t)] += cycles * yieldCount(i, job)
    out.push({ job, tier: t, left: cycles })
  }
  need(j, count)
  return out
}
export function startOrder(i: Idle, queue: Order[]) {
  const o = queue[0]
  if (!o || !canWork(i, o.job, o.tier)) return
  i.queue = queue
  i.job = o.job + 1
  i.tier = o.tier
  i.last = jobs[o.job].name + ' started'
}
export const roomNames = ['Copper Cut', 'Root Yard', 'Pool', 'Foundry', 'Kitchen', 'Still', 'Scriptorium']
export const capacity = (i: Idle, j: number) => 500 + 500 * i.tools[j] + 250 * i.rooms[j]
export const roomCost = (level: number) => [6, 24][level]
export function expand(i: Idle, j: number) {
  const cost = roomCost(i.rooms[j])
  // Keep ingredients already committed to a recipe intact.
  if (!cost || i.job > 0 || i.bag[0] < cost || i.bag[1] < cost) return false
  i.bag[0] -= cost
  i.bag[1] -= cost
  i.rooms[j]++
  return true
}
function work(i: Idle) {
  const j = i.job - 1,
    t = i.tier,
    id = stock(j, t)
  if (!canWork(i, j) || i.bag[id] + yieldCount(i, j) > capacity(i, j)) {
    i.last = canWork(i, j) ? 'Stock full · spend supplies' : 'Missing ingredients'
    i.job = -1
    i.queue = []
    return
  }
  jobs[j].cost.forEach((n, k) => (i.bag[stock(k, t)] -= n))
  const count = yieldCount(i, j)
  const xp = (10 + 2 * i.rooms[j]) * (t + 1)
  i.trade[j] += xp
  if (!i.rest) heal(i, 1)
  i.bag[id] += count
  i.last = '+' + count + ' ' + goods[t][j] + ' · +' + xp + ' XP'
  if (i.queue.length && --i.queue[0].left <= 0) {
    i.queue.shift()
    if (i.queue.length) {
      const next = i.queue[0]
      if (canWork(i, next.job, next.tier)) startOrder(i, i.queue)
      else {
        i.last = 'Inputs changed · restart order'
        i.queue = []
        i.job = -1
      }
      return
    }
    i.job = -1
    i.last += ' · Order ready'
  } else if (!canWork(i, j)) {
    i.job = -1
    i.last += ' · Out of supplies'
  }
}
// Count effective healing separately from incoming damage on the same turn.
function heal(i: Idle, amount: number) {
  const gain = Math.max(0, Math.min(amount, maxLife(i) - i.life))
  i.life += gain
  i.healed += gain
}

function defeat(i: Idle) {
  i.life = 0
  i.rest = 4
  i.charge = 0
  i.losses++
  i.defeatStreak++
  if (i.defeatStreak >= 3 && i.zone > 0) {
    i.zone--
    if (routes[i.zone].boss) i.zone--
    i.defeatStreak = 0
    i.last = 'Three defeats · Fell back to ' + routes[i.zone].name
  } else {
    if (!i.zone) i.defeatStreak = 0
    i.last = 'Down · Retrying ' + routes[i.zone].name
  }
  resetFight(i)
}

function tick(i: Idle) {
  i.damage = 0
  i.cast = -1
  i.incoming = 0
  i.healed = 0
  const recovering = i.rest > 0
  if (recovering) {
    i.rest--
    // Finish at the current maximum even if the player changed kits mid-recovery.
    heal(i, i.rest ? Math.ceil(maxLife(i) / 4) : maxLife(i))
  }
  if (i.job > 0) {
    work(i)
    return
  }
  if (recovering) {
    i.last = i.rest ? 'Recovering at ' + routes[i.zone].name : 'Ready'
    return
  }
  const a = i.active,
    r = routes[i.zone],
    move = threat(i),
    ability = skill(i)
  // Only charge carried into this beat can pay for a skill.
  const cast = i.charge >= ability.interval
  if (cast) {
    i.cast = ability.id
    i.rotation++
    i.charge = 0
  } else {
    i.hits++
    const boots = i.extras[1] === 1 && i.hits % 5 === 0
    const bonus = i.body
      ? i.hits % 5 === 0
      : (a === 0 && i.guard) || (a === 1 && i.hits % 6 === 0) || (a === 2 && move.heavy)
    i.charge = Math.min(ability.interval, i.charge + 1 + Number(boots) + Number(bonus))
  }
  const k = i.cast
  const body = k - formSkill
  // Skills scale with power, bypass plating and never repeat on-hit bonuses.
  const power = hit(i)
  if (cast) {
    i.damage =
      power * (k === 5 ? 2 : 1) +
      ability.boost +
      (i.extras[0] === 2 ? 4 : 0) +
      (activeResonance(i)?.volley ?? 0) * (forms[body]?.throws ?? 0)
  } else {
    const atk = Math.max(1, power - (r.element === 'Crush' ? 3 : 0))
    i.damage = atk + (i.wear[2] === 1 && i.hits % 3 === 0 ? 1 : 0) + (has(i, 1) && i.hits % 5 === 0 ? atk : 0)
  }
  i.hp -= i.damage
  if (cast)
    heal(
      i,
      (body >= 0 ? forms[body].heal + (body === 2 ? (activeResonance(i)?.hug ?? 0) : 0) : k === 4 ? 8 : 0) +
        (path(i, 2, 0) ? 5 : 0) +
        (i.form === 2 ? 2 : 0) +
        (activeResonance(i)?.heal ?? 0),
    )
  i.last = (cast ? ability.name : 'Strike') + ' · ' + i.damage + ' damage'
  if (i.hp > 0) {
    const dodge =
      (!cast && i.extras[1] === 2 && i.hits % 7 === 0) ||
      (path(i, 1, 0) && move.heavy) ||
      k === 3 ||
      body === 0 ||
      body === 6
    const block =
      armour(i) +
      (body === 5 ? (activeResonance(i)?.block ?? 0) : body === 8 ? 18 : body === 1 ? 12 : k === 2 ? 8 : 0) +
      (i.guard ? 15 : 0) +
      (i.ward ? 6 : 0)
    i.incoming = dodge
      ? 0
      : Math.max(1, move.power - block) + (move.heavy && r.region >= 3 && !i.ward ? 4 : 0)
    if (!dodge && move.heavy && !i.ward) {
      if (r.element === 'Silence') i.charge = Math.max(0, i.charge - 1)
      else if (r.element === 'Scorch') i.incoming += Math.floor(armour(i) / 2)
      else if (r.element === 'Tide' && !i.guard) i.hp = Math.min(cap(i), i.hp + 4)
    }
    i.life -= i.incoming
    if (path(i, 0, 0)) i.hp -= 3
    i.last += dodge ? ' · Evaded' : ' · −' + i.incoming + ' HP'
    i.turn++
    i.guard = false
    if (i.life <= 0) {
      defeat(i)
      return
    }
    if (i.hp > 0) return
  }
  const cleared = i.progress[i.zone] >= r.goal
  const rate = cleared && r.boss ? 0.35 : 1
  const xp = Math.round(
    ((r.reward * 2 + Number(i.extras[2] === 1) * 2 + (i.wear[0] === 2 ? 2 : 0)) * rate * (i.bonus ? 2 : 1)) /
      (1 + Math.max(0, level(i) - 5 - r.difficulty * 2) ** 2),
  )
  const gold = Math.round(
    ((r.reward +
      forms[i.body].gold +
      Number(i.extras[2] === 2) * 2 +
      (path(i, 1, 1) ? 4 : 0) +
      i.plus[0] +
      (has(i, 4) ? 3 : 0)) *
      rate) /
      (1 + Math.floor(i.progress[i.zone] / 100)),
  )
  if (i.body) {
    i.kinXP += xp
    i.bodyXP[i.body] += xp
  } else i.xp[a] += xp
  i.gold += gold
  i.wins++
  i.defeatStreak = 0
  if (specId(i) >= 0) i.spec[specId(i)] += xp
  if (i.bonus) i.bonus--
  if (i.ward) i.ward--
  i.progress[i.zone]++
  heal(i, 10 + forms[i.body].victory + (has(i, 2) ? 5 : 0) + i.meal)
  if (!i.bonus) i.meal = 0
  i.last = xp ? 'Victory · +' + xp + ' XP · +' + gold + ' gold' : 'Outgrown · move to a later stage for XP'
  if (i.progress[i.zone] === r.goal) {
    i.front = Math.max(i.front, i.zone + 1)
    i.last = r.name + ' cleared · ' + (i.zone === routes.length - 1 ? 'Sluice opened' : 'Route unlocked')
    if (i.auto && i.zone + 1 < routes.length && !routes[i.zone + 1].boss) i.zone++
  }
  resetFight(i)
}
export function settle(i: Idle, now: number) {
  if (now < i.time) {
    i.time = now
    return
  }
  if (i.job === -1) {
    i.time = now
    return
  }
  const elapsed = Math.min(limit, now - i.time)
  const count = Math.floor(elapsed / period)
  for (let n = 0; n < count && i.job !== -1; n++) tick(i)
  i.time = now - (elapsed % period)
}
export function supply(s: Shift, i: Idle) {
  if (!atHome(s)) return
  s.kit = i.wear[1]
  s.hp = [12, 10, 14][s.kit] + (path(i, 2, 0) ? 2 : 0)
  s.light = (s.kit === 1 ? 4 : 3) + (path(i, 1, 0) ? 1 : 0)
  s.oil = i.wear[0] === 1 ? 1 : 0
}
export function perks(i: Idle) {
  return {
    guard: path(i, 0, 0) ? 3 : 0,
    health: path(i, 2, 0) ? 2 : 0,
    counter: (i.wear[2] === 2 ? 2 : 0) + Math.min(3, Math.floor(level(i) / 3)),
  }
}

export const costs = [
  { bars: 0, gold: 0 },
  { bars: 3, gold: 15 },
  { bars: 10, gold: 70 },
]
export function access(s: Shift, i: Idle) {
  return Math.max(s.rescued, i.crafted[1] ? 2 : i.crafted[0] ? 1 : 0)
}
export function owns(s: Shift, i: Idle, k: number, n: number) {
  return n <= access(s, i) || !!i.parts[k * 3 + n]
}
export function pay(i: Idle, id: number, qty: number, price: number) {
  if (i.gold < price || i.bag[id] < qty) return false
  i.gold -= price
  i.bag[id] -= qty
  return true
}
export function forge(s: Shift, i: Idle, item: number, slot?: number) {
  const c = costs[item]
  if (!atHome(s) || !c || item <= access(s, i) || (item === 2 && i.front < milestones[1])) return false
  if (slot !== undefined) {
    if (owns(s, i, slot, item) || !pay(i, 3, Math.ceil(c.bars / 3), Math.ceil(c.gold / 3))) return false
    i.parts[slot * 3 + item] = 1
  } else {
    if (!pay(i, 3, c.bars, c.gold)) return false
    i.crafted[item - 1] = true
  }
  return true
}
// Parent edges control drawing only. Requirements use stable save identifiers.
export const resonances = [
  {
    id: 'coven',
    name: 'Goblin Coven',
    primary: 7,
    secondary: 'class2',
    x: 672,
    y: -215,
    perk: 'Recover 4 HP on cast',
    heal: 4,
  },
  {
    id: 'fortress',
    name: 'Living Fortress',
    primary: 9,
    secondary: 'class0',
    x: 407,
    y: 562,
    perk: '+3 armour',
    armour: 3,
  },
  {
    id: 'commander',
    name: 'Horde Commander',
    primary: 4,
    secondary: 'class1',
    x: -500,
    y: -162,
    perk: '+8 damage per volunteer',
    volley: 8,
  },
  {
    id: 'moonclaw',
    name: 'Moonclaw',
    primary: 2,
    secondary: 'class2',
    x: -276,
    y: 150,
    perk: 'Bear hug restores 6 more HP',
    hug: 6,
  },
  {
    id: 'tower',
    name: 'Siege Tower',
    primary: 5,
    secondary: 'inspect8',
    x: 320,
    y: 86,
    perk: 'Block 12 on High drop',
    block: 12,
  },
]
export function resonanceChecks(i: Idle, r: (typeof resonances)[number]) {
  return ['inspect' + r.primary, r.secondary].map((id) => {
    const isClass = id.startsWith('class')
    const n = Number(id.replace(/^\D+/, ''))
    const level = rank(isClass ? i.xp[n] : (i.bodyXP?.[n] ?? 0))
    const unlocked = isClass || i.front >= forms[n].floor
    const need = isClass ? 10 : 5
    return { id, level, need, unlocked, ready: unlocked && level >= need }
  })
}
export function activeResonance(i: Idle) {
  const r = resonances.find((v) => v.primary === i.body && v.id === i.resonance)
  return r && resonanceChecks(i, r).every((c) => c.ready) ? r : undefined
}
export function toggleResonance(i: Idle, id: string) {
  const r = resonances.find((v) => v.id === id)
  if (!r || r.primary !== i.body || !resonanceChecks(i, r).every((c) => c.ready)) return false
  i.resonance = i.resonance === id ? '' : id
  return true
}
