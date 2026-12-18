import * as river from './river'
import { gifts } from './heroes'
import * as g from './tribe'
import { discoveries, requirement } from './discoveries'
import { btn, group, small, title, num, tip } from './markup'
import { icon } from './icons'

type Pin = NonNullable<g.Tribe['pin']>
type Work = Pin['kind']
export const limits = [-1, 10, 50, 0]
export function pinButton(s: g.Tribe, kind: Work, index: number) {
  const active = s.pin?.kind === kind && s.pin.index === index
  return `<button class="bookmark" aria-pressed="${active}" data-id="pin${kind}${index}">${active ? '★ Tracked' : '☆ Track'}</button>`
}
export function toggle(s: g.Tribe, kind: Work, index: number) {
  const level =
    kind === 'quay'
      ? s.river.level
      : kind === 'gift'
        ? 0
        : kind === 'study'
          ? s.studies[index]
          : kind === 'upgrade'
            ? s.upgrades[index]
            : s.rooms[index]
  s.pin = s.pin?.kind === kind && s.pin.index === index ? null : { kind, index, level }
}
export function capWarning(s: g.Tribe, j: number, cost: number) {
  const limit = s.limits[j]
  if (s.stock[j] >= cost || limit < 0 || limit >= cost) return ''
  return g.supplies[j] + (limit ? ' capped at ' + limit : ' paused') + ' · Need ' + cost + ' total'
}
export function progress(s: g.Tribe) {
  const p = s.pin
  if (!p) return null
  const i = p.index
  let name,
    gate,
    ore = 0,
    oak = 0,
    gold = 0,
    steel = 0,
    sigils = 0
  if (p.kind === 'gift') {
    const a = gifts[i]
    if (!a || s.heroes.gifts[i]) return null
    const need = a.cost - s.stock[a.job]
    return {
      name: a.name,
      detail:
        capWarning(s, a.job, a.cost) ||
        (need > 0 ? 'Need ' + need + ' ' + g.supplies[a.job] : 'Ready to give'),
    }
  }
  if (p.kind === 'quay') {
    const b = river.building[i]
    if (!b || s.river.level !== i) return null
    const lock = river.improveLock(s)
    name = river.stages[i + 1]
    if (lock !== 'Gather materials') return { name, detail: lock || 'Ready to build' }
    ;({ oak, gold, steel } = b)
  } else if (p.kind === 'study') {
    if (s.studies[i]) return null
    const d = discoveries[i]
    name = d.name
    const lock = requirement(s, i)
    if (lock && lock !== 'cost')
      return {
        name,
        detail: lock === 'kin' ? 'Visit Kin Hall' : lock === 'room' ? 'Build ' + g.buildings[d.room!] : lock,
      }
    gold = d.gold
    sigils = d.sigils
  } else if (p.kind === 'build') {
    if (s.rooms[i] > p.level) return null
    name = i ? g.buildings[i] : g.bunks[p.level + 1] + ' beds'
    ;[ore, oak, gold, steel, gate] = g.price(s, i)
  } else {
    if (s.upgrades[i] > p.level) return null
    name = g.stageNames[i][p.level + 1]
    ;({ ore, oak, gold, gate } = g.plan(s, i))
  }
  const have = [s.stock[0], s.stock[1], s.gold, s.stock[3], s.stock[6]]
  const missing = [ore, oak, gold, steel, sigils].flatMap((n, k) =>
    n > have[k] ? [num(n - have[k]) + ' ' + ['Copper', 'Oak', 'gold', 'Steel', 'Sigils'][k]] : [],
  )
  return {
    name,
    detail:
      gate && s.front < gate
        ? 'Clear floor ' + gate
        : missing.length
          ? capWarning(s, 3, steel) || capWarning(s, 6, sigils) || 'Need ' + missing.join(' · ')
          : 'Ready to ' + (p.kind === 'study' ? 'learn' : p.kind),
  }
}
export function tracker(s: g.Tribe) {
  const project = progress(s)
  if (!project) return ''
  return `<div class="tracking"><button data-id="tracked"><b>★ ${project.name} ›</b>${small(project.detail)}</button><button data-id="unpin" aria-label="Stop tracking">×</button></div>`
}
export function supplyNote(s: g.Tribe, j: number, made = 0) {
  if (!g.unlocked(s, false, j)) return 'Build ' + g.buildings[g.required(j, false)]
  if (s.limits[j] >= 0 && s.stock[j] >= s.limits[j])
    return s.limits[j] ? 'At limit · ' + s.limits[j] : 'Paused'
  if (!s.crew[j]) return 'No workers'
  const input = g.recipes[j].findIndex((n, k) => n > 0 && s.stock[k] < g.reserve(s, k) + n)
  if (input >= 0 && made) return 'Resumes with incoming ' + g.supplies[input]
  if (input >= 0)
    return (
      'Needs ' + (g.reserve(s, input) + g.recipes[j][input] - s.stock[input]) + ' more ' + g.supplies[input]
    )
  return s.limits[j] > 0 ? 'Limit · ' + s.limits[j] : s.crew[j] + ' assigned'
}
export function workshopOrder(s: g.Tribe, j: number) {
  if (j < 3 || !g.unlocked(s, false, j)) return ''
  const label = ['Unlimited', '10', '50', 'Pause']
  return (
    '<div class="stockOrder">' +
    title('Keep in stock · ' + g.supplies[j], supplyNote(s, j)) +
    group(limits.map((n, i) => btn('limit' + i, label[i], s.limits[j] === n))) +
    small('Stop making this item at the limit. Resume when stock falls. Workers stay assigned.') +
    g.recipes[j]
      .map((n, k) =>
        n
          ? btn(
              'input' + k,
              g.supplies[k] +
                ' · ' +
                s.stock[k] +
                ' in store ›' +
                small(n + ' per item · ' + g.reserve(s, k) + ' kept in reserve'),
            )
          : '',
      )
      .join('') +
    '</div>'
  )
}
export function stores(s: g.Tribe, icons: string[]) {
  const rows = g.ledger(s)
  return (
    title('Next 20 seconds', 'Forecast at current orders, including meals and patrols.') +
    '<div class="stockbook"><div><span>In store</span><span>Made</span><span>Used</span><span>Net</span></div>' +
    rows
      .map(({ made, used, net, hearth }, i) => {
        const locked = !g.unlocked(s, false, i)
        const id = locked ? 'site' + (i + 1) : 'job' + i
        return `<button data-id="${id}"><span>${icon(icons[i])}${g.supplies[i]} · ${num(s.stock[i])}</span><span>${made}</span><span>${used}</span><strong class="${net < 0 ? 'short' : net > 0 ? 'done' : ''}">${net > 0 ? '+' : ''}${net}</strong>${small(supplyNote(s, i, made) + (hearth ? ' · Includes ' + hearth + ' from Hearth' : '') + ' ›')}</button>`
      })
      .join('') +
    '</div>' +
    tip(
      'Choose a supply to see its source. Set production limits in workshops to save ingredients for other jobs.',
    )
  )
}
