import '@fontsource-variable/nunito'
import '@fontsource-variable/bitter'
import '@fontsource/pixelify-sans/latin-700.css'
import './watch.css'
import { atHome, foes, fresh, read, story } from './shift'
import { rig, slots, pieces, effects, type Wear } from './rig'
import {
  access,
  costs,
  forge,
  aInterval,
  power,
  jobs,
  classes,
  makeIdle,
  level,
  rank,
  hit,
  skill,
  perks,
  supply,
  period,
  settle,
  cap,
  canWork,
  routes,
  unlockedZone,
  floor,
} from './idle'
import './idle.css'

const app = document.querySelector<HTMLElement>('#app')!
const key = 'tin-shield-solo-v1'
let saving = true
let s = fresh(),
  i = makeIdle(),
  mission = false
try {
  const data = JSON.parse(localStorage.getItem(key) || 'null')
  if (data?.idle && Array.isArray(data.idle.wear) && data.idle.time > 0) {
    i = { ...makeIdle(), ...data.idle }
    s = read(JSON.stringify(data.shift))
    mission = !!data.mission || !atHome(s)
  }
} catch {
  saving = false
}
const tabs = ['Adventure', 'Classes', 'Trades', 'Gear', 'Journal']
let tab = 0,
  slot = 0,
  preview: Wear = [...i.wear],
  selected = i.active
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
      .map((v, x) => (v - before.bag[x] > 0 ? '+' + (v - before.bag[x]) + ' ' + jobs[x].makes : ''))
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
function scene(effect: string) {
  const show = tab === 3,
    quest = mission && !show
  const home = atHome(s),
    fight = quest && s.stage === 'fight'
  const training = !quest && !show && i.job === 0
  const f = foes[s.enemy]
  const target = [foes.rat, foes.mimic, foes.eel][(i.wins + 1) % 5 === 0 ? 2 : i.zone]
  const fen = quest && ((s.stage === 'fen' && !s.rescued) || (home && s.rescued))
  const pip = quest && ['signal', 'latch'].includes(s.stage)
  const cat = quest && ((home && s.rescued === 2) || (s.stage === 'lamp' && s.found === 2))
  const room = show
    ? 'forge'
    : !quest
      ? training
        ? routes[i.zone].room
        : jobs[i.job - 1]?.room || 'inn'
      : home
        ? 'inn'
        : ['landing', 'fen', 'lamp'].includes(s.stage) || (fight && s.enemy !== 'rat')
          ? 'sluice'
          : 'wet'
  const place = show
    ? 'Watch forge'
    : quest
      ? story(s).place
      : training
        ? routes[i.zone].name
        : jobs[i.job - 1]?.name || 'The Copper Kettle'
  const targetName = fight ? f.name : target.name
  return `<div class="window ${room} ${fight || training ? 'battle' : ''} ${fen || pip ? 'company' : ''} ${effect}" role="img" aria-label="Goblin at ${place}">
 <div class="paint"></div><div class="light"></div>
 <div class="place">${icon('pin')}${place}</div>
 ${training && effect && i.damage ? '<span class="hit">' + (i.combo ? '' : skill(i).name + ' · ') + i.damage + '</span>' : ''}
 <div class="actor">${rig(show ? preview : i.wear)}</div>
 ${fight || training ? `<div class="enemy e${fight ? f.art : target.art}"><i></i></div><div class="foe">${targetName} · ${fight ? s.life : i.hp}/${fight ? f.hp : cap(i)} HP<meter min="0" max="${fight ? f.hp : cap(i)}" value="${fight ? s.life : i.hp}"></meter></div>` : ''}
 ${fen || pip ? '<i class="guest ' + (fen ? 'fen' : 'pip') + '"></i>' : ''}
 ${cat ? '<i class="cat"></i>' : ''}
 ${Array.from({ length: 13 }, (_, x) => '<b class="spark" style="left:' + ((x * 37) % 96) + '%;bottom:' + (12 + (x % 4) * 14) + '%;animation-delay:-' + x * 0.47 + 's"></b>').join('')}
 </div>`
}
function action(label: string, hint: string, id: string, primary = false) {
  return `<button class="action ${primary ? 'gold' : ''}" data-id="${id}"><span>${label}<small>${hint}</small></span>${icon('arrow')}</button>`
}
function adventure() {
  const p = story(s, perks(i))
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
function gear() {
  const item = preview[slot],
    unlocked = access(s, i)
  const { bars: recipe, gold: cost } = costs[item]
  const allowed = atHome(s)
  const changed = i.wear[slot] !== item
  return (
    title('Equipment · ' + slots[slot], pieces[slot][item]) +
    group(slots.map((label, n) => pill('slot' + n, label, slot === n))) +
    '<div class="rack">' +
    pieces[slot]
      .map((name, n) => {
        const look: Wear = [...preview]
        look[slot] = n
        return `<button data-id="kit${n}" aria-label="Preview ${name}" aria-pressed="${n === item}">${rig(look)}${n === i.wear[slot] ? icon('check') : n > unlocked ? icon('lock') : ''}</button>`
      })
      .join('') +
    '</div><p>' +
    effects[slot][item] +
    '</p>' +
    (!allowed
      ? '<div class="result">Finish the rescue to change gear.</div>'
      : !changed
        ? '<div class="result">Equipped · Select another look to preview.</div>'
        : item <= unlocked
          ? action('Equip ' + pieces[slot][item], 'Only changes this slot', 'wear', true)
          : '<div class="result">Free with ' +
            (item === 1 ? 'Fen’s' : 'Saff’s') +
            ' rescue, or craft the set.</div>' +
            (i.bag[3] >= recipe && i.gold >= cost
              ? action('Craft set', recipe + ' bars · ' + cost + ' gold', 'craft', true)
              : action(
                  'View trades',
                  i.bag[3] + '/' + recipe + ' bars · ' + i.gold + '/' + cost + ' gold',
                  'tab2',
                ))) +
    (allowed
      ? group([
          pill('revert', 'Clear preview', false, !preview.some((v, n) => v !== i.wear[n])),
          pill('set', 'Equip full set', false, item > unlocked || i.wear.every((v) => v === item)),
        ])
      : '') +
    (mission ? pill('tab0', 'Back to rescue') : '')
  )
}
function classMenu() {
  const c = classes[selected],
    xp = i.xp[selected],
    lv = rank(xp)
  return (
    title('Class mastery · Lv ' + lv, c.name) +
    group(
      classes.map((job, k) =>
        pill('class' + k, badge(k) + job.name + '<small>Lv ' + rank(i.xp[k]) + '</small>', k === selected),
      ),
    ) +
    '<div>' +
    xp +
    ' / ' +
    floor(lv + 1) +
    ' XP' +
    meter(xp) +
    '</div>' +
    '<b>Auto skill</b>' +
    group(
      [c.skill, c.alt].map((name, n) =>
        pill(
          'skill' + n,
          name +
            '<small>' +
            (n && lv < 3
              ? 'Lv 3'
              : '+' +
                (power(selected, n === 1) + (selected === 2 && i.paths[selected] === 1 ? 12 : 0)) +
                ' every ' +
                (n ? 5 : aInterval(selected)) +
                ' hits') +
            '</small>',
          n === i.skills[selected],
          !atHome(s) || (!!n && lv < 3),
        ),
      ),
    ) +
    '<b>Specialise · Lv 5</b>' +
    group(
      c.paths.map((name, n) =>
        pill(
          'path' + n,
          name + '<small>' + c.perks[n] + '</small>',
          i.paths[selected] === n,
          !atHome(s) || lv < 5,
        ),
      ),
    ) +
    '<small>' +
    ['Warden · +2 per hit', 'Ranger · Fast skills', 'Mystic · Heavy bursts'][selected] +
    '. Each Lv 10 class adds 1 damage to all classes.</small>' +
    (!atHome(s)
      ? '<div class="result">Finish the rescue to switch.</div>'
      : action(
          i.active === selected ? 'Train ' + c.name : 'Switch to ' + c.name,
          'Start automatic combat · ' + routes[i.zone].name,
          'train',
          true,
        ))
  )
}
function quantity(j: number, count: number) {
  const label = jobs[j].makes
  return count + ' ' + (count === 1 ? label.replace(/s$/, '') : label)
}
function trades() {
  return (
    title('Professions', 'Trades') +
    '<div class="jobs">' +
    jobs
      .map((job, n) => {
        const recipe = job.cost
          .map((v, k) => (v ? quantity(k, v) : ''))
          .filter(Boolean)
          .join(' + ')
        return `<button class="row" data-id="job${n}" aria-pressed="${i.job === n + 1}" ${!atHome(s) || !canWork(i, n) ? 'disabled' : ''}>${badge(n + 3)}<span>${job.name} · Lv ${rank(i.trade[n])}<small>${recipe || 'Gather'} → ${quantity(n, 1 + Math.floor(rank(i.trade[n]) / 5))}</small>${meter(i.trade[n])}</span><b>${i.bag[n]}<small>${job.makes}</small></b></button>`
      })
      .join('') +
    '</div>' +
    '<small>' +
    (atHome(s)
      ? 'Choose one trade to replace combat. Every five levels adds one item per cycle.'
      : 'Trades pause during rescues.') +
    '</small>' +
    group([pill('tab3', 'Forge gear'), pill('meal', 'Eat · 10 wins ×2 XP', false, !i.bag[4] || !atHome(s))])
  )
}
function journal() {
  return (
    title('Shift ' + (s.cleared + 1), 'Journal') +
    '<p>' +
    (s.rescued === 2 || s.found === 2
      ? 'Fen and Saff are safe.'
      : 'Find Fen the lamp lighter, then trace the second light.') +
    '</p>' +
    '<ol>' +
    s.log.map((line) => '<li>' + esc(line) + '</li>').join('') +
    '</ol>' +
    '<small>Automatic combat and trades continue for up to eight hours away. Story choices wait for you. Each rescue counter gains 1 damage every 3 class levels, up to 3.</small>' +
    action(mission ? 'Resume rescue' : 'Return to adventure', story(s).place, 'tab0', true) +
    '<button class="link" data-id="reset">Start over</button>'
  )
}
function dashboard() {
  if (mission) return adventure() + (atHome(s) ? pill('back', 'Return to training') : '')
  const ability = skill(i)
  return (
    title('Solo adventure · ' + i.wins + ' wins', 'Drowned Cellars') +
    group(
      routes.map((r, n) =>
        pill(
          'zone' + n,
          r.name +
            '<small>' +
            (n > unlockedZone(i) ? (n === 1 ? 5 : 15) + ' wins' : r.reward + ' gold') +
            '</small>',
          i.zone === n && i.job === 0,
          n > unlockedZone(i),
        ),
      ),
    ) +
    '<div class="skill">' +
    badge(i.active) +
    '<b>' +
    ability.name +
    '</b><small>' +
    hit(i) +
    ' damage per hit · +' +
    ability.boost +
    ' every ' +
    ability.interval +
    ' hits</small><div class="pips">' +
    Array.from(
      { length: ability.interval },
      (_, n) => '<i class="' + (n < i.combo ? 'on' : '') + '"></i>',
    ).join('') +
    '</div></div>' +
    (i.job !== 0
      ? action('Resume combat', routes[i.zone].name + ' · ' + classes[i.active].name, 'resume', true)
      : '') +
    action(
      s.rescued === 2 ? 'Night patrol' : s.rescued ? 'The second lamp' : 'Bring Fen home',
      s.rescued === 2
        ? 'Replay the rescue'
        : 'Story quest · Unlock ' + (s.rescued ? 'Sunwarden' : 'Lamplighter') + ' gear',
      'quest',
      i.job === 0,
    ) +
    '<small>Story pauses training. ' +
    (i.bonus ? i.bonus + ' double XP wins left.' : 'Every fifth enemy has double HP.') +
    '</small>'
  )
}
function stats() {
  if (mission)
    return `<div class="stats"><span class="health">${icon('heart')} HP <b>${s.hp}/${[12, 10, 14][s.kit] + perks(i).health}</b></span><span>${icon('lamp')} Light <b>${s.light}</b></span><span>${icon('oil')} Oil <b>${s.oil}</b></span></div>`
  return `<div class="training"><div><b>${i.job === -1 ? 'Resting' : i.job ? jobs[i.job - 1].name : 'Auto combat'}</b><small>${esc(i.last)}</small></div><button data-id="pause" ${i.job === -1 ? 'disabled' : ''}>${i.job === -1 ? 'Idle' : 'Pause'}</button><progress max="${period}" value="0"></progress></div>`
}
function header() {
  return `<div class="brand">${icon('crest')} Tin Shield</div><div class="profile">${classes[i.active].name} · Lv ${level(i)}${meter(i.xp[i.active])}</div><span class="money">${icon('coin')}${i.gold}</span><button class="audio" aria-label="Sound" aria-pressed="${sound}" data-id="sound">${icon(sound ? 'sound' : 'mute')}</button>`
}
function render(effect = '', auto = false) {
  const old = auto ? (document.activeElement as HTMLElement)?.dataset.id : undefined
  const notice = !saving ? 'Progress cannot be saved here.' : message
  app.innerHTML = `<header>${header()}</header>
 ${notice ? '<button class="notice" data-id="dismiss">' + esc(notice) + ' ×</button>' : ''}
 <main><div class="stage">${scene(effect)}${stats()}</div>
 <section>${[dashboard, classMenu, trades, gear, journal][tab]()}</section></main>
 <nav>${tabs.map((name, n) => `<button data-id="tab${n}" ${tab === n ? 'aria-current="page"' : ''}>${icon(['trail', 'star', 'hammer', 'crest', 'book'][n])}${name}</button>`).join('')}</nav>`
  if (old) app.querySelector<HTMLButtonElement>('[data-id="' + old + '"]')?.focus({ preventScroll: true })
}
app.addEventListener('click', (ev) => {
  const id = (ev.target as Element).closest('button')?.dataset.id
  if (!id) return
  advance()
  let effect = ''
  const n = Number(id.slice(-1)),
    home = atHome(s)
  message = ''
  if (id === 'sound') sound = !sound
  else if (id === 'reset') {
    if (!confirm('Erase all Tin Shield levels, inventory, rescues and gear?')) return
    s = fresh()
    i = makeIdle()
    mission = false
    preview = [...i.wear]
    selected = slot = tab = 0
  } else if (id.startsWith('tab') || id === 'gear') {
    tab = id === 'gear' ? 3 : n
    preview = [...i.wear]
    selected = i.active
  } else if (id === 'quest') {
    mission = true
    i.time = Date.now()
  } else if (id === 'back') {
    mission = false
    i.time = Date.now()
  } else if (id.startsWith('class')) selected = n
  else if (id.startsWith('slot')) slot = n
  else if (id.startsWith('kit')) preview[slot] = n
  else if (id.startsWith('pick') && mission) {
    const c = story(s, perks(i)).choices[n]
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
    c.run()
    if (home !== atHome(s)) i.time = Date.now()
  } else if (home) {
    if (id === 'wear' && preview[slot] <= access(s, i)) {
      i.wear[slot] = preview[slot]
      preview = [...i.wear]
    }
    if (id === 'set' && preview[slot] <= access(s, i)) {
      i.wear = [preview[slot], preview[slot], preview[slot]]
      preview = [...i.wear]
    }
    if (id === 'revert') preview = [...i.wear]
    if (id === 'craft') {
      const item = preview[slot]
      if (forge(s, i, item)) message = 'Set forged · All three pieces unlocked'
    }
    if (id.startsWith('skill')) {
      i.skills[selected] = n
      if (selected === i.active) i.combo = 0
    }
    if (id.startsWith('path')) i.paths[selected] = n
    if (id === 'meal' && i.bag[4]) {
      i.bag[4]--
      i.bonus += 10
      message = 'Double XP for ' + i.bonus + ' victories'
    }
    if (id.startsWith('job') && canWork(i, n)) {
      i.job = n + 1
      i.time = Date.now()
      i.last = jobs[n].name + ' started'
      mission = false
    }
    if (id === 'pause') {
      i.job = -1
      i.last = 'Choose a trade or resume combat.'
    }
    if (id === 'train' || id === 'resume' || id.startsWith('zone')) {
      if (id === 'train') i.active = selected
      if (id.startsWith('zone') && n !== i.zone) {
        i.zone = n
        i.hp = cap(i)
      }
      mission = false
      tab = 0
      i.job = 0
      i.time = Date.now()
      i.combo = 0
      i.last = 'Training ' + classes[i.active].name
    }
  }
  supply(s, i)
  chime(effect === 'knocks')
  save()
  render(effect)
  if (
    id.startsWith('tab') ||
    id === 'quest' ||
    id === 'gear' ||
    id.startsWith('pick') ||
    id === 'train' ||
    id === 'resume'
  )
    window.scrollTo(0, 0)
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
    if (tab === 4) {
      app.querySelector('header')!.innerHTML = header()
    } else render(i.job === 0 && tab !== 3 ? 'strike' : '', true)
  }
  const bar = app.querySelector('progress')
  if (bar) bar.value = Date.now() - i.time
}, 100)
document.addEventListener('visibilitychange', () => {
  advance()
  save()
  if (!document.hidden) render()
})
