import { files, drillIndex } from './roster'
import { pinButton } from './ledger'
import * as g from './tribe'
import { branches, discoveries, requirement } from './discoveries'
import { action, btn, group, small, title, tip } from './markup'
import { icon } from './icons'

function leaf(s: g.Tribe, k: number) {
  const d = discoveries[k]
  const lock = requirement(s, k)
  const room = d.room ?? 0
  const cost = d.gold + ' gold' + (d.sigils ? ' · ' + d.sigils + ' Sigils' : '')
  const link =
    lock === 'room'
      ? btn('site' + (room + 3), 'Build ' + g.buildings[room] + ' →')
      : lock === 'kin'
        ? btn('kinhall', 'Meet ' + (d.kin ? 'bugbears' : 'hobgoblins') + ' →')
        : lock === 'cost' && d.sigils > s.stock[6] && !s.rooms[4]
          ? btn('site7', 'Build Scriptorium →')
          : btn(
              'study' + k,
              !lock
                ? 'Learn · ' + cost
                : lock === 'cost'
                  ? 'Need ' +
                    [
                      s.gold < d.gold ? d.gold - s.gold + ' gold' : '',
                      s.stock[6] < d.sigils ? d.sigils - s.stock[6] + ' Sigils' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : lock,
              false,
              !!lock,
            )
  return `<article class="leaf ${s.studies[k] ? 'learned' : ''}" id="leaf${k}"><b>${d.name}</b>${small(d.effect)}${s.studies[k] ? '<em>✓ Learned</em>' : link + pinButton(s, 'study', k)}</article>`
}
export function library(s: g.Tribe, index: number) {
  const branch = branches[index]
  const [root, a, b, end] = branch.path
  const choices = branches.map((item, i) => {
    const ready = item.path.some((k) => !requirement(s, k))
    return btn(
      'branch' + i,
      icon(item.icon) +
        item.name +
        small(
          item.path.filter((k) => s.studies[k]).length + '/' + item.path.length + (ready ? ' · Ready' : ''),
        ),
      i === index,
    )
  })
  return (
    '<div class="schools">' +
    choices.join('') +
    '</div>' +
    '<div class="folio">' +
    tip(branch.intro) +
    leaf(s, root) +
    '<div class="forkLabel">Learn either or both</div><div class="fork">' +
    leaf(s, a) +
    leaf(s, b) +
    '</div>' +
    '<div class="forkLabel">After either route</div>' +
    leaf(s, end) +
    (branch.path.length > 4
      ? title('Field study', 'After Shield drills and the Old Gate') +
        leaf(s, 13) +
        (s.studies[13] ? commandLink(s) : '')
      : '') +
    '</div>' +
    action(
      s.rooms[4] ? 'job6' : 'site7',
      s.rooms[4] ? 'Staff the Scriptorium' : 'Build the Scriptorium',
      'Runesmiths turn Steel into Sigils',
    ) +
    title('The Crown of Kesh', 'Shared milestone · 500 goblins and floor 20') +
    leaf(s, 5)
  )
}
const modes = ['Off', 'Hold', 'Challenge']
const progress = (s: g.Tribe) => g.strength(s) + ' / ' + g.rallyTarget(s) + ' slots'
export function commandLink(s: g.Tribe) {
  const boss = g.nextBoss(s)
  const state = !s.rooms[7]
    ? 'Build to set reinforcement targets'
    : boss < 0
      ? 'Kesh secured'
      : s.rally.paused
        ? 'Retries spent · Review orders'
        : s.rally.mode
          ? modes[s.rally.mode] + ' · ' + progress(s)
          : 'Set boss orders and retry limits'
  return action('command', 'Command tent', state)
}
function obstacle(s: g.Tribe, boss: number) {
  if (s.contract >= 0) return 'Orders wait until the contract ends.'
  if (s.farm >= 0) return 'Orders wait while farming. Stop farming to resume.'
  if (!s.patrol) return 'Return to Adventure and march to resume.'
  if (s.zone === boss) return 'In battle · Orders apply on defeat.'
  if (s.front < boss) return 'Clear floor ' + boss + ' to reach this boss.'
  if (s.zone !== boss - 1) return 'Patrol floor ' + boss + ' to recruit for this boss.'
  if (s.rally.paused) return 'Retry limit reached. Fen is holding here.'
  if (s.hungry) return 'The tribe needs food.'
  if (g.strength(s) < g.rallyTarget(s))
    return 'Waiting for ' + (g.rallyTarget(s) - g.strength(s)) + ' more warband slots.'
  if (!g.rallyReady(s)) return 'Recover to 80% HP before marching.'
  return s.rally.mode === 2 ? 'Ready · Fen will march after the next win.' : 'Ready · Waiting for your order.'
}
// Simulate a fresh opening using the same production and tactics as battle.
export function opening(s: g.Tribe, boss: number, formation: number, shrine = s.shrine) {
  const copy = {
    ...s,
    zone: boss,
    formation,
    shrine,
    patrol: true,
    rest: 0,
    contract: -1,
    farm: -1,
    turn: 0,
    order: -1,
    enemy: g.targetHP(boss),
  }
  copy.hp = g.maxHP(copy)
  let taken = 0,
    dealt = 0
  for (const hit of g.lookout(copy)) {
    taken += hit.taken
    dealt += hit.dealt
    if (hit.won || hit.down) break
  }
  return { taken, dealt: Math.min(g.targetHP(boss), dealt) }
}
function choir(s: g.Tribe, boss: number) {
  const row = (label: string, formation: number, shrine = s.shrine) => {
    const hit = opening(s, boss, formation, shrine)
    return '<tr><th scope="row">' + label + '</th><td>' + hit.taken + '</td><td>' + hit.dealt + '</td></tr>'
  }
  const line = g.active(s)
  const ranks = g.tactics
    .map((name, i) => (g.field(s) >= g.sizes[i] ? row((line === i ? '✓ ' : '') + name, i) : ''))
    .join('')
  // Prefer a single shelf change, using only pieces already owned.
  const owned = g.treasures.filter((t) => (t.id >= 20 ? s.crafted[t.id - 20] : g.has(s, t.id)))
  const pairs = owned.flatMap((a) =>
    owned.filter((b) => a.id < b.id && a.slot !== b.slot && a.clan === b.clan).map((b) => [a, b]),
  )
  const swaps = (pair: typeof owned) => pair.filter((t) => !s.shrine.includes(t.id)).length
  const pair = pairs.sort((a, b) => swaps(a) - swaps(b))[0]
  const trial = s.shrine.slice()
  if (pair) for (const t of pair) trial[t.slot] = t.id
  const compare = pair && swaps(pair) ? row(g.family[pair[0].clan] + ' pair', line, trial) : ''
  return (
    title(
      'Candle Choir',
      'First three beats at full health with current supplies and standing tactic. Damage before healing.',
    ) +
    '<table class="choir"><thead><tr><th>Formation</th><th>Taken</th><th>Dealt</th></tr></thead><tbody>' +
    ranks +
    compare +
    '</tbody></table>' +
    small(
      compare
        ? g.tactics[line] + ' with ' + pair.map((t) => t.name).join(' + ') + '. Preview only.'
        : g.synergy(s)
          ? 'Your shrine pair is included in every line.'
          : 'Collect two treasures of one family for different shelves to compare.',
    ) +
    group([btn('formation', 'Formation'), btn('shrine', 'Shrine')])
  )
}
export function tent(s: g.Tribe) {
  const r = s.rally,
    boss = g.nextBoss(s)
  if (!s.rooms[7])
    return (
      tip('Fen needs a map table to organise reinforcements before a boss.') +
      btn('site10', 'Build the Command tent →')
    )
  if (boss < 0)
    return (
      title('Kesh secured', 'All campaign bosses cleared. Contracts remain manual.') +
      btn('contracts', 'Open boss contracts')
    )
  const target = g.rallyTarget(s),
    fighters = g.strength(s)
  const capacity = Math.max(
    fighters,
    g.beds(s) -
      (s.river.trip?.crew ?? 0) -
      s.crew.reduce((a, b) => a + b, 0) -
      (s.intake ? s.reserveFree : 0),
  )
  const help =
    target > g.beds(s)
      ? action('buildings', 'Expand the Bunkhouse', g.beds(s) + ' beds · ' + target + ' slots needed')
      : target > capacity
        ? action('workers', 'Review workers', 'Jobs and reserves leave space for ' + capacity + ' slots')
        : !s.welcome || !s.intake || s.destination < 0
          ? action(
              'staff',
              'Set up reinforcements',
              'Enable Auto welcome, Auto jobs and a marching role in Intake',
            )
          : action(
              'staff',
              'Review intake',
              (g.troops[s.destination] ?? files[s.destination - drillIndex]?.name) +
                ' · ' +
                s.reserveFree +
                ' kept free',
            )
  return (
    '<div class="ordersBook">' +
    title('F' + (boss + 1) + ' · ' + g.routes[boss].enemy, progress(s)) +
    '<div class="rail"><i style="width:' +
    Math.min(100, (100 * fighters) / target) +
    '%"></i></div>' +
    group(modes.map((m, i) => btn('rally' + i, m, r.mode === i))) +
    tip(
      [
        'You choose when to attack. Retreat after three defeats.',
        'Patrol the previous floor. You choose when to attack. Fall back after one loss.',
        'After a win on the floor before a boss, attack if fed, at target strength and at 80% HP or more.',
      ][r.mode],
    ) +
    (r.mode
      ? '<b class="reportOrder">' +
        obstacle(s, boss) +
        '</b>' +
        (r.paused ? btn('rearm', 'Reset attempts and resume') : '') +
        (r.mode === 1 &&
        s.front === boss &&
        s.zone === boss - 1 &&
        s.farm < 0 &&
        s.contract < 0 &&
        g.rallyReady(s)
          ? btn('zone' + boss, 'Challenge ' + g.routes[boss].enemy)
          : '') +
        title('Warband slots', 'Each boss’s recommended slots plus ' + r.margin + ' extra.') +
        '<div class="adjust">' +
        btn('less25', '−25', false, !r.margin) +
        btn('less5', '−5', false, !r.margin) +
        '<b>' +
        target +
        '</b>' +
        btn('more5', '+5', false, target >= 600) +
        btn('more25', '+25', false, target >= 600) +
        '</div>' +
        (r.mode === 2
          ? title(
              'Retries after defeat',
              'Return to the previous floor to reinforce. Then hold when retries run out.',
            ) +
            group(
              [0, 1, 2].map((n) =>
                btn('attempts' + n, n === 0 ? 'None' : n === 1 ? 'Once' : 'Twice', r.retries === n),
              ),
            )
          : '') +
        small('Applies to uncleared bosses only. Farming and contracts take priority.') +
        (s.hungry || s.stock[2] < g.feast(s) + 2
          ? action('job2', 'Staff the fishing pool', 'Keep enough for the next meal and two Food per recruit')
          : '') +
        help
      : '') +
    (s.front === boss && s.zone !== boss - 1 && s.contract < 0 && s.farm < 0
      ? btn('zone' + (boss - 1), 'Patrol floor ' + boss + ' to reinforce')
      : '') +
    (s.studies[13]
      ? choir(s, boss)
      : action('discovery13', 'Study the Candle Choir', 'Compare the first three beats of this fight')) +
    btn('tab0', 'Return to Adventure') +
    btn('site10', 'Improve Command tent') +
    '</div>'
  )
}
