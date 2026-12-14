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
  'Original form',
  '+2 armour',
  'Heal 2 per cast',
  '+3 attack',
  '+2 starting Mana, Guard or Focus',
]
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
export const schools = ['Sanctum Knight', 'Briar Sentinel', 'Star Hunter']
export const regions = [
  'Drowned Cellars',
  'Copperworks',
  'Mossbound Aqueduct',
  'Poison Gardens',
  'Emberdeep',
  'The Way Hall',
]
const rooms = [
  'wet',
  'sluice',
  'vault',
  'mine',
  'forge',
  'forge',
  'grove',
  'sluice',
  'green',
  'green',
  'bloom',
  'root',
  'mine',
  'forge',
  'ember',
  'wet',
  'vault',
  'way',
]
const enemies = [
  'Bilge rat',
  'Crate mimic',
  'Rat king',
  'Tin crab',
  'Scrap thief',
  'Iron keeper',
  'Sump eel',
  'Moss moth',
  'Root giant',
  'Glass snail',
  'Maw lily',
  'Thorn stag',
  'Cinder ooze',
  'Bell fiend',
  'Ash sentinel',
  'Lost pilgrim',
  'Clock chest',
  'Last herald',
]
const arts = [0, 3, 5, 1, 2, 7, 4, 16, 18, 17, 19, 21, 9, 10, 7, 8, 11, 12]
export const routes = [
  'Wet stairs',
  'Sluice walk',
  'Bell vault',
  'Ore lifts',
  'Brass mill',
  'Kiln heart',
  'Reed walk',
  'Lock gates',
  'Old cistern',
  'Glasshouse',
  'Lily pools',
  'Heartwood',
  'Coal road',
  'Red foundry',
  'Fire pit',
  'Quiet steps',
  'Sealed door',
  'Last arch',
].map((name, n) => ({
  name,
  room: rooms[n],
  enemy: enemies[n],
  art: arts[n],
  boss: n % 3 === 2,
  hp: [22, 42, 122, 66, 90, 260, 106, 120, 370, 144, 156, 480, 184, 205, 580, 233, 260, 750][n],
  reward: [5, 11, 45, 23, 29, 85, 42, 50, 155, 69, 80, 224, 100, 113, 300, 142, 160, 480][n],
  goal: n % 3 === 2 ? 1 : 5 + Math.floor(n / 3) * 3 + (n % 3) * 3,
  element: ['Strike', 'Crush', 'Tide', 'Venom', 'Scorch', 'Silence'][Math.floor(n / 3)],
}))
export const jobs = ['Mining', 'Woodcutting', 'Fishing', 'Smithing', 'Cooking', 'Alchemy', 'Runecrafting'].map(
  (name, j) => ({
    name,
    room: ['mine', 'timber', 'pier', 'forge', 'kitchen', 'laboratory', 'runes'][j],
    tool: ['Pick', 'Axe', 'Rod', 'Hammer', 'Pan', 'Flask', 'Chisel'][j],
    cost: [[], [], [], [2, 1], [0, 1, 2], [0, 2, 1], [1, 0, 0, 1]][j],
  }),
)
export const goods = [
  ['Copper', 'Oak', 'Perch', 'Bronze', 'Stew', 'Tonic', 'Sigil'],
  ['Iron', 'Yew', 'Pike', 'Steel', 'Feast', 'Antidote', 'Glyph'],
  ['Silver', 'Ash', 'Koi', 'Moonsteel', 'Banquet', 'Elixir', 'Star rune'],
  ['Crystal', 'Heartwood', 'Ray', 'Star alloy', 'Ambrosia', 'Panacea', 'Elder rune'],
]
export const shortSites = ['Quay', 'Works', 'Gardens', 'Arch']
export const sites = ['Kettle quay', 'Copperworks', 'Glasshouse', 'Last arch']
export const gates = [0, 3, 9, 15]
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
    version: 2,
    time: now,
    job: 0,
    active: 0,
    xp: zeros(3),
    paths: [-1, -1, -1],
    wear: [0, 0, 0] as Wear,
    extras: [0, 0, 0] as Wear,
    kits: Array<{ wear: Wear; extras: Wear } | null>(3).fill(null),
    trade: zeros(7),
    bag: zeros(28),
    gold: 0,
    wins: 0,
    zone: 0,
    hp: 22,
    hits: 0,
    bonus: 0,
    crafted: [false, false],
    last: 'Your watch begins.',
    damage: 0,
    progress: zeros(18),
    front: 0,
    life: 36,
    turn: 0,
    rest: 0,
    losses: 0,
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
  if (raw.version !== 2) {
    i.version = 2
    i.bag = Array.from({ length: 28 }, (_, k) => raw.bag[k] || 0)
    i.trade = Array.from({ length: 7 }, (_, k) => raw.trade[k] || 0)
    i.load = ((raw as Idle & { skills?: number[] }).skills ?? [0, 0, 0]).map((k) => [k])
    i.front = i.wins >= 15 ? 2 : i.wins >= 5 ? 1 : 0
    for (let n = 0; n < i.front; n++) i.progress[n] = routes[n].goal
    i.hp = cap(i)
    i.life = maxLife(i)
    i.time = Date.now()
  }
  return i
}
// Class-local choices, shared inventory. First visit inherits the current kit.
export function switchKit(i: Idle, next: number) {
  if (!classes[next] || next === i.active) return
  i.kits[i.active] = { wear: [...i.wear], extras: [...i.extras] }
  const target = i.kits[next]
  if (target) {
    i.wear = [...target.wear]
    i.extras = [...target.extras]
  }
  i.active = next
  i.hybrid = -1
  i.rotation = i.charge = 0
  i.life = Math.min(i.life, maxLife(i))
}
export const level = (i: Idle) => rank(i.xp[i.active])
export const path = (i: Idle, id: number, branch: number) => i.active === id && i.paths[id] === branch
export const specId = (i: Idle, a = i.active) => (i.paths[a] < 0 ? -1 : a * 2 + i.paths[a])
const has = (i: Idle, p: number) => i.passive[i.active].includes(p)
export const mastery = (i: Idle) => i.xp.filter((x) => rank(x) >= 10).length
export const maxLife = (i: Idle) =>
  32 + Math.min(level(i), 25) * 4 + i.wear[1] * 8 + i.plus[1] * 5 + (has(i, 5) ? 12 : 0)
