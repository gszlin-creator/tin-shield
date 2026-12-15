import { shrine, collection } from './shrine'
import { clans, clanOf, display, found, treasures, sockets } from './hoard'
import './hoard.css'
import { hearths, roomOf } from './animation/hearth'
import { web, paths, bindWeb, selectNode } from './web'
import {
  capacity,
  expand,
  roomNames,
  roomCost,
  artOf,
  armour,
  identity,
  combatXP,
  styleOf,
  chooseForm,
  heritage,
  toggleKin,
  toggleResonance,
  activeResonance,
} from './idle'
import { loadForm, portraits } from './animation/formation'
import '@fontsource-variable/nunito'
import '@fontsource-variable/bitter'
import '@fontsource/pixelify-sans/latin-700.css'
import './watch.css'
import { atHome, foes, fresh, kits, read, story } from './shift'
import { prepareAtlas, type Wear } from './rig'
import {
  switchKit,
  abilities,
  effects as moves,
  available,
  changePath,
  classes,
  evolutions,
  forms,
  formSkill,
  castQueue,
  moveCast,
  toggleFormSkill,
  gates,
  gifts,
  goods,
  hit,
  jobs,
  level,
  makeIdle,
  maxLife,
  passives,
  passiveLevel,
  shortSites,
  pay,
  period,
  perks,
  plan,
  rank,
  regions,
  milestones,
  resources,
  restore,
  routes,
  settle,
  sites,
  skill,
  startOrder,
  stock,
  supply,
  traits,
  travel,
  unlockedZone,
  yieldCount,
  floor,
  forecast,
  cap,
} from './idle'
import './idle.css'
import './campaign.css'
import './web.css'
import './den.css'
import { furnish } from './den'
import { animatePanel } from './motion'
import { framing, paintPanel } from './panel'

const app = document.querySelector<HTMLElement>('#app')!
const key = 'tin-shield-solo-v1'
let saving = true
let s = fresh(),
  i = makeIdle(),
  mission = false
try {
  const data = JSON.parse(localStorage.getItem(key) || 'null')
  if (data?.idle && Array.isArray(data.idle.wear) && data.idle.time > 0) {
    i = restore(data.idle)
    s = read(JSON.stringify(data.shift))
    mission = !!data.mission || !atHome(s)
  }
} catch {
  saving = false
}
const usePaths = matchMedia('(max-width: 850px), (pointer: coarse)')
const tabs = ['Adventure', 'Hero', 'Den', 'Hoard', 'Guild']
let tab = 0,
  slot = 0,
  shelf = -1,
  filter = -1,
  treasure = 0,
  shrinePage = 0,
  selected = i.active
let page = 0,
  hearth = true,
  trade = 0,
  site = i.tier,
  tool = -1,
  batch = 10,
  map = false,
  region = routes[i.zone].region,
  guild = 0

let message = ''
let sound = false,
  audio: AudioContext | undefined
const glyphs: Record<string, string> = {
  den: 'M2 21V10L12 3l10 7v11H2M8 21v-6a4 4 0 0 1 8 0v6',
  pick: 'M4 4l16 16M4 15Q6 4 19 3L8 10z',
  tree: 'M12 2L4 12h4l-5 6h18l-5-6h4zM12 18v4',
  fish: 'M2 7l6 5-6 5zM8 12Q14 2 22 12Q14 22 8 12M17 11v1',
  hammer: 'M3 18L14 7l3 3L6 21zM10 4l4-2 8 8-4 3z',
  pot: 'M4 11h16l-2 9H6zM2 11h20M8 7V4m4 3V3m4 4V4',
  star: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  coin: 'M12 2a10 10 0 1 1-0.01 0M12 7l4 5-4 5-4-5z',
  crest: 'M12 2L3 5v8q1 6 9 9 8-3 9-9V5z M12 6v11M7 10h10',
  trail: 'M3 20l5-11 4 6 4-9 6 14H3M8 9V3h5l-1 2 1 2H8',
  book: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1',
  lamp: 'M9 5V3h6v2M5 9l4-4h6l4 4H5l2 10h10l2-10M6 21h12M12 13v3',
  heart: 'M12 21 3 12C-2 4 7 1 12 7c5-6 14-3 9 5z',
  oil: 'M9 3h6m-5 0v6l-5 7q-2 5 3 5h8q5 0 3-5l-5-7V3M7 14h10',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  pin: 'M12 22S4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M9 9a3 3 0 0 0 6 0 3 3 0 0 0-6 0',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  lock: 'M5 10h14v11H5zM8 10V6a4 4 0 1 1 8 0v4',
  check: 'M4 12l5 5L20 6',
}
function icon(name: string) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    glyphs[name] +
    '"/></svg>'
  )
}
function chime(knock = false) {
  if (!sound || !window.AudioContext) return
  const ctx = (audio ??= new AudioContext())
  const notes = knock ? [148, 148, 148, 247, 247, 247] : [440, 660]
  notes.forEach((freq, i) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + i * (knock ? 0.21 : 0.075) + (i > 2 ? 0.45 : 0)
    o.frequency.value = freq
    g.gain.setValueAtTime(0.085, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.27)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.29)
  })
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ shift: s, idle: i, mission }))
    saving = true
  } catch {
    saving = false
  }
}
function advance() {
  const now = Date.now()
  if (mission) {
    i.time = now
    return
  }
  const gap = now - i.time
  const before = structuredClone(i)
  settle(i, now)
  const added = treasures.filter((t) => found(i, t.id) && !found(before, t.id))
  if (added.length) message = 'Hoard · ' + added.map((t) => t.name).join(' · ')
  if (gap > 30000 && before.job !== -1) {
    const delta = i.bag
      .map((v, x) =>
        v - before.bag[x] > 0 ? '+' + (v - before.bag[x]) + ' ' + goods[Math.floor(x / 7)][x % 7] : '',
      )
      .filter(Boolean)
    message =
      (added.length ? message + ' · ' : '') +
      'While away · ' +
      (before.job
        ? delta.join(' · ') || 'Out of supplies'
        : i.wins -
          before.wins +
          ' wins · +' +
          (i.gold - before.gold) +
          ' gold · +' +
          (combatXP(i) - combatXP(before)) +
          ' XP')
  }
}
advance()
supply(s, i)
save()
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
function storyHealth() {
  return kits[s.kit].hp + perks(i).health
}

