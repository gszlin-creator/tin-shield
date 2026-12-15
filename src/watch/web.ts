import {
  classes,
  forms,
  branches,
  abilities,
  rank,
  resonances,
  resonanceChecks,
  activeResonance,
  routes,
  resourceTips,
  mastery,
  floor,
  identity,
  type Idle,
} from './idle'

type Node = {
  id: string
  x: number
  y: number
  name: string
  status: string
  icon: string
  parents: string[]
  color: string
  open: boolean
}
export const currentNode = (i: Idle) =>
  i.body
    ? 'inspect' + i.body
    : i.paths[i.active] < 0
      ? 'class' + i.active
      : 'spec' + (2 * i.active + i.paths[i.active])
let x = 0,
  y = 0,
  scale = 0.75,
  fitOrigin = true
const portrait = (n: number) =>
  '<canvas aria-hidden="true" width="96" height="96" data-face="' + n + '"></canvas>'
export function layout(i: Idle, badge: (n: number) => string) {
  const nodes: Node[] = []
  const add = (
    id: string,
    x: number,
    y: number,
    name: string,
    status: string,
    icon: string,
    parents: string[],
    color: string,
    open = true,
  ) => nodes.push({ id, x, y, name, status, icon, parents, color, open })
  add('inspect0', 0, 0, 'Goblin', 'Origin', portrait(0), [], '#ffc675')
  add('adventure', 0, -150, 'Adventurer', 'Guild training', '✦', ['inspect0'], '#88cdf6')
  for (const [b, branch] of branches.entries()) {
    const t = [-0.1, 0.3, 0.7, 1.1][b] * Math.PI
    const color = ['#8fe1b5', '#fda174', '#cba3fd', '#ffda79'][b]
    let prev = 'inspect0'
    for (const [k, id] of branch.ids.entries()) {
      const f = forms[id],
        r = 184 + k * 170,
        open = i.front >= f.floor
      add(
        'inspect' + id,
        r * Math.cos(t),
        r * Math.sin(t),
        f.name,
        branch.name + ' · F' + f.floor,
        portrait(id),
        [prev],
        color,
        open,
      )
      prev = 'inspect' + id
    }
  }
  classes.forEach((c, a) => {
    const u = 330 * (a - 1)
    add('class' + a, u, -335, c.name, 'Lv ' + rank(i.xp[a]), badge(a), ['adventure'], c.hue)
    c.paths.forEach((name, k) => {
      const id = a * 2 + k,
        v = u + (k ? 78 : -78),
        ready = rank(i.xp[a]) >= 5 && i.front >= 2
      add(
        'spec' + id,
        v,
        -493,
        name,
        ready ? 'Path Lv ' + rank(i.spec[id]) : 'Lv 5 · F2',
        portrait(11 + id),
        ['class' + a],
        c.hue,
        ready,
      )
      add(
        'art' + id,
        v,
        -640,
        abilities[a][4 + k],
        'Path skill',
        badge(a),
        ['spec' + id],
        c.hue,
        i.paths[a] === k,
      )
    })
  })
  for (const r of resonances) {
    const ready = resonanceChecks(i, r).every((c) => c.ready)
    add(
      r.id,
      r.x,
      r.y,
      r.name,
      ready ? 'Resonance' : 'Mastery needed',
      portrait(r.primary),
      ['inspect' + r.primary],
      '#ffd687',
      ready,
    )
  }
  return nodes
}

function trails(nodes: Node[], id: string) {
  const r = resonances.find((v) => v.id === id)
  const lit = new Set<string>()
  function trace(k: string) {
    if (lit.has(k)) return
    const node = nodes.find((n) => n.id === k)
    if (!node) return
    lit.add(k)
    node.parents.forEach(trace)
  }
  trace(id)
  if (r) trace(r.secondary)
  return lit
}

