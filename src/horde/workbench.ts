import { enchantment } from './effects'
import { people } from './heroes'
import * as g from './tribe'
import * as w from './works'
import { btn, small, title, tip, face, group, num, action } from './markup'
export const workArt = (k: number) =>
  `<i aria-hidden="true" class="workArt row${Math.floor(k / 3)}" style="background-position-x:${(k % 3) * 50}%"></i>`
const slots = ['Claw', 'Shell', 'Spark']
function bill(s: g.Tribe, b: w.Bill) {
  const names = ['gold', 'salvage', ...g.supplies, ...w.rare]
  const held = [s.gold, s.salvage, ...s.stock, ...s.finds]
  return (
    '<div class="bill">' +
    [b.gold, b.salvage, ...b.stock, ...b.rare]
      .map((n, i) =>
        n
          ? `<span class="${held[i] < n ? 'short' : 'done'}">${held[i] < n ? num(held[i]) + '/' : '✓ '}${num(n)} ${names[i]}</span>`
          : '',
      )
      .join('') +
    '</div>'
  )
}
const choice = (k: number, selected: number, id: string, label: string) =>
  btn(id + k, workArt(k + (id === 'plot' ? 3 : 6)) + label, k === selected)
const farmLink = (s: g.Tribe, k: number) =>
  action(
    'source' + k,
    w.known(s, k) ? 'Hunt for ' + w.rare[k] : 'Investigate a rumour',
    w.zones[k] + ' · ' + s.finds[k] + ' stored',
  )
