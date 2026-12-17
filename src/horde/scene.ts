import * as g from './tribe'
import tokens from './plates/tokens.webp'
import districts from './plates/districts.webp'
import action from './plates/action.webp'
import folk from './plates/folk.webp'
import den from './plates/den.webp'
import lands from './plates/lands.webp'
import beasts from './plates/beasts.webp'
import march from './plates/march.webp'
import props from './plates/props.webp'
const chief = import.meta.env.BASE_URL + 'folio/poses.webp'

const sources = { tokens, districts, action, folk, den, lands, beasts, march, props, chief }
type Sheet = keyof typeof sources
const grids: Record<Sheet, number[]> = {
  tokens: [4, 4],
  districts: [2, 4],
  action: [4, 4],
  folk: [4, 4],
  den: [2, 4],
  lands: [2, 4],
  beasts: [5, 4],
  march: [3, 3],
  props: [4, 4],
  chief: [5, 2],
}
// Decoding is shared across panels. A cold start only waits on the visible ink.
const images = new Map<Sheet, HTMLImageElement>()
const loading = new Map<Sheet, Promise<void>>()
function prepare(key: Sheet) {
  const task = loading.get(key)
  if (task) return task
  const image = new Image()
  image.src = sources[key]
  const loaded = image
    .decode()
    .then(() => {
      images.set(key, image)
    })
    .catch((error) => {
      loading.delete(key)
      throw error
    })
  loading.set(key, loaded)
  return loaded
}
function sheets(s: g.Tribe, tab: number, job: number): Sheet[] {
  if (tab === 0 && s.patrol && !s.rest)
    return [
      'lands',
      'chief',
      'march',
      'beasts',
      'tokens',
      ...(g.field(s) > 1 || s.studies[5] ? (['folk', 'action'] as const) : []),
    ]
  if (tab === 1) return ['districts', 'props', 'march', 'folk', 'action']
  if (tab === 3) return ['districts', 'props', 'march', 'lands']
  if (tab === 4) return [s.rooms[4] ? 'districts' : 'den', 'props', 'march']
  return ['den', 'props', 'march', 'folk', ...(job < 0 ? (['chief'] as const) : (['action'] as const))]
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
type Brush = CanvasRenderingContext2D
function stamp(c: Brush, key: Sheet, i: number, x: number, y: number, w: number, h = w, mirror = false) {
  const img = images.get(key)
  if (!img) return
  const [cols, rows] = grids[key],
    sw = img.width / cols,
    sh = img.height / rows
  const pad = key === 'districts' ? 8 : key === 'march' ? 5 : key === 'action' ? 6 : 2
  if (mirror) {
    c.save()
    c.translate(2 * x, 0)
    c.scale(-1, 1)
  }
  c.drawImage(
    img,
    sw * (i % cols) + pad,
    sh * Math.floor(i / cols) + pad,
    sw - 2 * pad,
    sh - 2 * pad,
    x - w / 2,
    y - h,
    w,
    h,
  )
  if (mirror) c.restore()
}
const wave = (t: number) => Math.sin(t * Math.PI * 2)
function fire(c: Brush, x: number, y: number, t: number, smoke = true) {
  const r = 24 + wave(t * 2.2) * 3 + wave(t * 4) * 4
  const glow = c.createRadialGradient(x, y, 0, x, y, r * 1.8)
  glow.addColorStop(0, '#ffdf6988')
  glow.addColorStop(1, '#ff8d1200')
  c.fillStyle = glow
  c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
  for (let k = 0; k < 3; k++) {
    const f = (t * 0.54 + k / 3) % 1
    c.fillStyle = 'rgba(255,235,198,' + (1 - f) * 0.39 + ')'
    c.beginPath()
    c.arc(x + wave(f * 0.7) * 8 - k * 3, y - 14 - 60 * f, 3 + f * 11, 0, 7)
    if (smoke) c.fill()
    c.fillStyle = '#ffdf74'
    c.fillRect(x + wave(t * 0.3 + k * 0.32) * 12, y - 44 * f, 2, 3)
  }
}
function drop(c: Brush, x: number, y: number, n: number, t: number) {
  c.strokeStyle = '#fff4ad'
  c.lineWidth = 2
  for (let i = 0; i < n; i++) {
    const v = (i / n + t) % 1
    c.beginPath()
    c.ellipse(x + i * 12, y + i * 4, 4 + v * 21, 2 + v * 2, 0, 0, Math.PI * 1.25)
    c.stroke()
  }
}
// A plate is 768 × 256. All figures are whole drawings anchored at their soles.
function room(c: Brush, s: g.Tribe, i: number, t: number, small = false) {
  const level = s.upgrades[i]
  stamp(c, i >= 8 ? 'districts' : 'den', i >= 8 ? i - 8 : i, 384, 256, 768, 256)
  if (i > 0 && !g.available(s, i)) {
    c.fillStyle = '#ead0a6cc'
    c.fillRect(0, 0, 768, 256)
    c.strokeStyle = '#80351a'
    c.lineWidth = 5
    c.setLineDash([12, 8])
    c.strokeRect(80, 26, 608, 195)
    c.setLineDash([])
    c.font = 'bold 36px serif'
    c.textAlign = 'center'
    c.fillStyle = '#5f2b14'
    c.fillText('Plan for the ' + g.sites[i], 384, 127)
    return
  }
  const pair = [0, 2, 4, 6, 8, 10, 12, 14, 4, 12, 14][i]
  if (level >= 1) stamp(c, 'props', pair, 124, 211, 116)
  if (level >= 2) stamp(c, 'props', pair + 1, 627, 205, 158)
  if (level >= 3 && i > 0) stamp(c, 'march', i === 9 ? 6 : 4, 199 + wave(t * 0.16) * 14, 225, 104)
  if (level >= 3 && i === 0) stamp(c, 'march', 7, 270, 188, 165)
  if (level >= 4) {
    // Each masterwork keeps its own tools. The pool gets a drying rack, the ward gets beds.
    const furnishing = [1, 3, 3, 7, 9, 11, 13, 15, 1, 6, 7][i]
    stamp(c, i >= 9 ? 'march' : 'props', furnishing, 85, 155, 142)
  }
  const light = [
    [400, 166],
    [327, 69],
    [510, 55],
    [323, 96],
    [300, 134],
    [315, 158],
    [398, 95],
    [290, 117],
    [95, 106],
    [450, 97],
    [151, 60],
  ][i]
  if (i === 3) drop(c, 260, 177, 3, t * 0.6)
  else fire(c, light[0], light[1], t, [0, 4, 5, 6, 10].includes(i))
  if (!i) {
    if (s.rooms[0]) stamp(c, 'march', 6, level > 1 ? 542 : 648, 185, 116)
    if (s.pop >= 2) stamp(c, 'march', 5, 398, 209, 142)
    if (s.pop >= 6) stamp(c, 'march', 3, 540, 229, 120)
    if (s.pop >= 21) stamp(c, 'folk', 15, 243, 218, 96)
    if (s.pop >= 51 && level < 4) stamp(c, 'march', 7, 92, 165, 150)
    if (s.pop >= 151) stamp(c, 'folk', 0, 169, 214, 110)
    if (s.pop >= 500) stamp(c, 'action', 15, 662, 230, 121)
    if (!small && (!s.patrol || s.rest)) stamp(c, 'chief', t % 4 > 3.65 ? 1 : 0, 282, 219, 207)
    return
  }
  if (i >= 8) {
    stamp(
      c,
      i === 8 ? (t % 2 < 1.2 ? 'folk' : 'action') : 'march',
      i === 8 ? 1 : i === 9 ? 3 : 8,
      378,
      221,
      150,
    )
    return
  }
  const workers = s.crew[i - 1],
    active = !!g.output(s, i - 1)
  const n = Math.min(4, workers)
  for (let j = n - 1; j >= 0; j--) {
    const u = active ? t + j * 0.29 : 0
    const x = [357, 489, 227, 597][j],
      y = [227, 211, 207, 194][j]
    const h = j ? 104 : small ? 143 : 167
    stamp(
      c,
      active && u % 1.6 > 1.04 ? 'action' : 'folk',
      i + 7,
      x,
      y - (active ? Math.max(0, wave(u * 1.1)) * 5 : 0),
      h,
      h,
      j % 2 === 1,
    )
    if (active && (i === 1 || i === 4) && u % 1.6 > 1.05 && u % 1.6 < 1.34)
      fire(c, x + 66 * (j % 2 ? -1 : 1), y - 47, u, false)
  }
}
function combat(c: Brush, s: g.Tribe, t: number, elapsed: number) {
  const region = g.routes[s.zone].region
  stamp(c, 'lands', region, 384, 256, 768, 256)
  if (region < 2) drop(c, 468, 208, 2, t * 0.55)
  const k = elapsed,
    hit = k > 0.22 && k < 0.56
  const troops = s.army.flatMap((count, i) => Array(Math.min(count, 20)).fill(i) as number[])
  const formation = g.active(s),
    n = Math.min([6, 3, 9, 12][formation], troops.length)
  for (let j = n - 1; j >= 0; j--) {
    const row = Math.floor(j / 4),
      col = j % 4
    const stack = formation === 1 && j < 2
    const x = stack ? 176 : 68 + col * 62 + row * 21
    const y = stack ? 220 - j * 66 : 219 - row * 47
    const h = stack ? 96 : Math.max(58, 125 - n * 4 - row * 12)
    const run = hit ? (formation === 3 ? 97 : 40) : 0
    stamp(
      c,
      hit ? 'action' : 'folk',
      troops[Math.floor((j * troops.length) / n)],
      x + run,
      y - Math.max(0, wave(t + j * 0.39)) * 7,
      h,
    )
  }
  const x = (n ? 364 : 275) + (hit ? 54 : 0)
  if (s.studies[5]) stamp(c, hit ? 'action' : 'folk', 7, x, 221, 210)
  else if (k < 0) {
    const step = Math.floor((k + 1) * 8)
    stamp(c, 'chief', [6, 5, 8, 7][step % 4], x + 134 * k, 224 - 5 * (step % 2), 215)
  } else if (k < 0.85) {
    stamp(
      c,
      'march',
      s.lastOrder === 2 ? 2 : s.lastOrder === 0 ? 0 : k < 0.22 ? 0 : k < 0.57 ? 1 : 2,
      x,
      222,
      221,
    )
    if (s.lastOrder === 0 || s.lastOrder === 2) stamp(c, 'tokens', s.lastOrder === 0 ? 4 : 6, x + 65, 193, 91)
  } else {
    const phase = t % 4
    stamp(c, 'chief', phase > 3.5 ? 1 : 0, x, 222, 216)
    if (phase > 1 && phase < 1.6) {
      c.fillStyle = '#402610'
      c.beginPath()
      c.ellipse(x + 27, 49, 1.8, 2.2, -0.2, 0, Math.PI * 2)
      c.fill()
    }
  }

  const boss = g.routes[s.zone].boss,
    size = boss ? 223 : 177
  const recoil = hit ? 21 : s.taken && k > 0.65 && k < 0.94 ? -47 : 0
  stamp(c, 'beasts', g.routes[s.zone].plate, 568 + recoil, 236 - Math.max(0, wave(t)) * 4, size)
  if (hit) {
    c.fillStyle = '#ffcd45'
    c.strokeStyle = '#763e14'
    c.lineWidth = 2
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.55,
        r = (k - 0.22) * 234
      c.beginPath()
      c.ellipse(487 + Math.cos(a) * r, 127 + Math.sin(a) * r, 13, 4, a, 0, 7)
      c.fill()
      c.stroke()
    }
  }
}
function district(c: Brush, s: g.Tribe, tab: number, t: number, k: number, job: number) {
  if (tab === 0 && s.patrol && !s.rest) return combat(c, s, t, k)
  if (tab === 0 || tab === 2) return room(c, s, job + 1, t)
  if (tab === 1) {
    stamp(c, 'districts', s.pop >= 51 ? 5 : s.pop >= 6 ? 4 : 6, 384, 256, 768, 256)
    if (s.rooms[5]) stamp(c, 'march', 7, 606, 182, 174)
    const crowd = s.army.flatMap((v, i) => (v ? [i] : []))
    for (let j = Math.min(8, s.pop - 2); j >= 0; j--) {
      const size = j < 5 ? 147 : 89
      stamp(
        c,
        t % 3 > 2.5 && j === 1 ? 'action' : 'folk',
        crowd[j % crowd.length] ?? 15,
        126 + (j % 5) * 127 + wave(t * 0.12 + j) * 9 + (j >= 5 ? 55 : 0),
        222 - Math.floor(j / 5) * 67 - 4 * wave(t + j * 0.2),
        size,
      )
    }
    if (s.pop === 1) stamp(c, 'props', 1, 166, 214, 121)
    if (s.pop < 6) fire(c, 554, 56, t)
    if (s.pop >= 51) fire(c, 201, 54, t)
    if (s.pop >= 6 && s.pop < 51) fire(c, 140, 174, t)
  } else if (tab === 3) {
    stamp(c, s.front >= 12 ? 'lands' : 'districts', s.front >= 12 ? 7 : 3, 384, 256, 768, 256)
    for (let j = 0; j < Math.min(Math.floor(s.front / 3), 4); j++)
      stamp(c, 'props', [14, 2, 6, 12][j], 388 + 79 * j, 201 + (j % 2) * 12, 92)
    if (s.pop > 1) stamp(c, 'march', 4, 320 + wave(t * 0.09) * 111, 221, 182)
    if (s.front) fire(c, 503, 157, t, false)
  } else {
    if (s.rooms[4]) stamp(c, 'districts', 7, 384, 256, 768, 256)
    else {
      stamp(c, 'den', 0, 384, 256, 768, 256)
      fire(c, 416, 164, t)
    }
    for (let j = 0; j < s.studies.filter(Boolean).length; j++)
      stamp(c, 'props', 14, 135 + j * 97, 215 - (j % 2) * 30, 97)
    if (s.pop > 1) stamp(c, 'march', 8, s.rooms[4] ? 372 : 268, 222, 201)
    else stamp(c, 'props', 14, 433, 214, 134)
    if (s.rooms[4]) fire(c, 269, 125, t)
  }
}
export function scene(s: g.Tribe, tab: number, job: number, attack: boolean) {
  const battle = tab === 0 && s.patrol && !s.rest
  const body = battle && g.active(s) ? 4 + g.active(s) : 0
  return `<div class="window articulated" data-body="${body}" ${job >= 0 && g.output(s, job) ? 'data-working' : ''}><div class="world" style="--place:${tab}">${Array.from({ length: 5 }, (_, i) => `<canvas width="768" height="256" data-crew="${i === 2 ? job : -1}"></canvas>`).join('')}</div>${battle && attack && s.damage ? `<b class="hit">${s.damage}</b>${s.taken ? `<b class="hurt">−${s.taken}</b>` : ''}` : ''}</div>`
}
let previous = 0
let visited = 0
let timer = 0

