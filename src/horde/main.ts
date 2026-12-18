import { inspect } from './inspect'
import { directory, indexPage, sections as tabs, type Leaf } from './directory'
import { draft } from './terrain'
import * as atlas from './atlas'
import * as frontier from './frontier'
import * as expeditions from './expeditions'
import { reach } from './reach'
import * as fx from './effects'
import { census, stats } from './sheets'
import * as pip from './guide'
import { desk, deskLink } from './desk'
import * as civic from './civic'
import * as drills from './drills'
import { drillIndex } from './roster'
import * as river from './river'
import { quay, quayLink, news } from './quay'
import { scouting } from './scouting'
import * as heroes from './heroes'
import { link as heroLink, duty, fireside, requests, flags } from './fireside'
import { pinButton, toggle, tracker, progress, stores, workshopOrder, limits, supplyNote } from './ledger'
import { library, commandLink, tent } from './council'
import { branchOf } from './discoveries'
import * as w from './works'
import { num, small, face, btn, action, group, title, tip } from './markup'
import { captain, workArt, planning, workshop, hunting, hall, craftedCard } from './workbench'
import '@fontsource-variable/alegreya'
import './style.css'
import { chronicle, entries } from './chronicle'
import { icon } from './icons'
import { scene, animate, galleries, vaultStage } from './scene'
import * as g from './tribe'

let deskPage = 0,
  ruling = -1
let drill = 0,
  overwrite = -1
let riverPage = 0,
  letterPick = -1
const key = 'goblins-tribe-v1'
const app = document.querySelector<HTMLElement>('#app')!
const builtHere = new Set<number>()

const jobIcons = ['pick', 'tree', 'fish', 'hammer', 'pot', 'oil', 'star']
let s = g.found(Date.now()),
  tab = 0,
  page = 0,
  amount = 1,
  job = -1,
  gem = 0,
  plot = 0,
  journalFilter = 0,
  recipe = 0,
  hero = 0,
  tale = -1,
  pendingChoice = -1,
  branch = 0,
  details = false,
  map = false,
  unfolded = false,
  notice = '',
  muted = true,
  canSave = true
try {
  const raw = localStorage.getItem(key)
  if (raw) {
    const data = JSON.parse(raw)
    s = g.restore(data.tribe)
    muted = data.muted
  }
} catch {
  canSave = false
}
function save() {
  entries(s)
  try {
    if (canSave) localStorage.setItem(key, JSON.stringify({ tribe: s, muted }))
  } catch {
    canSave = false
  }
}
function catchUp() {
  const gold = s.gold,
    waiting = s.waiting,
    pop = s.pop
  const atSea = !!s.river.trip
  const oldStories = s.heroes.bonds.slice(),
    oldRanks = heroes.people.map((_, i) => heroes.rank(s, i))
  const salvage = s.salvage
  const n = g.settle(s, Date.now())
  if (n >= 15)
    notice =
      'Away ' +
      Math.round((n * 2) / 60) +
      ' min · +' +
      (s.gold - gold) +
      ' gold · +' +
      (s.salvage - salvage) +
      ' salvage · +' +
      (s.waiting - waiting + s.pop - pop) +
      ' arrivals · ' +
      g.free(s) +
      ' free' +
      (atSea && !s.river.trip ? ' · ' + news(s) : '') +
      heroes.people
        .map((a, i) => (oldRanks[i] < heroes.rank(s, i) ? ' · ' + a.name + ' rank ' + heroes.rank(s, i) : ''))
        .join('') +
      (s.heroes.bonds.some((b, i) => b >= heroes.trust && oldStories[i] < heroes.trust)
        ? ' · New story at the fire'
        : '')
  if (n) save()
  return n
}
const menuTabs = (list: string[]) =>
  '<div class="choices chapters">' +
  list.map((t, k) => btn('page' + k, t, k === (tab === 2 && page === 4 ? 0 : page))).join('') +
  '</div>'
const tally = () => g.ranks[g.rank(s)] + ' · ' + s.pop + ' / ' + g.beds(s) + ' beds'
const art = (n: number) =>
  n >= 20
    ? workArt(n - 14)
    : n < 0
      ? '<i class="vacant">+</i>'
      : `<i class="relic" style="background-position:${(n % 5) * 25}% ${(Math.floor(n / 5) * 100) / 3}%"></i>`
function header() {
  const stat = (name: string, value: string, id: string, desc: string) =>
    `<button data-id="${id}" title="Inspect ${desc}" aria-label="Inspect ${desc} · ${value}">${icon(name)}${value}</button>`
  return `${stat('tribe', s.pop + '/' + g.beds(s), 'inspect0', 'Population')}${stat('food', compact.format(s.stock[2]), 'inspect1', 'Food')}${stat('coin', compact.format(s.gold), 'inspect1', 'Gold')}<button data-id="settings" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path stroke-width="3" d="M12 0v4m0 16v4M0 12h4m16 0h4M3.5 3.5l3 3m11 11 3 3m-17 0 3-3m11-11 3-3"/></svg></button>`
}
function meter(label: string, v: number, max: number, foe = false) {
  return `<div class="vital ${foe ? 'vital-foe' : ''} ${v <= max * 0.25 ? 'critical' : ''}"><div class="vitalLabel"><b>${label}</b><span>${v}<em>/${max}</em></span></div><div class="vitalTrack" role="meter" aria-label="${label} health" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="${max}"><i style="width:${(v * 100) / max}%"></i></div>${s.world.fight ? '' : fx.tag(foe ? s.effects.foe : s.effects.band)}</div>`
}
function stageTop() {
  if (abroad()) {
    const f = s.world.fight
    return f
      ? '<div class="battleHealth">' +
          meter('Resolve', f.hp, 100) +
          '<b class="hpMark">VS</b>' +
          meter('Opposition', f.enemy, f.max, true) +
          '</div>'
      : '<div class="denTitle"><b>' +
          (page === 4 ? 'World map' : frontier.places[locationId].name) +
          '</b>' +
          small(page === 4 ? 'Brackenreach and Veyra' : frontier.places[locationId].folk) +
          '</div>'
  }
  const r = g.routes[s.zone]
  if (!tab && s.patrol && !s.rest)
    return (
      '<div class="battleHealth">' +
      meter(s.pop === 1 ? 'Founder' : 'Warband ×' + g.field(s), s.hp, g.maxHP(s)) +
      '<b class="hpMark">HP</b>' +
      meter(r.enemy, s.enemy, g.targetHP(s.zone, s.contract >= 0), true) +
      '</div>'
    )
  return (
    '<div class="denTitle"><b>' +
    (job === 11
      ? river.stages[s.river.level]
      : job === 10
        ? 'Kin Hall'
        : page === 0 && job >= 0
          ? g.sites[job + 1]
          : tab === 2
            ? page === 6
              ? 'Council chamber'
              : g.stageNames[0][s.upgrades[0]]
            : tab === 4
              ? ['The study', 'The Chief’s record', 'Settings'][page]
              : tab === 3
                ? ['The hiding place', 'Treasure room', 'The great vault'][vaultStage(s)]
                : tab === 1
                  ? page === 4
                    ? 'The Captain'
                    : 'Copper Kettle Inn'
                  : 'At the hearth') +
    '</b>' +
    small(tally()) +
    '</div>'
  )
}
function status() {
  if (abroad())
    return s.world.fight
      ? small(
          s.world.fight.mode === 'war'
            ? 'Warband · fight for the hearth'
            : s.world.fight.mode === 'siege'
              ? 'Horde invasion · commit reserves'
              : 'Raiding party · twelve slots',
        )
      : ''
  if (tab === 2 && page === 6)
    return title(
      ['Chief’s Desk', 'Society', 'Repeat orders', 'River buyers', 'Boat fittings'][deskPage],
      g.free(s) + ' free · ' + civic.morale(s) + '/3 morale · ' + civic.standing(s) + ' standing',
    )
  if (job === 11) return title('Kesh · River quay', news(s))
  if (tab === 1 && page === 5)
    return title(
      'Heroes · Assigned posts',
      heroes.posts
        .map((post, j) => post + ' · ' + (heroes.people[s.heroes.posts[j]]?.name ?? 'Open'))
        .join(' / '),
    )

  if (job === 9)
    return title('Boss orders', s.rooms[7] ? 'Set reinforcements and retries' : 'Build the Command tent')
  if (job === 10)
    return title('Kin Hall · ' + (1 + s.kin.filter(Boolean).length) + '/5', 'Each alliance expands the hall')
  if (tab === 4 && page === 0)
    return title(num(s.gold) + ' gold · ' + num(s.stock[6]) + ' Sigils', 'Research benefits the whole tribe')
  if (tab === 3) return title(num(s.salvage) + ' salvage', s.lastFind || 'Defeat enemies to gather materials')
  if (tab === 2 && page === 1)
    return title(
      'Building materials',
      num(s.stock[0]) + ' Copper · ' + num(s.stock[1]) + ' Oak · ' + num(s.stock[3]) + ' Steel',
    )
  if (tab === 2 && job >= 0 && !g.available(s, job + 1))
    return title(g.sites[job + 1] + ' · planned', 'Build this room to assign workers')
  if (tab === 2 && job >= 0)
    return title(
      g.work[job] + ' · ' + s.crew[job] + ' assigned',
      !g.output(s, job) ? supplyNote(s, job) : g.stockLabel(s, job),
    )
  if (tab)
    return title(
      'Chief Lv ' + g.chief(s) + ' · ' + g.ranks[g.rank(s)],
      g.field(s) +
        ' marching · ' +
        s.crew.reduce((a, b) => a + b, 0) +
        (s.river.trip ? ' working · ' + s.river.trip.crew + ' sailing' : ' working') +
        ' · ' +
        g.free(s) +
        ' free · ' +
        g.wounded(s) +
        ' hurt',
    )
  return `<div class="training"><div><b>${s.patrol ? (s.rest ? 'Regrouping' : g.field(s) + ' marching · ' + g.tactics[g.active(s)]) : 'At the hearth'}</b>${small(s.last)}</div>${btn('rest', s.patrol ? 'Retreat' : 'March')}<progress aria-label="Next turn" max="${g.beat}"></progress></div>`
}
function nextStep() {
  const n = g.recruitable(s)
  if (s.pop === 1 && !s.patrol) return tip('Tap March to send the Chief down the Wet Stairs.')
  if (s.pop === 1)
    return tip(
      'Your little plains tribe never got first pick. Now Kesh has found a dungeon and you’re first in line. Beat the rat to rescue Pip.',
    )
  if (s.hungry) return action('food', 'Empty pantry · −30% power', 'Send goblins fishing at the Den')
  if (s.pop === 2 && g.free(s))
    return action('tab1', 'Your first recruit is ready', 'Assign your first raider or worker', true)
  if (n)
    return action(
      'recruit',
      'Welcome ' + n + ' goblin' + (n === 1 ? '' : 's'),
      s.waiting + ' waiting · costs ' + n * 2 + ' food',
      true,
    )
  if (s.waiting && s.pop === g.beds(s) && s.pop < 600)
    return action('buildings', 'Build more beds', s.waiting + ' waiting · expand the Bunkhouse')
  if (s.waiting && s.stock[2] < 2 && s.pop < 600)
    return action('food', 'Feed the new arrivals', 'Two food per recruit · visit the fishers')
  if (g.free(s))
    return action('tab1', g.free(s) + ' goblins looking for work', 'Assign to the warband or the Den')
  return ''
}
const policies = ['', 'Guard', 'Balanced', 'Bold']
const plans = [
  '',
  'Reduce heavy damage by 80%.',
  'Heal below 45% HP, otherwise block 80%.',
  'Double your attack on heavy turns.',
]
function ordersPanel() {
  const turns = g.lookout(s)
  const index = 2 - (s.turn % 3)
  const due = g.impact(s)
  const brace = g.lookout({ ...s, order: 0 })[index]
  const show = !brace.won && !turns.slice(0, index).some((t) => t.won || t.down || t.resting)
  const first = turns[0]
  const line = first.won
    ? 'Finishing blow · no retaliation'
    : first.down
      ? 'Lethal hit incoming'
      : (index ? 'Next hit · Deal ' : 'Heavy hit · Deal ') + first.dealt + ' · Take ' + first.taken + ' HP'
  let choice = ''
  if (show) {
    const outcome = (k: number) => {
      const hit = k ? g.lookout({ ...s, order: k })[index] : brace
      const label = k ? 'Counter' : 'Brace'
      const result = hit.won
        ? 'Finish · no hit'
        : hit.down
          ? 'Defeat · −' + hit.taken + ' HP'
          : 'Deal ' + hit.dealt + ' · ' + hit.hp + ' HP left'
      return btn((k ? 'counter' : 'brace') + due, label + small(result), s.order === k)
    }
    const move =
      (g.routes[s.zone].signature || 'Heavy hit') + (fx.threats[s.zone] ? ' · ' + fx.threats[s.zone] : '')
    choice =
      `<div class="windup${g.routes[s.zone].boss || s.contract >= 0 ? ' peril' : ''}"><div><b>${move} in</b><strong data-clock="${due}"></strong></div>` +
      group([outcome(0), outcome(1)]) +
      small(
        s.order >= 0
          ? (s.order ? 'Counter' : 'Brace') + ' set · Tap again for auto'
          : 'Next heavy hit · auto-' +
              g.orders[turns[index].order].toLowerCase() +
              ' · ' +
              (turns[index].won ? 'Finish' : 'Take ' + turns[index].taken),
      ) +
      '</div>'
  }
  const more = details
    ? '<div class="forecast">' +
      turns
        .map(
          (t, i) =>
            `<div class="turn ${t.down ? 'fatal' : t.heavy ? 'danger' : t.won ? 'finish' : ''}"><span>${['Next', 'Turn 2', 'Turn 3'][i]}</span><b>${t.resting ? 'Rest' : t.won ? 'Finish' : t.down ? 'Defeat' : t.heavy ? (s.order === 0 ? 'Brace' : s.order === 1 ? 'Counter' : g.orders[t.order]) : 'Attack'}</b><span>Deal ${t.dealt}<br>Take ${t.taken}</span><small>${t.hp} HP left</small></div>`,
        )
        .join('') +
      '</div>'
    : ''
  return (
    '<div class="orders">' +
    choice +
    '<button class="peek" data-id="details" aria-expanded="' +
    details +
    '">' +
    line +
    '<span>' +
    (details ? 'Hide ↑' : 'Tactics ↓') +
    '</span></button>' +
    more +
    (details
      ? title('Standing tactic', 'For heavy hits you leave to the warband') +
        group([1, 2, 3].map((k) => btn('policy' + k, policies[k], s.policy === k))) +
        small(plans[s.policy]) +
        stats(s)
      : small('Auto · ' + policies[s.policy] + (show ? '' : ' · Watch for a heavy hit to intervene.'))) +
    '</div>'
  )
}
function clock() {
  const timer = app.querySelector<HTMLElement>('[data-clock]')
  if (timer)
    timer.textContent =
      (Math.max(0, (Number(timer.dataset.clock) - s.ticks) * g.beat - (Date.now() - s.time)) / 1000).toFixed(
        1,
      ) + 's'
}
let locationId = 0,
  cityPage = 0,
  pact = -1