function healthBar(side: 'hero' | 'foe', name: string, value: number, maximum: number) {
  const hp = Math.min(maximum, Math.max(0, value))
  const percent = (hp * 100) / maximum
  const label = side === 'hero' ? 'Goblin · ' + name : name
  return `<div class="vital vital-${side}${percent <= 25 ? ' critical' : ''}" role="meter"
     aria-label="${label} health" aria-valuemin="0" aria-valuemax="${maximum}" aria-valuenow="${hp}" aria-valuetext="${hp} of ${maximum} HP">
    <div class="vitalLabel"><b>${name}</b><span>${hp}<em>/${maximum}</em></span></div>
    <div class="vitalTrack"><i style="width:${percent}%"></i></div>
  </div>`
}

function combatIntent() {
  const move = forecast(i)
  const safe = i.rest || move.finishing || !move.damage
  const urgent = move.heavy && !safe && !i.guard
  const label = i.rest ? 'Recovering' : move.finishing ? 'Finishing blow' : move.label
  const detail = i.rest
    ? 'Combat paused'
    : move.finishing
      ? 'No counterattack'
      : !move.damage
        ? 'Evade · 0 damage'
        : i.guard
          ? 'Braced · ' + move.damage + ' damage'
          : move.damage +
            ' damage' +
            (urgent ? ' → ' + forecast({ ...i, guard: true }).damage + ' braced' : '')
  return `<div class="intent ${urgent ? 'danger' : i.guard ? 'guarded' : ''}">
    <button data-id="brace" aria-pressed="${i.guard}" ${i.guard || i.rest ? 'disabled' : ''}>
      ${i.guard ? 'Braced ✓' : urgent ? 'Brace now' : 'Brace'}
      <small>${i.guard ? 'Next hit' : urgent && move.impact && !i.ward ? 'Stop burst' : 'Block 15'}</small>
    </button>
    <div><b>${safe ? '' : urgent ? '! Enemy · ' : 'Enemy · '}${label}</b><small>${detail}</small></div>
  </div>`
}

function battleHealth(quest: boolean) {
  const foe = foes[s.enemy]
  return `${!quest && tab === 0 ? combatIntent() : ''}<div class="battleHealth">
  ${healthBar('hero', identity(i), quest ? s.hp : i.life, quest ? storyHealth() : maxLife(i))}
  <span class="hpMark" aria-hidden="true">HP</span>
  ${healthBar('foe', quest ? foe.name : routes[i.zone].enemy, quest ? s.life : i.hp, quest ? foe.hp : cap(i))}
 </div>`
}

function scene(effect: string, healed: number) {
  const show = tab === 3,
    quest = mission && !show && (tab !== 2 || !atHome(s))
  const home = atHome(s),
    fight = quest && s.stage === 'fight'
  const den = tab === 2 && !quest
  const resting = den && hearth
  const training = !quest && !show && !den && i.job === 0
  const f = foes[s.enemy]
  const target = routes[i.zone]
  const fen = quest && ((s.stage === 'fen' && !s.rescued) || (home && s.rescued))
  const pip = quest && ['signal', 'latch'].includes(s.stage)
  const cat = quest && ((home && s.rescued === 2) || (s.stage === 'lamp' && s.found === 2))
  const job = show ? tool : quest || resting ? -1 : den && i.job <= 0 ? trade : i.job - 1
  const worker = job >= 0
  // The executing step owns the backdrop, including during multi-trade orders.
  const room = resting
    ? 'hearth' + roomOf(i.body, i.active)
    : (jobs[job]?.room ??
      (show
        ? 'forge'
        : training
          ? target.room
          : !quest || home
            ? 'inn'
            : ['landing', 'fen', 'lamp'].includes(s.stage) || (fight && s.enemy !== 'rat')
              ? 'sluice'
              : 'wet'))
  const place = show
    ? 'Watch forge'
    : quest
      ? story(s).place
      : training
        ? routes[i.zone].name
        : jobs[i.job - 1]?.name || 'The Copper Kettle'
  const art = fight ? f.art : target.art
  const enemy = fight || training
  const anim = training && effect === 'strike' && i.cast >= 0
  const current = worker
    ? roomNames[job] + ' · ' + jobs[job].name
    : resting
      ? hearths[roomOf(i.body, i.active)]
      : place
  const movement = den || (training && i.rest) ? '' : effect
  const heading = enemy
    ? battleHealth(!!fight)
    : `<div class="encounter"><span>${icon('pin')}${current}</span></div>`
  return `${heading}
  <div class="window ${worker ? 'worker' : resting ? 'hearth' : ''} ${room} ${enemy ? 'battle' : ''} ${fen || pip ? 'company' : ''} ${movement} role${styleOf(i)} work${job} " ${!show && worker && i.job === job + 1 ? 'data-working' : ''} data-body="${worker ? 0 : artOf(i)}" data-throws="${anim && i.cast >= formSkill ? forms[i.cast - formSkill].throws : 0}" data-job="${job}" data-room="${room}" data-art="${art}" style="${framing(art, enemy)}" role="img" aria-label="Goblin at ${current}">
  <div class="paint"></div><div class="light"></div>
  <div class="actor"></div>
  ${enemy ? `<div class="enemy ${!fight && target.boss ? 'boss' : ''} ${art === 6 || art === 16 || art === 12 ? 'flying' : ''}"><i class="${art >= 16 ? 'flora' : ''}" style="${crop(art)}"></i></div>` : ''}
  ${training && effect === 'strike' && i.damage ? '<span class="hit">' + (anim ? skill(i, i.cast).name + ' · ' : '') + i.damage + '</span>' : ''}
  ${healed > 0 && !show && !worker && (!resting || i.job > 0) ? `<span class="healing" aria-label="Recovered ${healed} HP">+${healed} HP</span>` : ''}
  ${training && effect === 'strike' && i.incoming ? '<span class="hurt">−' + i.incoming + '</span>' : ''}
 ${fen || pip ? '<i class="guest ' + (fen ? 'fen' : 'pip') + '"></i>' : ''}
 ${cat ? '<i class="cat"></i>' : ''}
 ${Array.from({ length: 13 }, (_, x) => '<b class="spark" style="left:' + ((x * 37) % 96) + '%;bottom:' + (12 + (x % 4) * 14) + '%;animation-delay:-' + x * 0.47 + 's"></b>').join('')}
 </div>`
}
function action(label: string, hint: string, id: string, primary = false) {
  return `<button class="action ${primary ? 'gold' : ''}" data-id="${id}"><span>${label}<small>${hint}</small></span>${icon('arrow')}</button>`
}
function adventure() {
  const p = story(s, perks(i), i.front >= milestones[1])
  const label = atHome(s)
    ? s.stage === 'return'
      ? 'Homecoming'
      : 'Rescue contract'
    : s.stage === 'fight'
      ? 'Round ' + (s.turn + 1)
      : 'Drowned Cellars'
  const reward =
    s.stage === 'return' ? action('Visit the Shrine', 'See the tribe’s treasures', 'gear', true) : ''
  return `<div class="eyebrow">${label}</div><h1>${p.title}</h1><p>${p.text}</p>
 ${(s.stage === 'fight' ? s.turn : s.log[0]?.endsWith('defeated.') || s.log[0]?.startsWith('Warmed up')) ? '<div class="result">' + esc(s.log[0]) + '</div>' : ''}
 <div class="actions">${reward}${p.choices.map((c, i) => action(c.label, c.hint, 'pick' + i, !reward && !i)).join('')}</div>`
}
function esc(text: string) {
  const n = document.createElement('span')
  n.textContent = text
  return n.innerHTML
}
const meter = (xp: number) =>
  `<meter aria-label="Level progress" min="${floor(rank(xp))}" max="${floor(rank(xp) + 1)}" value="${xp}"></meter>`
