import * as c from './civic'
import * as g from './tribe'
import * as r from './river'
import { people, ready, gifts } from './heroes'
import { progress, supplyNote } from './ledger'
import { action, group, btn, small, title, tip, num } from './markup'
import { portrait } from './fireside'
import { advice } from './scouting'

const note = (text: string) => '<article class="docket">' + text + '</article>'
const openOrders = (s: g.Tribe) =>
  r.ports.flatMap((p, i) =>
    !r.lock(s, i) &&
    r.commission(s, i).ready &&
    (p.goods !== 2 || s.stock[2] >= r.commission(s, i).load + g.feast(s))
      ? [i]
      : [],
  )
const mail = (s: g.Tribe) =>
  r.letters.flatMap((_, i) => (s.heroes.joined[i] && s.river.visits[i] && s.river.choices[i] < 0 ? [i] : []))
export function deskLink(s: g.Tribe) {
  const cues = [
    s.river.unread ? 'Boat returned' : '',
    c.matters(s) >= 0 ? 'Petition waiting' : '',
    mail(s).length ? 'River post' : '',
    openOrders(s).length ? 'Buyer waiting' : '',
    progress(s)?.detail.startsWith('Ready') ? 'Project ready' : '',
  ]
  return action(
    'desk0',
    'Chief’s Desk',
    cues.filter(Boolean).slice(0, 2).join(' · ') || 'Work, customs and trade',
    true,
  )
}
function yardNote(s: g.Tribe) {
  const b = r.building[s.river.level]
  if (!b || s.front < 8 || s.pin?.kind === 'quay') return ''
  const why = r.improveLock(s)
  const shortages = [
    ['Oak', b.oak - s.stock[1]],
    ['Steel', b.steel - s.stock[3]],
    ['gold', b.gold - s.gold],
  ] as const
  return action(
    'yard',
    r.stages[s.river.level + 1],
    why === 'Gather materials'
      ? 'Still need ' +
          shortages
            .filter((a) => a[1] > 0)
            .map(([x, n]) => n + ' ' + x)
            .join(' · ')
      : why || 'Ready to build',
  )
}
function today(s: g.Tribe) {
  const v = s.river,
    t = v.receipts[0],
    i = c.matters(s),
    target = g.routes[s.front],
    pin = progress(s)
  const post = mail(s)
  const needs = g
    .jobOrder(s)
    .filter(
      (k) => g.unlocked(s, false, k) && (s.crew[k] < s.staffing[k] || (s.crew[k] && g.output(s, k) === 0)),
    )
  const contacts = people.flatMap((h, k) => {
    const a = gifts[k]
    if (!s.heroes.joined[k] && !ready(s, k)) return []
    if (s.heroes.joined[k] && s.heroes.gifts[k]) return []
    return [
      '<div class="clerk">' +
        portrait(k) +
        action(
          'hero' + k,
          h.name,
          s.heroes.joined[k]
            ? a.name + ' · ' + Math.min(a.cost, s.stock[a.job]) + '/' + a.cost + ' ' + g.supplies[a.job]
            : 'Ready to join',
        ) +
        '</div>',
    ]
  })
  return (
    note(
      title('Today’s decisions', 'Copper Kettle Inn') +
        action('reach', 'Tribe’s reach', s.pop + ' residents · ' + s.front + ' floors explored') +
        (i >= 0
          ? action('desk1', c.petitions[i].title, 'Hear the complaint')
          : action('desk1', 'Society and customs', moods(s))) +
        (s.front < 8
          ? ''
          : (t
              ? action(
                  'quay',
                  (v.unread ? 'New receipt' : 'Last delivery') + ' · ' + r.ports[t.port].name,
                  num(t.gold) + ' gold · ' + t.scrap + ' salvage',
                )
              : action('quay', 'The river quay', 'Chart a voyage')) +
            yardNote(s) +
            (v.order ? action('desk2', 'Standing order', orderStatus(s)) : '') +
            (openOrders(s).length
              ? action('desk3', 'Kesh commissions', openOrders(s).length + ' ready for delivery')
              : '') +
            (post.length
              ? action(
                  'letter' + post[0],
                  'River post · ' + post.length,
                  post.map((j) => people[j].name).join(' · '),
                )
              : '')) +
        (!pin ? action('buildings', 'Track a project', 'Mark ☆ beside a building or upgrade') : ''),
    ) +
    note(
      title('Worker assignments', g.free(s) + ' free · ' + s.waiting + ' waiting') +
        action(
          'staff',
          'New arrivals · ' + (s.intake ? 'Auto' : 'Manual'),
          g.work[s.firstJob] + ' first · Keep ' + s.reserveFree + ' free',
        ) +
        (s.hungry ? action('food', 'Empty larder', 'Send fishers') : '') +
        needs
          .map((k) =>
            action(
              'input' + k,
              g.work[k],
              s.crew[k] < s.staffing[k] ? 'Staffed ' + s.crew[k] + '/' + s.staffing[k] : supplyNote(s, k),
            ),
          )
          .join('') +
        action('stores', 'Stock ledger', 'Next supper · ' + g.feast(s) + ' Food'),
    ) +
    note(
      title('Warband readiness', g.pairs(s) + ' hob and bear pairs · +' + g.pairs(s) + ' guard') +
        (target
          ? action('map', 'Floor ' + (s.front + 1) + ' · ' + target.enemy, target.dungeon)
          : action('contracts', 'Boss contracts', s.seals.filter(Boolean).length + ' of 3 seals')) +
        advice(s, s.front) +
        action(
          s.rooms[5] ? 'drills' : 'formation',
          s.rooms[5] ? 'Review drills' : 'Formation',
          g.tactics[g.active(s)] + ' · ' + g.field(s) + ' marching',
        ),
    ) +
    (contacts.length ? note(title('At the fireside', 'Invitations and requests') + contacts.join('')) : '')
  )
}
const moods = (s: g.Tribe) =>
  ['Restless', 'Settled', 'Cheerful', 'Boisterous'][c.morale(s)] + ' · ' + c.comfort(s) + ' comfort'