function abroad() {
  return !tab && !unfolded && (page === 4 || page === 5 || !!s.world.fight)
}
function onSite() {
  return s.world.fight?.at ?? (page === 5 ? locationId : 0)
}
let mapScale = 0
let tour = -1
let bandSheet = false
let asked = -1
function adventure() {
  if (s.world.fight) return atlas.clash(s)
  if (page === 4) return atlas.chart(s, mapScale)
  if (page === 5) return atlas.city(s, locationId, cityPage, pact)
  if (map && page === 3) return contractBoard()
  if (map)
    return (
      action('worldMap', 'World map · Brackenreach', 'Raid, negotiate or invade') +
      title('Kesh · Dungeon patrol', 'Choose a floor beneath the city to patrol.') +
      btn('map', '← Back to patrol') +
      quayLink(s) +
      commandLink(s) +
      contractLink() +
      btn(
        'auto',
        'March on after clearing · ' +
          (s.auto ? 'On' : 'Off') +
          small(s.rally.mode === 2 ? 'Command tent handles bosses' : 'Stops before bosses'),
        s.auto,
      ) +
      g.routes
        .map(
          (r, n) =>
            (n === 0 || g.routes[n - 1].region !== r.region
              ? '<div class="route ' +
                (n > s.front ? 'unseen' : '') +
                '" style="background-position:' +
                (r.region % 2) * 100 +
                '% ' +
                (Math.floor(r.region / 2) * 100) / 3 +
                '%"></div><h2>' +
                [
                  'Drowned Cellars',
                  'Understreet',
                  'Sunken Chapel',
                  'Bell Tower',
                  'Poison Gardens',
                  'The Orchard',
                ][r.region] +
                '</h2>'
              : '') +
            btn(
              'zone' + n,
              n +
                1 +
                ' · ' +
                r.name +
                small(
                  (g.has(s, n) ? 'Cleared' : n > s.front ? 'Locked' : s.wins[n] + '/' + g.goals[n]) +
                    ' · ' +
                    r.enemy +
                    ' · ' +
                    g.suggested[n] +
                    ' slots',
                ),
              n === s.zone,
              n > s.front,
            ),
        )
        .join('')
    )
  const r = g.routes[s.zone],
    next = g.has(s, s.zone) && s.zone < g.routes.length - 1,
    target = next ? s.zone + 1 : s.zone
  const fight = s.patrol && !s.rest
  return (
    (fight
      ? ordersPanel()
      : s.rest
        ? tip('Recovering · ' + g.regroup(s) * 2 + 's. The Den keeps working.')
        : action('march', 'Return to the fight', 'The Den keeps working')) +
    '<div class="choices chapters expeditions">' +
    btn('map', 'Floors') +
    btn('visit0', 'Kesh raids') +
    btn('worldMap', 'World map') +
    '</div>' +
    (!details ? pip.lesson(s) : '') +
    `<div class="spread"><div><div class="eyebrow">${r.boss ? 'Boss' : 'Floor'} ${s.zone + 1} · ${r.dungeon}</div><h1>${r.name}</h1></div></div>
 <div class="rail"><i style="width:${100 * Math.min(s.wins[s.zone] / g.goals[s.zone], 1)}%"></i></div>
 <div class="facts"><span>${g.has(s, s.zone) ? '✓ Cleared' : s.wins[s.zone] + ' / ' + g.goals[s.zone] + ' wins'}</span><span>${g.power(s)} power · ${g.guard(s)} guard</span></div>` +
    tracker(s) +
    drills.report(s) +
    (s.contract >= 0
      ? action('abandon', 'End contract · ' + g.contracts[s.contract].name, g.contracts[s.contract].rule)
      : '') +
    (g.hazard(s)
      ? '<button class="hazard" data-id="' +
        (s.zone < 8 ? 'formation' : s.zone < 14 ? 'shrine' : 'job5') +
        '">' +
        icon(s.zone < 8 ? 'crest' : s.zone < 14 ? 'star' : 'oil') +
        '<span>' +
        g.hazard(s) +
        '</span>' +
        icon('arrow') +
        '</button>'
      : '') +
    (s.farm >= 0
      ? action(
          'stopFarm',
          'Stop farming · ' + w.rare[w.region(s.zone)],
          (s.zone + 1 === s.front && s.front < g.routes.length
            ? g.strength(s) + ' / ' + g.suggested[s.front] + ' slots for floor ' + (s.front + 1) + ' · '
            : '') + (s.lastFind || 'Repeating this floor'),
        ) + btn('relic' + w.region(s.zone), 'Craft with finds · ' + s.finds[w.region(s.zone)] + ' stored')
      : '') +
    (s.rooms[7] && s.contract < 0 && s.farm < 0 && g.routes[target].boss && !g.has(s, target)
      ? commandLink(s)
      : '') +
    (target > 0 &&
    s.contract < 0 &&
    s.farm < 0 &&
    s.patrol &&
    g.strength(s) < g.suggested[target] &&
    (s.streak || g.routes[target].boss)
      ? action(
          'farm' + (target - 1),
          'Regroup on floor ' + target + ' · ' + g.routes[target - 1].enemy,
          g.strength(s) +
            ' slots · recruit toward ' +
            g.suggested[target] +
            ' before ' +
            g.routes[target].enemy,
        )
      : '') +
    (next && s.contract < 0 && s.farm < 0
      ? scouting(s, target, asked) +
        action(
          'zone' + target,
          (g.routes[target].boss ? 'Challenge ' : 'Travel to ') + g.routes[target].name,
          g.suggested[target] + ' slots recommended · ' + g.routes[target].enemy,
          true,
        )
      : '') +
    (s.contract < 0 && s.front === g.routes.length && s.zone === g.routes.length - 1
      ? tip(
          s.studies[5]
            ? 'Kesh’s dungeon is clear. Visit Saltwick on the world map to arrange passage to Ivara.'
            : 'The Orchard is clear. Raise 500 goblins and forge the Crown in Council → Research.',
        )
      : '') +
    (s.river.unread || s.front === 20 || (s.front === 8 && !s.river.visits[0]) ? quayLink(s) : '') +
    (s.front >= 8 && s.contract < 0 ? contractLink() : '') +
    nextStep() +
    duty(s, 0) +
    (s.farm < 0 && g.strength(s) < g.suggested[target]
      ? action(
          'tab1',
          'Reinforce the warband',
          g.strength(s) + ' slots · aim for ' + g.suggested[target] + ' on floor ' + (target + 1),
        )
      : '') +
    action('formation', 'Formation · ' + g.tactics[g.active(s)], g.tacticsText[g.active(s)]) +
    (s.front >= 5 ? action('kinhall', 'Kin Hall', 'Meet Fen’s companions and study new lineages') : '')
  )
}
function units(combat: boolean, indices: number[]) {
  return (
    '<div class="assignments">' +
    indices
      .map((k) => {
        const room = g.required(k, combat),
          lock =
            combat && k >= 4 && !s.kin[w.kin.findIndex((x) => x.role === k)]
              ? 'Kin Hall'
              : room && !s.rooms[room]
                ? g.buildings[room]
                : combat && s.front < g.drill[k]
                  ? 'Floor ' + g.drill[k]
                  : ''
        const count = (combat ? s.army : s.crew)[k]
        return `<div class="assignment ${count ? 'staffed' : ''}"><span class="portrait">${combat ? face(k) : icon(jobIcons[k])}</span><div><b>${count ? '✓ ' : ''}${(combat ? g.troops : g.work)[k]} · ${count}</b>${small(combat ? g.roleInfo(k) : '+' + g.output(s, k) + ' ' + g.supplies[k] + ' / beat')}</div>${lock ? btn(lock === 'Kin Hall' ? 'kinhall' : room && !s.rooms[room] ? 'buildings' : 'map', lock + ' →') : btn('minus' + k, '−', false, !count, 'Release ' + (combat ? g.troops : g.work)[k]) + btn('plus' + k, '+', false, g.free(s) < (combat ? g.slots[k] : 1), 'Assign ' + (combat ? g.troops : g.work)[k])}</div>`
      })
      .join('') +
    '</div>'
  )
}
function contractLink() {
  const count = s.seals.filter(Boolean).length
  return action(
    'contracts',
    'Boss contracts · ' + count + '/3',
    s.front < 8
      ? 'Clear the Old Gate to open the first contract'
      : 'Optional rematches · permanent tribe rewards',
  )
}
function contractBoard() {
  return (
    btn('backMap', '← Dungeon floors') +
    title('Boss contracts', s.seals.filter(Boolean).length + ' of 3 seals') +
    tip(
      'One rematch at 150% HP. Earn a permanent seal or rest for 8s without wounds. Patrol continues on that floor.',
    ) +
    g.contracts
      .map((c, k) => {
        const locked = !g.has(s, c.zone)
        return (
          `<article class="contract"><div class="eyebrow">Floor ${c.zone + 1} · ${g.routes[c.zone].enemy}</div><h2>${c.name}</h2>${small(c.rule)}<b>${icon('star')}${c.prize}</b>` +
          (s.seals[k]
            ? '<strong class="done">✓ Earned</strong>'
            : btn(
                'trial' + k,
                locked
                  ? 'Clear floor ' + (c.zone + 1)
                  : s.rest
                    ? 'Recovering'
                    : s.contract >= 0
                      ? 'Contract active'
                      : 'Accept · ' + num(g.targetHP(c.zone, true)) + ' HP',
                false,
                locked || !!s.rest || s.contract >= 0,
              )) +
          '</article>'
        )
      })
      .join('')
  )
}
function intake() {
  const preview = structuredClone(s)
  g.applyStaffing(preview)
  const count = g.free(s) - g.free(preview)
  const counter = (i: number, label: string, value: number, note: string) =>
    '<div class="target">' +
    (i === 7
      ? ''
      : btn('firstJob' + i, s.firstJob === i ? '★' : '☆', s.firstJob === i, false, 'Prioritise ' + label)) +
    '<div><b>' +
    label +
    '</b>' +
    small(note) +
    '</div>' +
    btn('lower' + i, '−', false, !value, 'Lower ' + label) +
    '<b>' +
    value +
    '</b>' +
    btn('raise' + i, '+', false, value >= 600, 'Raise ' + label) +
    '</div>'
  return (
    (s.rooms[7] ? commandLink(s) : '') +
    title('New arrivals', g.free(s) + ' free · ' + g.field(s) + ' marching') +
    group([
      btn('intake', 'Auto jobs · ' + (s.intake ? 'On' : 'Off'), s.intake),
      btn('welcome', 'Auto welcome · ' + (s.welcome ? 'On' : 'Off'), s.welcome),
    ]) +
    tip(
      'Welcome spends 2 food per recruit after setting supper aside. Auto jobs fills targets from the top. Nobody changes jobs.',
    ) +
    counter(7, 'Keep free', s.reserveFree, 'Set aside before filling jobs') +
    (count
      ? action(
          'fill',
          'Assign ' + count + ' now',
          g.field(preview) + ' will march · ' + g.free(preview) + ' left free',
          true,
        )
      : title('No assignments pending', 'Set targets below or choose a marching role.')) +
    title(
      'Worker targets',
      'Star a job to fill it first. Presets replace targets, including jobs in future rooms.',
    ) +
    group([btn('camp', 'Camp'), btn('warren', 'Warren'), btn('copyCrew', 'Copy crew')]) +
    g
      .jobOrder(s)
      .map((k) =>
        g.unlocked(s, false, k)
          ? counter(
              k,
              g.work[k],
              s.staffing[k],
              s.crew[k] + ' working' + (preview.crew[k] > s.crew[k] ? ' → ' + preview.crew[k] : ''),
            )
          : '',
      )
      .join('') +
    title('Remaining recruits', 'Choose a marching role or keep them free') +
    '<div class="destinations">' +
    btn('keep', 'Stay free', s.destination < 0) +
    drills.intakeFiles(s) +
    g.troops
      .map((x, k) =>
        g.unlocked(s, true, k)
          ? btn('dest' + k, x + (g.slots[k] > 1 ? ' · ' + g.slots[k] + ' slots' : ''), k === s.destination)
          : '',
      )
      .join('') +
    '</div>' +
    btn('fill', count ? 'Assign ' + count + ' now' : 'No open assignments', false, !count)
  )
}
function steps() {
  return (
    '<div class="steps"><b>' +
    g.free(s) +
    ' free</b>' +
    [1, 5, 25, 600].map((n) => btn('amount' + n, n === 600 ? 'All' : String(n), n === amount)).join('') +
    '</div>'
  )
}
function tribe() {
  if (page === 9) return atlas.classes(s)
  if (page === 8) return atlas.companions(s)
  if (page === 7) return reach(s, mapScale)
  if (page === 6) return drills.board(s, drill, overwrite)
  if (page === 5) return fireside(s, hero, tale, pendingChoice)
  const sub = menuTabs(['Warband', 'Workers', 'Tactics', 'Intake'])
  if (page === 4) return sub + captain(s) + flags(s) + btn('page0', 'Back to warband')
  if (page === 3) return sub + intake()
  if (page === 2)
    return (
      sub +
      (s.rooms[5] ? action('drills', 'Drill yard', 'Compare lineups and recall saved rolls') : '') +
      title('Battle lines', g.field(s) + ' fighters · Helpers sit out') +
      g.tactics
        .map((t, n) =>
          btn(
            'line' + n,
            t + ' · ' + g.sizes[n] + ' needed' + small(g.tacticsText[n]),
            g.active(s) === n,
            g.field(s) < g.sizes[n],
          ),
        )
        .join('') +
      title('Standing tactic', 'Used on heavy hits unless you intervene.') +
      [1, 2, 3].map((k) => btn('policy' + k, policies[k] + small(plans[k]), s.policy === k)).join('') +
      drills.recovery(s)
    )
  return (
    sub +
    (!page
      ? '<div class="rosterLinks">' +
        btn('heroes', 'Heroes' + small(s.heroes.joined.filter(Boolean).length + ' / 4')) +
        btn('captain', 'Captain' + small(s.captain ? w.standards[s.captain - 1].name : 'Upgrades')) +
        btn('reach', 'Reach' + small('Territory')) +
        '</div>'
      : '') +
    (!page
      ? census(s) +
        (s.front >= 3
          ? action(
              'page9',
              'Hearth callings',
              frontier.callings[s.world.calling]?.[0] ?? 'Teach a marching fighter',
            )
          : '') +
        atlas.muster(s) +
        (bandSheet ? stats(s, false) : '') +
        heroLink(s)
      : '') +
    (!page && s.rooms[5]
      ? action(
          'drills',
          'Drill yard',
          g.power(s) + ' power · ' + g.guard(s) + ' guard · Refit or save a line',
        )
      : '') +
    (s.waiting && !g.recruitable(s) ? small(s.waiting + ' waiting outside') : '') +
    (g.recruitable(s)
      ? action('recruit', 'Welcome ' + g.recruitable(s), 'Two food per recruit', true)
      : s.pop === g.beds(s) && s.pop < 600
        ? action('buildings', 'More beds needed', 'Expand the Bunkhouse at the Den')
        : s.waiting && s.stock[2] < 2
          ? action('food', 'Need food', 'Assign fishers at the Den')
          : '') +
    (!page && s.front >= 5
      ? title(
          g.field(s) + ' fighting · ' + g.strength(s) + ' slots',
          'Each slot takes one goblin. Helpers carry kit and stay with the wounded.',
        )
      : '') +
    steps() +
    units(
      page === 0,
      (page === 0 ? g.troops : g.work).map((_, n) => n),
    ) +
    btn(
      'welcome',
      'Welcome on victory · ' +
        (s.welcome ? 'On' : 'Off') +
        small('Invite waiting goblins if the next meal is covered'),
      s.welcome,
    ) +
    tip(
      page
        ? 'Workers keep producing while the warband fights. Release them with − to change jobs.'
        : 'The Chief leads for free. Use − to bring troops home. Wounded fighters return to their old jobs.',
    ) +
    action(
      page ? 'stores' : 'tab0',
      page ? 'Den stores' : 'Return to patrol',
      page ? 'Check production, usage and limits' : 'View the warband',
    )
  )
}
function materials(cost: number[]) {
  const stock = [s.stock[0], s.stock[1], s.gold, s.stock[3]]
  const names = ['Copper', 'Oak', 'gold', 'Steel']
  return (
    '<div class="bill">' +
    cost
      .map((n, k) =>
        !n
          ? ''
          : `<span class="${stock[k] < n ? 'short' : 'done'}">${stock[k] < n ? stock[k] + '/' : '✓ '}${n} ${names[k]}</span>`,
      )
      .join('') +
    '</div>'
  )
}
const siteName = (i: number) => (i === 4 ? 'Foundry' : g.sites[i])
function upgrade(i: number) {
  const tier = s.upgrades[i],
    { ore, oak, gold, gate, ready } = g.plan(s, i)
  const benefit =
    i === 0
      ? '+4 max HP'
      : i === 8
        ? '+2 power'
        : i === 9
          ? '+1 recovery per treatment'
          : i === 10
            ? '+1 guard'
            : 'One extra worker’s output while staffed'
  const next = g.stageNames[i][tier + 1]
  const portrait = (stage: number) =>
    `<div><canvas aria-hidden="true" width="384" height="128" data-gallery="${i}" data-level="${stage}"></canvas><small>${stage === tier ? 'Now' : 'Next'} · ${stage + 1}/5</small><b>${g.stageNames[i][stage]}</b></div>`
  return (
    `<article class="project renovation" id="building${i > 3 ? i - 3 : '-site-' + i}"><div class="projectName"><b>${siteName(i)}</b>${next ? pinButton(s, 'upgrade', i) : ''}</div><div class="compare">${portrait(tier)}${next ? '<span>→</span>' + portrait(tier + 1) : ''}</div>` +
    (next
      ? small(benefit) +
        materials([ore, oak, gold]) +
        btn('improve' + i, s.front < gate ? 'Clear floor ' + gate : 'Upgrade ' + siteName(i), false, !ready)
      : '<em>✓ Fully upgraded</em>') +
    (i === 10 ? btn('command', 'Set boss orders →') : '') +
    '</article>'
  )
}
function construction() {
  const project = (k: number) => {
    if (builtHere.has(k))
      return (
        '<div class="receipt">' +
        action(
          'site' + (k + 3),
          '✓ ' + g.buildings[k] + ' built',
          'Stage ' + (s.upgrades[k + 3] + 1) + ' of 5 · View upgrades',
        ) +
        '</div>'
      )
    const [ore, wood, gold, steel, gate] = g.price(s, k)
    const name = g.buildings[k]
    const sketch = k ? 0 : [0, 1, 3, 4][Math.min(3, Math.floor(s.rooms[0] / 2))]
    const tile = k ? k + 3 : 11
    const cap = k === 0 && s.rooms[0] === g.bunks.length - 1
    const available =
      s.front >= gate && s.stock[0] >= ore && s.stock[1] >= wood && s.gold >= gold && s.stock[3] >= steel
    const label = k ? 'Build ' + name : 'Expand to ' + g.bunks[s.rooms[0] + 1] + ' beds'
    return (
      `<article class="project blueprint" id="building${k}"><div class="proposal"><i aria-hidden="true" class="sketch tier${sketch}" style="background-position:${(tile % 2) * 100}% ${Math.floor(tile / 2) * 20}%"></i><div><b>${name}</b>${small(k ? g.benefits[k] : g.beds(s) + ' beds · ' + s.waiting + ' waiting')}</div>${cap ? '' : pinButton(s, 'build', k)}</div>` +
      (cap
        ? '<em>✓ All 600 beds built</em>'
        : materials([ore, wood, gold, steel]) +
          btn('build' + k, s.front < gate ? 'Clear floor ' + gate : label, false, !available)) +
      '</article>'
    )
  }
  const pending = g.buildings.map((_, k) => k).filter((k) => k && !s.rooms[k])
  const opened = g.sites.map((_, i) => i).filter((i) => g.available(s, i))
  return (
    '<div class="jump">' +
    btn('newRooms', 'New rooms · ' + pending.length) +
    btn('existing', 'Upgrades · ' + opened.filter((i) => s.upgrades[i] < 4).length) +
    '</div>' +
    project(0) +
    '<div id="newRooms">' +
    title('New rooms', pending.length ? 'Construction opens a new room at stage 1.' : 'All rooms built') +
    '</div>' +
    g.buildings.map((_, k) => (k && (!s.rooms[k] || builtHere.has(k)) ? project(k) : '')).join('') +
    '<div id="existing">' +
    title('Room upgrades', 'Improve a room through five stages.') +
    '</div>' +
    opened.map((i) => upgrade(i)).join('') +
    action('workers', 'Assign workers', 'Mine Copper, cut Oak and forge Steel')
  )
}
function warren() {
  const cutaway = s.depths.map((i) => {
    const name = siteName(i)
    return `<button class="gallery" data-id="${i === 10 ? 'command' : i < 8 ? 'job' + i + 'x' : 'site' + i}"><canvas data-gallery="${i}" width="768" height="256"></canvas><span>${name} · ${s.upgrades[i] + 1}/5</span><em>${g.stageNames[i][s.upgrades[i]]} ›</em>${i < 8 ? small(s.crew[i - 1] + ' assigned') : ''}</button>`
  })
  const next = g.sites.findIndex((_, i) => i > 0 && !s.depths.includes(i))
  return (
    `<div class="depths ${cutaway.length ? 'dug' : ''}">` +
    (cutaway.length
      ? `<i class="lift" aria-hidden="true" style="--trip:${4 + cutaway.length * 2}s;--turn:${cutaway.length * 1.8}turn"><b></b><i></i></i>`
      : '') +
    cutaway.join('') +
    (next < 0
      ? ''
      : `<button class="plan" data-id="${next < 4 ? 'job' + next + 'x' : 'buildings'}">${icon(jobIcons[next - 1] ?? 'hammer')}Plan the ${g.sites[next]}${small(next < 4 ? 'Send a worker to open this site' : 'See building costs')} </button>`) +
    '</div>'
  )
}
function tapestry() {
  return (
    deskLink(s) +
    '<div class="atlas">' +
    planning(s, plot) +
    '<div class="cutaway">' +
    title('Warren rooms', s.depths.length + ' galleries') +
    warren() +
    quayLink(s, true) +
    action('kinhall', 'Kin Hall', 'New allies and experiments') +
    '</div></div>'
  )
}
function councilTabs(current: number) {
  return (
    '<div class="choices chapters councilTabs">' +
    ['Desk', 'Society', 'Trade', 'Research', ...(s.front >= 8 ? ['River'] : [])]
      .map((x, i) => btn(i === 4 ? 'quay' : i === 3 ? 'library' : 'desk' + i, x, i === current))
      .join('') +
    '</div>'
  )
}
function den() {
  const sub = menuTabs(['Rooms', 'Build', 'Stores', 'Kin Hall'])
  if (page === 6) return councilTabs(Math.min(2, deskPage)) + desk(s, deskPage, ruling)
  if (page === 5) return councilTabs(4) + quay(s, riverPage, letterPick)
  if (page === 4) return sub + tent(s)
  if (page === 3) return sub + hall(s)
  if (page === 1) return sub + construction()
  if (page === 2) return sub + stores(s, jobIcons) + duty(s, 1)
  const doors = ['Hearth', 'Mine', 'Yard', 'Pool', 'Forge', 'Kitchen', 'Still', 'Runes']
  return (
    sub +
    (job < 0
      ? '<div class="rosterLinks">' +
        btn('unroll', icon('den') + 'Warren plan') +
        btn('command', icon('crest') + 'Boss orders') +
        '</div>'
      : '') +
    '<div class="doors burrows">' +
    doors
      .map((d, k) =>
        btn(
          'job' + k + 'x',
          `<i class="door tier${s.upgrades[k]} ${!g.available(s, k) ? 'unseen' : ''}" style="background-position:${(k % 2) * 100}% ${(Math.floor(k / 2) * 100) / (s.upgrades[k] === 2 ? 3 : 5)}%"></i>${d}` +
            small(k ? (!g.available(s, k) ? 'Plan' : s.crew[k - 1] + ' assigned') : 'Home'),
          job === k - 1,
        ),
      )
      .join('') +
    '</div>' +
    (job < 0
      ? upgrade(0) +
        title(
          'Hearth · ' + g.ranks[g.rank(s)],
          g.beds(s) - s.pop + ' empty beds · ' + s.waiting + ' waiting',
        ) +
        tip(
          'Every 20 seconds your tribe eats ' +
            g.feast(s) +
            ' food. Gather Oak and Copper to build more beds.',
        ) +
        nextStep() +
        action('page1', 'Expand the Den', 'Bunks, workshops and training') +
        warren() +
        title('Council links', 'Trade and requests') +
        deskLink(s) +
        quayLink(s, true)
      : steps() +
        units(false, [job]) +
        requests(s, job) +
        workshopOrder(s, job) +
        (g.available(s, job + 1) ? upgrade(job + 1) : '') +
        tip(
          job >= 3
            ? g.benefits[job - 2] +
                '. Keep in reserve · ' +
                g.recipes[job]
                  .flatMap((cost, k) => (cost ? [g.reserve(s, k) + ' ' + g.supplies[k]] : []))
                  .join(' · ')
            : 'Assign goblins here to produce ' + g.supplies[job] + ' while you adventure.',
        ) +
        action('stores', 'Den stores', 'Forecast production and usage') +
        action('workers', 'All workers', 'Release goblins from other jobs')) +
    action('tab0', 'Back to the warband', g.field(s) + ' marching')
  )
}
function hoard() {
  const k = w.known(s, recipe)
    ? recipe
    : Math.max(
        0,
        w.rare.findIndex((_, j) => w.known(s, j)),
      )
  return (
    '<div class="choices chapters">' +
    [2, 1, 0].map((i) => btn('page' + i, ['Craft', 'Hunt', 'Collection'][i], page === i)).join('') +
    '</div>' +
    (page === 0 ? workshop(s, k) : page === 1 ? hunting(s, recipe) : shrine())
  )
}
const shelves = ['Claw', 'Shell', 'Spark']
function shrine() {
  const list = g.treasures.filter((t) => (t.id < 20 ? g.has(s, t.id) : s.crafted[t.id - 20]))
  const chosen = list.find((t) => t.id === gem) ?? list[0]
  const clues = w.rare
    .map((x, i) =>
      w.known(s, i)
        ? action('relic' + i, x + ' ×' + s.finds[i], 'Recipe · ' + w.crafts[i])
        : s.front >= w.starts[i]
          ? action('source' + i, 'Rumour · ' + w.zones[i], w.clues[i])
          : '',
    )
    .join('')
  if (!chosen)
    return (
      title('Your shrine', 'Clear a patrol floor to earn a trophy.') +
      tip(
        'Clear the Wet Stairs to bring home a trophy. It helps everyone, even in storage. Display it to awaken its other trick.',
      ) +
      action('tab0', 'Wet Stairs', s.wins[0] + ' / ' + g.goals[0] + ' wins') +
      clues
    )
  const id = chosen.id,
    current = s.shrine[chosen.slot],
    placed = current === id
  const preview = { ...s, shrine: s.shrine.slice() }
  g.display(preview, id)
  const swap =
    g.synergy(preview) === g.synergy(s)
      ? ''
      : g.synergy(preview)
        ? 'Pair formed · +10% power'
        : 'Pair lost · −10% family bonus'
  const before = current >= 0 && !placed ? g.treasures[current] : null
  const perk = (k: number) =>
    k >= 20
      ? [
          '+' + 5 * s.crafted[0] + '% power',
          '−' + 5 * s.crafted[1] + '% damage taken',
          '+' + 2 * s.crafted[2] + ' points to rare chance',
        ][k - 20]
      : '+' + g.treasures[k].bonus + ' ' + g.treasures[k].perk
  return (
    title(
      'Tribe shrine',
      g.synergy(s) ? '✓ Family pair · +10% power' : 'Display two from one family for +10% power',
    ) +
    (s.shrine.filter((i) => fx.inflicts(i)).length > 1
      ? small('Enchanted strikes take turns, one per three attacks.')
      : '') +
    '<div class="altar">' +
    shelves
      .map((name, k) => {
        const n = s.shrine[k]
        const fit = list.some((t) => t.slot === k)
        return fit
          ? '<button data-id="shelf' +
              k +
              '"><b>' +
              name +
              '</b>' +
              art(n) +
              small(n < 0 ? 'Choose' : g.treasures[n].name + ' · ' + g.family[g.treasures[n].clan]) +
              '</button>'
          : ''
      })
      .join('') +
    '</div>' +
    '<article id="chosen" class="docket">' +
    title((placed ? '★ ' : '') + chosen.name, g.family[chosen.clan] + ' · ' + shelves[chosen.slot]) +
    (id < 20
      ? small('Kept · +' + chosen.value + ' ' + chosen.stat + ' for the tribe') +
        small('Displayed · ' + perk(id)) +
        (fx.enchantment(id) ? tip(fx.enchantment(id)) : '')
      : craftedCard(s, id - 20)) +
    (before
      ? small('Replaces ' + before.name + ' · Lose ' + perk(current) + ' ' + fx.enchantment(current))
      : '') +
    (swap ? small(swap) : '') +
    (id < 20
      ? btn('display' + id, placed ? 'Take off shrine' : 'Display on ' + shelves[chosen.slot], placed)
      : btn('relic' + (id - 20), 'View recipe')) +
    '</article>' +
    title('Your collection', list.length + ' found · ★ Displayed') +
    '<div class="relics">' +
    list
      .map(
        (t) =>
          '<button class="owned" data-id="gem' +
          t.id +
          '" aria-pressed="' +
          (t.id === id) +
          '" aria-label="' +
          t.name +
          '">' +
          art(t.id) +
          small((s.shrine.includes(t.id) ? '★ ' : '') + g.family[t.clan]) +
          '</button>',
      )
      .join('') +
    '</div>' +
    title('Finds and rumours', 'Hunt for materials to craft new pieces') +
    clues
  )
}
function research() {
  return (
    (page === 0 ? councilTabs(3) : page === 1 ? menuTabs(['Research', 'Chronicle', 'Settings']) : '') +
    (page === 1
      ? chronicle(s, journalFilter) +
        title(
          'From one to many',
          s.pop + (s.pop === 1 ? ' goblin' : ' goblins') + ' · Chief Lv ' + g.chief(s),
        ) +
        g.ranks
          .map(
            (r, k) =>
              `<div class="milestone ${s.pop >= g.thresholds[k] ? 'done' : ''}">${face([15, 0, 1, 4, 5, 6, 7][k])}<b>${r}</b><span>${s.pop >= g.thresholds[k] ? '✓ ' : ''}${g.thresholds[k]}</span></div>`,
          )
          .join('') +
        heroLink(s)
      : page === 0
        ? library(s, branch)
        : title('Settings', 'Saved on this device · up to 8 hours offline') +
          group([
            btn('sound', 'Sound · ' + (muted ? 'Off' : 'On'), !muted),
            btn('quietPip', 'Pip’s tips · ' + (s.guide.enabled ? 'On' : 'Off'), s.guide.enabled),
          ]) +
          '<div class="resetZone">' +
          small('Reset removes this tribe, its cities and all progress from this device.') +
          btn('reset', 'Reset save…') +
          '</div>' +
          small('Keyboard · 1–5 open tabs · / finds a page · Esc goes back') +
          pip.library(s))
  )
}
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
app.innerHTML =
  '<header></header><dialog class="finder breakdown" aria-labelledby="readTitle"><div class="finderTop"><div><b id="readTitle">How it adds up</b><button data-id="closeRead" autofocus>Close ×</button></div></div><div class="numbers"></div></dialog><div class="way"></div><dialog class="finder indexDialog" aria-labelledby="finderTitle"><div class="finderTop"><div><b id="finderTitle">Find a page</b><button data-id="closeIndex" autofocus>Close ×</button></div><input type="search" aria-label="Find a page or task" placeholder="Try recruit, trade or food…" autocomplete="off"><div class="finderTabs"></div></div><div class="pages"></div></dialog><button hidden class="notice" data-id="dismiss"></button><main><div class="stage"><div class="chapter"></div><div class="cap"></div><div class="lane"></div><div class="report"></div><button class="margin" data-id="journal"></button></div><section></section></main><nav>' +
  tabs
    .map(
      (x, i) =>
        '<button data-id="tab' +
        i +
        '">' +
        (i === 4
          ? '<i class="bookIcon" aria-hidden="true"></i>'
          : icon(['trail', 'tribe', 'den', 'coin'][i])) +
        x +
        '</button>',
    )
    .join('') +
  '</nav>'