function badge(n: number) {
  return (
    '<i aria-hidden="true" class="badge" style="background-position:' +
    (n % 3) * 50 +
    '% ' +
    Math.floor(n / 3) * 50 +
    '%"></i>'
  )
}
function pill(id: string, name: string, active = false, disabled = false) {
  return `<button class="pill" data-id="${id}" aria-pressed="${active}" ${disabled ? 'disabled' : ''}>${name}</button>`
}
const group = (items: string[]) => '<div class="group">' + items.join('') + '</div>'
const title = (label: string, heading: string) =>
  '<div class="eyebrow">' + label + '</div><h1>' + heading + '</h1>'
const line = (v: string) => '<small>' + v + '</small>'
const info = (v: string) => '<div class="result">' + v + '</div>'
const tierName = ['Worn', 'Bronze', 'Steel', 'Moonsteel', 'Star']
function tools() {
  const j = tool,
    o = i.owned[j],
    t = i.tools[j],
    price = 35 * (o + 1) ** 2
  return (
    title('Den tools · ' + jobs[j].name, tierName[t] + ' ' + jobs[j].tool) +
    '<div class="jobGrid">' +
    jobs.map((v, k) => pill('picktool' + k, v.tool, j === k)).join('') +
    '</div>' +
    (i.queue.length ? line('Finish or cancel the order to switch tools.') : '') +
    info('Equipped · +' + t + ' output per cycle · ' + capacity(i, j) + ' capacity') +
    group(
      tierName
        .slice(0, o + 1)
        .map((name, k) => pill('tool' + k, name, t === k, !atHome(s) || !!i.queue.length)),
    ) +
    (o < 4
      ? action(
          'Forge ' + tierName[o + 1] + ' ' + jobs[j].tool,
          goods[o][3] + ' ' + i.bag[stock(3, o)] + '/5 · ' + price + ' gold · +1 output',
          'improve',
          true,
        )
      : info('Fully upgraded')) +
    group([pill('returntrade', 'Back to ' + jobs[j].name), pill('battlekit', 'Tribe hoard')])
  )
}
function hoard() {
  if (tool >= 0) return tools()
  const p = i.plus[slot],
    r = i.runes[slot],
    t = Math.min(3, Math.floor(p / 2)),
    price = 25 * (p + 1) ** 2
  const able = atHome(s)
  const nav = group([
    pill('shrine0', 'Shrine', shrinePage === 0),
    pill('shrine1', 'Build', shrinePage === 1),
    pill('tools', 'Den tools'),
  ])
  if (!shrinePage)
    return (
      nav +
      collection(i, treasure, filter, shelf, able) +
      line(
        'Your tribe keeps every find. Shrine effects follow the active branch. Three matches add 4 healing per cast.',
      ) +
      line(
        'Rescue gifts · ' +
          (s.rescued === 2
            ? 'Fen’s torch and Saff’s collar · +12 HP, +2 power, +1 armour'
            : s.rescued
              ? 'Fen’s torch · +6 HP, +1 power, +1 armour'
              : 'Find Fen on the Wet Stairs'),
      )
    )
  return (
    nav +
    title('Shared by every branch', 'Shrine foundations') +
    group(
      sockets.map((label, k) =>
        pill('upgrade' + k, label + line('+' + i.plus[k] + ' · Rune ' + i.runes[k]), slot === k),
      ),
    ) +
    line('Reinforce the shelf with Den supplies. Its bonuses stay active even when empty.') +
    (able
      ? '<b>' +
        sockets[slot] +
        ' · Tribe bonuses</b>' +
        group([
          pill(
            'enhance',
            'Temper +' + p + line(p === 8 ? 'Full' : 3 + p + ' ' + goods[t][3] + ' · ' + price + 'g'),
            false,
            p >= 8,
          ),
          pill(
            'inscribe',
            'Rune +' + r + line(r === 4 ? 'Full' : '2 ' + goods[r]?.[6] + ' · ' + 40 * (r + 1) + 'g'),
            false,
            r >= 4,
          ),
        ]) +
        line(
          [
            'Temper · +2 power / Rune · +2 power',
            'Per rank · +5 HP & 1 armour / +1 armour',
            'Temper · +1 gold per win / Rune · +2 skill power',
          ][slot],
        ) +
        pill('materials', 'Find materials')
      : '') +
    (mission ? pill('tab0', 'Back to rescue') : '')
  )
}
function classMenu() {
  const a = selected,
    c = classes[a],
    xp = i.xp[a],
    lv = rank(xp),
    locked = !atHome(s)
  const sub =
    '<div class="heroTabs">' +
    [usePaths.matches ? 'Paths' : 'Web', 'Skills', 'Bloodline']
      .map((n, k) => pill('hero' + k, n, page === k))
      .join('') +
    '</div>'
  const body = forms[i.body]
  if (page === 0) return sub + (usePaths.matches ? paths : web)(i, badge, locked)
  if (page === 2)
    return (
      sub +
      group(
        ['Trail', 'Reed', 'Gilt'].map((name, k) =>
          pill(
            'look' + k,
            name + line(k === 0 ? 'Appearance' : k === 1 ? 'Rescue Fen' : 'Rescue Saff'),
            i.wear[0] === k,
            locked || s.rescued < k,
          ),
        ),
      ) +
      title('Bloodline · shared by all branches', evolutions[i.form]) +
      evolutions
        .map((name, k) =>
          pill(
            'form' + k,
            name + line(traits[k] + (k ? ' · Clear ' + regions[k - 1] : '')),
            i.form === k,
            locked || i.front < milestones[k],
          ),
        )
        .join('')
    )
  const sequence = castQueue(i, a)
  const next = a === i.active ? i.rotation % sequence.length : 0
  const queue =
    sub +
    '<div class="spread"><b>Global skill queue</b>' +
    line('Repeats · ' + identity(i)) +
    '</div>' +
    '<div class="castList">' +
    sequence
      .map((k, pos) => {
        const move = skill({ ...i, active: a }, k)
        return (
          '<div class="castRow ' +
          (pos === next ? 'upNext' : '') +
          '"><b>' +
          (pos + 1) +
          '</b><span>' +
          move.name +
          line(
            (k >= formSkill ? forms[k - formSkill].name : 'Class') +
              ' · ' +
              move.interval +
              ' ' +
              (i.body ? 'charge' : resources[a]),
          ) +
          '</span>' +
          (pos === 0
            ? '<strong>First</strong>'
            : '<button class="pill" data-id="earlier' +
              pos +
              '" aria-label="Move ' +
              move.name +
              ' earlier">↑</button>') +
          '</div>'
        )
      })
      .join('') +
    '</div>' +
    line(
      i.body
        ? 'Each evolution remembers its queue. Tap a move to toggle it.'
        : 'Arrows reorder slots for all classes. The highlighted move is next.',
    )
  if (i.body) {
    const bonus = activeResonance(i)
    return (
      queue +
      info(body.passive + ' · ' + body.perk) +
      (bonus ? info(bonus.name + ' · ' + bonus.perk) : '') +
      '<b>Inherited skills</b><div class="pairs">' +
      heritage(i.body)
        .reverse()
        .map((id) => {
          const f = forms[id],
            included = sequence.includes(formSkill + id)
          return pill(
            'kin' + id,
            f.active +
              line(f.detail + ' · +' + skill(i, id + formSkill).boost + ' damage · ' + f.cost + ' charge'),
            included,
            locked || (included && sequence.length === 1),
          )
        })
        .join('') +
      '</div>' +
      line(
        'Each victory trains this evolution’s mastery and your shared goblin level. Every fifth hit gives extra charge.',
      )
    )
  }
  return (
    queue +
    pill(
      'bodycast',
      'Pocket sand' + line('Evade · ' + body.cost + ' ' + resources[a] + ' · Optional goblin skill'),
      sequence.includes(formSkill),
      locked,
    ) +
    line('Equip up to three class skills. Tap again to remove.') +
    '<div class="pairs">' +
    abilities[a]
      .map((name, k) => {
        const pos = sequence.indexOf(k)
        const move = skill({ ...i, active: a }, k)
        return pill(
          'skill' + k,
          (pos >= 0 ? pos + 1 + '. ' : '') +
            name +
            line(
              available(i, a, k)
                ? '+' + move.boost + ' / ' + move.interval + ' ' + resources[a] + ' · ' + moves[k]
                : k >= 4
                  ? c.paths[k - 4]
                  : 'Lv ' + [1, 3, 4, 7][k],
            ),
          pos >= 0,
          locked || !available(i, a, k),
        )
      })
      .join('') +
    '</div><b>Passives · choose two</b><div class="pairs">' +
    passives
      .map((name, k) =>
        pill(
          'passive' + k,
          name + line(gifts[k] + (lv < passiveLevel(a, k) ? ' · Lv ' + (k + 1) : '')),
          i.passive[a].includes(k),
          locked || lv < passiveLevel(a, k),
        ),
      )
      .join('') +
    '</div>'
  )
}
const premise =
  'You left the tribe to try an experiment. Could goblins do better in Kesh? You seem to be the only one who can think ahead. The others packed spoons.'
