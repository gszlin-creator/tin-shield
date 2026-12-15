import { loadForms, portraits } from './animation/formation'
import '@fontsource-variable/nunito'
import '@fontsource-variable/bitter'
import '@fontsource/pixelify-sans/latin-700.css'
import './watch.css'
import { atHome, foes, fresh, kits, read, story } from './shift'
import { prepareAtlas, rig, slots, pieces, effects, type Wear } from './rig'
import {
  switchKit,
  access,
  abilities,
  effects as moves,
  armour,
  available,
  changePath,
  classes,
  costs,
  evolutions,
  forms,
  formSkill,
  castQueue,
  moveCast,
  toggleFormSkill,
  forge,
  gates,
  gifts,
  goods,
  hit,
  hybridReady,
  jobs,
  level,
  makeIdle,
  mastery,
  maxLife,
  owns,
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
  resourceTips,
  resources,
  restore,
  routes,
  schools,
  settle,
  sites,
  skill,
  specId,
  startOrder,
  stock,
  supply,
  threat,
  traits,
  travel,
  unlockedZone,
  yieldCount,
  floor,
  cap,
} from './idle'
import './idle.css'
import './campaign.css'
import { animatePanel } from './motion'
import { framing, paintPanel } from './panel'

const app = document.querySelector<HTMLElement>('#app')!
const atlas = Promise.all([prepareAtlas(), loadForms()])
  .then(([img]) => img)
  .catch(() => {
    // Keep the full painted sheet when canvas decoding is unavailable.
  })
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
const tabs = ['Adventure', 'Hero', 'Trades', 'Gear', 'Guild']
let tab = 0,
  slot = 0,
  preview: Wear = [...i.wear],
  selected = i.active
let page = 0,
  trade = 0,
  site = i.tier,
  tool = -1,
  batch = 10,
  map = false,
  region = routes[i.zone].region,
  guild = 0
let formMenu = false
let message = ''
let sound = false,
  audio: AudioContext | undefined
