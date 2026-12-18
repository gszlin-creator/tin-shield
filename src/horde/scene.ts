import { work } from './terrain'
import { opponent } from './expeditions'
import { places } from './frontier'
import bestiary from './plates/bestiary.webp'
import towns from './plates/towns.webp'
import caverns from './plates/caverns.webp'
import visitors from './plates/visitors.webp'
import taught from './plates/taught.webp'
import seized from './plates/seized.webp'
import hearth from './plates/hearth.webp'
import quay from './plates/quay.webp'
import brace from './plates/brace.webp'
import counter from './plates/counter.webp'
import colours from './plates/colours.webp'
import * as g from './tribe'
import { host, kin } from './works'
import standards from './plates/standards.webp'
import works from './plates/works.webp'
import outpost from './plates/outpost.webp'
import camp from './plates/camp.webp'
import hallsOfTrade from './plates/workshops.webp'
import citadel from './plates/citadel.webp'
import vault from './plates/vault.webp'
import halls from './plates/halls.webp'
import tokens from './plates/tokens.webp'
import districts from './plates/districts.webp'
import action from './plates/action.webp'
import leisure from './plates/leisure.webp'
import folk from './plates/folk.webp'
import den from './plates/den.webp'
import lands from './plates/lands.webp'
import beasts from './plates/beasts.webp'
import march from './plates/march.webp'
import props from './plates/props.webp'
const chief = import.meta.env.BASE_URL + 'folio/poses.webp'