function den() {
  const built = i.rooms.reduce((a, b) => a + b, 0)
  const door = (k: number) =>
    `<span aria-hidden="true" class="door ${jobs[k]?.room ?? 'inn'}" style="--offset:${[1, 33.5, 66.5, 0, 0, 0, 99][k] ?? 0}%"><i class="paint"></i></span>`
  const rooms =
    '<div class="denTitle"><b>Under the Kettle</b><small>' +
    built +
    '/14 expansions</small></div><div class="jobGrid burrows">' +
    pill('hearth', door(-1) + 'Hearth' + line('Home'), hearth) +
    jobs
      .map((v, k) =>
        pill(
          'select' + k,
          door(k) +
            ['Mine', 'Wood', 'Fish', 'Smith', 'Cook', 'Brew', 'Runes'][k] +
            line((i.job === k + 1 ? '▶ ' : '') + 'Lv ' + rank(i.trade[k])) +
            '<span class="pips" aria-label="' +
            v.name +
            ' room level ' +
            (1 + i.rooms[k]) +
            '">' +
            '◆'.repeat(1 + i.rooms[k]) +
            '◇'.repeat(2 - i.rooms[k]) +
            '</span>',
          !hearth && k === trade,
        ),
      )
      .join('') +
    '</div>'
  if (!atHome(s))
    return (
      info('The crew is waiting for you to finish the rescue.') +
      action('Return to rescue', story(s).place, 'tab0', true)
    )
  if (hearth)
    return (
      rooms +
      title(hearths[roomOf(i.body, i.active)] + ' · ' + i.life + '/' + maxLife(i) + ' HP', identity(i)) +
      info(
        i.job > 0
          ? 'The crew is working. Rest by the fire for 1 HP per cycle.'
          : i.job === 0
            ? 'On patrol · Starting a work order brings you home to rest.'
            : 'Off duty · Pick a room to put the crew to work.',
      ) +
      (i.job > 0
        ? action(
            'Visit ' + roomNames[i.job - 1],
            jobs[i.job - 1].name + ' in progress',
            'select' + (i.job - 1),
            true,
          )
        : '') +
      line('One crew, seven rooms. Build storage and training space with Copper and Oak from the Quay.') +
      (i.job !== 0 && atHome(s) ? action('Resume combat', routes[i.zone].name, 'resume') : '')
    )
  return rooms + workshop()
}
function workshop() {
  const j = trade,
    t = site,
    job = jobs[j],
    q = i.queue,
    off = !atHome(s) || i.front < gates[t]
  const recipe =
    job.cost
      .map((n, k) => (n ? n + ' ' + goods[t][k] : ''))
      .filter(Boolean)
      .join(' + ') || 'Gather'
  const material = (k: number) => i.bag[stock(k, t)]
  const orders = plan(i, j, t, batch)
  return (
    (q.length
      ? '<div class="currentOrder"><b>Now · ' +
        jobs[q[0].job].name +
        ' · ' +
        tierName[i.tools[q[0].job]] +
        ' ' +
        jobs[q[0].job].tool +
        '</b>' +
        line(
          'Order · ' + q.map((o) => goods[o.tier][o.job] + ' × ' + o.left).join(' → ') + ' · cycles left',
        ) +
        '</div>'
      : '') +
    group(shortSites.map((name, k) => pill('site' + k, name, site === k, i.front < gates[k]))) +
    '<div class="denTitle"><b>' +
    roomNames[j] +
    '</b><small>Room ' +
    (i.rooms[j] + 1) +
    ' · ' +
    capacity(i, j) +
    ' storage</small></div>' +
    group([
      pill(
        'tools',
        (q.length ? 'Recipe · ' : '') + tierName[i.tools[j]] + ' ' + job.tool + line('Change in Hoard →'),
      ),
      pill('bag', 'Stock · ' + material(j) + line(goods[t][j] + ' · View bag')),
    ]) +
    '<b>' +
    job.name +
    ' · ' +
    recipe +
    ' → ' +
    yieldCount(i, j) +
    ' ' +
    goods[t][j] +
    ' / 2s</b>' +
    meter(i.trade[j]) +
    group([1, 10, 20, 50].map((n) => pill('amount' + n, '×' + n, n === batch))) +
    (off
      ? info('Den work pauses during a rescue.')
      : action(
          (i.job > 0 ? 'Replace order · ' : 'Make ') + batch + ' ' + goods[t][j],
          orders.map((o) => jobs[o.job].name + ' × ' + o.left).join(' → '),
          'order',
          true,
        ) +
        group([
          pill('gather', j < 3 ? 'Gather until full' : 'Use available stock'),
          pill('buildshrine', 'Build shrine'),
        ])) +
    expansion(j) +
    line(
      sites[t] +
        ' · Orders gather missing materials automatically. Lv 5 and 15 add one output each. Sites open after regions 1, 3 and 5.',
    )
  )
}
function expansion(j: number) {
  const cost = roomCost(i.rooms[j])
  if (!cost) return info('Fully expanded · +500 storage · +40% profession XP')
  const reason =
    i.job > 0 ? 'Finish or stop work first' : !atHome(s) ? 'Finish the rescue first' : 'Quay stock'
  return (
    '<div class="build">' +
    pill(
      'expand',
      'Build ' +
        (i.rooms[j] ? 'training loft' : 'storeroom') +
        ' · +250 storage · +20% base XP' +
        line(reason + ' · Copper ' + i.bag[0] + '/' + cost + ' · Oak ' + i.bag[1] + '/' + cost),
      false,
      !atHome(s) || i.job > 0 || i.bag[0] < cost || i.bag[1] < cost,
    ) +
    '</div>'
  )
}
function bag() {
  return (
    group(shortSites.map((name, k) => pill('site' + k, name, site === k, i.front < gates[k]))) +
    '<div class="pairs">' +
    jobs
      .map((j, k) => pill('stock' + k, goods[site][k] + ' · ' + i.bag[stock(k, site)] + line(j.name + ' →')))
      .join('') +
    '</div>' +
    group([
      pill(
        'meal',
        'Eat · ×2 XP' + line('10 wins · +' + (site + 1) * 3 + ' recovery'),
        false,
        !atHome(s) || !i.bag[stock(4, site)],
      ),
      pill(
        'ward',
        'Drink · resist' + line(10 * (site + 1) + ' wins · −6 damage'),
        false,
        !atHome(s) || !i.bag[stock(5, site)],
      ),
    ]) +
    line(i.bonus + ' meal wins · ' + i.ward + ' protected wins remaining')
  )
}
function journal() {
  const sub = group(['Guild', 'Bag', 'Log'].map((v, k) => pill('guild' + k, v, guild === k)))
  if (guild === 1) return sub + bag()
  if (guild === 2)
    return (
      sub +
      title('Shift ' + (s.cleared + 1), 'Field notes') +
      info(premise) +
      '<ol>' +
      s.log.map((v) => '<li>' + esc(v) + '</li>').join('') +
      '</ol>' +
      line('Up to 8 hours away. Rescues wait for you. Sound is toggled in the header.') +
      '<button class="link" data-id="reset">Start over</button>'
    )
  return (
    sub +
    title('Field journal · ' + i.front + '/' + routes.length, 'Guild board') +
    line(i.wins + ' victories · ' + i.losses + ' defeats · ' + s.rescued + '/2 rescued') +
    (mission ? pill('tab0', 'Resume rescue') : contract()) +
    regions
      .map((v, k) =>
        pill(
          'claim' + k,
          v +
            line(
              i.claims[k]
                ? 'Badge earned'
                : i.front >= milestones[k + 1]
                  ? 'Claim ' + (k + 1) * 100 + ' gold'
                  : 'Defeat ' + routes[milestones[k + 1] - 1].enemy,
            ),
          !!i.claims[k],
          !!i.claims[k] || i.front < milestones[k + 1],
        ),
      )
      .join('') +
    '<b>Bestiary · ' +
    i.progress.filter(Boolean).length +
    '/' +
    routes.length +
    '</b>' +
    line(routes.map((r, k) => (i.progress[k] ? r.enemy : '?')).join(' · '))
  )
}
function contract() {
  const required = s.rescued ? milestones[1] : 1
  return i.front < required
    ? pill('map', 'Clear ' + routes[required - 1].name + ' to find ' + (s.rescued ? 'Saff' : 'Fen'))
    : action(
        ['Bring Fen home', 'The second lamp', 'Night patrol'][s.rescued],
        ['Fen’s torch', 'Saff’s collar', 'Replay the rescue'][s.rescued] + ' · Pauses work',
        'quest',
      )
}
function dashboard() {
  if (mission) return adventure() + (atHome(s) ? pill('back', 'Return to training') : '')
  if (map)
    return (
      group([
        pill('prev', '‹', false, !region),
        pill('map', regions[region] + ' ×', true),
        pill('next', '›', false, region === regions.length - 1),
      ]) +
      routes
        .slice(milestones[region], milestones[region + 1])
        .map((r, k) => {
          const n = milestones[region] + k
          return (
            pill(
              'zone' + n,
              n +
                1 +
                ' · ' +
                (r.boss ? 'Boss · ' : '') +
                r.name +
                line(
                  r.enemy +
                    ' · ' +
                    r.hp +
                    ' HP · ' +
                    (i.progress[n] >= r.goal ? 'Cleared' : i.progress[n] + '/' + r.goal),
                ),
              n === i.zone,
              n > unlockedZone(i),
            ) + (n === i.zone ? line(r.note) : '')
          )
        })
        .join('') +
      pill('auto', 'Advance after clear · ' + (i.auto ? 'On' : 'Off') + line('Stops before bosses'), i.auto) +
      line(
        [
          'Brace on turn three. Watch for the mimic’s snap and the King’s crush.',
          'Break heavy armour with bursts.',
          'Brace on turn three to stop tide healing.',
          'Silence drains a charge unless protected.',
          'Scorch pierces armour. Bring a tonic.',
          'Drink an antidote before venom surges.',
        ][region],
      )
    )
  const r = routes[i.zone],
    a = skill(i),
    next = i.progress[i.zone] >= r.goal && i.zone + 1 < routes.length
  return (
    '<div class="spread"><div>' +
    title('Floor ' + (i.zone + 1) + ' · ' + r.dungeon, r.name) +
    '</div>' +
    pill('map', 'Map') +
    '</div>' +
    (!i.front ? info(premise) : '') +
    (i.job !== 0 ? action('Resume combat', r.name + ' · ' + identity(i), 'resume', true) : '') +
    '<button class="skill" data-id="rotation"><span class="editQueue">Skills →</span>' +
    badge(styleOf(i)) +
    '<b>' +
    a.name +
    ' · ' +
    (i.body ? 'Charge' : resources[i.active]) +
    ' ' +
    i.charge +
    '/' +
    a.interval +
    '</b>' +
    line(
      i.charge >= a.interval
        ? 'Ready · Casts next beat'
        : castQueue(i).length === 1
          ? hit(i) + ' power · +' + a.boost + ' on cast'
          : castQueue(i)
              .map((n) => skill(i, n).name)
              .join(' → '),
    ) +
    '<div class="pips">' +
    Array.from({ length: a.interval }, (_, k) => '<i class="' + (k < i.charge ? 'on' : '') + '"></i>').join(
      '',
    ) +
    '</div></button>' +
    (next
      ? action(
          (routes[i.zone + 1].boss ? 'Challenge ' : 'Travel to ') + routes[i.zone + 1].name,
          routes[i.zone + 1].enemy + ' · ' + routes[i.zone + 1].hp + ' HP',
          'zone' + (i.zone + 1),
          true,
        )
      : info(
          i.front === routes.length
            ? 'The sluice is open · Mother of Rue freed'
            : i.progress[i.zone] + ' / ' + r.goal + ' wins · ' + (r.boss ? 'Boss' : 'Clear to advance'),
        )) +
    pill(
      'loot' + i.zone,
      treasures[i.zone].name +
        line(
          found(i, i.zone)
            ? 'In the Hoard →'
            : (i.hunt === i.zone ? 'Hunting' : 'Hoard') +
                ' · ' +
                i.progress[i.zone] +
                '/' +
                treasures[i.zone].need +
                ' wins →',
        ),
    ) +
    contract() +
    (i.bonus || i.ward ? line(i.bonus + ' double XP · ' + i.ward + ' protected wins') : '')
  )
}
function stats() {
  if (mission) {
    const status =
      s.stage === 'fight' && tab !== 3
        ? `<span>${icon('pin')}${story(s, perks(i), i.front >= milestones[1]).place}</span>`
        : `<span class="health">${icon('heart')} HP <b>${s.hp}/${storyHealth()}</b></span>`
    return `<div class="stats">${status}<span>${icon('lamp')} Light <b>${s.light}</b></span><span>${icon('oil')} Oil <b>${s.oil}</b></span></div>`
  }
  const activity =
    i.job === -1
      ? 'Paused'
      : i.job
        ? jobs[i.job - 1].name
        : tab === 3
          ? 'HP ' + i.life + '/' + maxLife(i) + ' · ' + identity(i)
          : routes[i.zone].name
  const countdown = i.rest ? ' · Recovery ' + (i.rest * period) / 1000 + 's' : ''
  const streak = i.job === 0 && i.defeatStreak ? ' · Defeats ' + i.defeatStreak + '/3' : ''
  return `<div class="training"><div><b>${tab === 2 && i.job === 0 ? 'Patrol · ' : ''}${activity}${countdown}${streak}</b><small>${esc(i.last)}</small></div><button data-id="pause" ${i.job === -1 ? 'disabled' : ''}>${i.job === -1 ? 'Idle' : i.queue.length ? 'Cancel' : 'Pause'}</button><progress max="${period}" value="0"></progress></div>`
}
function header() {
  return `<div class="brand">${icon('crest')} Goblins!</div><div class="profile">${identity(i)} · Lv ${level(i)}${meter(combatXP(i))}</div><span class="money">${icon('coin')}${i.gold}</span><button class="audio" aria-label="Sound" aria-pressed="${sound}" data-id="sound">${icon(sound ? 'sound' : 'mute')}</button>`
}
// Keep the page, scroll container and bottom controls mounted between beats.
app.innerHTML = `<header></header><button hidden class="notice" data-id="dismiss"></button>
<main><div class="stage"></div><section></section></main>
<nav>${tabs.map((name, n) => `<button data-id="tab${n}">${icon(['trail', 'star', 'den', 'crest', 'book'][n])}${name}</button>`).join('')}</nav>`
const menu = app.querySelector('section')!
let previousMenu = ''
let pendingPaint = false
function render(effect = '', auto = false, healed = 0) {
  const scroll = menu.scrollTop
  // A new loot banner or wrapped combat line can move the whole menu.
  const menuTop =
    auto && window.scrollY > 0 && matchMedia('(max-width:850px)').matches
      ? menu.getBoundingClientRect().top
      : undefined
  const old = auto ? (document.activeElement as HTMLElement)?.dataset.id : undefined
  const notice = !saving ? 'Progress cannot be saved here.' : message
  const backdrop =
    tab === 3 && tool < 0
      ? `<div class="denTitle"><b>Tribe hoard</b><small>${treasures.filter((t) => found(i, t.id)).length}/20 found</small></div>${shrine(i, shelf)}
      <div class="hoardStats">${clans[clanOf(i)]} · ${hit(i)} power · ${armour(i)} armour · ${maxLife(i)} HP</div>`
      : scene(effect, healed)
  pendingPaint = false
  app.querySelector('header')!.innerHTML = header()
  const banner = app.querySelector<HTMLButtonElement>('.notice')!
  banner.hidden = !notice
  banner.textContent = notice ? notice + ' ×' : ''
  app.querySelector('main')!.classList.toggle('compact', !!tab)
  app.querySelector('.stage')!.innerHTML = backdrop + stats()
  const contents = [dashboard, classMenu, den, hoard, journal][tab]()
  // Desktop hoard moves its trophy out of the menu and into the stage.
  const refresh = !auto || contents !== previousMenu || tab === 3
  if (refresh) {
    menu.innerHTML = contents
    previousMenu = contents
  }
  app.querySelectorAll('nav button').forEach((button, index) => {
    if (tab === index) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  })
  const trophy = app.querySelector('.trophy')
  if (trophy && matchMedia('(min-width:851px)').matches) app.querySelector('.hoardStats')!.after(trophy)
  const panel = app.querySelector<HTMLElement>('.window')
  if (panel) {
    furnish(panel, i.rooms)
    if (refresh) bindWeb()
    paintPanel(panel, panel.dataset.room!, Number(panel.dataset.art), panel.classList.contains('battle'))
    const worker = panel.classList.contains('worker')
    const plain: Wear = [0, 0, 0]
    const look = worker ? plain : i.wear
    const grade = i.tools[Number(panel.dataset.job)] || 0
    const role = worker ? 0 : styleOf(i),
      cast = mission ? -1 : i.cast >= formSkill ? forms[i.cast - formSkill].effect : i.cast,
      form = worker ? 0 : i.form
    const body = Number(panel.dataset.body)
    if (tab === 1 && page === 0) {
      if (refresh) portraits()
    } else {
      void (worker ? Promise.resolve(null) : body ? loadForm(body) : prepareAtlas())
        .then((image) => {
          if (!panel.isConnected) return
          document.documentElement.classList.add('atlas-ready')
          animatePanel(
            panel,
            image,
            look,
            form,
            grade,
            role,
            cast,
            Math.max(0, Date.now() - i.time) % period,
            worker ? plain : [i.wear[1], i.wear[1], i.wear[2]],
          )
        })
        .catch((error) => {
          if (!panel.isConnected) return
          console.error('Unable to show character', body, error)
          const retry = document.createElement('button')
          retry.className = 'retryArt'
          retry.textContent = 'Retry character art'
          retry.onclick = () => render()
          panel.append(retry)
        })
    }
  }
  if (scroll) menu.scrollTop = scroll
  if (menuTop !== undefined) {
    const shift = menu.getBoundingClientRect().top - menuTop
    if (Math.abs(shift) >= 1) window.scrollBy(0, shift)
  }
  if (old) app.querySelector<HTMLButtonElement>('[data-id="' + old + '"]')?.focus({ preventScroll: true })
}
app.addEventListener('click', (ev) => {
  const id = (ev.target as Element).closest('button')?.dataset.id
  if (!id) return
  advance()
  const oldTab = tab
  let effect = ''
  let healed = 0
  const n = Number(id.match(/\d+$/)?.[0]),
    home = atHome(s)
  message = ''
  if (id.startsWith('find')) {
    treasure = n
    shrinePage = 0
  } else if (id.startsWith('shrine')) shrinePage = n
  else if (id.startsWith('upgrade')) slot = n
  else if (id.startsWith('filter') || id.startsWith('slot') || id === 'allslots') {
    shrinePage = 0
    if (id.startsWith('filter')) filter = n - 1
    else shelf = id === 'allslots' || n === shelf ? -1 : n
    const list = treasures.filter(
      (t) => (filter === -1 || t.clan === filter) && (shelf === -1 || t.slot === shelf),
    )
    treasure =
      list.find((t) => i.shrine.includes(t.id))?.id ?? list.find((t) => found(i, t.id))?.id ?? list[0].id
  } else if (id.startsWith('display') && home) display(i, n)
  else if (id.startsWith('loot')) {
    tab = 3
    tool = shelf = filter = -1
    shrinePage = 0
    treasure = n
  } else if (id.startsWith('branch-')) selectNode(i, id.slice(7))
  else if (id.startsWith('jump-') || id.startsWith('node-')) selectNode(i, id.slice(5))
  else if (id === 'sound') sound = !sound
  else if (id === 'reset') {
    if (!confirm('Erase all Goblins! levels, inventory, rescues and hoard?')) return
    s = fresh()
    i = makeIdle()
    mission = false
    selectNode(i, 'inspect0')
    selected = slot = tab = site = trade = page = region = guild = 0
    tool = -1
    map = false
  } else if (id.startsWith('tab') || id === 'gear') {
    tool = -1
    if (n === 3 || id === 'gear') {
      shrinePage = 0
      shelf = filter = -1
      treasure = i.zone
    }
    page = 0

    guild = 0
    map = false
    tab = id === 'gear' ? 3 : n
    if (tab === 2) hearth = true
    selected = i.active
  } else if (id === 'quest') {
    tab = 0
    mission = true
    i.time = Date.now()
  } else if (id === 'back') {
    mission = false
    i.time = Date.now()
  } else if (id.startsWith('pick') && !id.startsWith('picktool') && mission) {
    const c = story(s, perks(i), i.front >= milestones[1]).choices[n]
    effect =
      s.stage === 'signal'
        ? 'knocks'
        : s.stage === 'fight'
          ? c.label === 'Brace'
            ? 'guard'
            : c.label === 'Burn oil'
              ? 'heal'
              : 'strike'
          : 'enter'
    const hp = s.hp
    c.run()
    if (c.label === 'Burn oil') healed = s.hp - hp
  } else if (id === 'map') {
    tab = 0
    map = oldTab !== tab || !map
    region = routes[i.zone].region
  } else if (id === 'prev') region--
  else if (id === 'next') region++
  else if (id === 'rotation') {
    page = 1
    tab = 1
    selected = i.active
  } else if (id.startsWith('hero')) page = n
  else if (id.startsWith('guild')) guild = n
  else if (id === 'hearth') hearth = true
  else if (id.startsWith('select')) {
    hearth = false
    trade = n
  } else if (id.startsWith('site')) site = n
  else if (id.startsWith('amount')) batch = n
  else if (id === 'tools') {
    tool = trade
    tab = 3
  } else if (id.startsWith('picktool')) tool = trade = n
  else if (id === 'battlekit' || id === 'buildshrine') {
    shrinePage = id === 'buildshrine' ? 1 : 0
    tab = 3
    tool = -1
  } else if (id === 'bag') {
    tab = 4
    guild = 1
  } else if (id.startsWith('stock')) {
    trade = n
    tab = 2
    hearth = false
  } else if (id === 'materials' || id === 'returntrade') {
    tab = 2
    hearth = false
    trade = id === 'materials' ? 3 : tool
    tool = -1
  } else if (id.startsWith('claim') && !i.claims[n] && i.front >= milestones[n + 1]) {
    i.gold += 100 * (n + 1)
    i.claims[n] = 1
    message = 'Guild badge earned'
  } else if (home) {
    if (id === 'expand' && expand(i, trade))
      message = roomNames[trade] + ' expanded to room level ' + (1 + i.rooms[trade])
    const failed = 'Collect more materials or gold first.'
    if (id === 'enhance') {
      const p = i.plus[slot]
      if (p < 8 && pay(i, stock(3, Math.floor(p / 2)), 3 + p, 25 * (p + 1) ** 2)) i.plus[slot]++
      else message = failed
    }
    if (id === 'inscribe') {
      const r = i.runes[slot]
      if (r < 4 && pay(i, stock(6, r), 2, 40 * (r + 1))) i.runes[slot]++
      else message = failed
    }
    if (id === 'improve') {
      const o = i.owned[tool]
      if (o < 4 && pay(i, stock(3, o), 5, 35 * (o + 1) ** 2)) {
        i.tools[tool] = ++i.owned[tool]
        message = 'Tool forged and equipped'
      } else message = failed
    }
    if (id.startsWith('tool') && n <= i.owned[tool] && !i.queue.length) i.tools[tool] = n
    if (id.startsWith('skill') || id.startsWith('passive')) {
      const active = id.startsWith('skill'),
        list = (active ? i.load : i.passive)[selected],
        pos = list.indexOf(n)
      if (pos >= 0) {
        if (!active || list.length > 1) list.splice(pos, 1)
        else message = 'Equip another skill first.'
      } else if (list.length < (active ? 3 : 2)) list.push(n)
      else message = 'Remove a selection first.'
      if (selected === i.active) {
        i.rotation = 0
        i.charge = 0
      }
    }
    if (id.startsWith('basic') && n === i.active && !i.body) {
      changePath(i, n, -1)
      selectNode(i, 'current')
    }
    if (id.startsWith('become') || id.startsWith('advance')) {
      const branch = id.startsWith('advance')
      selected = branch ? Math.floor(n / 2) : n
      switchKit(i, selected)
      if (branch) changePath(i, selected, n % 2)
      if (branch) selectNode(i, 'current')
      message = identity(i) + (i.job === 0 ? ' · Training' : ' · Resume combat to train')
    }
    if (id.startsWith('res-')) toggleResonance(i, id.slice(4))
    if (id.startsWith('kin')) toggleKin(i, n)
    if (id === 'bodycast') toggleFormSkill(i)
    else if (id.startsWith('body')) {
      chooseForm(i, n)
      if (i.job !== 0) message = 'Resume combat to train ' + identity(i)
    }
    if (id.startsWith('earlier')) moveCast(i, selected, n)
    if (id.startsWith('look') && n <= s.rescued) i.wear = [n, n, n]
    if (id.startsWith('form') && i.front >= milestones[n]) i.form = n
    if (id === 'meal' && i.bag[stock(4, site)]) {
      i.bag[stock(4, site)]--
      i.bonus += 10
      i.meal = (site + 1) * 3
      message = 'Double XP for ' + i.bonus + ' wins'
    }
    if (id === 'ward' && i.bag[stock(5, site)]) {
      i.bag[stock(5, site)]--
      i.ward += 10 * (site + 1)
      message = 'Protected for ' + i.ward + ' wins'
    }
    if (id === 'order' || id === 'gather') {
      const orders =
        id === 'order' ? plan(i, trade, site, batch) : [{ job: trade, tier: site, left: Infinity }]
      if (id === 'gather' && !jobs[trade].cost.every((v, k) => i.bag[stock(k, site)] >= v))
        message = 'Choose Make to gather ingredients first.'
      else {
        startOrder(i, orders)
        if (id === 'gather') i.queue = []
        if (!i.rest || mission) i.time = Date.now()
        mission = false
      }
    }
    if (id === 'pause') {
      i.job = -1
      i.queue = []
      i.last = 'Choose a Den room or resume combat.'
    }
    if (id === 'auto') i.auto = !i.auto
    if (id === 'brace' && i.job === 0 && !i.rest) i.guard = true
    if (id.startsWith('hunt') && n <= unlockedZone(i) && !found(i, n)) {
      i.hunt = n
      travel(i, n)
      if (!i.rest || mission) i.time = Date.now()
      effect = 'enter'
      map = mission = false
      tab = 0
    }
    if (id === 'resume' || id.startsWith('zone')) {
      effect = 'enter'
      travel(i, id.startsWith('zone') ? n : i.zone)
      if (!i.rest || mission) i.time = Date.now()
      map = mission = false
      tab = 0
    }
  }
  i.life = Math.min(maxLife(i), i.life)
  supply(s, i)
  chime(effect === 'knocks')
  save()
  render(effect, false, healed)
  if (
    tab !== oldTab ||
    id.startsWith('tab') ||
    id.startsWith('hero') ||
    id === 'quest' ||
    id === 'gear' ||
    id.startsWith('pick') ||
    id === 'resume'
  ) {
    window.scrollTo(0, 0)
    app.querySelector('section')!.scrollTop = 0
  }
  if (
    ((id.startsWith('select') || id === 'hearth') && matchMedia('(min-width:851px)').matches) ||
    id === 'returntrade' ||
    id.startsWith('stock') ||
    id === 'materials'
  ) {
    window.scrollTo(0, 0)
    app.querySelector('section')!.scrollTop = 0
  }
  if (id.startsWith('find')) app.querySelector('section .trophy')?.scrollIntoView({ block: 'nearest' })
  if (id.startsWith('node-') || id.startsWith('jump-')) {
    if (usePaths.matches) window.scrollTo(0, 0)
    else app.querySelector('.nodeHead')?.scrollIntoView({ block: 'nearest' })
  }
  if ((ev as MouseEvent).detail === 0) {
    const focus =
      app.querySelector<HTMLButtonElement>('[data-id="' + id + '"]:enabled') ??
      app.querySelector<HTMLButtonElement>('section button:enabled')
    focus?.focus({ preventScroll: true })
  }
})
render()
usePaths.addEventListener('change', () => {
  if (tab === 1 && page === 0) render()
})
matchMedia('(min-width:851px)').addEventListener('change', () => {
  if (tab === 3 && tool < 0) render()
})
window.addEventListener('pagehide', () => {
  advance()
  save()
})
// Native scrolling cancels pointer events early. Follow the fingers through
// touchend, then let momentum settle before replacing any hit targets.
let touching = false
let quietUntil = 0
function settleScroll() {
  quietUntil = performance.now() + 160
}
function trackTouch(event: TouchEvent) {
  touching = event.touches.length > 0
  if (!touching) settleScroll()
}
for (const type of ['touchstart', 'touchend', 'touchcancel'] as const)
  document.addEventListener(type, trackTouch, { passive: true })
document.addEventListener('scroll', settleScroll, { passive: true, capture: true })
setInterval(() => {
  if (document.hidden || mission || (i.job === -1 && !pendingPaint)) return
  if (i.job !== -1 && Date.now() - i.time >= period) {
    advance()
    save()
    pendingPaint = true
  }
  if (
    pendingPaint &&
    !touching &&
    performance.now() >= quietUntil &&
    !app.querySelector('button:active,.sky.dragging')
  ) {
    render(i.job === 0 && i.damage && tab !== 3 ? 'strike' : '', true, i.healed)
  }
  const bar = app.querySelector('progress')
  if (bar) bar.value = Date.now() - i.time
}, 100)
document.addEventListener('visibilitychange', () => {
  touching = false
  advance()
  save()
  if (!document.hidden) render()
})