const glyphs: Record<string, string> = {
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
  if (gap > 30000 && before.job !== -1) {
    const delta = i.bag
      .map((v, x) =>
        v - before.bag[x] > 0 ? '+' + (v - before.bag[x]) + ' ' + goods[Math.floor(x / 7)][x % 7] : '',
      )
      .filter(Boolean)
    message =
      'While away · ' +
      (before.job
        ? delta.join(' · ') || 'Out of supplies'
        : i.wins -
          before.wins +
          ' wins · +' +
          (i.gold - before.gold) +
          ' gold · +' +
          (i.xp[i.active] - before.xp[i.active]) +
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

function battleHealth(quest: boolean) {
  const foe = foes[s.enemy]
  return `<div class="battleHealth">
  ${healthBar('hero', classes[i.active].name, quest ? s.hp : i.life, quest ? storyHealth() : maxLife(i))}
  <span class="hpMark" aria-hidden="true">HP</span>
  ${healthBar('foe', quest ? foe.name : routes[i.zone].enemy, quest ? s.life : i.hp, quest ? foe.hp : cap(i))}
 </div>`
}

function scene(effect: string, healed: number) {
  const show = tab === 3,
    quest = mission && !show
  const home = atHome(s),
    fight = quest && s.stage === 'fight'
  const training = !quest && !show && i.job === 0
  const f = foes[s.enemy]
  const target = routes[i.zone]
  const fen = quest && ((s.stage === 'fen' && !s.rescued) || (home && s.rescued))
  const pip = quest && ['signal', 'latch'].includes(s.stage)
  const cat = quest && ((home && s.rescued === 2) || (s.stage === 'lamp' && s.found === 2))
  const job = show ? tool : !quest ? i.job - 1 : -1
  // The executing step owns the backdrop, including during multi-trade orders.
  const room =
    jobs[job]?.room ??
    (show
      ? 'forge'
      : training
        ? target.room
        : !quest || home
          ? 'inn'
          : ['landing', 'fen', 'lamp'].includes(s.stage) || (fight && s.enemy !== 'rat')
            ? 'sluice'
            : 'wet')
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
  const current = job >= 0 ? jobs[job].name : place
  const movement = training && i.rest ? '' : effect
  const heading = enemy
    ? battleHealth(!!fight)
    : `<div class="encounter"><span>${icon('pin')}${current}</span></div>`
  return `${heading}
  <div class="window ${room} ${enemy ? 'battle' : ''} ${fen || pip ? 'company' : ''} ${movement} role${i.active} work${job} " ${!show && job >= 0 ? 'data-working' : ''} data-body="${i.body}" data-throws="${anim && i.cast === formSkill ? Math.max(0, i.body - 2) : 0}" data-job="${job}" data-room="${room}" data-art="${art}" style="${framing(art, enemy)}" role="img" aria-label="Goblin at ${current}">
  <div class="paint"></div><div class="light"></div>
  <div class="actor">${rig(show ? preview : i.wear, i.form, job, i.tools[job], i.active)}</div>
  ${enemy ? `<div class="enemy ${!fight && target.boss ? 'boss' : ''} ${art === 6 || art === 16 || art === 12 ? 'flying' : ''}"><i class="${art >= 16 ? 'flora' : ''}" style="${crop(art)}"></i></div>` : ''}
  ${training && effect === 'strike' && i.damage ? '<span class="hit">' + (anim ? skill(i, i.cast).name + ' · ' : '') + i.damage + '</span>' : ''}
  ${healed > 0 && !show ? `<span class="healing" aria-label="Recovered ${healed} HP">+${healed} HP</span>` : ''}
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
  const reward = s.stage === 'return' ? action('Inspect your kit', 'Change gear at the inn', 'gear', true) : ''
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
    title('Trade gear · ' + jobs[j].name, tierName[t] + ' ' + jobs[j].tool) +
    '<div class="jobGrid">' +
    jobs.map((v, k) => pill('picktool' + k, v.tool, j === k)).join('') +
    '</div>' +
    (i.queue.length ? line('Finish or cancel the order to switch tools.') : '') +
    info('Equipped · +' + t + ' output per cycle · ' + (500 + t * 500) + ' capacity') +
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
    group([pill('returntrade', 'Back to ' + jobs[j].name), pill('battlekit', 'Combat gear')])
  )
}
function gear() {
  if (tool >= 0) return tools()
  const names = ['Head', 'Coat', 'Shield', 'Main hand', 'Boots', 'Accessory']
  const bonuses = [
    ['Trail wraps', 'River grips', 'Sun gauntlet'],
    ['Trail boots', 'Reed runners', 'Sun greaves'],
    ['Watch token', 'Study charm', 'Guild seal'],
  ]
  const perks = [
    ['Standard grip', '+1 power on all attacks', '+4 damage on skill casts'],
    ['Standard stride', 'Extra charge every fifth attack', 'Dodge every seventh attack'],
    ['No bonus', '+2 base XP per win', '+2 base gold per win'],
  ]
  const header =
    group([pill('battlekit', classes[i.active].name + ' kit', true), pill('tools', 'Trade gear')]) +
    '<div class="kitSlots">' +
    names
      .map((label, k) =>
        pill(
          'slot' + k,
          label +
            line(
              k < 3
                ? pieces[k][i.wear[k]] + (i.plus[k] ? ' +' + i.plus[k] : '')
                : bonuses[k - 3][i.extras[k - 3]],
            ),
          k === slot,
        ),
      )
      .join('') +
    '</div>' +
    line('Saved automatically for ' + classes[i.active].name)
  if (slot >= 3) {
    const k = slot - 3
    return (
      header +
      '<div class="kitChoices">' +
      bonuses[k]
        .map((name, n) => {
          const locked = n > access(s, i)
          const current = i.extras[k] === n
          return pill(
            'extra' + n,
            (current ? icon('check') : locked ? icon('lock') : '') +
              name +
              line(perks[k][n]) +
              (locked
                ? line(
                    n === 1
                      ? 'Rescue Fen or forge the river set'
                      : 'Complete both rescues or forge the sun set',
                  )
                : ''),
            current,
            current || locked || !atHome(s),
          )
        })
        .join('') +
      '</div>' +
      (!atHome(s) ? info('Return to the inn to change equipment.') : '')
    )
  }
  const item = preview[slot],
    has = owns(s, i, slot, item),
    cost = costs[item],
    able = atHome(s),
    p = i.plus[slot],
    r = i.runes[slot]
  const t = Math.min(3, Math.floor(p / 2))
  const price = 25 * (p + 1) ** 2
  return (
    header +
    '<div class="rack">' +
    pieces[slot]
      .map((name, n) => {
        const look: Wear = [...preview]
        look[slot] = n
        return (
          '<button data-id="kit' +
          n +
          '" aria-label="Preview ' +
          name +
          '" aria-pressed="' +
          (n === item) +
          '">' +
          rig(look, i.form, -1, 0, i.active) +
          (n === i.wear[slot] ? icon('check') : !owns(s, i, slot, n) ? icon('lock') : '') +
          '</button>'
        )
      })
      .join('') +
    '</div>' +
    '<b>' +
    pieces[slot][item] +
    '</b>' +
    line(
      effects[slot][item] +
        ['', ' · +' + item + ' power & armour · +' + 8 * item + ' HP', ' · +' + item + ' power & armour'][slot],
    ) +
    (!able
      ? info('Finish the rescue to change gear.')
      : has
        ? group([
            pill('wear', i.wear[slot] === item ? 'Equipped' : 'Equip piece', false, i.wear[slot] === item),
            pill(
              'set',
              item <= access(s, i) ? 'Equip all six' : 'Equip trio',
              false,
              !slots.every((_, k) => owns(s, i, k, item)),
            ),
            pill('revert', 'Reset look'),
          ])
        : (item === 2 && i.front < milestones[1]
            ? info('Defeat the Cellar King to forge Sunwarden gear.')
            : group([
                pill(
                  'piece',
                  'Forge piece' +
                    line(Math.ceil(cost.bars / 3) + ' bronze · ' + Math.ceil(cost.gold / 3) + 'g'),
                ),
                pill('craft', 'Forge set' + line(cost.bars + ' bronze · ' + cost.gold + 'g')),
              ])) + line('Also earned by rescuing ' + (item === 1 ? 'Fen' : 'Saff'))) +
    (able
      ? '<b>Slot upgrades · kept on swap</b>' +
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
            'Per rank · +1 gold per win / +2 skill power',
            'Per rank · +5 HP & 1 armour / +1 armour',
            'Per rank · +2 power / +2 power',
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
    id = specId(i, a),
    locked = !atHome(s)
  const sub =
    '<div class="heroTabs">' +
    ['Class', 'Skills', 'Bloodline', 'Form'].map((n, k) => pill('hero' + k, n, page === k)).join('') +
    '</div>'
  const body = forms[i.body]
  if (page === 3)
    return (
      sub +
      title('Bloodline · ' + evolutions[i.form], body.name) +
      pill('formmenu', 'Form skills →' + line(body.active + ' · ' + body.passive)) +
      forms
        .map((f, k) =>
          pill(
            'body' + k,
            f.name +
              line(f.perk + ' · ' + f.active) +
              (i.front < f.floor ? line('Clear ' + f.floor + ' · ' + routes[f.floor - 1].name) : ''),
            i.body === k,
            locked || i.front < f.floor,
          ),
        )
        .join('')
    )
  if (page === 2)
    return (
      sub +
      title('Bloodline · independent of class', evolutions[i.form]) +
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
  const picker = group(
    classes.map((j, k) => pill('class' + k, badge(k) + j.name + line('Lv ' + rank(i.xp[k])), a === k)),
  )
  if (page === 1) {
    const sequence = castQueue(i, a)
    const next = a === i.active ? i.rotation % sequence.length : 0
    const queue =
      sub +
      '<div class="spread"><b>Global skill queue</b>' +
      line('Repeats · ' + c.name) +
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
            line((k === formSkill ? 'Form' : 'Class') + ' · ' + move.interval + ' ' + resources[a]) +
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
      line('The highlighted skill is next. Arrows reorder slots for all classes.') +
      group([pill('classmenu', 'Class skills', !formMenu), pill('formmenu', 'Form skills', formMenu)])
    if (formMenu)
      return (
        queue +
        pill('hero3', body.name + ' · Change form →') +
        '<b>Active · ' +
        (sequence.includes(formSkill) ? 'Tap to remove' : 'Tap to queue') +
        '</b>' +
        pill(
          'bodycast',
          body.active +
            line('+' + body.boost + ' damage · ' + body.cost + ' ' + resources[a]) +
            line(body.detail),
          sequence.includes(formSkill),
          locked,
        ) +
        '<b>Passive · Always on</b>' +
        info(body.passive + ' · ' + body.perk)
      )
    return (
      queue +
      picker +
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
  const sample = { ...i, active: a }
  return (
    sub +
    picker +
    (locked
      ? info('Finish the rescue to switch.')
      : action(
          i.active === a ? 'Train ' + c.name : 'Switch to ' + c.name,
          'Lv ' + lv + ' · ' + xp + ' / ' + floor(lv + 1) + ' XP · ' + routes[i.zone].name,
          'train',
          true,
        )) +
    meter(xp) +
    line(
      maxLife(sample) +
        ' HP · ' +
        hit(sample) +
        ' power · ' +
        armour(sample) +
        ' armour · ' +
        (i.passive[a].includes(1) ? '1.2 hits' : '1 hit') +
        ' / 2s · ' +
        resourceTips[a],
    ) +
    '<b>Advancement ' +
    (id < 0 ? '' : '· ' + c.paths[i.paths[a]] + ' Lv ' + rank(i.spec[id])) +
    '</b>' +
    (lv < 5 || i.front < 2 ? line('Guild trial · Reach class Lv 5 and clear Slime Vaults.') : '') +
    group(
      c.paths.map((name, k) =>
        pill(
          'path' + k,
          name + ' · ' + rank(i.spec[a * 2 + k]) + line(c.perks[k]),
          i.paths[a] === k,
          locked || lv < 5 || i.front < 2,
        ),
      ),
    ) +
    (id >= 0 ? meter(i.spec[id]) : '') +
    line('Mastery · ' + mastery(i) + '/3 classes at Lv 10 · +1 shared power each') +
    '<b>Dual classes · both paths Lv 5</b>' +
    schools
      .map((name, k) =>
        pill(
          'dual' + k,
          name +
            line(
              [
                'Bulwark + Oracle · heal 4 on cast',
                'Vanguard + Pathfinder · evade alternate turns',
                'Falconer + Invoker · +12 on cast',
              ][k],
            ),
          i.hybrid === k,
          locked || !hybridReady(sample, k) || a !== i.active,
        ),
      )
      .join('')
  )
}
function trades() {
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
        line('Order · ' + q.map((o) => goods[o.tier][o.job] + ' × ' + o.left).join(' → ') + ' · cycles left') +
        '</div>'
      : '') +
    group(shortSites.map((name, k) => pill('site' + k, name, site === k, i.front < gates[k]))) +
    '<div class="jobGrid">' +
    jobs
      .map((v, k) =>
        pill(
          'select' + k,
          (k < 5 ? badge(k + 3) : '<i class="sig">' + icon(k === 5 ? 'oil' : 'star') + '</i>') +
            (['Mine', 'Wood', 'Fish', 'Smith', 'Cook', 'Brew', 'Runes'][k] || v.name) +
            line('Lv ' + rank(i.trade[k])),
          k === j,
        ),
      )
      .join('') +
    '</div>' +
    group([
      pill(
        'tools',
        (q.length ? 'Recipe · ' : '') + tierName[i.tools[j]] + ' ' + job.tool + line('Change in Gear →'),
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
      ? info('Trades pause during a rescue.')
      : action(
          (q.length ? 'Replace order · ' : 'Make ') + batch + ' ' + goods[t][j],
          orders.map((o) => jobs[o.job].name + ' × ' + o.left).join(' → '),
          'order',
          true,
        ) +
        group([
          pill('gather', j < 3 ? 'Gather until full' : 'Use available stock'),
          pill('battlekit', 'Forge gear'),
        ])) +
    line(
      sites[t] +
        ' · Orders gather missing materials automatically. Lv 5 and 15 add one output each. Sites open after regions 1, 3 and 5.',
    )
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
      title('Shift ' + (s.cleared + 1), 'Watch log') +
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
        ['Lamplighter gear', 'Sunwarden gear', 'Replay the rescue'][s.rescued] + ' · Pauses work',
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
          'Listen for a second lamp.',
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
    m = threat(i),
    next = i.progress[i.zone] >= r.goal && i.zone + 1 < routes.length
  return (
    '<div class="spread"><div>' +
    title('Floor ' + (i.zone + 1) + ' · ' + r.dungeon, r.name) +
    '</div>' +
    pill('map', 'Map') +
    '</div>' +
    (i.job !== 0 ? action('Resume combat', r.name + ' · ' + classes[i.active].name, 'resume', true) : '') +
    '<div class="skill">' +
    badge(i.active) +
    '<b>' +
    a.name +
    ' · ' +
    resources[i.active] +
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
    '</div></div>' +
    (i.job === 0
      ? group([
          pill('brace', i.guard ? 'Braced' : 'Brace' + line('Block 15'), i.guard, !!i.rest || i.guard),
          pill('rotation', m.label + line(m.power + ' raw · Skills →'), m.heavy),
        ])
      : '') +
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
          ? 'HP ' + i.life + '/' + maxLife(i) + ' · ' + classes[i.active].name
          : routes[i.zone].name
  const countdown = i.rest ? ' · Recovery ' + (i.rest * period) / 1000 + 's' : ''
  const streak = i.job === 0 && i.defeatStreak ? ' · Defeats ' + i.defeatStreak + '/3' : ''
  return `<div class="training"><div><b>${activity}${countdown}${streak}</b><small>${esc(i.last)}</small></div><button data-id="pause" ${i.job === -1 ? 'disabled' : ''}>${i.job === -1 ? 'Idle' : i.queue.length ? 'Cancel' : 'Pause'}</button><progress max="${period}" value="0"></progress></div>`
}
function header() {
  return `<div class="brand">${icon('crest')} Tin Shield</div><div class="profile">${classes[i.active].name} · Lv ${level(i)}${meter(i.xp[i.active])}</div><span class="money">${icon('coin')}${i.gold}</span><button class="audio" aria-label="Sound" aria-pressed="${sound}" data-id="sound">${icon(sound ? 'sound' : 'mute')}</button>`
}
function render(effect = '', auto = false, healed = 0) {
  const scroll = app.querySelector('section')?.scrollTop
  const old = auto ? (document.activeElement as HTMLElement)?.dataset.id : undefined
  const notice = !saving ? 'Progress cannot be saved here.' : message
  app.innerHTML = `<header>${header()}</header>
 ${notice ? '<button class="notice" data-id="dismiss">' + esc(notice) + ' ×</button>' : ''}
 <main class="${tab ? 'compact' : ''}"><div class="stage">${scene(effect, healed)}${stats()}</div>
 <section>${[dashboard, classMenu, trades, gear, journal][tab]()}</section></main>
 <nav>${tabs.map((name, n) => `<button data-id="tab${n}" ${tab === n ? 'aria-current="page"' : ''}>${icon(['trail', 'star', 'hammer', 'crest', 'book'][n])}${name}</button>`).join('')}</nav>`
  const panel = app.querySelector<HTMLElement>('.window')!
  paintPanel(panel, panel.dataset.room!, Number(panel.dataset.art), panel.classList.contains('battle'))
  const look = tab === 3 ? preview : i.wear
  const grade = i.tools[Number(panel.dataset.job)] || 0
  const role = i.active,
    cast = mission ? -1 : i.cast === formSkill ? forms[i.body].effect : i.cast,
    form = i.form
  void atlas.then((image) => {
    if (image && panel.isConnected) portraits(image)
    if (image && panel.isConnected)
      animatePanel(
        panel,
        image,
        look,
        form,
        grade,
        role,
        cast,
        Math.max(0, Date.now() - i.time) % period,
        i.extras,
      )
  })
  if (scroll) app.querySelector('section')!.scrollTop = scroll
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
  if (id === 'sound') sound = !sound
  else if (id === 'reset') {
    if (!confirm('Erase all Tin Shield levels, inventory, rescues and gear?')) return
    s = fresh()
    i = makeIdle()
    mission = false
    preview = [...i.wear]
    selected = slot = tab = site = trade = page = region = guild = 0
    tool = -1
    map = false
  } else if (id.startsWith('tab') || id === 'gear') {
    tool = -1
    page = 0
    formMenu = false
    guild = 0
    map = false
    tab = id === 'gear' ? 3 : n
    preview = [...i.wear]
    selected = i.active
  } else if (id === 'quest') {
    tab = 0
    mission = true
    i.time = Date.now()
  } else if (id === 'back') {
    mission = false
    i.time = Date.now()
  } else if (id === 'formmenu' || id === 'classmenu') {
    formMenu = id === 'formmenu'
    page = 1
  } else if (id.startsWith('class')) selected = n
  else if (id.startsWith('slot')) {
    slot = n
    preview = [...i.wear]
  } else if (id.startsWith('kit')) preview[slot] = n
  else if (id.startsWith('pick') && !id.startsWith('picktool') && mission) {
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
    formMenu = false
    tab = 1
    selected = i.active
  } else if (id.startsWith('hero')) page = n
  else if (id.startsWith('guild')) guild = n
  else if (id.startsWith('select')) trade = n
  else if (id.startsWith('site')) site = n
  else if (id.startsWith('amount')) batch = n
  else if (id === 'tools') {
    tool = trade
    tab = 3
    preview = [...i.wear]
  } else if (id.startsWith('picktool')) tool = trade = n
  else if (id === 'battlekit') {
    tab = 3
    tool = -1
    preview = [...i.wear]
  } else if (id === 'bag') {
    tab = 4
    guild = 1
  } else if (id.startsWith('stock')) {
    trade = n
    tab = 2
  } else if (id === 'materials' || id === 'returntrade') {
    tab = 2
    trade = id === 'materials' ? 3 : tool
    tool = -1
  } else if (id.startsWith('claim') && !i.claims[n] && i.front >= milestones[n + 1]) {
    i.gold += 100 * (n + 1)
    i.claims[n] = 1
    message = 'Guild badge earned'
  } else if (home) {
    const item = preview[slot]
    const failed = 'Collect more materials or gold first.'
    if (id.startsWith('extra') && slot >= 3 && n <= access(s, i)) i.extras[slot - 3] = n
    if (id === 'wear' && owns(s, i, slot, item)) {
      i.wear[slot] = item
      preview = [...i.wear]
    }
    if (id === 'set' && slots.every((_, k) => owns(s, i, k, item))) {
      i.wear = [item, item, item]
      if (item <= access(s, i)) i.extras = [item, item, item]
      preview = [...i.wear]
    }
    if (id === 'revert') preview = [...i.wear]
    if (id === 'piece' || id === 'craft')
      message = forge(s, i, item, id === 'piece' ? slot : undefined) ? 'Forged · ready to equip' : failed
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
    if (id.startsWith('path')) {
      changePath(i, selected, n)
      message = 'Advanced · equip your new skill in Skills'
    }
    if (id.startsWith('dual')) i.hybrid = i.hybrid === n ? -1 : n
    if (id === 'bodycast') toggleFormSkill(i)
    else if (id.startsWith('body') && i.front >= forms[n].floor && i.body !== n) {
      i.body = n
      i.rotation = i.charge = 0
    }
    if (id.startsWith('earlier')) moveCast(i, selected, n)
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
      const orders = id === 'order' ? plan(i, trade, site, batch) : [{ job: trade, tier: site, left: Infinity }]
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
      i.last = 'Choose a trade or resume combat.'
    }
    if (id === 'auto') i.auto = !i.auto
    if (id === 'brace') i.guard = true
    if (id === 'train' || id === 'resume' || id.startsWith('zone')) {
      if (id === 'train' && selected !== i.active) {
        switchKit(i, selected)
        preview = [...i.wear]
      }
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
    id === 'formmenu' ||
    id === 'classmenu' ||
    id === 'quest' ||
    id === 'gear' ||
    id.startsWith('pick') ||
    id === 'train' ||
    id === 'resume'
  ) {
    window.scrollTo(0, 0)
    app.querySelector('section')!.scrollTop = 0
  }
  if ((ev as MouseEvent).detail === 0) {
    const focus =
      app.querySelector<HTMLButtonElement>('[data-id="' + id + '"]:enabled') ??
      app.querySelector<HTMLButtonElement>('section button:enabled')
    focus?.focus({ preventScroll: true })
  }
})
render()
window.addEventListener('pagehide', () => {
  advance()
  save()
})
setInterval(() => {
  if (document.hidden || mission || i.job === -1) return
  const dt = Date.now() - i.time
  if (dt >= period && !app.querySelector('button:active')) {
    advance()
    save()
    render(i.job === 0 && i.damage && tab !== 3 ? 'strike' : '', true, i.healed)
  }
  const bar = app.querySelector('progress')
  if (bar) bar.value = Date.now() - i.time
}, 100)
document.addEventListener('visibilitychange', () => {
  advance()
  save()
  if (!document.hidden) render()
})
