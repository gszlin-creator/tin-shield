import { pinButton, capWarning } from './ledger'
import * as g from './tribe'
import * as h from './heroes'
import { action, btn, group, small, title, tip } from './markup'
export const portrait = (i: number) =>
  `<i aria-hidden="true" class="likeness" style="background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 100}%"></i>`
const name = (i: number) => h.people[i]?.name ?? 'Open'
const duo = (k: number) => h.tales[k].pair.map(name).join(' & ')
const full = (s: g.Tribe, i: number) =>
  name(i) + (s.heroes.titles[i] < 0 ? '' : ' “' + h.people[i].names[s.heroes.titles[i]] + '”')
const meter = (n: number, max: number, label: string) =>
  `<div class="rail" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}"><i style="width:${(100 * n) / max}%"></i></div>`
function effect(s: g.Tribe, i: number, p: number) {
  const a = h.people[i]
  return '+' + h.boost(s, i, p) + ' ' + (p ? g.supplies[a.job] + ' / 20s' : a.watch)
}
function benefit(k: number, d: number) {
  const t = h.tales[k]
  return d ? '+6 ' + g.supplies[t.job] + ' / 20s' : '+' + t.value + ' ' + t.stat
}
export function lead(s: g.Tribe) {
  const r = s.heroes,
    k = h.pair(s)
  if (k >= 0 && r.bonds[k] >= h.trust && r.decisions[k] === -1)
    return { id: 'tale' + k, text: duo(k) + ' have a story' }
  const recruit = h.people.findIndex((_, i) => !r.joined[i] && h.ready(s, i))
  if (recruit >= 0) return { id: 'hero' + recruit, text: 'Invite ' + name(recruit) + ' to the council' }
  const promote = r.xp.findIndex((_, i) => h.rank(s, i) >= 2 && r.titles[i] < 0)
  if (promote >= 0) return { id: 'hero' + promote, text: 'Give ' + name(promote) + ' a title' }
  const free = r.joined.findIndex((yes, i) => yes && !r.posts.includes(i))
  if (r.posts.includes(-1) && free >= 0) return { id: 'hero' + free, text: 'Choose a post for ' + name(free) }
  if (r.posts[1] >= 0 && !s.crew[h.people[r.posts[1]].job])
    return { id: 'hero' + r.posts[1], text: name(r.posts[1]) + ' needs ' + g.work[h.people[r.posts[1]].job] }
  const request = h.gifts.findIndex((_, i) => h.rank(s, i) === 3 && !r.gifts[i])
  if (request >= 0) return { id: 'hero' + request, text: name(request) + ' · ' + h.gifts[request].name }
  return {
    id: 'heroes',
    text: r.joined.some(Boolean)
      ? 'Patrol · ' + name(r.posts[0]) + ' / Hearth · ' + name(r.posts[1])
      : h.people[0].clue,
  }
}
export function link(s: g.Tribe) {
  const l = lead(s)
  return `<button class="fireLink" data-id="${l.id}">${portrait(l.id.startsWith('hero') && l.id !== 'heroes' ? Number(l.id.slice(4)) : Math.max(0, s.heroes.posts[0]))}<span><b>Heroes · ${s.heroes.joined.filter(Boolean).length}/4</b>${small(l.text)}</span><strong>›</strong></button>`
}
export function duty(s: g.Tribe, p: number) {
  const i = s.heroes.posts[p],
    l = lead(s)
  if (l.id.startsWith('tale') || (i < 0 && l.id !== 'heroes')) return link(s)
  if (i < 0) return ''
  const a = h.people[i]
  const k = h.pair(s)
  const outcome =
    k >= 0 && s.heroes.decisions[k] === p
      ? p && !s.crew[h.tales[k].job]
        ? ' · Bond needs ' + g.work[h.tales[k].job]
        : ' · ' + benefit(k, p) + ' together'
      : ''
  return action(
    'hero' + i,
    full(s, i) + ' · ' + h.posts[p],
    effect(s, i, p) + outcome + (p && !s.crew[a.job] ? ' · Needs ' + g.work[a.job] : ''),
  )
}
export function requests(s: g.Tribe, j: number) {
  return h.gifts
    .map((a, i) =>
      a.job === j && h.rank(s, i) === 3 && !s.heroes.gifts[i]
        ? action('hero' + i, name(i) + ' · ' + a.name, s.stock[j] + ' / ' + a.cost + ' ' + g.supplies[j])
        : '',
    )
    .join('')
}
function request(s: g.Tribe, i: number) {
  const a = h.gifts[i],
    j = a.job
  if (s.heroes.gifts[i]) return title('✓ ' + a.name, a.perk + ' · Permanent') + flag(s, i)
  const price = a.cost + ' ' + g.supplies[j]
  const held = s.stock[j]
  const ready = held >= a.cost
  const source = g.unlocked(s, false, j) ? 'job' + j : 'site' + (j + 1)
  return (
    '<article class="commission" id="wish">' +
    title(name(i) + ' asks · ' + a.name, a.perk + ' · Earn the ' + h.colours[i] + ' banner') +
    tip(a.request) +
    pinButton(s, 'gift', i) +
    (ready
      ? btn('give' + i, 'Give ' + price + small(held + ' in store · ' + (held - a.cost) + ' left'))
      : action(
          source,
          capWarning(s, j, a.cost) || 'Need ' + (a.cost - held) + ' more ' + g.supplies[j],
          held + ' / ' + price + ' · ' + g.sites[j + 1],
        )) +
    '</article>'
  )
}
function roster(s: g.Tribe, i: number) {
  const r = s.heroes,
    a = h.people[i],
    lv = h.rank(s, i),
    x = r.xp[i],
    pos = r.posts.indexOf(i),
    next = h.thresholds[lv]
  const picker =
    '<div class="portraits">' +
    h.people
      .map((p, j) => {
        const met = h.ready(s, j),
          post = r.posts.indexOf(j)
        return `<button data-id="hero${j}" aria-pressed="${j === i}" class="${met ? '' : 'unknown'}">${portrait(j)}${r.joined[j] ? '<span class="rankDots" aria-label="Rank ' + h.rank(s, j) + '">' + '◆'.repeat(h.rank(s, j)) + '◇'.repeat(3 - h.rank(s, j)) + '</span>' : ''}<b>${p.name}</b>${small(r.joined[j] ? (post < 0 ? 'Resting' : '✓ ' + h.posts[post]) : met ? 'Invite' : s.front >= p.floor ? 'Kin Hall' : 'Floor ' + p.floor)}</button>`
      })
      .join('') +
    '</div>'
  const info = `<div class="heroIntro">${portrait(i)}<div><b>${full(s, i)}</b>${small(a.trade + (r.joined[i] ? ' · Rank ' + lv + '/3' : ''))}<span class="saying">${h.saying(s, i)}</span></div></div>`
  const locked = !h.ready(s, i)
  const lockedText =
    i === 0
      ? a.clue
      : s.front < a.floor
        ? 'Clear floor ' + a.floor + ' · ' + g.routes[a.floor - 1].name
        : a.clue + ' in the Kin Hall'
  const job = h.people[i].job
  const ask =
    lv === 3 && !r.gifts[i]
      ? btn(
          'wish',
          h.gifts[i].name +
            ' ↓' +
            small(
              'Personal request · ' +
                s.stock[h.gifts[i].job] +
                ' / ' +
                h.gifts[i].cost +
                ' ' +
                g.supplies[h.gifts[i].job],
            ),
        )
      : ''
  const contents = !r.joined[i]
    ? (locked
        ? action(i === 0 || s.front < a.floor ? 'tab0' : 'kinhall', lockedText, 'Find ' + a.name + ' in Kesh')
        : action('invite' + i, 'Invite ' + a.name, 'Already part of the tribe · No extra bed', true)) +
      group(
        [0, 1].map(
          (p) => '<div class="preview"><b>' + h.posts[p] + '</b>' + small(effect(s, i, p)) + '</div>',
        ),
      )
    : group(
        [0, 1].map((p) => {
          const other = r.posts[p]
          const label = pos === p ? '✓ ' + h.posts[p] : h.posts[p]
          const change =
            pos === p
              ? 'Tap to rest'
              : other < 0
                ? 'Assign'
                : (pos >= 0 ? 'Swap with ' : 'Relieve ') + name(other)
          return btn('appoint' + p, label + small(effect(s, i, p)) + small(change), pos === p)
        }),
      ) +
      (pos === 1 && !s.crew[a.job]
        ? g.free(s) > 0
          ? action(
              'staffHero' + i,
              'Send one worker to ' + g.sites[job + 1],
              g.free(s) + ' free · ' + name(i) + ' needs ' + g.work[job],
            )
          : action('workers', 'Free a worker for ' + g.sites[job + 1], 'Release one goblin to start shifts')
        : pos === 0 && !s.patrol
          ? action('tab0', 'Patrol is resting', 'March to earn experience')
          : '') +
      ask +
      title(
        next ? 'Rank ' + lv + ' · ' + x + '/' + next + ' XP' : 'Rank 3 · Old hand',
        next
          ? pos < 0
            ? 'Choose a post above to start earning XP.'
            : pos === 0
              ? 'One XP per turn in battle.'
              : 'One XP every 2s with ' + g.work[a.job] + '.'
          : 'A new leaf in the Chronicle.',
      ) +
      (next ? meter(x, next, 'Experience') : tip(a.memory)) +
      (lv < 2
        ? small('At rank 2, pick a title to improve one post.')
        : title('Choose a title', 'Change it freely. Only the matching post benefits.') +
          group(
            a.names.map((n, p) =>
              btn(
                'honour' + p,
                n + small('+' + (p ? 2 : a.strength) + ' ' + (p ? g.supplies[a.job] + ' / 20s' : a.watch)),
                r.titles[i] === p,
              ),
            ),
          ))
  return picker + info + contents + (lv === 3 ? request(s, i) : '')
}
function tale(s: g.Tribe, k: number, pending: number) {
  const r = s.heroes,
    t = h.tales[k],
    active = h.pair(s) === k,
    n = r.bonds[k],
    d = r.decisions[k],
    missing = t.pair.filter((i) => !r.joined[i])
  const head = title(
    duo(k),
    d >= 0 ? (active ? 'Working together' : 'Remembered') : n + '/' + h.trust + ' shared turns',
  )
  const tasks = missing.length
    ? action('hero' + missing[0], 'Find ' + name(missing[0]), 'Meet both heroes first')
    : !active
      ? action(
          'together' + k,
          'Assign this pair',
          name(t.pair[0]) + ' on Patrol · ' + name(t.pair[1]) + ' at Hearth',
        )
      : !s.crew[h.people[r.posts[1]].job]
        ? action(
            'job' + h.people[r.posts[1]].job,
            'Staff the Hearth job',
            g.work[h.people[r.posts[1]].job] + ' needed',
          )
        : !s.patrol
          ? action('tab0', 'Start a patrol', 'Both heroes need to be working')
          : ''
  const reward = (j: number) => benefit(k, j) + (j ? ' with ' + g.work[t.job] : '')
  const story =
    d >= 0
      ? tip(t.ends[d]) +
        title('✓ ' + t.choices[d], reward(d) + ' while paired') +
        (active && d === 1 && !s.crew[t.job]
          ? action('job' + t.job, 'Staff ' + g.sites[t.job + 1], 'Bond needs ' + g.work[t.job])
          : !active
            ? tasks
            : '')
      : n < h.trust
        ? meter(n, h.trust, 'Shared turns') +
          (h.introduction(s, k) ? tip(h.introduction(s, k)) : '') +
          small(
            'Trust grows when both posts work on the same turn. Keep the Hearth job staffed while fighting.',
          ) +
          tasks
        : !active
          ? tasks
          : tip(t.scene) +
            (pending < 0
              ? t.choices.map((c, j) => action('choose' + j, c, reward(j))).join('')
              : title(
                  t.choices[pending],
                  reward(pending) + ' while paired. This choice stays in the Chronicle.',
                ) + group([btn('rethink', 'Go back'), btn('resolve' + pending, 'Write it down')]))
  const illustration = `<i aria-hidden="true" class="episode" style="background-position:${(k % 2) * 100}% ${Math.floor(k / 2) * 50}%"></i>`
  return (
    '<article class="anecdote"><div class="storyHead">' +
    (missing.length ? '' : illustration) +
    '<div>' +
    head +
    '<h2>' +
    t.title +
    '</h2></div></div>' +
    story +
    '</article>'
  )
}
export function fireside(s: g.Tribe, i: number, k: number, pending: number) {
  const active = h.pair(s)
  const section = group([
    btn('hero' + i, 'Heroes', k < 0),
    btn(
      'tale' + (k >= 0 ? k : Math.max(active, 0)),
      'Bonds · ' + s.heroes.decisions.filter((n) => n >= 0).length + '/6',
      k >= 0,
    ),
  ])
  return (
    '<div class="fireside" id="council">' +
    section +
    (k < 0
      ? roster(s, i) +
        (active >= 0
          ? action(
              'tale' + active,
              duo(active),
              s.heroes.decisions[active] >= 0
                ? benefit(active, s.heroes.decisions[active])
                : s.heroes.bonds[active] >= h.trust
                  ? 'A story awaits'
                  : s.heroes.bonds[active] + '/' + h.trust + ' shared turns',
            )
          : tip('Invite two heroes and give them different posts to begin a shared story.'))
      : tale(s, k, pending) +
        '<div class="pairList">' +
        h.tales
          .map((t, j) =>
            btn(
              'tale' + j,
              duo(j) +
                small(
                  (active === j ? 'On duty · ' : '') +
                    (s.heroes.decisions[j] < 0 ? s.heroes.bonds[j] + '/' + h.trust : '✓ ' + t.title),
                ),
              j === k,
            ),
          )
          .join('') +
        '</div>') +
    btn('page0', 'Back to Tribe') +
    '</div>'
  )
}
function flag(s: g.Tribe, i: number) {
  const flown = s.heroes.banner === i
  return `<button class="colours" data-id="fly${i}" aria-pressed="${flown}"><i aria-hidden="true" style="background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 100}%"></i><span><b>${h.colours[i]}</b>${small(flown ? 'Flying · Tap to lower' : 'Fly ' + name(i) + '’s colours')}</span></button>`
}
export function flags(s: g.Tribe) {
  return (
    title('Tribe colours', 'Complete a rank 3 request to earn a banner. Standards keep their bonuses.') +
    h.people
      .map((a, i) =>
        s.heroes.gifts[i] ? flag(s, i) : action('hero' + i, h.colours[i], a.name + ' · ' + h.gifts[i].name),
      )
      .join('')
  )
}