const el = (selector: string) => app.querySelector<HTMLElement>(selector)!
const lane = el('.lane'),
  section = el('section')
let artKey = '',
  previous = ''
// Keep native focus, active touches and scroll anchors alive across idle ticks.
const template = document.createElement('template')
function refresh(parent: Element, html: string) {
  template.innerHTML = html
  if (parent === section && tour >= 0) pip.point(template.content, tour)
  reconcile(parent, template.content)
}
function reconcile(parent: Element, source: ParentNode) {
  let current = parent.firstChild
  for (const node of Array.from(source.childNodes)) {
    if (!current) {
      parent.append(node)
      continue
    }
    const next = current.nextSibling
    if (
      current instanceof Element &&
      node instanceof Element &&
      current.tagName === node.tagName &&
      current.getAttribute('data-id') === node.getAttribute('data-id')
    ) {
      for (const name of current.getAttributeNames())
        if (!node.hasAttribute(name) && !(current instanceof HTMLProgressElement && name === 'value'))
          current.removeAttribute(name)
      for (const attr of Array.from(node.attributes))
        if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value)
      reconcile(current, node)
    } else if (current.nodeType === Node.TEXT_NODE && node.nodeType === Node.TEXT_NODE) {
      if (current.nodeValue !== node.nodeValue) current.nodeValue = node.nodeValue
    } else current.replaceWith(node)
    current = next
  }
  while (current) {
    const next = current.nextSibling
    current.remove()
    current = next
  }
}
function render(attack = false) {
  const destination = unfolded
    ? 'The Warren'
    : [
        abroad() ? 'The Atlas' : 'The Road',
        'The Tribe',
        page === 6 ? 'Council' : page === 5 ? 'River quay' : 'The Den',
        'The Hoard',
        ['Research', 'Chronicle', 'Settings'][page],
      ][tab]
  const notes = entries(s)
  const chapter =
    `<h1><span>${destination}<button class="unroll" data-id="unroll" aria-expanded="${unfolded}"><small>` +
    (unfolded ? 'Close plan ▴' : 'Warren plan ▾') +
    '</small></button></span></h1><button data-id="journal" aria-label="Read the chronicle" class="scribe">' +
    'Journal' +
    '</button>'
  if (el('.chapter').innerHTML !== chapter) {
    const grew = Number(app.dataset.leaves) < notes.length
    refresh(el('.chapter'), chapter)
    app.dataset.leaves = String(notes.length)
    if (grew) el('.scribe').classList.add('inscribed')
  }
  app.classList.toggle('fieldOpen', abroad() && !!s.world.fight)
  app.classList.toggle('cityOpen', abroad() && page === 5 && !s.world.fight)
  app.classList.toggle('settingsOpen', tab === 4 && page === 2 && !unfolded)
  app.classList.toggle('reachOpen', tab === 1 && page === 7 && !unfolded)
  app.classList.toggle('mapOpen', abroad() && page === 4 && !s.world.fight)
  app.dataset.home = String(dockTab())
  app.dataset.rank = String(g.rank(s))
  const panel = tab === 2 && page === 6 ? 4 : tab
  app.dataset.tab = String(panel)
  refresh(el('header'), header())
  el('main').classList.toggle('unfolded', unfolded)
  el('.notice').hidden = !notice && canSave
  el('.notice').textContent = canSave ? notice + ' ×' : 'Storage unavailable · progress may be lost'
  refresh(el('.cap'), stageTop())
  el('.margin').innerHTML = '<b>' + notes[0].name + '</b><q>' + notes[0].story + '</q>'
  refresh(el('.report'), status())

  const paintedJob = abroad() ? -10 - onSite() : job
  const art = [
    paintedJob,
    s.world.fate,
    s.world.calling,
    s.world.fight?.turn,
    s.world.fight?.mode,
    s.world.fight?.stage,
    s.world.escort,
    unfolded,
    panel,
    job,
    s.zone,
    s.patrol,
    !!s.rest,
    s.pop,
    s.formation,
    s.rooms,
    s.upgrades,
    s.army,
    s.crew,
    s.studies,
    s.front,
    s.captain,
    s.heroes.banner,
    s.river.level,
    s.river.beacon,
    !!s.river.trip,
    s.kin,
    s.works,
    s.charter,
    s.crafted,
    s.finds.map(Boolean),
    !!s.salvage,
    vaultStage(s),
    job >= 0 && job < 7 && !!g.output(s, job),
  ].join(':')
  if (art !== artKey || (!abroad() && !unfolded && attack && !tab && s.patrol && !s.rest)) {
    lane.innerHTML = scene(s, panel, paintedJob, attack)
    artKey = art
    if (!unfolded) animate(el('.window'), s, panel, paintedJob, attack)
  }
  refresh(el('.way'), wayfinding())
  const menu =
    (s.world.fight && tab && !(tab === 1 && page === 7)
      ? btn('tab0', 'Resume · ' + expeditions.target(s.world.fight))
      : '') +
    (unfolded
      ? tracker(s) + tapestry()
      : (tab && !(tab === 1 && page === 7) ? tracker(s) : '') +
        [adventure, tribe, den, hoard, research][tab]())
  if (previous !== menu) {
    refresh(section, menu)
    previous = menu
    galleries(s)
  }
  clock()
  app
    .querySelectorAll('nav button')
    .forEach((b, i) =>
      i === dockTab() ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'),
    )
}
let audio: AudioContext | undefined
function chime() {
  if (muted || !window.AudioContext) return
  audio ??= new AudioContext()
  const tone = audio.createOscillator(),
    volume = audio.createGain()
  tone.type = 'triangle'
  tone.frequency.value = 440 + tab * 55
  volume.gain.value = 0.07
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12)
  tone.connect(volume).connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime + 0.12)
}
function go(t: number, p = 0) {
  tour = -1
  planReturn = null
  atlas.edit(-1)
  pact = -1
  asked = -1
  builtHere.clear()
  tab = t
  page = p
  map = false
  unfolded = false
  job =
    t === 2 && p === 5 ? 11 : t === 2 && p === 4 ? 9 : t === 1 && p === 4 ? -2 : t === 2 && p === 3 ? 10 : -1
  window.scrollTo(0, 0)
  section.scrollTop = 0
}
function dockTab() {
  if (unfolded) return 2
  return tab === 2 && (page === 5 || page === 6) ? 4 : tab
}
function viewName() {
  if (unfolded) return 'Warren plan'
  if (abroad()) return s.world.fight ? 'Battle' : page === 4 ? 'World map' : frontier.places[onSite()].name
  if (tab === 0) return page === 3 ? 'Contracts' : map ? 'Floors' : 'Patrol'
  if (tab === 1)
    return [
      'Warband',
      'Workers',
      'Tactics',
      'Intake',
      'Captain',
      'Heroes',
      'Drill yard',
      'Tribe’s reach',
      'Escort',
      'Hearth callings',
    ][page]
  if (tab === 2)
    return page === 6
      ? ['Desk', 'Society', 'Trade orders', 'Buyers', 'Fittings'][deskPage]
      : page === 5
        ? ['Voyages', 'Shipyard', 'Letters'][riverPage]
        : page === 0 && job >= 0
          ? g.sites[job + 1]
          : ['Rooms', 'Build', 'Stores', 'Kin Hall', 'Command'][page]
  if (tab === 3) return ['Craft', 'Hunt', 'Collection'][page]
  return ['Research', 'Chronicle', 'Settings'][page]
}
// Store view state only. A return must never rewind the tribe or confirm an old purchase.
function bookmark() {
  const view = {
    tab,
    page,
    unfolded,
    map,
    job,
    locationId,
    cityPage,
    deskPage,
    riverPage,
    hero,
    tale,
    branch,
    recipe,
    gem,
    drill,
    plot,
    details,
    journalFilter,
    asked,
    mapScale,
    bandSheet,
  }
  const y = window.scrollY,
    top = section.scrollTop
  return {
    label: viewName(),
    open() {
      ;({
        tab,
        page,
        unfolded,
        map,
        job,
        locationId,
        cityPage,
        deskPage,
        riverPage,
        hero,
        tale,
        branch,
        recipe,
        gem,
        drill,
        plot,
        details,
        journalFilter,
        asked,
        mapScale,
        bandSheet,
      } = view)
      pendingChoice = letterPick = overwrite = ruling = pact = -1
      atlas.edit(-1)
      builtHere.clear()
      tour = -1
      planReturn = null
      previous = ''
      render()
      window.scrollTo(0, y)
      section.scrollTop = top
    },
  }
}
const trail: ReturnType<typeof bookmark>[] = []
let planReturn: ReturnType<typeof bookmark> | null = null
const finder = el('.indexDialog') as HTMLDialogElement
const query = el('.indexDialog input') as HTMLInputElement
let listed: Leaf[] = []
let indexGroup = 0
function updateIndex() {
  const filter = query.value.trim()
  refresh(
    el('.finderTabs'),
    tabs.map((t, i) => btn('indexGroup' + i, t, !filter && i === indexGroup)).join(''),
  )
  el('.pages').innerHTML = indexPage(listed, indexGroup, filter)
  finder.scrollTop = 0
}
query.addEventListener('input', updateIndex)
document.addEventListener('keydown', (event) => {
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.repeat ||
    document.querySelector('dialog[open]') ||
    event.target instanceof HTMLInputElement
  )
    return
  const button =
    event.key === '/'
      ? '.way [data-id="findPage"]'
      : /^[1-5]$/.test(event.key)
        ? 'nav [data-id="tab' + (Number(event.key) - 1) + '"]'
        : event.key === 'Escape'
          ? '.way [aria-label^="Back to"]'
          : ''
  if (!button) return
  event.preventDefault()
  app.querySelector<HTMLButtonElement>(button)?.click()
  if (event.key === '/') query.focus()
})
function showIndex() {
  listed = directory(s)
  indexGroup = dockTab()
  query.value = ''
  updateIndex()
  finder.showModal()
}
function remember(from: ReturnType<typeof bookmark>) {
  const seen = trail.findIndex((mark) => mark.label === viewName())
  if (seen >= 0) trail.splice(seen)
  else if (trail.at(-1)?.label !== from.label) trail.push(from)
  if (trail.length > 10) trail.shift()
}
function jump(r: Leaf) {
  go(r.tab, r.page)
  if ((!tab && page === 4) || (tab === 1 && page === 7)) mapScale = 0
  if (!tab) {
    map = page === 3 || (!page && r.sub === 1)
    if (page === 5) {
      locationId = r.sub
      cityPage = 0
    }
  } else if (tab === 2) {
    if (page === 6) deskPage = r.sub
    else if (page === 5) riverPage = r.sub
    else if (page === 0 && r.sub === 1) unfolded = true
  }
  letterPick = ruling = pendingChoice = overwrite = -1
}
function wayfinding() {
  const here = viewName()
  const group = tabs[dockTab()]
  const prev = trail.at(-1)
  const isRoot = here === ['Patrol', 'Warband', 'Rooms', 'Collection', 'Desk'][dockTab()] || here === 'Battle'
  const back = unfolded && planReturn ? 'unroll' : prev ? 'returnHere' : !isRoot ? 'up' : ''
  const label =
    back === 'unroll' ? planReturn?.label : (prev?.label ?? (tab === 0 && page === 5 ? 'World map' : group))
  return (
    (back
      ? '<button title="Return to previous page" data-id="' +
        back +
        '" aria-label="Back to ' +
        label +
        '">← Back</button>'
      : '') +
    '<b><span>' +
    group +
    ' › </span>' +
    here +
    '</b><button data-id="inspect" title="Inspect numbers" aria-label="Inspect numbers">ⓘ</button><button data-id="findPage" aria-haspopup="dialog">Find ›</button>'
  )
}

