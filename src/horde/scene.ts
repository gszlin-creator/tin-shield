import { animatePanel } from '../watch/motion'
import { loadForm } from '../watch/animation/formation'
import { prepareAtlas, type Wear } from '../watch/rig'
import { paintPanel, framing } from '../watch/panel'
import { furnish } from '../watch/den'
import { type Tribe, field, active, rank, faces, routes, output } from './tribe'

function crop(n: number) {
  const garden = [
    [17, 17, 228, 211],
    [258, 24, 244, 203],
    [531, 10, 212, 225],
    [23, 255, 220, 239],
    [265, 274, 224, 220],
    [504, 247, 264, 253],
  ]
  const row = n >> 2,
    c = n % 4
  const [x, y, w, h] =
    n >= 16
      ? garden[n - 16]
      : [[0, 162, 317, 475][c], [0, 153, 302, 455][row], [162, 155, 158, 165][c], [148, 147, 151, 169][row]]
  const W = n >= 16 ? 768 : 640,
    H = n >= 16 ? 512 : 624
  return (
    'background-size:' +
    (100 * W) / w +
    '% ' +
    (100 * H) / h +
    '%;background-position:' +
    (100 * x) / (W - w) +
    '% ' +
    (100 * y) / (H - h) +
    '%'
  )
}
export const rooms = ['mine', 'timber', 'pier', 'forge', 'kitchen', 'laboratory', 'runes']
export function scene(s: Tribe, tab: number, job: number, attack: boolean) {
  const r = routes[s.zone],
    battle = tab === 0 && s.patrol && !s.rest,
    work = tab === 2 && job >= 0
  const art = battle ? r.art : 0
  const room = battle
    ? r.room
    : work
      ? rooms[job]
      : 'hearth' + (tab === 3 ? 6 : tab === 4 ? 2 : rank(s) >= 4 ? 6 : rank(s) >= 2 ? 3 : 0)
  const formation = battle ? active(s) : 0
  const body = work ? 0 : formation ? 4 + formation : s.studies[5] ? 4 : s.front >= 14 ? 3 : 0
  const crew = work && output(s, job) > 0
  const foe = battle
    ? `<div class="enemy ${r.boss ? 'boss' : ''} ${[6, 12, 16].includes(art) ? 'flying' : ''}"><i class="${art >= 16 ? 'flora' : ''}" style="${crop(art)}"></i></div>`
    : ''
  const allies: number[] = []
  const count = battle ? field(s) - (formation ? [1, 3, 5, 8][formation] : 1) : s.pop - 1
  if (!work) {
    if (formation && count > 0) allies.push(s.studies[5] ? 4 : 0)
    for (const [j, n] of s.army.entries()) if (n) allies.push(faces[j])
    if (!battle && s.crew.some(Boolean)) allies.push(0)
  }
  const places = battle
    ? [
        [17, 17, 70],
        [28, 30, 64],
        [9, 34, 54],
        [21, 45, 45],
        [38, 41, 50],
      ]
    : [
        [25, 19, 74],
        [68, 18, 70],
        [12, 30, 57],
        [84, 26, 65],
        [37, 34, 54],
        [59, 37, 50],
      ]
  const row = work
    ? ''
    : places
        .slice(0, Math.max(0, count))
        .map(([x, y, h], k) => {
          const f = allies[k % allies.length] ?? 0
          return `<div class="support ${battle && attack && k < 2 ? 'battle strike' : ''}" data-body="${f}" data-job="-1"><div class="actor" style="left:${x}%;bottom:${y}%;--size:${h / 100}"></div></div>`
        })
        .reverse()
        .join('')
  return `<div class="window ${room} ${battle ? 'battle ' + (attack ? 'strike' : '') : work ? 'worker work' + job : 'hearth'}" style="${framing(art, battle)};--lead:${battle ? (count > 0 ? 42 : 28) : 46}%" data-body="${body}" data-art="${art}" data-room="${room}" data-job="${work ? job : -1}" data-throws="${body === 3 ? 1 : 0}" ${crew ? 'data-working' : ''}>
 <div class="paint"></div><div class="light"></div><div class="actor"></div>${row}${foe}
 ${attack && battle && s.damage ? `<b class="hit">${s.damage}</b>${s.taken ? '<b class="hurt">−' + s.taken + '</b>' : ''}` : ''}
 </div>`
}
export function animate(panel: HTMLElement, s: Tribe) {
  paintPanel(panel, panel.dataset.room!, Number(panel.dataset.art), panel.classList.contains('battle'))
  const job = Number(panel.dataset.job)
  if (job >= 0 || panel.classList.contains('hearth')) furnish(panel, [1, 1, 1, ...s.rooms.slice(1, 5)])
  const tier = s.front >= 10 ? 2 : s.front >= 4 ? 1 : 0
  for (const unit of [panel, ...panel.querySelectorAll<HTMLElement>('.support')]) {
    const id = Number(unit.dataset.body)
    const role = id === 13 ? 1 : id === 15 ? 2 : 0
    const outfit: Wear = unit === panel ? [tier, tier, tier] : [0, 0, 0]
    void (job >= 0 ? Promise.resolve(null) : id ? loadForm(id) : prepareAtlas())
      .then((img) => {
        if (!unit.isConnected) return
        animatePanel(unit, img, outfit, 0, s.studies[0], role, -1, 0)
      })
      .catch(() => {
        if (unit.isConnected && unit === panel)
          unit.insertAdjacentHTML('beforeend', '<button class="retryArt" data-id="retry">Retry art</button>')
      })
  }
}