function society(s: g.Tribe, pick: number) {
  const v = s.civic,
    i = c.matters(s),
    p = c.petitions[i],
    h = c.furnishing(s),
    f = c.festival(s)
  return (
    (p
      ? note(
          title(p.title, 'Petition · ' + p.at + ' residents') +
            tip(p.note) +
            p.answers
              .map((a, k) => btn('ruling' + (2 * i + k), a + small(p.effects[k]), pick === 2 * i + k))
              .join('') +
            (Math.floor(pick / 2) === i
              ? group([btn('ratify' + pick, 'Make permanent', true), btn('reconsider', 'Reconsider')])
              : small('Choose a custom to review before signing.')),
        )
      : '') +
    note(
      title(moods(s), 'Morale ' + c.morale(s) + '/3 · Kesh standing ' + c.standing(s)) +
        small('Every 2 comfort adds 1 morale while fed. Improve the hearth or furnish the bunkhouse.') +
        tip(
          'Per supper with staff · +' +
            c.bonus(s, 0) +
            ' Copper · +' +
            c.bonus(s, 1) +
            ' Oak · +' +
            c.bonus(s, 2) +
            ' Food. At 2 morale, one extra recruit per boss. Current bonus +' +
            c.arrivals(s) +
            '.',
        ) +
        (h.name
          ? btn(
              'furnish',
              h.name +
                ' · +1 comfort' +
                small(
                  s.rooms[0] <= v.home ? 'Expand the bunkhouse first' : h.oak + ' Oak · ' + h.gold + ' gold',
                ),
              false,
              !h.ready,
            )
          : small('Fully furnished')) +
        group([btn('buildings', 'Bunkhouse'), btn('input2', 'Fishers')]),
    ) +
    note(
      title(
        'Kettle holidays',
        f
          ? ['', 'Work song', 'Open house'][f] + ' · ' + 2 * v.remaining + 's left'
          : s.pop < 21
            ? 'Gather 21 residents'
            : '20 Stew · 300 gold each',
      ) +
        small('Two minutes of +1 morale and your chosen benefit. ' + s.stock[4] + ' Stew stored.') +
        group(
          ['Work song', 'Open house'].map((x, k) =>
            btn(
              'party' + (k + 1),
              x + small(k ? '+2 recruits per boss' : '+5 per staffed raw good each supper'),
              f === k + 1,
              !!f || s.pop < 21 || s.stock[4] < 20 || s.gold < 300,
            ),
          ),
        ) +
        btn('input4', 'Kitchen →'),
    ) +
    note(
      title('Warren customs', v.votes.filter((n) => n >= 0).length + ' / 3 signed') +
        c.petitions
          .map((q, j) =>
            v.votes[j] < 0
              ? small(q.title + ' · ' + q.at + ' residents')
              : tip(
                  '<b>✓ ' +
                    q.answers[v.votes[j]] +
                    '</b> · ' +
                    q.effects[v.votes[j]] +
                    small(q.ends[v.votes[j]]),
                ),
          )
          .join(''),
    )
  )
}
const modes = ['Trade', 'Dredge', 'Express']
function orderStatus(s: g.Tribe) {
  const v = s.river,
    o = v.order
  if (!o) return 'No repeat route'
  const lock = r.hold(s, r.quote(s, o.port, o.mode, o.count), g.feast(s), g.protectedStock)
  return (
    r.ports[o.port].name +
    ' ×' +
    o.count +
    ' · ' +
    modes[o.mode] +
    ' · ' +
    (v.trip ? 'Next on return' : lock || 'Ready')
  )
}
function orders(s: g.Tribe) {
  const v = s.river,
    p = r.ports[v.selected],
    t = r.quote(s)
  const controls = (label: string, id: string, opts: number[], value: number) =>
    small(label) + group(opts.map((x) => btn(id + x, String(x), value === x)))
  return (
    note(
      title('Standing order', orderStatus(s)) +
        (v.order ? btn('cease', 'Stop repeats' + small('Finish any voyage under way')) : '') +
        action('quay', p.name + ' ×' + t.count + ' · ' + modes[t.mode], 'Change route or cargo at the quay') +
        (r.lock(s, v.selected)
          ? tip(r.lock(s, v.selected))
          : small(
              t.crew +
                ' crew · ' +
                t.stock.flatMap((n, k) => (n ? [n + ' ' + g.supplies[k]] : [])).join(' · ') +
                ' → ' +
                num(t.gold) +
                ' gold every ' +
                2 * t.duration +
                's',
            ) +
            btn(
              'recurring',
              (v.order ? 'Replace order' : 'Repeat this voyage') +
                small('Sails automatically, including while away'),
              true,
            )),
    ) +
    note(
      title('Food and crew to keep at home', 'Repeat sailings only') +
        controls('Free hands', 'hands', r.reserveHands, v.hands) +
        controls('Food above supper', 'pantry', r.reserveFood, v.pantry) +
        btn(
          'protect',
          'Protect tracked construction · ' +
            (v.protect ? 'On' : 'Off') +
            small('Also holds Copper, Oak and Steel back from workshops'),
          v.protect,
        ) +
        btn('staff', 'Manage workers'),
    ) +
    note(
      title('Specialist crew', 'Applies to all future sailings') +
        r.specialists
          .map((x, k) =>
            btn(
              'specialist' + k,
              x + small(['Standard complement', '+1 hand · 15% shorter', '+1 hand · +25% base fare'][k]),
              v.specialist === k,
            ),
          )
          .join(''),
    )
  )
}
const customers = [
  'The laundress',
  'Lock keeper',
  'Salt cutters',
  'Copyists',
  'Garden ferrymen',
  'Lamp keeper',
]
function market(s: g.Tribe) {
  const v = s.river,
    ready = openOrders(s)
  return (
    note(
      title(
        'Kesh · ' + c.standing(s) + ' standing',
        '+' + Math.min(6, c.standing(s)) * 5 + '% on all base fares',
      ) +
        small(
          'Each stamp earns +10% here and 1 standing. Kesh pays +5% per standing up to 30%. Save imports for fittings too.',
        ),
    ) +
    r.ports
      .map((p, i) => {
        const q = r.commission(s, i),
          lock = r.lock(s, i)
        if (lock) return action('port' + i, p.name, lock)
        return note(
          title(customers[i], p.name + ' · ' + v.stamps[i] + '/3 stamps') +
            (v.stamps[i] >= 3
              ? small('Trusted supplier · +30% local fare')
              : btn(
                  'deliver' + i,
                  'Deliver for ' +
                    num(q.pay) +
                    ' gold' +
                    small(
                      Math.min(q.qty, v.imports[i]) +
                        '/' +
                        q.qty +
                        ' ' +
                        r.cargoNames[i] +
                        ' · ' +
                        Math.min(q.load, s.stock[p.goods]) +
                        '/' +
                        q.load +
                        ' ' +
                        g.supplies[p.goods],
                    ),
                  false,
                  !ready.includes(i),
                )) +
            (p.goods === 2 && q.ready && !ready.includes(i)
              ? small('Leave ' + g.feast(s) + ' Food for supper')
              : '') +
            group([btn('port' + i, 'Chart route'), btn('input' + p.goods, g.work[p.goods])]),
        )
      })
      .join('')
  )
}
function workshop(s: g.Tribe) {
  return (
    note(
      title('Dock workshop', s.salvage + ' salvage · ' + s.stock[1] + ' Oak') +
        small(r.cargoNames.map((x, k) => x + ' ×' + s.river.imports[k]).join(' · ')) +
        small(
          'Permanent fittings transfer to each new boat. Each costs 40 salvage, 40 Oak and two of each listed import.',
        ),
    ) +
    r.fittings
      .map((x, i) =>
        note(
          title(x.name, x.effect) +
            (s.river.fittings[i]
              ? tip('Fitted')
              : group(
                  [i * 2, i * 2 + 1].map((k) =>
                    btn(
                      'port' + k,
                      r.cargoNames[k] + ' ' + Math.min(2, s.river.imports[k]) + '/2' + small(r.ports[k].name),
                    ),
                  ),
                ) +
                btn(
                  'equip' + i,
                  'Fit to boat',
                  false,
                  s.salvage < 40 ||
                    s.stock[1] < 40 ||
                    s.river.imports[i * 2] < 2 ||
                    s.river.imports[i * 2 + 1] < 2,
                )),
        ),
      )
      .join('')
  )
}
export function desk(s: g.Tribe, page: number, pick: number) {
  return (
    '<div class="desk">' +
    (page === 0
      ? today(s)
      : page === 1
        ? society(s, pick)
        : s.front < 8
          ? action('map', 'Follow the draught', 'Clear the Old Gate on floor 8 to reach the quay')
          : action('quay', 'River quay', 'Voyages, shipyard and letters') +
            group(['Orders', 'Buyers', 'Fittings'].map((x, k) => btn('desk' + (2 + k), x, page === 2 + k))) +
            [orders, market, workshop][page - 2](s)) +
    btn('tab2', 'Den rooms') +
    '</div>'
  )
}