const sources = {
  bestiary,
  towns,
  caverns,
  visitors,
  taught,
  seized,
  hearth,
  quay,
  brace,
  counter,
  outpost,
  camp,
  hallsOfTrade,
  citadel,
  colours,
  standards,
  vault,
  halls,
  works,
  tokens,
  districts,
  action,
  leisure,
  folk,
  den,
  lands,
  beasts,
  march,
  props,
  chief,
}
type Sheet = keyof typeof sources
const grids: Record<Sheet, number[]> = {
  bestiary: [4, 3],
  towns: [2, 4],
  caverns: [2, 4],
  visitors: [4, 4],
  seized: [3, 2],
  taught: [3, 2],
  hearth: [3, 2],
  quay: [1, 5],
  brace: [3, 3],
  counter: [3, 3],
  outpost: [2, 6],
  camp: [2, 6],
  hallsOfTrade: [2, 6],
  citadel: [2, 6],
  colours: [2, 2],
  standards: [3, 1],
  vault: [1, 3],
  halls: [1, 3],
  works: [3, 3],
  tokens: [4, 4],
  districts: [2, 4],
  action: [4, 4],
  leisure: [4, 4],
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
// The original paintings are the established third stage.
function roomSheet(i: number, level: number): Sheet {
  return (['outpost', 'camp', i >= 8 ? 'districts' : 'den', 'hallsOfTrade', 'citadel'] as const)[level]
}
function sheets(s: g.Tribe, tab: number, job: number): Sheet[] {
  if (!tab && job <= -10) {
    const f = s.world.fight
    if (!f) return job === -10 ? ['towns', 'march', 'beasts'] : ['towns', 'march', 'visitors']
    const needs: Sheet[] = ['caverns', 'visitors', 'march', 'folk', 'action']
    if (!f.at) needs.push('beasts')
    if (f.mode !== 'siege' && f.at > 0) needs.push('bestiary')
    if (f.calling >= 0) needs.push('hearth')
    if (f.escort >= 0) needs.push(f.escort >= 3 ? 'seized' : 'taught')
    return needs
  }
  if (tab === 0 && s.patrol && !s.rest)
    return [
      ...(s.heroes.banner >= 0 ? ['colours' as const] : s.captain ? ['standards' as const] : []),
      'brace',
      'counter',
      'lands',
      ...(s.world.calling >= 0 ? ['hearth' as const] : []),
      'chief',
      'march',
      'beasts',
      ...(s.zone === 11 || s.zone === 19 ? ['visitors' as const] : []),
      'tokens',
      ...(g.field(s) > 1 || s.studies[5] ? (['folk', 'action'] as const) : []),
    ]
  if (tab === 1)
    return [s.heroes.banner >= 0 ? 'colours' : 'standards', 'districts', 'props', 'march', 'folk', 'leisure']
  if (tab === 3) return ['vault', 'works', 'folk', 'tokens']
  if (tab === 2 && job === 11) return ['quay', 'leisure', 'folk', 'standards', 'colours']
  if (tab === 2 && job === 10) return ['halls', 'folk', 'action']
  if (tab === 4) return [s.rooms[4] ? 'districts' : 'den', 'props', 'march']
  return [
    roomSheet(job + 1, s.upgrades[job + 1]),
    'works',
    'action',
    'props',
    'march',
    'folk',
    ...(job < 0 ? (['chief'] as const) : []),
  ]
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
type Brush = CanvasRenderingContext2D
// Two extra dye lots per painted cell. Preserve the ink, paper highlights and alpha.
// Cache at panel resolution instead of filtering the entire crowd on every frame.
const dyes = new Map<string, HTMLCanvasElement>()
function dyed(
  key: Sheet,
  i: number,
  look: number,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const id = key + ':' + i + ':' + look
  const cached = dyes.get(id)
  if (cached) return cached
  const cell = document.createElement('canvas')
  cell.width = cell.height = 176
  const ctx = cell.getContext('2d')!
  ctx.drawImage(img, x, y, w, h, 0, 0, 176, 176)
  const pixels = ctx.getImageData(0, 0, 176, 176),
    d = pixels.data
  for (let j = 0; j < d.length; j += 4) {
    if (!d[j + 3]) continue
    const r = d[j],
      g = d[j + 1],
      b = d[j + 2],
      light = (r * 3 + g * 6 + b) / 10
    if (light < 38 || light > 222) continue
    const skin = g > b * 1.25 && g >= r * 0.9
    const fur = r > g && g > b && r < g * 1.65
    const shade =
      look === 1
        ? skin
          ? [0.63, 1.08, 0.82]
          : fur
            ? [0.84, 0.75, 0.66]
            : [1.22, 0.68, 0.43]
        : skin
          ? [1.1, 1.04, 0.62]
          : fur
            ? [1.37, 1.12, 0.91]
            : [0.5, 0.86, 1.19]
    const mix = Math.min(0.88, (light - 38) / 45, (222 - light) / 39)
    for (let k = 0; k < 3; k++) d[j + k] += mix * (light * shade[k] - d[j + k])
  }
  ctx.putImageData(pixels, 0, 0)
  dyes.set(id, cell)
  return cell
}
function stamp(
  c: Brush,
  key: Sheet,
  i: number,
  x: number,
  y: number,
  w: number,
  h = w,
  mirror = false,
  look = 0,
) {
  const img = images.get(key)
  if (!img) return
  const [cols, rows] = grids[key],
    sw = img.width / cols,
    sh = img.height / rows
  if (key === 'quay') {
    const edges = [0, 302, 609, 919, 1206, 1536]
    c.drawImage(img, 0, edges[i], img.width, edges[i + 1] - edges[i], 0, 0, 768, 256)
    return
  }
  if (key === 'works') {
    const y0 = [0, 399, 814, 1254]
    const row = Math.floor(i / 3)
    c.drawImage(img, (i % 3) * 418 + 2, y0[row] + 2, 414, y0[row + 1] - y0[row] - 4, x - w / 2, y - h, w, h)
    return
  }
  if (key === 'towns' || key === 'caverns') {
    c.drawImage(img, (i % 2) * sw + sw * 0.12, Math.floor(i / 2) * sh + 3, sw * 0.76, sh - 6, 0, 0, 768, 256)
    return
  }
  const pad = rows === 6 ? 6 : key === 'districts' ? 8 : key === 'march' ? 5 : key === 'action' ? 6 : 2
  if (mirror) {
    c.save()
    c.translate(2 * x, 0)
    c.scale(-1, 1)
  }
  if (look)
    c.drawImage(
      dyed(
        key,
        i,
        look,
        img,
        sw * (i % cols) + pad,
        sh * Math.floor(i / cols) + pad,
        sw - 2 * pad,
        sh - 2 * pad,
      ),
      x - w / 2,
      y - h,
      w,
      h,
    )
  else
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
function hill(c: Brush, s: g.Tribe, t: number) {
  stamp(c, 'halls', 1, 384, 256, 768, 256)
  for (let k = 0; k < 3; k++) {
    const x = 150 + k * 233
    if (s.works[k]) stamp(c, 'works', 3 + k, x, 219, k === 0 ? 200 : 206)
    else if (s.charter === k) stamp(c, 'props', [1, 4, 14][k], x, 213, 135)
    else if (s.front >= 4) stamp(c, 'props', 4, x, 199, 84)
    if (s.charter === k) stamp(c, 'folk', [12, 1, 14][k], x + 54 + wave(t * 0.2) * 8, 234, 111)
  }
  if (s.charter < 0) stamp(c, 'folk', 0, 380 + wave(t * 0.14) * 14, 212, 126)
}
function hall(c: Brush, s: g.Tribe, t: number) {
  stamp(c, 'halls', 0, 384, 256, 768, 256)
  fire(c, 269, 51, t, false)
  stamp(c, 'folk', 14, 176, 222, 130)
  kin.forEach((p, i) => {
    if (s.kin[i])
      stamp(c, t % 4 > 3.4 ? 'action' : 'folk', p.role, 274 + i * 105, 229 - (i % 2) * 16, heights[p.role])
  })
}
// Trophy milestones persist even when the tribe spends its last coin.
export const vaultStage = (s: g.Tribe) => (g.has(s, 13) ? 2 : g.has(s, 4) ? 1 : 0)
function treasureRoom(c: Brush, s: g.Tribe, t: number) {
  const stage = vaultStage(s)
  stamp(c, 'vault', stage, 384, 256, 768, 256)
  if (s.pop > 1) {
    shadow(c, 264, 235, 119)
    stamp(c, 'folk', 14, 264, 235 + wave(t * 0.25) * 2, 119)
  }
  if (s.salvage) stamp(c, 'tokens', 2, 351, 235, 58)
  s.crafted.forEach((rank, i) => {
    if (!rank && !s.finds[i]) return
    const size = rank ? 72 + rank * 8 : 63
    const x = 414 + i * 85
    shadow(c, x, 239, size)
    stamp(c, 'works', i + (rank ? 6 : 0), x, 239, size)
  })
  // A brief glint rolls across a pearl or a coin.
  const points = stage
    ? [
        [114, 119],
        [663, 121],
        [80, 157],
        [622, 148],
      ]
    : [
        [96, 156],
        [351, 93],
      ]
  c.save()
  c.fillStyle = '#fff6c2'
  points.forEach(([x, y], i) => {
    const r = 11 * Math.max(0, wave(t * 0.26 + i * 0.37)) ** 9
    if (r < 0.5) return
    c.beginPath()
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4,
        d = k % 2 ? r * 0.24 : r
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
    }
    c.fill()
  })
  c.restore()
}
function room(c: Brush, s: g.Tribe, i: number, t: number, small = false) {
  const level = s.upgrades[i]
  if (i === 11) return hall(c, s, t)
  stamp(c, roomSheet(i, level), level === 2 && i >= 8 ? i - 8 : i, 384, 256, 768, 256)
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
  if (level === 2 && i < 8) stamp(c, 'props', i * 2 + 1, 638, 211, 144)
  if (!i && level >= 3) stamp(c, 'props', 0, 407, 211, 106)
  const district = host.indexOf(i)
  if (district >= 0 && s.works[district]) stamp(c, 'works', district + 3, 605, 198, 174)
  if (i === 0 && s.charter >= 0) {
    if (s.works[s.charter]) stamp(c, 'works', 3 + s.charter, 118, 194, 174)
    else stamp(c, 'props', [10, 9, 13][s.charter], 110, 210, 97)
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
  else if (level === 2) fire(c, light[0], light[1], t, [0, 4, 5, 6, 10].includes(i))
  else if (i === 4) fire(c, level === 1 ? 328 : 384, 155, t)
  else if (!i && level > 0) fire(c, level === 1 ? 420 : 384, 161, t)
  else if (i === 5 && !level) fire(c, 372, 171, t)
  else if (i === 1 && level === 1) fire(c, 225, 68, t, false)

  if (!i) {
    if (s.rooms[0]) stamp(c, 'march', 6, level > 1 ? 542 : 648, 185, 116)
    if (s.pop >= 2) stamp(c, 'march', 5, 398, 209, 142)
    if (s.pop >= 6) stamp(c, 'march', 3, 540, 229, 120)
    if (s.pop >= 21) stamp(c, 'folk', 15, 243, 218, 96)
    if (s.pop >= 51 && level < 4 && s.charter < 0) stamp(c, 'march', 7, 92, 165, 150)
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

// Clip the three uneven, overlapping pennant bounds in sheet space.
function standard(c: Brush, s: g.Tribe, x: number, y: number, h: number) {
  const level = s.captain
  if (s.heroes.banner >= 0) return stamp(c, 'colours', s.heroes.banner, x - h * 0.31, y, h)

  const img = images.get('standards')
  if (!img || !level) return
  const scale = h / 1024
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.translate(-[0, 280, 798, 1430][level], -1024)
  c.beginPath()
  if (level === 1) c.rect(0, 0, 374, 1024)
  else if (level === 2) {
    c.moveTo(374, 0)
    c.lineTo(968, 0)
    c.lineTo(968, 311)
    c.lineTo(875, 410)
    c.lineTo(875, 1024)
    c.lineTo(374, 1024)
  } else {
    c.moveTo(977, 0)
    c.lineTo(1536, 0)
    c.lineTo(1536, 1024)
    c.lineTo(880, 1024)
    c.lineTo(880, 420)
    c.lineTo(977, 316)
  }
  c.clip()
  c.drawImage(img, 0, 0)
  c.restore()
}
const heights = [96, 101, 98, 106, 131, 150, 171, 127]
function shadow(c: Brush, x: number, y: number, h: number) {
  c.fillStyle = '#471e1052'
  c.beginPath()
  c.ellipse(x, y - 0.07 * h, h * 0.31, h * 0.036, 0, 0, 7)
  c.fill()
}
// Show at least one representative per role when space permits, then fill by population.
function crowd(s: g.Tribe, limit: number) {
  const shown = s.army.map(() => 0),
    roles: number[] = []
  while (roles.length < limit) {
    let best = -1,
      score = 0
    s.army.forEach((n, i) => {
      if (n <= shown[i]) return
      const weight = shown[i] ? n / (shown[i] + 1) : 1000 + n
      if (weight > score) {
        best = i
        score = weight
      }
    })
    if (best < 0) break
    shown[best]++
    roles.push(best)
  }
  return roles.sort((a, b) => heights[b] - heights[a])
}
// Each painted pose has a ground contact. Heavy roles wind up later and stay low.
// Roles follow troop order. The last column is the Chief.
const stride = [58, 40, 5, 8, 48, 51, 30, 13, 75]
const lift = [19, 3, 3, 6, 7, 9, 4, 2, 14]
const windup = [0.08, 0.05, 0.03, 0.06, 0.13, 0.17, 0.19, 0.09, 0.08]
const guardScale = [0.85, 0.88, 0.86, 0.85, 0.91, 0.79, 0.9, 0.84, 0.88]
const arc = (p: number) => (p > 0 && p < 1 ? Math.sin(Math.PI * p) : 0)
function motion(role: number, order: number, time: number) {
  const brace = order === 0,
    counter = order === 1
  const t = time < 0 ? 2 : time
  const u = (t - windup[role]) / (counter ? 1 : 0.8)
  const prepare = arc(t / 0.26),
    swing = arc(u),
    slam = arc((t - 0.41) / 0.32)
  const dx = brace ? -slam * 10 : stride[role] * swing * (counter ? 1.35 : 1) - 8 * prepare
  const dy = brace ? 0 : -lift[role] * swing * (counter ? 1.65 : 1)
  const pose: Sheet =
    brace && t < 0.86
      ? 'brace'
      : counter && t < 0.23
        ? 'brace'
        : counter && u < 0.73
          ? 'counter'
          : u > 0.14 && u < 0.82
            ? 'action'
            : 'folk'
  return { dx, dy, pose }
}
function fighter(
  c: Brush,
  role: number,
  order: number,
  time: number,
  x: number,
  y: number,
  h: number,
  ground?: number,
  look = 0,
) {
  const m = motion(role, order, time)
  const stacked = ground === undefined
  const px = x + (stacked ? 0 : m.dx),
    py = y + (stacked ? 0 : m.dy)
  const size = m.pose === 'brace' ? h * guardScale[role] : h
  if (ground !== undefined) shadow(c, px, ground, h)
  const waiting = m.pose === 'folk' && look === 1 && time > 1.2
  stamp(
    c,
    waiting ? 'brace' : m.pose,
    role,
    px,
    py,
    waiting ? size * guardScale[role] : size,
    waiting ? size * guardScale[role] : size,
    false,
    look,
  )
  return { x: px, y: py, size }
}
// One arrow or sunbolt per represented ranged role keeps large formations readable.
function missile(c: Brush, role: number, x: number, y: number, t: number, counter: boolean) {
  const p = (t - (counter ? 0.26 : 0.19)) / 0.39
  if (p <= 0 || p >= 1) return
  const rise = role === 2 ? 69 : 28
  c.save()
  c.translate(x + (485 - x) * p, y + (145 - y) * p - 4 * rise * p * (1 - p))
  c.rotate(Math.atan2(145 - y - 4 * rise * (1 - 2 * p), 485 - x))
  c.strokeStyle = '#502812'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(-28, 0)
  c.lineTo(0, 0)
  c.stroke()
  if (role === 2) {
    c.fillStyle = '#fff0be'
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(7, 0)
    c.lineTo(-4, -4)
    c.lineTo(-4, 4)
    c.closePath()
    c.fill()
    c.stroke()
  } else {
    c.fillStyle = '#ffcb39'
    c.beginPath()
    c.arc(0, 0, counter ? 10 : 7, 0, 7)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffface'
    c.beginPath()
    c.arc(1, -2, 3, 0, 7)
    c.fill()
  }
  c.restore()
}
const lookAt = (roles: number[], j: number) =>
  roles.slice(0, j).filter((role) => role === roles[j]).length % 3
const offsets = [-6, 7, 1, -9, 4, 10, -3, 9, -8]
function pack(c: Brush, s: g.Tribe, t: number, elapsed: number) {
  const line = g.active(s)
  const ranks = g.field(s)
  const roles = crowd(s, ranks < 12 ? 6 : ranks < 40 ? 8 : 9)
  // Depth is representative. Protect the silhouettes of the front four and let a
  // single wave of movement cross the back ranks before the vanguard hits.
  const reserves = ranks >= 150 ? 14 : ranks >= 40 ? 7 : 0
  for (let j = 0; j < reserves; j++) {
    const role = roles[(j * 5 + 2) % roles.length]
    const lane = j % 7,
      far = j < reserves - 7,
      u = elapsed - 0.03 * lane
    const h = heights[role] * (far ? 0.55 : 0.68)
    const x = 22 + lane * 44 + (far ? 19 : 0) + offsets[j % 9] * 0.45 + arc(u / 0.87) * 16
    const y = (far ? 147 : 177) + offsets[(j + 3) % 9]
    const pose = u > 0 && u < 0.69 ? motion(role, s.lastOrder, u).pose : 'folk'
    stamp(c, pose, role, x, y, h, h, false, (j + 1) % 3)
  }
  if (line !== 1) roles.sort((a, b) => Number([2, 3, 7].includes(b)) - Number([2, 3, 7].includes(a)))
  const top = line === 1 && roles.length >= 2 ? roles.pop() : undefined
  const n = roles.length
  const order = s.lastOrder
  const shots = new Map<number, [number, number]>()
  for (let j = 0; j < n; j++) {
    const role = roles[j],
      back = n > 4 && j < n - 4
    const lane = back ? j : Math.max(0, j - (n - 4))
    const x0 = back ? 51 + j * (n === 9 ? 55 : 65) : 55 + lane * 71
    const y0 = back ? 201 + (j % 2) * 10 : 232 + (j % 2) * 9
    const look = lookAt(roles, j),
      h = heights[role] * (back ? 0.83 : 1) * (reserves ? 0.9 : 1) * [1, 0.93, 1.05][look]
    const delay = (j % 4) * (order === 0 ? 0.018 : 0.06) + (back ? 0 : 0.095)
    const time = elapsed >= 0 ? Math.max(0, elapsed - delay) : 2
    const advance =
      order === 0 || role === 2 || role === 3 ? 0 : arc(time / 0.91) * (line === 3 ? 43 : line === 2 ? 21 : 0)
    const x = x0 + offsets[j] + advance + wave(t * 0.43 - lane * 0.07) * 4
    const y = y0 - (order === 0 && time < 0.86 ? 0 : Math.max(0, wave(t * 1.13 + j * 0.31)) * 3)
    const body = fighter(c, role, order, time, x, y, h, y0, look)
    if (role === 2 || role === 3) shots.set(role, [body.x + h * 0.33, body.y - h * 0.62])
    if (j === 0 && top !== undefined) {
      const contact = body.y - body.size * 0.69
      const rider = Math.min(heights[top], Math.max(70, contact))
      fighter(
        c,
        top,
        order,
        time,
        body.x + 7,
        contact,
        rider,
        undefined,
        roles.filter((v) => v === top).length % 3,
      )
      if (top === 2 || top === 3) shots.set(top, [body.x + rider * 0.3, contact - rider * 0.46])
    }
  }
  if (order !== 0) for (const [role, [x, y]] of shots) missile(c, role, x, y, elapsed, order === 1)
}
function combat(c: Brush, s: g.Tribe, t: number, elapsed: number) {
  const region = g.routes[s.zone].region
  stamp(c, 'lands', region, 384, 256, 768, 256)
  if (region < 2) drop(c, 468, 208, 2, t * 0.55)
  const k = elapsed
  const order = s.lastOrder,
    brace = order === 0,
    counter = order === 1
  const impact = brace ? 0.47 : counter ? 0.54 : 0.42
  const force = arc((k - impact + 0.08) / 0.29)
  const hit = force > 0
  const group = g.field(s) > 1
  const base = group ? 353 : 270
  const role = s.studies[5] ? 7 : 8
  const h = group ? 137 : 155
  const m = motion(role, order, k)
  const close = group || brace || order === 2 ? 0 : 85 * arc((k - windup[role]) / (counter ? 1 : 0.8))
  const x = base + (k < 0 ? 85 * k : m.dx + close)
  if (group && s.heroes.banner < 0) standard(c, s, base - 42, 226, 216)
  if (group) pack(c, s, t, k)
  if (group && s.world.calling >= 0)
    stamp(c, 'hearth', s.world.calling + (k < 0.74 && k > 0.18 ? 3 : 0), 194, 213, 142)
  if (!group || s.heroes.banner >= 0) standard(c, s, base - 28, 220, 218)
  shadow(c, x, 232, h)
  if (role === 7) stamp(c, m.pose, 7, x, 232 + m.dy, h * (m.pose === 'brace' ? guardScale[7] : 1))
  else if (k < 0) {
    const step = Math.floor((k + 1) * 8)
    stamp(c, 'chief', [6, 5, 8, 7][step % 4], x, 232 - 4 * (step % 2), h)
  } else if (m.pose === 'brace' || m.pose === 'counter') {
    stamp(c, m.pose, 8, x, 232 + m.dy, h * (m.pose === 'brace' ? guardScale[8] : 1))
  } else if (k < 0.88) {
    stamp(c, 'march', order === 2 ? 2 : k < 0.19 ? 0 : k < 0.62 ? 1 : 2, x, 232 + m.dy, h)
    if (order === 2) stamp(c, 'tokens', 6, x + 44, 211, 61)
  } else stamp(c, 'chief', t % 4 > 3.5 ? 1 : 0, x, 232, h)
  const boss = g.routes[s.zone].boss,
    size = s.zone === 2 || s.zone === 18 ? 129 : boss ? 223 : 177
  const reach = brace ? arc((k - 0.14) / 0.72) : s.taken ? arc((k - 0.66) / 0.4) : 0
  const recoil = brace ? -(group ? 105 : 185) * reach : force * (counter ? 35 : 19) - 54 * reach
  if (s.zone === 19) stamp(c, 'beasts', 19, 700, 199, 133)
  stamp(
    c,
    s.zone === 11 || s.zone === 19 ? 'visitors' : 'beasts',
    s.zone === 11 ? 14 : s.zone === 19 ? 15 : g.routes[s.zone].plate,
    568 + recoil,
    236 - Math.max(0, wave(t)) * 4,
    size,
  )
  if (hit) {
    c.fillStyle = '#ffcd45'
    c.strokeStyle = '#763e14'
    c.lineWidth = 2
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.55,
        r = (k - impact + 0.08) * 209
      c.beginPath()
      c.ellipse((brace ? base + 50 : 487) + Math.cos(a) * r, 163 + Math.sin(a) * r, 13, 4, a, 0, 7)
      c.fill()
      c.stroke()
    }
  }
}
// A seated circle, then standing onlookers in the gaps. All coordinates are
// ground contacts. Alternate whole poses without moving the feet or shadows.
const circle = [297, 464, 170, 590, 76, 694, 374, 230, 535]
const restSizes = [100, 100, 104, 109, 121, 136, 148, 119]
function gathering(c: Brush, s: g.Tribe, t: number) {
  const count = Math.min(s.pop - 1, [0, 5, 9, 14, 20, 26, 32][g.rank(s)])
  const seated = Math.min(count, count < 7 ? count : count < 14 ? 6 : 9)
  const assigned = crowd(s, count)
  // Give each kind a place at the fire before filling the crowd by strength.
  const roles = [...new Set(assigned), ...assigned.filter((role, i) => assigned.indexOf(role) !== i)]
  // Alliance delegates also visit the fire before their first assignment.
  for (const [index, visitor] of kin.entries())
    if (s.kin[index] && !roles.slice(0, seated).includes(visitor.role)) {
      const spare = roles.findIndex((k, j) => j < seated && roles.indexOf(k) !== j)
      if (spare >= 0) roles[spare] = visitor.role
      else if (roles.length < seated) roles.push(visitor.role)
    }
  if (!count) stamp(c, 'props', 1, 154, 213, 127)
  const standing = count - seated
  for (let j = standing - 1; j >= 0; j--) {
    const lane = j % 10,
      rear = j >= 10
    const x = [390, 212, 550, 113, 649, 314, 472, 53, 709, 254][lane] + (rear ? (j < 20 ? 32 : -27) : 0)
    const role = roles[seated + j] ?? (s.crew.some(Boolean) ? 8 + (j % 7) : 15)
    const look = lookAt(roles, seated + j),
      size = (heights[role] ?? 94) * (rear ? 0.81 : 1.04) * [1, 0.92, 1.06][look]
    const y = (j >= 20 ? 157 : rear ? 176 : 196) + ((j * 7) % 9)
    shadow(c, x, y, size)
    stamp(c, 'folk', role, x + wave(t * 0.09 + j) * 3, y, size, size, j % 4 === 0 ? x < 385 : x > 385, look)
  }
  // The cloth clears the back row. Seated goblins hide the foot of the pole.
  standard(c, s, 411, 207, 206)
  // The Chief always has a seat at the fire, including the first evening.
  shadow(c, 386, 218, 116)
  stamp(c, 'march', 5, 386, 218, 116)
  for (let j = 0; j < seated; j++) {
    const role = roles[j] ?? (j % 3 === 1 ? 1 : 0)
    const x = circle[j],
      y = [216, 211, 221, 218, 235, 233, 251, 250, 247][j]
    const look = lookAt(roles, j),
      size = restSizes[role] * [1, 0.91, 1.05][look] * (j >= 6 ? 0.88 : standing ? 0.94 : 1)
    const phase = (t * (0.13 + role * 0.009 + look * 0.032) + j * 0.381 + role * 0.13) % 1
    const gesture = phase > 0.54 || (role === 2 && phase > 0.31 && phase < 0.43)
    shadow(c, x, y, size)
    stamp(
      c,
      'leisure',
      role * 2 + Number(gesture),
      x + offsets[j] * 0.55,
      y,
      size,
      size,
      j % 3 === 2 ? x < 385 : x > 385,
      look,
    )
  }
  if (seated < 7) fire(c, 420, 194, t)
  if (s.pop >= 51) fire(c, 201, 54, t)
  else if (s.pop >= 6) fire(c, 140, 174, t)
}
function waterfront(c: Brush, s: g.Tribe, t: number, level = s.river.level) {
  stamp(c, 'quay', level, 384, 256, 768, 256)
  const x = [530, 690, 682, 685, 632][level]
  for (let i = 0; i < 7; i++) {
    c.fillStyle = 'rgba(255,241,164,' + (0.48 + wave(t * 0.45 + i * 0.68) * 0.39) + ')'
    c.beginPath()
    c.ellipse(
      x + (i % 3) * 13 + wave(t * 0.23 + i) * 5,
      178 + (i % 5) * 8,
      8 + 4 * wave(t * 0.46 + i),
      1.5,
      0,
      0,
      Math.PI * 2,
    )
    c.fill()
  }
  if (!s.river.trip) {
    shadow(c, 265, 222, 92)
    stamp(c, 'leisure', t % 6 > 4 ? 1 : 0, 265, 222, 92)
  }
  if (level >= 1) standard(c, s, 189, 223, 146)
  if (level === 4 && s.river.beacon) fire(c, 405, 47, t, false)
  if (level >= 3) stamp(c, 'folk', 1, 133, 219, 82)
}
// Transparent washes leave the paper and ink of the original plate visible.
function weather(c: Brush, i: number, t: number, strength: number) {
  c.save()
  const drift = reduced.matches ? 0 : wave(t * 0.26)
  if ([0, 1, 6, 7].includes(i)) {
    for (let j = 0; j < 3; j++) {
      c.fillStyle = ['#387ea14d', '#42778252', '#22567a66'][j]
      c.strokeStyle = '#fff3c7ae'
      c.lineWidth = 2
      c.beginPath()
      for (let x = 0; x <= 768; x += 8) {
        const y =
          258 - (45 - j * 12) * strength + Math.sin(x / 32 + j + drift) * 4 + Math.sin(x / 10 - j + drift)
        c.lineTo(x, y)
      }
      c.stroke()
      c.lineTo(768, 260)
      c.lineTo(0, 260)
      c.fill()
    }
  } else if (i === 3) {
    c.strokeStyle = '#fffbddd4'
    for (let j = 0; j < Math.ceil(6 * strength); j++) {
      const x = 45 + j * 110 + drift * 40,
        y = 76 + Math.sin(j * 12) * 54
      c.lineWidth = 1 + (j % 3)
      c.beginPath()
      c.moveTo(x - 80, y + 9)
      c.bezierCurveTo(x + 120, y - 42, x + 65, y + 23, x + 38, y + 2)
      c.stroke()
    }
  } else {
    for (let j = 0; j < Math.round(32 * strength); j++) {
      c.fillStyle = i === 2 ? '#a81e20bb' : i === 4 ? '#ffba3ad9' : '#574330b8'
      const x = 15 + ((j * 101) % 731) + drift * 9,
        y = 22 + ((j * 37) % 180) + drift * 15
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 5, y + 3)
      c.lineTo(x - 2, y + 6 + (j % 6))
      c.fill()
    }
  }
  c.restore()
}
function expedition(c: Brush, s: g.Tribe, t: number, i: number) {
  const f = s.world.fight
  stamp(c, f ? 'caverns' : 'towns', i, 384, 256, 768, 256)
  if (!f) {
    const x = 520 + wave(t * 0.13) * 6
    shadow(c, x, 244, 143)
    if (i === 0) stamp(c, 'beasts', 2, x, 244, 111)
    else if (i === 2 && s.world.fate) stamp(c, 'visitors', 2, x, 244, 130)
    else stamp(c, 'visitors', places[i].host, x, 244, 143)
    shadow(c, 245, 246, 115)
    stamp(c, 'march', t % 4 > 3.5 ? 1 : 0, 245, 246, 115)
    return
  }
  const motion = reduced.matches ? 0 : Math.max(0, wave(t * 0.44))
  const rows = f.mode === 'siege' ? 3 : f.mode === 'war' ? 2 : 1
  const roles = f.mission?.picks ?? f.team.flatMap((n, k) => (n ? [k] : []))
  const id = opponent(f)
  const local = [
    [3, 4],
    [5, 6],
    [7, 8],
    [9, 10],
    [11, 4],
  ]
  const plate =
    f.mode === 'raid' && i >= 3 && f.stage < 2
      ? local[i - 3][f.stage]
      : f.mode === 'war'
        ? (i === 2 ? [0, -1, 1] : [-1, -1, 2])[f.stage]
        : -1
  for (let j = 0; j < Math.min(rows * 5, f.count - 1); j++) {
    const col = j % 5,
      r = rows - 1 - Math.floor(j / 5)
    const x = 27 + col * 60 + r * 13 + motion * 18,
      y = 236 - r * 44 + offsets[j % 9]
    const role = roles[j % roles.length] ?? 0
    const h = (heights[role] ?? 95) * (1 - r * 0.14)
    shadow(c, x, y, h)
    stamp(c, motion > 0.83 ? 'action' : 'folk', role, x, y, h, h, false, j % 3)
  }
  if (rows > 1)
    for (let j = 0; j < (rows - 1) * 6; j++) {
      const x = 488 + (j % 6) * 49,
        y = 180 - 38 * Math.floor(j / 6) + offsets[j % 9]
      const size = 74 + (j % 3) * 7
      stamp(
        c,
        'visitors',
        i === 2 ? 2 : id,
        x + offsets[j % 9],
        y + wave(t * 0.25 + j) * 4,
        size,
        size,
        false,
        j % 3,
      )
    }
  stamp(c, 'march', motion > 0.75 ? 1 : 0, 321 + motion * 32, 246, 130)
  if (f.calling >= 0) stamp(c, 'hearth', f.calling + (motion > 0.45 ? 3 : 0), 136, 242, 137)
  if (f.escort >= 0) {
    const k = f.escort,
      h = k % 3 === 2 ? 160 : 124
    stamp(
      c,
      k >= 3 ? 'seized' : 'taught',
      (k % 3) + (motion > 0.6 ? 3 : 0),
      230 + motion * 29,
      k % 3 === 0 ? 143 + wave(t * 0.48) * 8 : 247,
      h,
    )
  }
  const h = i === 2 && f.stage ? 218 : 168
  if (i === 0 && f.stage === 2 && f.contract < 0 && f.mode === 'raid') stamp(c, 'beasts', 19, 99, 155, 128)
  shadow(c, 562, 246, h)
  if (plate >= 0) stamp(c, 'bestiary', plate, 558 - motion * 29, 246, h)
  else if (i === 0 && f.stage === 0 && f.contract < 0) stamp(c, 'beasts', 7, 562 - motion * 29, 246, h)
  else stamp(c, 'visitors', id, 562 - motion * 29, 246, h)
  if (f.mission && work(f, -1).remaining) {
    const [a, b] = f.mission.progress
    weather(c, i, t, 1 - (f.mode === 'siege' ? (a + b) / 6 : Math.max(a, b) / 3))
  }
}
function district(c: Brush, s: g.Tribe, tab: number, t: number, k: number, job: number) {
  if (!tab && job <= -10) return expedition(c, s, t, -10 - job)
  if (tab === 0 && s.patrol && !s.rest) return combat(c, s, t, k)
  if (tab === 2 && job === 11) return waterfront(c, s, t)
  if (tab === 0 || tab === 2) return room(c, s, job + 1, t)
  if (tab === 1) {
    stamp(c, 'districts', s.pop >= 51 ? 5 : s.pop >= 6 ? 4 : 6, 384, 256, 768, 256)
    if (job === -2) {
      standard(c, s, 332, 235, 226)
      shadow(c, 406, 233, 170)
      stamp(c, 'march', t % 6 > 5 ? 2 : 0, 406, 233, 170)
      if (s.pop > 1) stamp(c, 'folk', 0, 540, 228, heights[0])
      return
    }
    gathering(c, s, t)
  } else if (tab === 3) {
    treasureRoom(c, s, t)
  } else {
    if (s.rooms[4]) stamp(c, 'districts', 7, 384, 256, 768, 256)
    else {
      stamp(c, 'den', 0, 384, 256, 768, 256)
      fire(c, 416, 164, t)
    }
    for (let j = 0; j < s.studies.filter(Boolean).length; j++)
      stamp(c, 'props', 14, 94 + (j % 7) * 97, 224 - (j % 2) * 20 - Math.floor(j / 7) * 58, 78)
    if (s.pop > 1) stamp(c, 'march', 8, s.rooms[4] ? 372 : 268, 222, 201)
    else stamp(c, 'props', 14, 433, 214, 134)
    if (s.rooms[4]) fire(c, 269, 125, t)
  }
}
export function scene(s: g.Tribe, tab: number, job: number, attack: boolean) {
  const battle = job > -10 && tab === 0 && s.patrol && !s.rest
  const body = battle && g.active(s) ? 4 + g.active(s) : 0
  return `<div class="window articulated" data-body="${body}" ${job >= 0 && job < 7 && g.output(s, job) ? 'data-working' : ''}><div class="world" style="--place:${tab}">${Array.from({ length: 5 }, (_, i) => `<canvas width="768" height="256" data-crew="${i === tab ? job : -1}"></canvas>`).join('')}</div>${battle && attack && s.damage ? `<b class="hit">${s.damage}</b>${s.taken ? `<b class="hurt">−${s.taken}</b>` : ''}` : ''}</div>`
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
      for (const key of sheets(s, i, i === tab ? job : -1)) needs.add(key)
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
            district(c, s, i, t, phase, i === tab ? job : -1)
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
let galleryTimer = 0,
  galleryVersion = 0
export function galleries(s: g.Tribe) {
  const version = ++galleryVersion
  observer.disconnect()
  visible.clear()
  clearTimeout(galleryTimer)
  const list = document.querySelectorAll<HTMLCanvasElement>('canvas[data-gallery]')
  if (!list.length) return
  const needed = new Set<Sheet>(['works', 'props', 'folk', 'action', 'march'])
  for (const canvas of list) {
    const loc = Number(canvas.dataset.gallery)
    if (loc < 0 && loc !== -3) for (const key of sheets(s, -loc - 1, -1)) needed.add(key)
    if (loc === -3) needed.add('halls')
    if (loc === -1) needed.add('lands')
    if (loc === 11) {
      needed.add('quay')
      needed.add('standards')
      needed.add('colours')
      needed.add('leisure')
      continue
    }
    if (loc >= 0) needed.add(roomSheet(loc, Number(canvas.dataset.level ?? s.upgrades[loc])))
  }
  void Promise.all(Array.from(needed, prepare))
    .then(() => {
      if (version !== galleryVersion) return
      function paint(canvas: HTMLCanvasElement) {
        const c = canvas.getContext('2d')!
        c.clearRect(0, 0, 768, 256)
        const location = Number(canvas.dataset.gallery),
          t = reduced.matches ? 0 : performance.now() / 1000
        if (location === 11)
          waterfront(c, s, canvas.dataset.level ? 0 : t, Number(canvas.dataset.level ?? s.river.level))
        else if (location === -3) hill(c, s, t)
        else if (location === -1 && (!s.patrol || s.rest))
          stamp(c, 'lands', g.routes[s.zone].region, 384, 256, 768, 256)
        else if (location < 0) district(c, s, -location - 1, t, 2, -1)
        else if (canvas.dataset.level !== undefined) {
          const upgrades = s.upgrades.slice()
          upgrades[location] = Number(canvas.dataset.level)
          c.save()
          c.scale(canvas.width / 768, canvas.height / 256)
          room(c, { ...s, upgrades }, location, 0, true)
          c.restore()
        } else room(c, s, location, t, true)
      }
      for (const canvas of list)
        if (canvas.isConnected) {
          paint(canvas)
          if (canvas.dataset.level === undefined) observer.observe(canvas)
        }
      function redraw() {
        if (!document.hidden) visible.forEach(paint)
        galleryTimer = window.setTimeout(redraw, 165)
      }
      if (!reduced.matches && list[0].isConnected && list[0].dataset.level === undefined) redraw()
    })
    .catch(() => {
      if (list[0].isConnected)
        list[0].parentElement?.insertAdjacentHTML(
          'beforebegin',
          '<button data-id="retry">Retry illustrations</button>',
        )
    })
}