function openLesson(i: number) {
  const l = pip.lessons[i]
  if (!l || !pip.available(s, i)) return
  if (!s.guide.read.includes(l.name)) s.guide.read.push(l.name)
  go(l.tab, l.page)
  tour = i
  previous = ''
  if (tab === 4) branch = 0
  if (tab === 1 && page === 5) {
    hero = 0
    tale = pendingChoice = -1
  }
  if (tab === 1 && page === 6) {
    drill = 0
    overwrite = -1
  }
  if (tab === 2 && page === 6) {
    deskPage = s.front >= 8 && l.destination.endsWith('Trade') ? 2 : 1
    ruling = -1
  }
  if (tab === 2 && page === 5) riverPage = 0
  if (tab === 2 && page === 0) job = 5
  if (tab === 3 && page === 2) gem = 0
}
app.addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).closest('button')?.dataset.id
  if (!id) return
  const n = Number(id.match(/\d+/)?.[0])
  catchUp()
  let scrollId = ''
  const command = id.replace(/\d+x?$/, '')
  if (command === 'inspect' || command === 'closeRead') {
    const paper = el('.breakdown') as HTMLDialogElement
    if (command === 'closeRead') paper.close()
    else {
      const topic = Number.isFinite(n)
        ? n
        : s.world.fight
          ? 2
          : tab === 2 || tab === 3
            ? 1
            : tab === 1
              ? 0
              : 2
      refresh(el('.numbers'), inspect(s, topic))
      if (!paper.open) paper.showModal()
      paper.scrollTop = 0
    }
    return
  }
  if (command === 'findPage') {
    showIndex()
    return
  }
  if (command === 'indexGroup') {
    indexGroup = n
    query.value = ''
    updateIndex()
    return
  }
  if (command === 'closeIndex') {
    finder.close()
    return
  }
  if (command === 'jump') {
    const leaf = listed[n]
    if (!leaf || leaf.gate) return
    finder.close()
    const here = bookmark()
    jump(leaf)
    if (here.label !== viewName()) remember(here)
    render()
    return
  }
  if (command === 'up') {
    if (unfolded) go(2)
    else if (tab === 0 && page === 5) go(0, 4)
    else if (tab === 0 && page === 3) {
      go(0)
      map = true
    } else if (dockTab() === 4) {
      deskPage = 0
      go(2, 6)
    } else go(tab, tab === 3 ? 2 : 0)
    render()
    return
  }
  if (command === 'returnHere') {
    trail.pop()?.open()
    return
  }
  const direct = (e.target as HTMLElement).closest('nav')
  if (direct) {
    ruling = pendingChoice = letterPick = overwrite = -1
  }
  if (direct || ['zone', 'farm', 'march', 'trial', 'raid', 'withdraw'].includes(command)) trail.length = 0
  const from =
    !direct &&
    [
      'tab',
      'worldMap',
      'visit',
      'page',
      'design',
      'companions',
      'teach',
      'reach',
      'explain',
      'goldLibrary',
      'settings',
      'tracked',
      'discovery',
      'staff',
      'stores',
      'input',
      'buildings',
      'workers',
      'food',
      'quay',
      'yard',
      'hero',
      'heroes',
      'command',
      'journal',
      'drills',
      'formation',
      'kinhall',
      'captain',
      'letter',
      'library',
      'desk',
      'port',
      'relic',
      'source',
      'find',
      'shrine',
      'map',
      'job',
      'contracts',
    ].includes(command)
      ? bookmark()
      : null
  const previousDock = dockTab()
  switch (command) {
    case 'swap':
      atlas.edit(n === 2 || n === atlas.editing ? -1 : n)
      scrollId = atlas.editing < 0 ? 'fieldTeams' : 'replacements'
      break
    case 'reverseTeams':
    case 'localTeams':
    case 'lastTeams':
    case 'selectRole': {
      const plan = draft(s, locationId, cityPage === 1 ? 'siege' : expeditions.mode(locationId))
      if (command === 'reverseTeams') s.world.picks = plan.picks.reverse()
      else if (command === 'selectRole' && atlas.editing >= 0 && s.army[n]) {
        plan.picks[atlas.editing] = n
        s.world.picks = plan.picks
      } else s.world.picks = command === 'lastTeams' ? s.world.lastParty.slice() : []
      atlas.edit(-1)
      scrollId = 'fieldTeams'
      pact = -1
      break
    }
    case 'vanguard':
      if (frontier.filesFor(s)[n]) s.world.lead = n
      break
    case 'calling':
      if (!s.world.fight && s.front >= frontier.opens[n]) s.world.calling = s.world.calling === n ? -1 : n
      break
    case 'teach':
      go(1, 9)
      break
    case 'companions':
      go(1, 8)
      break
    case 'brief':
      atlas.brief(s, n)
      break
    case 'worldMap':
      if (page !== 5 && !(tab === 1 && page === 7)) mapScale = 0
      if (page === 5 && !tab && trail.at(-1)?.label === 'World map') {
        trail.pop()?.open()
        return
      }
      pact = -1
      go(0, 4)
      break
    case 'visit':
      locationId = n
      cityPage = 0
      pact = -1
      go(0, 5)
      break
    case 'cityTab':
      cityPage = n
      pact = -1
      go(0, 5)
      break
    case 'consider':
      pact = n
      break
    case 'cancelPact':
      pact = -1
      break
    case 'cityChoice':
      if (n === 11 && pact === 11) expeditions.begin(s, locationId, 'siege')
      else if (n > 2 || pact === n) frontier.decide(s, locationId, n)
      pact = -1
      if (s.world.fight) {
        trail.length = 0
        go(0, 5)
      }
      break
    case 'raid':
      expeditions.begin(s, locationId, expeditions.mode(locationId))
      go(0, 5)
      break
    case 'withdraw':
    case 'issue':
      if (s.world.fight) {
        locationId = s.world.fight.at
        if (command === 'issue') expeditions.issue(s, n)
        else {
          s.world.fight = null
          s.world.report = 'Withdrew in good order. Patrol can resume.'
          s.world.reportAt = locationId
        }
        if (!s.world.fight) {
          cityPage = 0
          go(0, 5)
        }
      }
      break
    case 'escort':
      if (frontier.learned(s, n)) s.world.escort = n
      break
    case 'reach':
      if (tab !== 0 || page !== 4) mapScale = 0
      go(1, 7)
      break
    case 'focusMap':
      mapScale = n
      break
    case 'settings':
      go(4, 2)
      break
    case 'goldLibrary':
    case 'library':
      go(4)
      break
    case 'endTour':
      tour = -1
      previous = ''
      break
    case 'explain':
      openLesson(n)
      scrollId = 'pointing'
      break
    case 'understood':
      if (pip.lessons[n] && !s.guide.read.includes(pip.lessons[n].name))
        s.guide.read.push(pip.lessons[n].name)
      break
    case 'quietPip':
      s.guide.enabled = !s.guide.enabled
      break
    case 'desk':
      deskPage = n
      ruling = -1
      go(2, 6)
      break
    case 'ruling':
      ruling = n
      break
    case 'reconsider':
      ruling = -1
      break
    case 'ratify':
      if (ruling === n) civic.ratify(s, n)
      ruling = -1
      break
    case 'furnish':
      civic.furnish(s)
      break
    case 'party':
      civic.celebrate(s, n)
      break
    case 'hands':
      if (river.reserveHands.includes(n)) s.river.hands = n
      break
    case 'pantry':
      if (river.reserveFood.includes(n)) s.river.pantry = n
      break
    case 'protect':
      s.river.protect = !s.river.protect
      break
    case 'recurring': {
      const { selected: port, mode, count } = s.river
      if (!river.lock(s, port)) s.river.order = { port, mode, count }
      river.repeat(s, g.feast(s), g.protectedStock)
      break
    }
    case 'cease':
      s.river.order = null
      break
    case 'specialist':
      if (river.specialists[n]) s.river.specialist = n
      break
    case 'deliver':
      river.deliver(s, n, g.feast(s))
      break
    case 'equip':
      river.equip(s, n)
      break
    case 'ward':
      s.drills.wait = !s.drills.wait
      break
    case 'drills':
      if (s.rooms[5]) {
        drill = 0
        overwrite = -1
        go(1, 6)
      }
      break
    case 'drill':
      drill = n
      overwrite = -1
      break
    case 'applyDrill':
      drills.apply(s, drills.muster(s, drill))
      overwrite = -1
      break
    case 'saveRoll':
      if (s.drills.rolls[n]) overwrite = n
      else {
        drills.saveRoll(s, n)
        drill = 4 + n
      }
      break
    case 'writeRoll':
      if (overwrite === n) {
        drills.saveRoll(s, n)
        drill = 4 + n
      }
      overwrite = -1
      break
    case 'cancelRoll':
      overwrite = -1
      break
    case 'dismissLoss':
      s.drills.loss = null
      break
    case 'file':
    case 'follow':
      if (drills.available(s, n) && s.destination !== drillIndex + n) {
        s.destination = drillIndex + n
        s.drills.cursor = 0
        s.intakeCarry = 0
      }
      break
    case 'quay':
    case 'port':
    case 'letter':
      if (s.front < 8) break
      if (tab !== 2 || page !== 5 || unfolded) go(2, 5)
      riverPage = id.startsWith('letter') ? 2 : 0
      letterPick = -1
      s.river.unread = false
      if (id.startsWith('port') && river.ports[n]) {
        s.river.selected = n
        if (innerWidth < 700 || s.river.trip) scrollId = 'manifest'
      }
      if (riverPage === 2) scrollId = 'letter' + n
      break
    case 'riverTab':
      riverPage = n
      letterPick = -1
      if (!n) s.river.unread = false
      break
    case 'buildQuay':
      river.improve(s)
      break
    case 'cargo':
      s.river.mode = n
      break
    case 'runs':
      s.river.count = n
      break
    case 'volunteer':
      g.assign(s, true, n, -river.volunteers(s, n))
      break
    case 'embark':
      river.depart(s, g.feast(s))
      if (s.river.trip) {
        s.river.unread = false
        scrollId = 'riverTop'
      }
      break
    case 'answer':
      letterPick = n
      scrollId = 'letter' + Math.floor(n / 2)
      break
    case 'cancelLetter':
      letterPick = -1
      break
    case 'seal':
      if (n === letterPick) river.answer(s, Math.floor(n / 2), n % 2)
      letterPick = -1
      break
    case 'lamp':
      river.light(s)
      break
    case 'nameShip':
      if (n >= 0 && n <= river.names.length) s.river.name = n
      break
    case 'yard':
      go(2, 5)
      riverPage = 1
      letterPick = -1
      break
    case 'pinquay':
      toggle(s, 'quay', n)
      break
    case 'pingift':
      toggle(s, 'gift', n)
      break
    case 'pinbuild':
      toggle(s, 'build', n)
      break
    case 'pinupgrade':
      toggle(s, 'upgrade', n)
      break
    case 'pinstudy':
      toggle(s, 'study', n)
      break
    case 'unpin':
      s.pin = null
      break
    case 'tracked': {
      const p = s.pin
      if (!p) break
      if (p.kind === 'quay') {
        go(2, 5)
        riverPage = 1
        letterPick = -1
      } else if (p.kind === 'gift') {
        hero = p.index
        tale = pendingChoice = -1
        go(1, 5)
        scrollId = 'wish'
      } else if (p.kind === 'study') {
        branch = Math.max(0, branchOf(p.index))
        go(4)
        scrollId = 'leaf' + p.index
      } else {
        go(2, 1)
        scrollId =
          'building' + (p.kind === 'build' ? p.index : p.index > 3 ? p.index - 3 : '-site-' + p.index)
      }
      break
    }
    case 'stores':
      go(2, 2)
      break
    case 'input':
      go(2)
      job = n
      break
    case 'limit':
      if (job >= 3 && job < 7 && limits[n] !== undefined) s.limits[job] = limits[n]
      break
    case 'discovery':
      branch = Math.max(0, branchOf(n))
      go(4)
      break
    case 'branch':
      branch = n
      break
    case 'command':
      go(2, 4)
      break
    case 'staff':
      go(1, 3)
      break
    case 'rally':
      if (s.rally.mode !== n) g.setRally(s, n)
      break
    case 'rearm':
      g.setRally(s, 2)
      break
    case 'more':
    case 'less':
      s.rally.margin = Math.max(
        0,
        Math.min(600 - g.suggested[g.nextBoss(s)], s.rally.margin + (id.startsWith('more') ? n : -n)),
      )
      break
    case 'attempts':
      s.rally.retries = n
      if (s.rally.failures > n) s.rally.paused = true
      break
    case 'heroes':
    case 'hero':
      if (tab !== 1 || page !== 5) go(1, 5)
      if (command === 'hero') scrollId = 'council'
      hero = heroes.people[n] ? n : hero
      tale = pendingChoice = -1
      break
    case 'tale':
      if (tab !== 1 || page !== 5) go(1, 5)
      tale = n
      pendingChoice = -1
      scrollId = 'council'
      break
    case 'fly':
      heroes.fly(s, s.heroes.banner === n ? -1 : n)
      break
    case 'wish':
      scrollId = 'wish'
      break
    case 'staffHero':
      if (s.heroes.posts[1] === n && !s.crew[heroes.people[n].job])
        g.assign(s, false, heroes.people[n].job, 1)
      break
    case 'give':
      heroes.give(s, n)
      break
    case 'invite':
      heroes.invite(s, n)
      scrollId = 'council'
      break
    case 'appoint':
      heroes.post(s, hero, n)
      break
    case 'honour':
      heroes.title(s, hero, n)
      break
    case 'together': {
      const pair = heroes.tales[n].pair
      if (pair.every((i) => s.heroes.joined[i])) s.heroes.posts = [...pair]
      break
    }
    case 'choose':
      pendingChoice = n
      break
    case 'rethink':
      pendingChoice = -1
      break
    case 'resolve':
      if (n === pendingChoice) heroes.decide(s, tale, n)
      pendingChoice = -1
      break
    case 'captain':
      go(1, 4)
      break
    case 'standard':
      w.purchase(s, 'standard', n)
      break
    case 'kinhall':
      go(2, 3)
      break
    case 'relic':
      recipe = n
      go(3, w.known(s, n) ? 0 : 1)
      break
    case 'design':
      tour = -1
      plot = n
      unfolded = true
      window.scrollTo(0, 0)
      break
    case 'recipe':
      recipe = n
      break
    case 'source':
      recipe = n
      go(3, 1)
      break
    case 'plot':
      plot = n
      break
    case 'charter':
      if (s.front >= 1 && w.creeds[n]) s.charter = n
      break
    case 'construct':
      w.purchase(s, 'build', n)
      break
    case 'forge':
      w.purchase(s, 'craft', n)
      break
    case 'meet':
      w.purchase(s, 'kin', n)
      break
    case 'farm':
      g.farm(s, n)
      go(0)
      break
    case 'stopFarm':
      s.farm = -1
      break
    case 'shrine':
      go(3, 2)
      break
    case 'host':
      go(2, 1)
      break
    case 'unroll':
      if (tour >= 0) {
        tour = -1
        previous = ''
      }
      if (unfolded && !planReturn && trail.length) {
        trail.pop()?.open()
        return
      }
      if (unfolded && planReturn) {
        const prev = planReturn
        planReturn = null
        prev.open()
        return
      }
      if (!unfolded) planReturn = bookmark()
      if (!unfolded && s.charter >= 0) plot = s.charter
      section.scrollTop = 0
      unfolded = !unfolded
      window.scrollTo(0, 0)
      break
    case 'journalFilter':
      journalFilter = n
      break
    case 'journal':
      journalFilter = 0
      go(4, 1)
      break
    case 'tab':
      if (n === 4) {
        go(2, 6)
        deskPage = 0
        ruling = -1
      } else if (n === 3) go(3, 2)
      else go(n)
      break
    case 'page':
      go(tab, n)
      break
    case 'food':
      go(2)
      job = 2
      break
    case 'sound':
      muted = !muted
      break
    case 'reset':
      if (
        confirm(
          'Reset this save? All residents, items, city decisions and progress will be erased. This cannot be undone.',
        )
      ) {
        locationId = cityPage = 0
        pact = -1
        s = g.found(Date.now())
        trail.length = 0
        deskPage = 0
        ruling = -1
        journalFilter = 0
        hero = 0
        tale = pendingChoice = -1
        amount = 1
        drill = riverPage = 0
        overwrite = letterPick = -1
        gem = plot = recipe = branch = 0
        details = bandSheet = false
        notice = ''
        canSave = true
        go(0)
      }
      break
    case 'dismiss':
      notice = ''
      break
    case 'retry':
      previous = ''
      artKey = ''
      break
    case 'map': {
      const open = unfolded || !map
      go(0)
      map = open
      break
    }
    case 'contracts':
      go(0, 3)
      map = true
      break
    case 'backMap':
      go(0)
      map = true
      break
    case 'trial':
      g.startContract(s, n)
      go(0)
      break
    case 'abandon':
      g.leaveContract(s)
      break
    case 'firstJob':
      s.firstJob = n
      break
    case 'camp':
      s.staffing = [1, 1, 2, 1, 0, 0, 0]
      break
    case 'warren':
      s.staffing = [4, 4, 5, 2, 1, 1, 1]
      break
    case 'copyCrew':
      s.staffing = s.crew.slice()
      break
    case 'intake':
      s.intakeCarry = 0
      s.intake = !s.intake
      break
    case 'fill':
      g.applyStaffing(s)
      break
    case 'dest':
      if (g.unlocked(s, true, n) && n !== s.destination) {
        s.destination = n
        s.intakeCarry = 0
      }
      break
    case 'keep':
      s.destination = -1
      s.intakeCarry = 0
      break
    case 'raise':
    case 'lower': {
      const delta = id.startsWith('raise') ? 1 : -1
      const value = Math.max(0, Math.min(600, (n === 7 ? s.reserveFree : s.staffing[n]) + delta))
      if (n === 7) s.reserveFree = value
      else s.staffing[n] = value
      break
    }
    case 'welcome':
      s.welcome = !s.welcome
      break
    case 'auto':
      s.auto = !s.auto
      break
    case 'askScout':
      asked = n
      break
    case 'zone':
      g.travel(s, n)
      go(0)
      break
    case 'brace':
    case 'counter':
      g.respond(s, id.startsWith('brace') ? 0 : 1, n)
      break
    case 'bandSheet':
      bandSheet = !bandSheet
      break
    case 'details':
      details = !details
      break
    case 'rest':
      g.leaveContract(s)
      s.patrol = !s.patrol
      s.order = -1
      break
    case 'march':
      s.patrol = true
      break
    case 'recruit':
      g.recruit(s)
      break
    case 'formation':
      go(1, 2)
      break
    case 'workers':
      go(1, 1)
      break
    case 'existing':
    case 'newRooms':
      document.getElementById(id)?.scrollIntoView({ block: 'start' })
      return
    case 'buildings':
      go(2, 1)
      break
    case 'amount':
      amount = n
      break
    case 'minus':
    case 'plus':
      g.assign(s, tab === 1 && page === 0, n, id.startsWith('plus') ? amount : -amount)
      break
    case 'line':
      if (g.field(s) >= g.sizes[n]) s.formation = n
      break
    case 'policy':
      if (policies[n]) s.policy = n
      break
    case 'site':
      go(2, 1)
      break
    case 'find':
      gem = n
      go(3, 2)
      break
    case 'improve':
      g.improve(s, n)
      break
    case 'build':
      g.build(s, n)
      if (n > 0 && s.rooms[n]) builtHere.add(n)
      break
    case 'study':
      g.study(s, n)
      break
    case 'display':
      g.display(s, n)
      break
    case 'gem':
      gem = n
      scrollId = 'chosen'
      break
    case 'shelf':
      gem =
        s.shrine[n] >= 0
          ? s.shrine[n]
          : g.treasures.findIndex((t) => t.slot === n && (t.id < 20 ? g.has(s, t.id) : s.crafted[t.id - 20]))
      scrollId = 'chosen'
      break
    case 'job':
      if (unfolded || tab !== 2 || page !== 0 || (e.target as Element).closest('.gallery,.plan')) go(2)
      job = id.endsWith('x') ? n - 1 : n
      break
  }
  if (
    from &&
    !(command === 'page' && n < 4 && previousDock === dockTab()) &&
    !(command === 'worldMap' && previousDock === 0 && !['Patrol', 'Floors'].includes(from.label)) &&
    !(command === 'job' && previousDock === 2 && !unfolded && job >= 0 && from.label !== 'Stores') &&
    !(command === 'map' && previousDock === 0 && from.label !== 'Kesh') &&
    from.label !== viewName() &&
    (previousDock !== dockTab() ||
      !['desk', 'library', 'hero', 'port'].includes(command) ||
      from.label === 'Desk' ||
      from.label === 'Buyers' ||
      from.label === 'Fittings')
  ) {
    remember(from)
  }
  if (s.pin && !progress(s)) s.pin = null
  save()
  pending = false
  render()
  if (scrollId)
    document
      .getElementById(scrollId)
      ?.scrollIntoView({ block: ['council', 'manifest', 'riverTop'].includes(scrollId) ? 'start' : 'center' })
  if (id.startsWith('discovery')) document.getElementById('leaf' + n)?.scrollIntoView({ block: 'center' })
  if (id.startsWith('host'))
    document.getElementById('building' + (w.host[n] - 3))?.scrollIntoView({ block: 'start' })
  if (id.startsWith('site')) document.getElementById('building' + (n - 3))?.scrollIntoView({ block: 'start' })
  chime()
})
let touching = false,
  held = false,
  quiet = 0,
  pending = false
function delay() {
  quiet = performance.now() + 160
}
document.addEventListener('scroll', delay, { passive: true, capture: true })
document.addEventListener(
  'pointerdown',
  () => {
    held = true
  },
  { passive: true },
)
// Native panning cancels the pointer well before the finger lifts.
for (const type of ['touchstart', 'touchend', 'touchcancel'] as const)
  document.addEventListener(
    type,
    (e) => {
      touching = e.touches.length > 0
      delay()
    },
    { passive: true },
  )
for (const event of ['pointerup', 'pointercancel', 'touchend', 'touchcancel'])
  document.addEventListener(
    event,
    () => {
      held = false
      delay()
    },
    { passive: true },
  )
window.addEventListener('blur', () => {
  touching = false
  held = false
})
window.addEventListener('pagehide', save)
function update() {
  if (document.hidden) return
  if (catchUp()) pending = true
  if (!touching && !held && performance.now() > quiet && pending) {
    render(true)
    pending = false
  }
  clock()
  const progress = app.querySelector('progress')
  if (progress) progress.value = Date.now() - s.time
}
document.addEventListener('visibilitychange', update)
catchUp()
save()
render()
setInterval(update, 100)