export function planning(s: g.Tribe, k: number) {
  const site = w.host[k],
    b = w.price(s, 'build', k)
  const host = g.sites[site],
    done = !!s.works[k]
  return (
    `<div class="council"><canvas data-gallery="-3" width="768" height="256"></canvas>` +
    title('The ridge above Kesh', s.works.filter(Boolean).length + '/3 landmarks') +
    '<div class="picks">' +
    w.creeds.map((name, i) => choice(i, k, 'plot', name)).join('') +
    '</div>' +
    '<div class="commission">' +
    title(w.creeds[k], w.focus[k]) +
    btn(
      'charter' + k,
      s.front < 1 ? 'Clear floor 1' : s.charter === k ? '✓ Active specialisation' : 'Choose ' + w.creeds[k],
      s.charter === k,
      s.front < 1,
    ) +
    small(
      s.charter < 0
        ? 'Choose one focus. Switch freely.'
        : 'One active focus · ' + w.creeds[s.charter] + '. Switching keeps your buildings.',
    ) +
    '</div>' +
    '<div class="commission">' +
    title(w.landmarks[k], w.lasting[k] + ' · permanent') +
    (done
      ? tip(w.origins[k])
      : small(
          host +
            ' stage III required · now ' +
            (g.available(s, site) ? s.upgrades[site] + 1 + '/5' : 'unbuilt'),
        ) +
        bill(s, b) +
        btn('construct' + k, b.lock || 'Commission ' + w.landmarks[k], false, !w.ready(s, b)) +
        (b.lock ? action('host' + k, 'Visit the ' + host, 'Build or improve the supporting room') : '') +
        (!s.finds[k] ? farmLink(s, k) : '')) +
    '</div></div>'
  )
}
export function hall(s: g.Tribe) {
  return (
    '<div class="lineages">' +
    w.kin
      .map((p, k) => {
        const b = w.price(s, 'kin', k),
          known = s.front >= p.gate
        const needsRoom = b.lock === 'Room needed'
        return (
          `<article class="commission"><div class="heir">${face(p.role)}<div><b>${g.troops[p.role]}</b>${small(g.roleInfo(p.role))}</div></div>` +
          (s.kin[k]
            ? tip(p.result) +
              (k < 3
                ? action(
                    'hero' + (k + 1),
                    people[k + 1].name + (s.heroes.joined[k + 1] ? ' · Council' : ' · Invite to council'),
                    people[k + 1].trade,
                  )
                : '') +
              btn('tab1', 'Joined · Manage warband')
            : !known
              ? small('Look for clues on floor ' + p.gate + ' · ' + g.routes[p.gate - 1].name)
              : tip(p.story) +
                small(
                  k === 3
                    ? 'One marching hobgoblin grows. One free goblin joins as a helper. Unlocks Fomirelin training.'
                    : 'Opens this role to free goblins and new recruits.',
                ) +
                bill(s, b) +
                (needsRoom
                  ? btn('buildings', 'Build the ' + g.buildings[p.room])
                  : b.lock
                    ? btn(b.lock.startsWith('Build') ? 'buildings' : 'tab1', b.lock)
                    : btn('meet' + k, p.task, false, !w.ready(s, b)))) +
          '</article>'
        )
      })
      .join('') +
    '</div>'
  )
}
export function craftedCard(s: g.Tribe, k: number) {
  const n = 20 + k,
    rank = s.crafted[k],
    t = g.treasures[n],
    current = s.shrine[k]
  const bonus = (value: number) =>
    '+' + value * t.bonus + (k === 2 ? ' points to rare chance' : '% ' + t.perk)
  return (
    title(
      t.name + ' · ' + (rank ? 'Rank ' + rank + '/3' : 'Unmade'),
      slots[k] + ' · Warren · ' + (rank ? bonus(rank) : bonus(1)) + ' on display',
    ) +
    tip(enchantment(n)) +
    (rank
      ? btn(
          'display' + n,
          current === n
            ? 'Remove from shrine'
            : 'Display on ' + slots[k] + (current < 0 ? '' : ' · replaces ' + g.treasures[current].name),
          current === n,
        )
      : '')
  )
}
export function workshop(s: g.Tribe, k: number) {
  if (!w.known(s, k))
    return title('The smith’s notebook', 'Recipes come from rare finds') + tip(w.clues[k]) + farmLink(s, k)
  const b = w.price(s, 'craft', k)
  return (
    '<div class="picks">' +
    w.crafts.map((name, i) => (w.known(s, i) ? choice(i, k, 'recipe', name) : '')).join('') +
    '</div>' +
    '<div class="commission">' +
    craftedCard(s, k) +
    (s.crafted[k] === 3
      ? tip('Masterwork · Pip has put the hammer away.')
      : bill(s, b) +
        (b.lock
          ? btn('buildings', b.lock)
          : btn(
              'forge' + k,
              s.crafted[k] ? 'Temper to rank ' + (s.crafted[k] + 1) : 'Forge ' + w.crafts[k],
              false,
              !w.ready(s, b),
            ))) +
    '</div>' +
    farmLink(s, k) +
    small('Every victory drops salvage. Display two Warren pieces to gain the shrine family bonus.') +
    (s.front ? btn('page2', 'Open the shrine') : '')
  )
}
export function hunting(s: g.Tribe, k: number) {
  const start = w.starts[k],
    end = w.ends[k],
    left = Math.max(1, w.limit(s) - s.misses[k])
  return (
    '<div class="picks">' +
    w.rare
      .map((x, i) =>
        s.front >= w.starts[i] || w.known(s, i)
          ? btn('source' + i, w.known(s, i) ? workArt(i) + x : w.zones[i], i === k)
          : '',
      )
      .join('') +
    '</div>' +
    title(w.zones[k], 'Guaranteed within ' + left + ' wins here') +
    (w.known(s, k)
      ? action('relic' + k, w.crafts[k], s.finds[k] + ' ' + w.rare[k] + ' stored · View recipe')
      : tip(w.clues[k])) +
    small('Each win rolls once. All floors here share the guarantee. A find restarts the count.') +
    '<div class="rail"><i style="width:' +
    (1 - left / w.limit(s)) * 100 +
    '%"></i></div>' +
    small(
      'Choose a patrol to stay on that floor. Normal wins drop 1–3 salvage, bosses 5–7.' +
        (s.works[0] ? ' Market adds 2.' : '') +
        (s.studies[11] ? ' Crews add 1.' : ''),
    ) +
    (s.contract >= 0
      ? tip('Finish or end your contract to start a hunt.')
      : s.farm >= 0
        ? btn('stopFarm', 'Stop farming · ' + g.routes[s.farm].name)
        : '') +
    (s.front < start
      ? btn('map', 'Reach floor ' + (start + 1))
      : g.routes
          .slice(start, Math.min(s.front, end) + 1)
          .map((r, i) => {
            const n = start + i
            return btn(
              'farm' + n,
              'F' +
                (n + 1) +
                ' · ' +
                r.enemy +
                small(w.chance(s, n) + '% per win' + (r.boss ? ' · Boss' : '')),
              s.farm === n,
              n > s.front || s.contract >= 0,
            )
          })
          .join('')) +
    group([btn('page0', 'Craft'), btn('unroll', 'Warren plan')])
  )
}

export function captain(s: g.Tribe) {
  const k = s.captain
  const upgrades = w.standards
    .slice(0, k)
    .map((p) => '<div class="earned">✓ ' + p.name + small(p.perk) + '</div>')
    .join('')
  const next = w.standards[k]
  if (!next) return title('Captain · All standards raised', 'All three effects remain active') + upgrades
  const b = w.price(s, 'standard', k)
  return (
    title(
      'Captain · ' + k + '/3',
      'Raise a standard to lead the march. Each upgrade keeps the earlier benefits.',
    ) +
    upgrades +
    '<div class="commission">' +
    title(next.name, next.perk) +
    tip(next.story) +
    bill(s, b) +
    btn('standard' + k, b.lock || 'Raise the ' + next.name, false, !w.ready(s, b)) +
    '</div>'
  )
}