let focus = 'inspect0'
let returning = ''
const lore = [
  'You left the tribe to see if life could be better. Your first discovery in Kesh was that people pay you to do things.',
  'Gate drills teach a longer stride and an upright guard.',
  'A winter coat and a keen nose guide the watch through the flooded vaults.',
  'The chapel bell summons the first volunteer.',
  'Point at trouble and the whole front row charges. Sometimes you were just pointing.',
  'Three scouts, one idea. The top one calls the fall.',
  'A whistle at the Old Gate brings five runners to your side.',
  'The nursery paths fill with goblins marching to a single rhythm.',
  'A belly full of stew holds the chapel steps.',
  'The builders of Kesh trained giants to raise the sluice by hand.',
  'Rue takes root in the fur of Bugbears tending the Hanging Nursery.',
]
function btn(id: string, text: string, off = false, main = false) {
  return (
    '<button class="pill ' +
    (main ? 'join' : '') +
    '" data-id="' +
    id +
    '" ' +
    (off ? 'disabled' : '') +
    '>' +
    text +
    '</button>'
  )
}
const link = (id: string, name: string) => btn('jump-' + id, name)
export function selectNode(i: Idle, key: string) {
  const nodes = layout(i, () => ''),
    id = key === 'current' ? currentNode(i) : key
  const node = nodes.find((n) => n.id === id)
  if (!node) return
  returning = resonances.some((r) => r.id === focus) && node.id !== focus ? focus : ''
  fitOrigin = id === 'inspect0'
  if (!fitOrigin && scale < 0.9) scale = 0.9
  focus = id
  x = node.x
  y = node.y
}
function details(i: Idle, node: Node, nodes: Node[], locked: boolean, compact = false) {
  const { id, name, status, open } = node
  const n = Number(id.match(/\d+$/)?.[0])
  const next = compact ? [] : nodes.filter((v) => v.parents.includes(id))
  const row = (a: string, b: string) => '<p><b>' + a + '</b> · ' + b + '</p>'
  const skill = btn('hero1', 'Manage skills →')
  const r = resonances.find((v) => v.id === id)
  const action = (id: string, text: string, disabled = false) => btn(id, text, locked || disabled, true)
  let text = '',
    icon = node.icon
  if (r) {
    icon = portrait(r.primary)
    const checks = resonanceChecks(i, r)
    text =
      row('Resonance', r.perk) +
      '<small>Train both masteries. One resonance can be equipped at a time.</small>' +
      checks
        .map((check) =>
          link(
            check.id,
            nodes.find((v) => v.id === check.id)!.name +
              ' · ' +
              (check.ready ? '✓' : check.unlocked ? 'Lv ' + check.level + ' / ' + check.need : 'Locked') +
              ' →',
          ),
        )
        .join('') +
      (open
        ? i.body === r.primary
          ? action('res-' + id, activeResonance(i)?.id === id ? 'Unequip' : 'Equip ' + name)
          : action('body' + r.primary, 'Switch to ' + forms[r.primary].name)
        : '')
  } else if (id === 'adventure') {
    text =
      '<p>Train with the guild. Classes keep their levels and skills. All share the tribe’s hoard.</p>' +
      row('Mastery', mastery(i) + '/3 classes at Lv 10 · +1 shared power each')
  } else if (id.startsWith('inspect')) {
    const f = forms[n]
    text = '<p>' + lore[n] + '</p>'
    if (n) {
      const xp = i.bodyXP[n]
      text +=
        row(f.passive, f.perk) +
        row(f.active, f.detail + ' · ' + f.cost + ' charge') +
        (open
          ? '<small>Mastery Lv ' +
            rank(xp) +
            ' · ' +
            xp +
            ' / ' +
            floor(rank(xp) + 1) +
            ' XP</small>' +
            (i.body === n ? skill : action('body' + n, n === 5 ? 'Join the Stack' : 'Become ' + name))
          : '<small>Clear floor ' + f.floor + ' · ' + routes[f.floor - 1].name + '</small>')
    } else text += '<small>Choose a branch. Switching keeps your progress.</small>'
  } else {
    const a = id.startsWith('class') ? n : Math.floor(n / 2),
      k = n % 2,
      c = classes[a]
    const active = !i.body && i.active === a
    const train = action('become' + a, 'Switch to ' + (c.paths[i.paths[a]] ?? c.name))
    if (id.startsWith('class')) {
      text =
        row(c.skill, resourceTips[a]) +
        '<small>' +
        i.xp[a] +
        ' / ' +
        floor(rank(i.xp[a]) + 1) +
        ' XP · Specialise at class Lv 5 after floor 2</small>' +
        (active ? skill : train) +
        (active && i.paths[a] >= 0 ? action('basic' + a, 'Return to base ' + c.name) : '')
    } else {
      const isArt = id.startsWith('art')
      const can = rank(i.xp[a]) >= 5 && i.front >= 2
      text =
        row(c.name, c.perks[k]) +
        row('Signature', abilities[a][4 + k]) +
        (isArt ? row(k ? 'Double strike' : 'Recover 8 HP', k ? '5 charge' : '3 charge') : '') +
        (!can
          ? '<small>Reach ' +
            c.name +
            ' Lv 5 and clear floor 2.</small>' +
            (isArt ? link('class' + a, 'View ' + c.name) : '')
          : active && i.paths[a] === k
            ? skill
            : action('advance' + n, 'Train as ' + c.paths[k])) +
        (isArt ? link('spec' + n, 'View ' + c.paths[k]) : link('class' + a, '← ' + c.name))
    }
  }
  return (
    '<article class="nodeInfo"><div class="nodeHead"><div>' +
    icon +
    '</div><div><strong>' +
    name +
    '</strong><small>' +
    status +
    (currentNode(i) === id || activeResonance(i)?.id === id ? ' · Active' : '') +
    '</small></div></div>' +
    (locked ? '<small>Finish the rescue to switch.</small>' : '') +
    text +
    (node.parents.length &&
    (!compact || id.startsWith('class')) &&
    !id.startsWith('spec') &&
    !id.startsWith('art')
      ? '<div class="parentLink">' +
        link(node.parents[0], '← ' + nodes.find((v) => v.id === node.parents[0])!.name) +
        '</div>'
      : '') +
    (returning ? link(returning, '← Return to ' + nodes.find((v) => v.id === returning)!.name) : '') +
    (next.length
      ? '<div class="webLinks">' + next.map((v) => link(v.id, v.name + ' →')).join('') + '</div>'
      : '') +
    '</article>'
  )
}
// Read the same unlocks and actions as the desktop map, one branch at a time.
export function paths(i: Idle, badge: (n: number) => string, locked: boolean) {
  const nodes = layout(i, badge)
  const get = (id: string) => nodes.find((v) => v.id === id)!
  const current = currentNode(i)
  const root = focus === 'inspect0'
  const row = (v: Node, name = v.name, desc = v.status, state = v.open ? 'Ready' : 'Locked') => {
    const selected = !root && focus === v.id
    const equipped = !root && (current === v.id || activeResonance(i)?.id === v.id)
    return `<button class="pathRow" data-id="jump-${v.id}" style="--path:${v.color}" ${selected ? 'aria-current="step"' : ''}>
      <span>${v.icon}</span><span><b>${name}</b><small>${desc}</small></span>
      <strong>${equipped ? 'Active' : selected ? 'Viewing' : state}</strong></button>`
  }
  const resonanceRow = (r: (typeof resonances)[number]) =>
    row(
      get(r.id),
      r.name,
      forms[r.primary].name + ' + ' + get(r.secondary).name,
      activeResonance(i)?.id === r.id ? 'Active' : get(r.id).open ? 'Ready' : 'Locked',
    )
  const heading = (text: string) => '<b class="pathTitle">' + text + '</b>'
  const title =
    '<div class="webTitle">' +
    (root ? '<b>Goblindom</b>' : link('inspect0', '← All paths')) +
    link('current', '◎ ' + identity(i)) +
    '</div>'
  if (root) {
    const guild = row(
      { ...get('adventure'), icon: portrait(0) },
      'Guild',
      classes.map((c) => c.name).join(' · '),
      i.body ? 'Open' : 'Active',
    )
    const families = branches
      .map((b) => {
        const steps = b.ids.map((id) => get('inspect' + id))
        const count = steps.filter((v) => v.open).length
        return row(
          steps[0],
          b.name,
          steps.map((v) => v.name).join(' → '),
          b.ids.includes(i.body)
            ? 'Active'
            : count
              ? count + '/' + steps.length + ' open'
              : 'Floor ' + forms[b.ids[0]].floor,
        )
      })
      .join('')
    return (
      title +
      '<div class="pathList">' +
      guild +
      families +
      heading('Resonances') +
      '<small>Train both paths to unlock a shared perk.</small>' +
      resonances.map(resonanceRow).join('') +
      heading('First steps') +
      '<small>' +
      lore[0] +
      '</small></div>'
    )
  }
  const node = get(focus)
  const branch = branches.find((b) => b.ids.some((id) => focus === 'inspect' + id))
  let list = ''
  if (branch) {
    list =
      heading(branch.name + ' · Evolutions') +
      branch.ids
        .map((id) => {
          const v = get('inspect' + id)
          return row(
            v,
            v.name,
            v.open ? 'Mastery Lv ' + rank(i.bodyXP[id]) : 'Clear floor ' + forms[id].floor,
          )
        })
        .join('')
  } else {
    const children = nodes.filter((v) => v.parents.includes(focus))
    if (children.length)
      list =
        heading(
          focus === 'adventure'
            ? 'Classes'
            : focus.startsWith('class')
              ? 'Specialisations'
              : 'Signature skill',
        ) + children.map((v) => row(v)).join('')
  }
  const related = resonances.filter(
    (r) => ('inspect' + r.primary === focus || r.secondary === focus) && r.id !== returning,
  )
  if (related.length) list += heading('Resonances') + related.map(resonanceRow).join('')
  return (
    title + details(i, node, nodes, locked, true) + (list ? '<div class="pathList">' + list + '</div>' : '')
  )
}