export function animate(panel: HTMLElement, s: g.Tribe, tab: number, job: number, attack: boolean) {
  window.clearTimeout(timer)
  const arrival = tab === 0 && visited !== s.zone
  if (!tab) visited = s.zone
  const origin = previous
  previous = tab
  const start = performance.now()
  const track = panel.querySelector<HTMLElement>('.world')!
  const slide = origin !== tab && !reduced.matches
  const pan = () =>
    track.animate(
      [{ transform: 'translateX(' + -origin * 20 + '%)' }, { transform: 'translateX(' + -tab * 20 + '%)' }],
      { duration: 350 + Math.abs(tab - origin) * 90, easing: 'ease-in-out' },
    )
  const canvases = Array.from(track.querySelectorAll('canvas'))
  const needs = new Set(sheets(s, tab, job))
  if (slide)
    for (let i = Math.min(tab, origin); i <= Math.max(tab, origin); i++)
      for (const key of sheets(s, i, i === 2 ? job : -1)) needs.add(key)
  void Promise.all(Array.from(needs, prepare))
    .then(() => {
      if (!panel.isConnected) return
      if (slide) pan()
      function frame(first = false) {
        if (!panel.isConnected) return
        const now = performance.now(),
          t = reduced.matches ? 0 : Math.floor(now * 0.012) / 12
        if (first || (!document.hidden && panel.getBoundingClientRect().bottom > 0)) {
          canvases.forEach((canvas, i) => {
            if (i !== tab && (!first || i < Math.min(origin, tab) || i > Math.max(origin, tab))) return
            const c = canvas.getContext('2d')!
            c.clearRect(0, 0, 768, 256)
            const elapsed = (now - start) / 1000
            const phase = reduced.matches
              ? 2
              : arrival && elapsed < 1
                ? elapsed - 1
                : attack && !arrival && s.damage
                  ? elapsed
                  : 2
            district(c, s, i, t, phase, i === 2 ? job : -1)
          })
        }
        if (!reduced.matches) timer = window.setTimeout(frame, 83)
      }
      frame(true)
    })
    .catch(() => {
      if (panel.isConnected) panel.innerHTML = '<button data-id="retry">Retry illustration</button>'
    })
}
const observer = new IntersectionObserver((records) => {
  for (const r of records)
    if (r.isIntersecting) visible.add(r.target as HTMLCanvasElement)
    else visible.delete(r.target as HTMLCanvasElement)
})
const visible = new Set<HTMLCanvasElement>()
let galleryTimer = 0
export function galleries(s: g.Tribe) {
  observer.disconnect()
  visible.clear()
  clearTimeout(galleryTimer)
  const list = document.querySelectorAll<HTMLCanvasElement>('canvas[data-gallery]')
  if (!list.length) return
  const needed = new Set<Sheet>(['props', 'den', 'folk', 'action', 'districts', 'march'])
  for (const canvas of list) {
    const loc = Number(canvas.dataset.gallery)
    if (loc < 0) for (const key of sheets(s, -loc - 1, -1)) needed.add(key)
    if (loc === -1) needed.add('lands')
  }
  void Promise.all(Array.from(needed, prepare))
    .then(() => {
      function paint(canvas: HTMLCanvasElement) {
        const c = canvas.getContext('2d')!
        c.clearRect(0, 0, 768, 256)
        const location = Number(canvas.dataset.gallery),
          t = reduced.matches ? 0 : performance.now() / 1000
        if (location === -1 && (!s.patrol || s.rest))
          stamp(c, 'lands', g.routes[s.zone].region, 384, 256, 768, 256)
        else if (location < 0) district(c, s, -location - 1, t, 2, -1)
        else room(c, s, location, t, true)
      }
      for (const canvas of list)
        if (canvas.isConnected) {
          paint(canvas)
          observer.observe(canvas)
        }
      function redraw() {
        if (!document.hidden) visible.forEach(paint)
        galleryTimer = window.setTimeout(redraw, 165)
      }
      if (!reduced.matches && list[0].isConnected) redraw()
    })
    .catch(() => {
      if (list[0].isConnected)
        list[0].parentElement?.insertAdjacentHTML(
          'beforebegin',
          '<button data-id="retry">Retry illustrations</button>',
        )
    })
}
