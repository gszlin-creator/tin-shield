import type { Wear } from './rig'
import { atHome, type Shift } from './shift'
export const classes = [
  {
    name: 'Warden',
    skill: 'Shield echo',
    alt: 'Iron bell',
    paths: ['Bastion', 'Vanguard'],
    perks: ['+3 block in rescues', '+5 damage per hit'],
    hue: '#78cff5',
  },
  {
    name: 'Ranger',
    skill: 'Quickstep',
    alt: 'Briar rush',
    paths: ['Pathfinder', 'Falconer'],
    perks: ['+1 light on departure', '+4 gold per win'],
    hue: '#82e6b4',
  },
  {
    name: 'Mystic',
    skill: 'Starfall',
    alt: 'Moon pulse',
    paths: ['Oracle', 'Invoker'],
    perks: ['+2 rescue HP', '+12 skill damage'],
    hue: '#d8a8ff',
  },
]
export const jobs = [
  { name: 'Mining', makes: 'Ore', cost: [], room: 'mine', icon: 'pick' },
  { name: 'Woodcutting', makes: 'Logs', cost: [], room: 'grove', icon: 'tree' },
  { name: 'Fishing', makes: 'Fish', cost: [], room: 'quay', icon: 'fish' },
  { name: 'Smithing', makes: 'Bars', cost: [2, 1], room: 'forge', icon: 'hammer' },
  { name: 'Cooking', makes: 'Meals', cost: [0, 1, 2], room: 'inn', icon: 'pot' },
]
export const routes = [
  { name: 'Wet Stairs', room: 'wet', hp: 22, reward: 5 },
  { name: 'Sluice walk', room: 'sluice', hp: 60, reward: 11 },
  { name: 'Bell vault', room: 'vault', hp: 124, reward: 20 },
]
export const period = 2000,
  limit = 8 * 60 * 60 * 1000
export const rank = (xp: number) => 1 + Math.floor((Math.sqrt(1 + xp / 5) - 1) / 2)
export const floor = (lv: number) => 5 * ((2 * lv - 1) ** 2 - 1)
export const makeIdle = (now = Date.now()) => ({
  time: now,
  job: 0,
  active: 0,
  xp: [0, 0, 0],
  paths: [-1, -1, -1],
  skills: [0, 0, 0],
  wear: [0, 0, 0] as Wear,
  trade: [0, 0, 0, 0, 0],
  bag: [0, 0, 0, 0, 0],
  gold: 0,
  wins: 0,
  zone: 0,
  hp: 22,
  combo: 0,
  hits: 0,
  bonus: 0,
  crafted: [false, false],
  last: 'Your watch begins.',
  damage: 0,
})
export type Idle = ReturnType<typeof makeIdle>
export const level = (i: Idle) => rank(i.xp[i.active])
export function path(i: Idle, id: number, branch: number) {
  return i.active === id && i.paths[id] === branch
}
export const aInterval = (id: number) => [3, 2, 4][id]
export const power = (id: number, alt: boolean) => (alt ? [18, 23, 28] : [8, 8, 20])[id]
export function skill(i: Idle) {
  const c = classes[i.active],
    alt = i.skills[i.active] === 1
  return {
    name: alt ? c.alt : c.skill,
    interval: alt ? 5 : aInterval(i.active),
    boost: power(i.active, alt) + (path(i, 2, 1) ? 12 : 0),
  }
}
export function hit(i: Idle) {
  return (
    4 +
    level(i) +
    (i.active === 0 ? 2 : 0) +
    (path(i, 0, 1) ? 5 : 0) +
    i.wear[1] +
    i.wear[2] +
    i.xp.filter((x) => rank(x) >= 10).length
  )
}
export function cap(i: Idle) {
  return routes[i.zone].hp * ((i.wins + 1) % 5 === 0 ? 2 : 1)
}
export const unlockedZone = (i: Idle) => (i.wins >= 15 ? 2 : i.wins >= 5 ? 1 : 0)
export function canWork(i: Idle, id: number) {
  return jobs[id].cost.every((n, index) => i.bag[index] >= n)
}
function tick(i: Idle) {
  i.damage = 0
  if (i.job) {
    const j = i.job - 1,
      recipe = jobs[j]
    if (!canWork(i, j)) {
      i.job = -1
      i.last = 'Supplies needed for ' + recipe.name
      return
    }
    recipe.cost.forEach((n, index) => (i.bag[index] -= n))
    const count = 1 + Math.floor(rank(i.trade[j]) / 5)
    i.trade[j] += 10
    i.bag[j] += count
    i.last = '+' + count + ' ' + recipe.makes + ' · +10 ' + recipe.name + ' XP'
    if (!canWork(i, j)) {
      i.job = -1
      i.last += ' · Out of supplies'
    }
    return
  }
  const a = i.active,
    ability = skill(i)
  i.combo++
  i.hits++
  const cast = i.combo >= ability.interval
  i.damage = hit(i) + (cast ? ability.boost : 0) + (i.wear[2] === 1 && i.hits % 3 === 0 ? 1 : 0)
  i.hp -= i.damage
  if (cast) i.combo = 0
  i.last = (cast ? ability.name : 'Strike') + ' · ' + i.damage + ' damage'
  if (i.hp > 0) return
  const bonus = i.bonus > 0 ? 2 : 1
  const xp = (routes[i.zone].reward * 2 + (i.wear[0] === 2 ? 2 : 0)) * bonus
  const gold = routes[i.zone].reward + (path(i, 1, 1) ? 4 : 0)
  i.xp[a] += xp
  i.gold += gold
  if (i.bonus) i.bonus--
  i.wins++
  i.hp = cap(i)
  i.last = 'Victory · +' + xp + ' ' + classes[a].name + ' XP · +' + gold + ' gold'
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
export function forge(s: Shift, i: Idle, item: number) {
  const cost = costs[item]
  if (!atHome(s) || !cost || item <= access(s, i) || i.bag[3] < cost.bars || i.gold < cost.gold) return false
  i.bag[3] -= cost.bars
  i.gold -= cost.gold
  i.crafted[item - 1] = true
  return true
}