const transform = () => 'translate(' + -x * scale + 'px,' + -y * scale + 'px) scale(' + scale + ')'
export function web(i: Idle, badge: (n: number) => string, locked: boolean) {
  const nodes = layout(i, badge),
    node = nodes.find((v) => v.id === focus)!,
    lit = trails(nodes, focus)
  const edges = nodes
    .flatMap((b) =>
      b.parents.map((key) => {
        const a = nodes.find((v) => v.id === key)!
        // Snap the diagonal to the same chunky steps as the portrait frames.
        const dx = b.x - a.x,
          dy = b.y - a.y
        const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)
        let path = 'M' + a.x + ' ' + a.y
        for (let k = 1; k <= steps; k++) {
          path +=
            'H' +
            Math.round((a.x + (dx * k) / steps) / 6) * 6 +
            'V' +
            Math.round((a.y + (dy * k) / steps) / 6) * 6
        }
        return `<path d="${path}" class="${lit.has(b.id) ? 'lit' : b.open ? 'known' : ''}"/>`
      }),
    )
    .join('')
  const active = currentNode(i)
  const dots = nodes
    .map(
      (v) =>
        '<button data-id="node-' +
        v.id +
        '" aria-pressed="' +
        (focus === v.id) +
        '" class="orb ' +
        (lit.has(v.id) ? 'trail ' : '') +
        (v.open ? '' : 'sealed ') +
        (active === v.id || activeResonance(i)?.id === v.id ? 'equipped' : '') +
        '" style="left:' +
        v.x +
        'px;top:' +
        v.y +
        'px;--hue:' +
        v.color +
        '"><span>' +
        v.icon +
        '</span><b>' +
        v.name +
        '</b><small>' +
        v.status +
        '</small></button>',
    )
    .join('')
  const controls = ['Left', 'Up', 'Down', 'Right', 'Out', 'In'].map(
    (label, n) =>
      '<button data-pan="' +
      label +
      '" aria-label="' +
      (n > 3 ? 'Zoom ' : 'Pan ') +
      label +
      '">' +
      ['←', '↑', '↓', '→', '−', '+'][n] +
      '</button>',
  )
  return (
    '<div class="webTitle"><b>Goblindom</b>' +
    link('current', '◎ ' + identity(i)) +
    '</div>' +
    '<div class="branches" aria-label="Branch shortcuts">' +
    [
      { name: 'Guild', key: 'adventure' },
      ...branches.map((b) => ({ name: b.name, key: 'inspect' + b.ids[0] })),
    ]
      .map(
        ({ key, name }) =>
          '<button data-id="branch-' +
          key +
          '" aria-pressed="' +
          trails(nodes, focus).has(key) +
          '">' +
          name +
          '</button>',
      )
      .join('') +
    '</div><div class="sky" tabindex="0" aria-label="Goblindom. Drag or use arrow keys to pan."><div class="cosmos" style="transform:' +
    transform() +
    '"><svg viewBox="-900 -900 1800 1800" aria-hidden="true">' +
    edges +
    '</svg>' +
    dots +
    '</div></div>' +
    '<div class="webPad">' +
    controls.slice(0, 4).join('') +
    btn('jump-inspect0', 'Centre') +
    controls.slice(4).join('') +
    '</div>' +
    details(i, node, nodes, locked)
  )
}
export function bindWeb() {
  const sky = document.querySelector<HTMLElement>('.sky')
  if (!sky) return
  const world = sky.querySelector<HTMLElement>('.cosmos')!
  if (fitOrigin) {
    scale = Math.min(0.84, sky.clientWidth / 491, sky.clientHeight / 406)
    world.style.transform = transform()
  }
  const draw = () => {
    fitOrigin = false
    x = Math.max(-530, Math.min(705, x))
    y = Math.max(-670, Math.min(590, y))
    world.style.transform = transform()
  }
  const pan = (key: string) => {
    const d = 110 / scale
    if (key === 'Left') x -= d
    if (key === 'Right') x += d
    if (key === 'Up') y -= d
    if (key === 'Down') y += d
    if (key === 'In' || key === 'Out')
      scale = Math.max(0.4, Math.min(1.3, scale + (key === 'In' ? 0.14 : -0.14)))
    draw()
  }
  document
    .querySelectorAll<HTMLButtonElement>('[data-pan]')
    .forEach((b) => (b.onclick = () => pan(b.dataset.pan!)))
  sky.onwheel = (e) => {
    if (!e.deltaY || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    pan(e.deltaY > 0 ? 'Out' : 'In')
  }
  sky.onkeydown = (e) => {
    if (e.key === 'Home') {
      e.preventDefault()
      document.querySelector<HTMLButtonElement>('.webPad .pill')?.click()
      return
    }
    if (e.key.startsWith('Arrow') || ['+', '-', '='].includes(e.key)) {
      e.preventDefault()
      pan(e.key.startsWith('Arrow') ? e.key.slice(5) : e.key === '-' ? 'Out' : 'In')
    }
  }
  sky.addEventListener('focusin', (e) => {
    const target = e.target as HTMLElement
    if (target.classList.contains('orb') && target.matches(':focus-visible')) {
      x = target.offsetLeft
      y = target.offsetTop
      draw()
    }
  })
  let start: Point | null = null,
    origin: Point = [0, 0],
    drag = false
  let pointer = -1
  sky.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    pointer = e.pointerId
    start = [e.clientX, e.clientY]
    origin = [x, y]
    drag = false
  }
  sky.onpointermove = (e) => {
    if (e.pointerId !== pointer || !start) return
    const touch = e.pointerType === 'touch'
    if (!touch && !e.buttons) {
      start = null
      return
    }
    const dx = e.clientX - start[0],
      dy = e.clientY - start[1]
    // Leave vertical and diagonal page gestures to the browser.
    if (!drag && (touch ? Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy) : Math.hypot(dx, dy) < 5)) return
    drag = true
    sky.setPointerCapture(e.pointerId)
    sky.classList.add('dragging')
    x = origin[0] - dx / scale
    if (!touch) y = origin[1] - dy / scale
    draw()
  }
  sky.onpointercancel = sky.onpointerup = (e) => {
    if (pointer !== e.pointerId) return
    pointer = -1
    start = null
    sky.classList.remove('dragging')
  }
  sky.addEventListener(
    'click',
    (e) => {
      if (drag && e.detail) {
        e.stopPropagation()
        drag = false
      }
    },
    true,
  )
}
type Point = [number, number]
