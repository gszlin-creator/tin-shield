import { draft, work, grounds } from './terrain'
import * as g from './tribe'
import {
  filesFor,
  activeCalling as fighter,
  locked,
  episodes,
  tales,
  places,
  type Mode,
  type Battle,
} from './frontier'

export const jobs = [
  ['Break the barricade', 'A fortified opening. Earn 15 salvage.'],
  ['The long watch', 'A longer fight. Earn 12 Stew.'],
  ['Bring the crew home', 'A charge at the start. Earn 5 Tonic.'],
  ['Payday ambush', 'A volley first. Earn 120 gold.'],
]
export function contract(s: g.Tribe, i: number) {
  const c = s.world.cities[i]
  return c.clears < 3 ? -1 : (c.raids + i - 3) % jobs.length
}
export function mode(i: number): Mode {
  return i === 1 || i === 2 ? 'war' : 'raid'
}
export function requirement(i: number, stage: number, m: Mode) {
  if (m === 'raid') return 5
  return m === 'siege' ? 151 + [20, 0, 0, 0, 40, 80, 120, 160][i] : i === 1 ? 12 + stage * 5 : 50 + stage * 15
}
export function blocked(s: g.Tribe, i: number, m: Mode) {
  const c = s.world.cities[i]
  if (!c || s.world.fight || locked(s, i)) return 'Return to the campaign'
  if (m === 'siege') {
    if (c.pact || c.clears < 3 || i === 1 || i === 2) return 'Finish the local story first'
    if (s.pop < 151) return 'Raise a horde of 151'
    if (s.stock[2] < 45) return 'Pack 45 Food'
  } else if (m !== mode(i) || ((i === 1 || i === 2) && c.clears === 3)) return 'Already allied'
  const stage = Math.min(c.clears, 2)
  if (i === 0 && s.front < [7, 13, 19][stage]) return 'Patrol through floor ' + [7, 13, 19][stage]
  const need = requirement(i, stage, m)
  return g.strength(s) < need ? 'Assign ' + (need - g.strength(s)) + ' more marching slots' : ''
}
// Shields cover at most one third of the marching slots with passive guard.
// Their Hold bonus and the patrol formula are independent of this limit.
export function fieldGuard(s: g.Tribe) {
  return g.guard(s) - 2 * Math.max(0, s.army[1] - g.strength(s) / 3)
}
export function begin(s: g.Tribe, i: number, m: Mode) {
  if (blocked(s, i, m)) return false
  const w = s.world,
    stage = Math.min(2, w.cities[i].clears)
  const need = requirement(i, stage, m)
  const plan = draft(s, i, m)
  const company = { ...s, army: plan.counts }
  const deployed = m === 'raid' ? company : s
  const ratio = m === 'raid' ? plan.used / 9 : Math.min(1.6, g.strength(s) / need)
  const power = g.power(deployed) / g.strength(deployed)
  const force = Math.round(
    9 +
      Number(g.active(deployed) === 2) * 2 +
      Number(g.active(deployed) === 3) * 3 +
      ratio * 5 +
      Math.min(10, power * 1.6),
  )
  const strength = g.strength(deployed)
  const guard = Math.min(
    7,
    Number(g.active(deployed) === 1) * 2 + Math.round((fieldGuard(deployed) / strength) * 4),
  )
  const extra = i >= 3 ? 18 + stage * 15 + (i === 7 ? 15 : 0) : 0
  const max =
    m === 'siege'
      ? 175 + i * 3 + (w.fate === 1 && i >= 3 && i <= 5 ? 25 : 0)
      : i === 2
        ? 105 + stage * 22
        : 78 + stage * 14 + extra + (contract(s, i) === 1 ? 50 : 0)
  if (m === 'siege') s.stock[2] -= 45
  w.lastParty = plan.picks
  w.fight = {
    at: i,
    mode: m,
    stage,
    turn: 0,
    hp: 100,
    enemy: max,
    max,
    reserve: m === 'siege' ? 2 : 0,
    last: -1,
    log: '',
    force,
    guard,
    contract: m === 'siege' ? -1 : contract(s, i),
    condition: 0,
    relic: s.shrine[1],
    tripped: false,
    calling: fighter(s),
    lead: filesFor(company)[w.lead] ? w.lead : filesFor(company).indexOf(true),
    escort: plan.escort,
    count: m === 'raid' ? g.field(company) + Number(plan.escort >= 0) : g.field(s),
    team: plan.counts.map((n, k) => Math.min(1, (n * g.slots[k]) / 4)),
    mission: { ...plan, progress: [0, 0] },
  }
  w.report = ''
  return true
}
export const intents = ['Charge', 'Volley', 'Fortify']
export function intent(f: Battle, offset = 0) {
  if (f.contract >= 0 && f.turn + offset === 0) return [2, 1, 0, 1][f.contract]
  const pattern = [
    [0, 2, 1, 0, 1],
    [1, 0, 0, 2, 1],
    [2, 0, 1, 0, 0],
    [1, 1, 2, 0, 1],
    [2, 0, 2, 1, 0],
    [0, 2, 2, 0, 1],
    [1, 0, 1, 2, 0],
    [1, 2, 0, 1, 2],
  ]
  return pattern[f.at][(f.turn + f.stage + offset) % 5]
}
export function preview(f: Battle, order: number) {
  const t = intent(f),
    k = f.escort,
    a = f.team
  const right = t === order
  const pressure =
    f.mode === 'siege' ? 6 : f.at === 2 ? 4 * f.stage : f.at === 7 ? f.stage : f.at >= 3 ? 2 + f.stage : 0
  const hit = [39, 26, 12][t] + pressure
  let taken = Math.max(
    0,
    hit -
      f.guard -
      (right ? 22 : order === 0 ? 11 : 0) -
      (k === 2 ? 6 : 0) -
      (k === 0 && t === 1 ? 10 : 0) -
      (order === 0 ? a[1] * 4 + a[4] * 2 : 0),
  )
  let dealt = f.force + [0, 3, 8][order] + (right ? 10 : 0)
  if (f.mission && f.mode !== 'raid') {
    const [front, wing] = f.mission.picks
    if (order === 0 && [1, 4, 5, 7].includes(front)) taken = Math.max(0, taken - 5 * a[front])
    if (order === 1 && [0, 2, 3, 6].includes(wing)) dealt += 6 * a[wing]
  }
  // A 4 records a flank with the Rogue's one-use trip already spent.
  const previousOrder = f.last === 4 ? 1 : f.last
  if (f.mode === 'war' && previousOrder === order && !right) taken += 6
  if (f.calling === 1 && t === 0) taken = Math.max(0, taken - 10)
  if (order === 0) dealt += a[5] * 4
  if (order === 1) dealt += a[2] * 4 + a[0] * 3
  if (order === 2) dealt += a[6] * 5 + a[7] * 3
  if (f.calling === 0 && f.turn % 2 === 1) dealt += 9
  if (f.lead === 0 && order === 2) dealt += 5
  if (f.lead === 1 && order === 0) taken = Math.max(0, taken - 5)
  if (f.lead === 2 && order === 1) dealt += 5
  if (f.lead === 3 && t === 2) dealt += 6
  if (t === 2 && order !== 2) dealt = Math.floor(dealt / 2)
  if (k === 3 && !f.turn) dealt += 20
  if (k === 4 && t === 2) dealt += 18
  if (k === 5 && order === 2) dealt += 10
  if (f.calling === 2 && f.tripped && f.last === 1) taken = 0
  if (order === 3) {
    taken = 0
    dealt = f.force + 15 + Math.floor((100 - f.hp) / 4)
  }
  if (f.condition > 0 && order !== 3) taken += 5
  const task = work(f, order)
  if (!f.turn && f.relic === 21) taken = 0
  if (task.remaining) {
    dealt = Math.min(f.enemy - 1, Math.floor(dealt * 0.65))
    if (order !== 3) taken += task.drain
  }
  if (task.gain) taken = Math.max(0, taken - task.gain * 7)
  if (f.mode === 'siege' && task.gain) dealt = Math.min(f.enemy - Number(task.remaining > 0), dealt + 10)
  taken = Math.round(taken)
  dealt = Math.min(f.enemy, Math.round(dealt))
  if (dealt >= f.enemy) taken = 0
  const heal = (order === 0 && k === 1 ? 8 : 0) + (f.turn % 3 === 2 ? Math.round(a[3] * 5) : 0)
  return {
    task,
    taken,
    dealt,
    heal: Math.min(heal, 100 - f.hp + taken),
    hp: Math.round(Math.min(100, Math.max(0, f.hp - taken + heal))),
  }
}
export function issue(s: g.Tribe, order: number) {
  const w = s.world,
    f = w.fight
  if (!f || ![0, 1, 2, 3].includes(order) || (order === 3 && !f.reserve)) return false
  const i = f.at,
    c = w.cities[i]
  const { hp, taken, dealt, task, heal } = preview(f, order)
  if (f.mission && task.gain) f.mission.progress[task.lane] += task.gain
  f.hp = hp
  f.enemy = Math.max(0, f.enemy - dealt)
  f.condition = Math.max(0, f.condition - 1)
  if ((i === 5 || i === 7) && taken > 0 && order !== intent(f) && order !== 3) f.condition = 2
  f.log = intents[intent(f)] + ' · dealt ' + dealt + ' · took ' + taken + (heal ? ' · healed ' + heal : '')
  if (task.gain && !task.remaining) f.log += ' · ' + grounds[i][3]
  const trip = f.calling === 2 && !f.tripped && order === 1
  if (trip) {
    f.tripped = true
    f.log += ' · Rogue blocks the next attack'
  }
  f.turn++
  f.last = f.tripped && order === 1 && !trip ? 4 : order
  if (order === 3) f.reserve--
  if (f.hp && f.enemy) return true
  w.fight = null
  w.reportAt = i
  if (!hp) {
    w.report = task.remaining
      ? 'Driven back at ' +
        grounds[i][0] +
        '. Bring four slots of a local troop or repeat its task. Local progress is safe.'
      : 'Driven back. Watch for the charge and save your push for fortifications. Local progress is safe.'
    return true
  }
  if (f.mode === 'siege') {
    c.pact = 2
    w.report = 'The gates opened. Our banner went up. The doors of the schools stayed shut.'
  } else {
    const first = c.clears < 3
    if (first) {
      c.clears++
      if (!i) g.clearRaid(s, f.stage)
    }
    c.raids++
    if (i === 1 && c.clears === 3) c.pact = 3
    const gold = first ? 50 + i * 20 : f.contract === 3 ? 120 : 0
    if (f.contract === 1) s.stock[4] += 12
    if (f.contract === 2) s.stock[5] += 5
    const scrap = first ? 10 : f.contract === 0 ? 15 : 0
    s.gold += gold
    s.salvage += scrap
    w.report = first
      ? tales[i][f.stage] + ' +' + gold + ' gold · +' + scrap + ' salvage.'
      : jobs[f.contract].join(' · ') + ' Paid in full.'
  }
  if (f.contract >= 0 && f.mission && hp >= 60) {
    const cargo = f.mission.progress.indexOf(3)
    if (cargo >= 0) {
      s.stock[cargo] += 4
      w.report += ' +4 ' + g.supplies[cargo] + ' brought home.'
    }
  }
  if (f.mission) w.report += ' ' + grounds[i][3] + ' · ' + f.turn + ' rounds · ' + hp + ' resolve left.'
  return true
}
export function opponent(f: Battle) {
  if (f.contract >= 0) return [14, 0, 2, 5, 7, 9, 11, 13][f.at]
  if (f.mode === 'siege') return places[f.at].host
  if (!f.at) return [2, 14, 15][f.stage]
  if (f.at === 1) return [0, 1, 0][f.stage]
  if (f.at === 2) return f.stage ? 3 : 2
  return places[f.at].host + 1
}
export function target(f: Battle) {
  return f.contract >= 0
    ? jobs[f.contract][0]
    : f.mode === 'siege'
      ? places[f.at].name + ' · City guard'
      : episodes[f.at][f.stage]
}
