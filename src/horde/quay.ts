import * as g from './tribe'
import * as r from './river'
import { action, btn, group, small, title, tip } from './markup'
import { rare } from './works'
import { portrait } from './fireside'
import { people, ready } from './heroes'
import { capWarning, pinButton } from './ledger'

const pending = (s: g.Tribe) =>
  r.letters.filter((_, i) => s.river.visits[i] && s.river.choices[i] < 0 && s.heroes.joined[i]).length
const trips = (n: number) => n + (n === 1 ? ' trip' : ' trips')
const goods = (t: NonNullable<g.Tribe['river']['trip']>) =>
  t.gold +
  ' gold · ' +
  t.scrap +
  ' salvage' +
  (t.cargo ? ' · ' + t.cargo + ' ' + r.cargoNames[t.port] : '') +
  (t.rare ? ' · ' + t.rare + ' ' + rare[Math.floor(t.port / 2)] : '')
export function news(s: g.Tribe) {
  const t = s.river.trip
  if (t) return r.ports[t.port].name + ' · ' + t.remaining * 2 + 's to return'
  if (s.river.unread) return 'Unloaded · ' + goods(s.river.receipts[0])
  if (pending(s)) return 'Letters waiting · ' + pending(s)
  if (!r.runs(s)) return 'Send your first voyage. Keep a goblin free to crew the boat.'
  return r.stages[s.river.level] + ' · ' + trips(r.runs(s))
}
export function quayLink(s: g.Tribe, paint = false) {
  if (s.front < 8) return ''
  if (!paint) return action('quay', 'River quay', news(s))
  return (
    '<button class="gallery riverGate" data-id="quay"><canvas data-gallery="11" width="768" height="256"></canvas><span>River quay · ' +
    (s.river.level + 1) +
    '/5</span><em>' +
    r.stages[s.river.level] +
    ' ›</em>' +
    small(news(s)) +
    '</button>'
  )
}
function register(s: g.Tribe) {
  if (!s.river.level) return ''
  return (
    title('Name the boat', 'Keep the name when you build a bigger vessel.') +
    '<div class="waterway">' +
    [r.ships[s.river.level], ...r.names].map((x, i) => btn('nameShip' + i, x, i === s.river.name)).join('') +
    '</div>'
  )
}
function beacon(s: g.Tribe) {
  if (s.river.beacon) return title('River beacon', 'Lit · New journeys take 20% less time before rounding.')
  const lock = r.beaconLock(s)
  const i = s.river.visits.findIndex((v) => v < 3)
  return (
    title(
      'River beacon',
      'Earn three seals and visit each stop three times. Cut future voyage times by 20%.',
    ) +
    tip('Gold ' + s.gold + '/1,800 · Salvage ' + s.salvage + '/240 · Sigils ' + s.stock[6] + '/60') +
    btn('lamp', lock || 'Spend materials and light the lamp', false, !!lock) +
    (!s.river.visits[5]
      ? btn('port5', 'Outer light →')
      : i >= 0
        ? btn('port' + i, r.ports[i].name + ' →')
        : s.seals.some((n) => !n)
          ? btn('contracts', 'Boss contracts →')
          : '')
  )
}
function yard(s: g.Tribe) {
  const i = s.river.level,
    b = r.building[i]
  if (!b)
    return (
      title('Moon harbour · 5/5', 'Five trips per sailing · Kesh to the outer light') +
      beacon(s) +
      btn('riverTab0', 'Chart a voyage')
    )
  const lock = r.improveLock(s)
  const row = (k: number, n: number) =>
    action(
      'input' + k,
      g.supplies[k] + ' · ' + s.stock[k] + ' / ' + n,
      capWarning(s, k, n) || (s.stock[k] < n ? 'Need ' + (n - s.stock[k]) + ' more' : 'Ready'),
    )
  return (
    title('Build ' + r.stages[i + 1], 'Stage ' + (i + 2) + ' of 5 · Opens ' + r.ports[i + 1].name) +
    '<canvas class="nextQuay" data-gallery="11" data-level="' +
    (i + 1) +
    '" width="768" height="256" aria-label="Next quay stage"></canvas>' +
    pinButton(s, 'quay', i) +
    (s.stock[3] < b.steel && s.crew[6] && s.crew[3]
      ? small(
          !s.river.protect
            ? 'Runesmiths use Steel. Add a smith or pause Sigils in Stores.'
            : s.pin?.kind === 'quay' && s.pin.index === i
              ? 'Tracked · The runesmiths leave the building Steel for you.'
              : 'Track this upgrade to set Steel aside before runesmiths use it.',
        )
      : '') +
    row(1, b.oak) +
    row(3, b.steel) +
    title(
      'Gold · ' + s.gold + ' / ' + b.gold,
      'Trips · ' + r.runs(s) + ' / ' + b.runs + ' · Floor ' + b.gate + ' required',
    ) +
    btn(
      'buildQuay',
      lock || 'Build for ' + b.gold + ' gold, ' + b.oak + ' oak and ' + b.steel + ' steel',
      false,
      !!lock,
    ) +
    btn('riverTab0', 'Back to voyages')
  )
}
function mail(s: g.Tribe, pick: number) {
  const v = s.river
  return r.letters
    .map((l, i) => {
      const decision = v.choices[i]
      return (
        '<article class="dispatch" id="letter' +
        i +
        '"><div class="writer">' +
        portrait(i) +
        title(l.title, people[i].name + ' · ' + r.ports[i].name) +
        '</div>' +
        (!v.visits[i]
          ? btn('port' + i, 'Visit ' + r.ports[i].name + ' →')
          : !s.heroes.joined[i]
            ? ready(s, i)
              ? btn('hero' + i, 'Invite ' + people[i].name + ' →')
              : btn('kinhall', 'Meet ' + people[i].name + ' at Kin Hall →')
            : decision >= 0
              ? tip(l.ends[decision]) + small('✓ ' + l.effects[decision])
              : tip(l.text) +
                group(
                  l.choices.map((x, j) =>
                    btn('answer' + (i * 2 + j), x + small(l.effects[j]), pick === i * 2 + j),
                  ),
                ) +
                (Math.floor(pick / 2) === i
                  ? title('This answer stays in the Chronicle', l.effects[pick % 2]) +
                    group([btn('seal' + pick, 'Seal answer'), btn('cancelLetter', 'Think again')])
                  : '')) +
        '</article>'
      )
    })
    .join('')
}
function sail(s: g.Tribe) {
  const v = s.river,
    i = v.selected,
    p = r.ports[i],
    t = v.trip
  const underway = t
    ? title(
        t.vessel + ' · ' + r.ports[t.port].name,
        t.crew + ' away · ' + trips(t.count) + ' · ' + t.remaining * 2 + 's left',
      ) +
      '<div class="rail"><i style="width:' +
      100 * (1 - t.remaining / t.duration) +
      '%"></i></div>' +
      tip('Due on return · ' + goods(t)) +
      small('The crew returns to the free pool. Cargo unloads even while you’re away.') +
      btn('desk2', v.order ? 'Manage repeats' : 'Trade office') +
      btn('tab0', 'Back to patrol') +
      title('Next voyage', 'Changes apply after the boat returns')
    : ''
  const q = r.quote(s),
    lock = r.blocked(s, q, g.feast(s)),
    gate = r.lock(s, i)
  const cost = q.stock
    .map((n, k) => (n ? n + ' ' + g.supplies[k] : ''))
    .filter(Boolean)
    .join(' · ')
  const target = q.stock.findIndex((n, k) => n + (k === 2 ? g.feast(s) : 0) > s.stock[k])
  const adviser = p.hero
  const hints = [
    'Things float faster with fewer holes. The express fare covers a plug.',
    'Take another pair of hands to fish scrap out of the lock.',
    'Count the bowls at home before you fill the ones on board.',
    'A regular customer gets a rare parcel. A very regular customer gets a bill.',
  ]
  return (
    underway +
    '<div class="waterway">' +
    r.ports
      .map((port, k) =>
        btn(
          'port' + k,
          port.name + small(r.lock(s, k) ? 'Locked' : v.visits[k] ? '✓ ' + trips(v.visits[k]) : 'New'),
          i === k,
        ),
      )
      .join('') +
    '</div>' +
    '<div id="manifest">' +
    title(p.name, r.vessel(s) + ' · ' + trips(v.visits[i]) + ' made') +
    (gate
      ? btn(
          gate.startsWith('Build') ? 'riverTab1' : gate.startsWith('Visit') ? 'port' + (i - 1) : 'discovery5',
          gate + ' →',
        )
      : group(
          ['Trade', 'Dredge', 'Express'].map((x, k) =>
            btn('cargo' + k, x + small(['Full fare', '2× salvage', '30% less time'][k]), k === v.mode),
          ),
        ) +
        (r.capacity(s) > 1
          ? group(
              Array.from({ length: r.capacity(s) }, (_, j) =>
                btn('runs' + (j + 1), j + 1 + (j ? ' trips' : ' trip'), j + 1 === v.count),
              ),
            )
          : '') +
        '<div class="freight"><b>Load</b><span>' +
        cost +
        '</span><b>Crew</b><span>' +
        q.crew +
        ' of ' +
        g.free(s) +
        ' free · ' +
        q.duration * 2 +
        's</span><b>Bring back</b><span>' +
        goods(q) +
        '</span></div>' +
        (t
          ? ''
          : btn(
              'embark',
              lock === 'Short of cargo' && target >= 0
                ? 'Need ' + (q.stock[target] - s.stock[target]) + ' more ' + g.supplies[target]
                : lock || 'Send the ' + r.vessel(s),
              false,
              !!lock,
            )) +
        btn('desk2', v.order ? 'Manage repeats' : 'Repeat voyage · Trade office') +
        (!t && lock && target < 0 && g.free(s) < q.crew
          ? title('Release from patrol', 'Choose who steps down. Check the cargo and send separately.') +
            underway +
            '<div class="waterway">' +
            g.troops
              .map((name, k) =>
                r.volunteers(s, k)
                  ? btn(
                      'volunteer' + k,
                      '−' +
                        r.volunteers(s, k) +
                        ' ' +
                        name +
                        small('Free ' + r.volunteers(s, k) * g.slots[k] + ' slots'),
                    )
                  : '',
              )
              .join('') +
            '</div>' +
            btn('tab1', 'Manage warband →')
          : target >= 0
            ? btn(
                'input' + target,
                'Gather ' +
                  g.supplies[target] +
                  ' · ' +
                  s.stock[target] +
                  ' / ' +
                  (q.stock[target] + (target === 2 ? g.feast(s) : 0)) +
                  ' →',
              )
            : '') +
        small(
          rare[Math.floor(i / 2)] +
            ' every ' +
            (v.choices[3] === 1 ? '2' : '3') +
            ' visits here · ' +
            (v.visits[i] % (v.choices[3] === 1 ? 2 : 3)) +
            ' so far',
        ) +
        (q.rare ? btn('relic' + Math.floor(i / 2), 'View matching craft →') : '') +
        (s.heroes.joined[adviser]
          ? '<div class="writer">' + portrait(adviser) + '<q>' + hints[adviser] + '</q></div>'
          : '')) +
    '</div>'
  )
}
export function quay(s: g.Tribe, page: number, pick: number) {
  const v = s.river
  return (
    '<div id="riverTop" class="riverBook">' +
    group(
      ['Voyages', 'Shipyard', 'Letters' + (pending(s) ? ' · ' + pending(s) : '')].map((x, i) =>
        btn('riverTab' + i, x, page === i),
      ),
    ) +
    (page === 1
      ? yard(s) + action('desk4', 'Dock workshop', 'Craft permanent fittings') + register(s)
      : page === 2
        ? mail(s, pick)
        : sail(s) +
          (v.receipts.length
            ? title('Dock ledger', 'Last five sailings · already paid') +
              v.receipts
                .map(
                  (t) =>
                    '<div class="receipt">' +
                    t.vessel +
                    ' · ' +
                    r.ports[t.port].name +
                    ' ×' +
                    t.count +
                    small(goods(t)) +
                    '</div>',
                )
                .join('')
            : '')) +
    action('desk3', 'Kesh buyers', 'Commissions and port standing') +
    btn('page0', '← Den rooms') +
    '</div>'
  )
}