export const armour = (i: Idle) =>
  i.wear[1] +
  i.wear[2] +
  i.plus[1] +
  i.runes[1] +
  (has(i, 0) ? 2 : 0) +
  (i.form === 1 ? 2 : 0) +
  (path(i, 0, 0) ? 3 : 0)
export const branchLevel = (i: Idle) => (specId(i) < 0 ? 0 : rank(i.spec[specId(i)]))
export const cap = (i: Idle) => routes[i.zone].hp
export const hit = (i: Idle) =>
  4 +
  Number(i.extras[0] === 1) +
  Math.min(level(i), 30) +
  (i.active === 0 ? 2 : 0) +
  (path(i, 0, 1) ? 5 : path(i, 1, 1) ? 4 : 0) +
  i.wear[1] +
  i.wear[2] +
  mastery(i) +
  i.plus[2] * 2 +
  i.runes[2] * 2 +
  (has(i, 3) ? 3 : 0) +
  (i.form === 3 ? 3 : 0) +
  Math.min(10, branchLevel(i))
export const unlockedZone = (i: Idle) => Math.min(17, i.front)
export const aInterval = (id: number) => [3, 2, 4][id]
export function available(i: Idle, a: number, k: number) {
  const lv = rank(i.xp[a])
  return k < 4 ? lv >= [1, 3, 4, 7][k] : i.paths[a] === k - 4
}
export function skill(i: Idle, k = i.load[i.active][i.rotation % i.load[i.active].length]) {
  const a = i.active
  return {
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
  i.paths[a] = n
  i.load[a] = i.load[a].filter((k) => available(i, a, k))
  if (!i.load[a].length) i.load[a] = [0]
  if (a === i.active) {
    i.rotation = 0
    i.hybrid = -1
  }
}
export function hybridReady(i: Idle, k: number) {
  const pairs = [
    [0, 4],
    [1, 2],
    [3, 5],
  ][k]
  return pairs.includes(specId(i)) && pairs.every((n) => rank(i.spec[n]) >= 5)
}
export function threat(i: Idle) {
  const r = routes[i.zone],
    heavy = i.turn % 3 === 2
  const base = 2 + Math.floor(i.zone * 1.05) + (r.boss && i.zone > 2 ? 2 : 0)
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
function work(i: Idle) {
  const j = i.job - 1,
    t = i.tier,
    id = stock(j, t)
  if (!canWork(i, j) || i.bag[id] + yieldCount(i, j) > 500 + 500 * i.tools[j]) {
    i.last = canWork(i, j) ? 'Stock full · spend supplies' : 'Missing ingredients'
    i.job = -1
    i.queue = []
    return
  }
  jobs[j].cost.forEach((n, k) => (i.bag[stock(k, t)] -= n))
  const count = yieldCount(i, j)
  i.trade[j] += 10 * (t + 1)
  i.bag[id] += count
  i.last = '+' + count + ' ' + goods[t][j] + ' · +' + 10 * (t + 1) + ' XP'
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
function tick(i: Idle) {
  i.damage = 0
  i.cast = -1
  i.incoming = 0
  if (i.job > 0) {
    work(i)
    return
  }
  if (i.rest) {
    i.rest--
    i.life = Math.min(maxLife(i), i.life + Math.ceil(maxLife(i) / 4))
    i.last = i.rest ? 'Recovering · ' + i.rest * 2 + 's' : 'Ready'
    return
  }
  const a = i.active,
    r = routes[i.zone],
    move = threat(i),
    ability = skill(i)
  i.hits++
  if (i.extras[1] === 1 && i.hits % 5 === 0) i.charge++
  i.charge++
  if ((a === 0 && i.guard) || (a === 1 && i.hits % 6 === 0) || (a === 2 && move.heavy)) i.charge++
  const cast = i.charge >= ability.interval
  if (cast) {
    i.cast = i.load[a][i.rotation % i.load[a].length]
    i.rotation++
    i.charge = 0
  }
  const k = i.cast
  // Plated enemies shrug off basic hits, but a skill breaks through.
  const atk = Math.max(1, hit(i) - (!cast && i.zone >= 3 && i.zone <= 5 ? 3 : 0))
  i.damage =
    atk +
    (cast ? ability.boost + (i.extras[0] === 2 ? 4 : 0) : 0) +
    (k === 5 ? atk : 0) +
    (i.wear[2] === 1 && i.hits % 3 === 0 ? 1 : 0) +
    (has(i, 1) && i.hits % 5 === 0 ? atk : 0) +
    (i.hybrid === 2 && cast ? 12 : 0)
  i.hp -= i.damage
  if (cast)
    i.life = Math.min(
      maxLife(i),
      i.life + (k === 4 ? 8 : 0) + (path(i, 2, 0) ? 5 : 0) + (i.form === 2 ? 2 : 0) + (i.hybrid === 0 ? 4 : 0),
    )
  i.last = (cast ? ability.name : 'Strike') + ' · ' + i.damage + ' damage'
  if (i.hp > 0) {
    const dodge =
      (i.extras[1] === 2 && i.hits % 7 === 0) ||
      (path(i, 1, 0) && move.heavy) ||
      k === 3 ||
      (i.hybrid === 1 && i.turn % 2 === 1)
    const block = armour(i) + (k === 2 ? 8 : 0) + (i.guard ? 15 : 0) + (i.ward ? 6 : 0)
    i.incoming = dodge ? 0 : Math.max(1, move.power - block) + (move.heavy && i.zone >= 9 && !i.ward ? 4 : 0)
    if (!dodge && move.heavy && !i.ward) {
      if (i.zone >= 15) i.charge = Math.max(0, i.charge - 1)
      else if (i.zone >= 12) i.incoming += Math.floor(armour(i) / 2)
      else if (i.zone >= 6 && i.zone < 9 && !i.guard) i.hp = Math.min(cap(i), i.hp + 4)
    }
    i.life -= i.incoming
    if (path(i, 0, 0)) i.hp -= 3
    i.last += dodge ? ' · Evaded' : ' · −' + i.incoming + ' HP'
    i.turn++
    i.guard = false
    if (i.life <= 0) {
      i.life = 0
      i.rest = 4
      i.charge = 0
      i.losses++
      if (i.zone) i.zone -= routes[i.zone - 1].boss && i.zone >= 2 ? 2 : 1
      resetFight(i)
      i.last = 'Down · recovering at ' + routes[i.zone].name
      return
    }
    if (i.hp > 0) return
  }
  const cleared = i.progress[i.zone] >= r.goal
  const rate = cleared && r.boss ? 0.35 : 1
  const xp = Math.round(
    ((r.reward * 2 + Number(i.extras[2] === 1) * 2 + (i.wear[0] === 2 ? 2 : 0)) * rate * (i.bonus ? 2 : 1)) /
      (1 + Math.max(0, level(i) - 5 - i.zone * 2) ** 2),
  )
  const gold = Math.round(
    ((r.reward + Number(i.extras[2] === 2) * 2 + (path(i, 1, 1) ? 4 : 0) + i.plus[0] + (has(i, 4) ? 3 : 0)) *
      rate) /
      (1 + Math.floor(i.progress[i.zone] / 100)),
  )
  i.xp[a] += xp
  i.gold += gold
  i.wins++
  if (specId(i) >= 0) i.spec[specId(i)] += xp
  if (i.bonus) i.bonus--
  if (i.ward) i.ward--
  i.progress[i.zone]++
  i.life = Math.min(maxLife(i), i.life + 10 + (has(i, 2) ? 5 : 0) + i.meal)
  if (!i.bonus) i.meal = 0
  i.last = xp ? 'Victory · +' + xp + ' XP · +' + gold + ' gold' : 'Outgrown · move to a later stage for XP'
  if (i.progress[i.zone] === r.goal) {
    i.front = Math.max(i.front, i.zone + 1)
    i.last = r.name + ' cleared · ' + (i.front === 18 ? 'Hall restored' : 'Route unlocked')
    if (i.auto && i.zone < 17 && !routes[i.zone + 1].boss) i.zone++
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
  if (!atHome(s) || !c || item <= access(s, i) || (item === 2 && i.front < 3)) return false
  if (slot !== undefined) {
    if (owns(s, i, slot, item) || !pay(i, 3, Math.ceil(c.bars / 3), Math.ceil(c.gold / 3))) return false
    i.parts[slot * 3 + item] = 1
  } else {
    if (!pay(i, 3, c.bars, c.gold)) return false
    i.crafted[item - 1] = true
  }
  return true
}
