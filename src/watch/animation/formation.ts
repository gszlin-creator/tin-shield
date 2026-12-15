import { sheet } from '../sheets'
import { command, focusItem } from './identity'
import { type Wear } from '../rig'
import { tool } from './actor'
import { scale, surface } from './pixels'
import { rad, type Pose, type Point } from './poses'

type C = CanvasRenderingContext2D
type Bone = [
  kind: 'head' | 'left' | 'right' | 'arm' | 'cape' | 'rider' | 'flag' | 'runner',
  x: number,
  y: number,
  path: string,
]
interface Rig {
  cell: number
  size: number
  foot: Point
  grip: Point
  brow: Point
  bones: Bone[]
}
// Pixel coordinates local to each painting. The mounts on Stack and each
// runner in the bands have separate hinges, independent of the leader.
const rigs: Record<number, Rig> = {
  1: {
    cell: 0,
    size: 0.146,
    foot: [258, 506],
    grip: [355, 260],
    brow: [273, 34],
    bones: [
      ['head', 280, 100, 'M100 0H390V114L310 108 228 83 120 81Z'],
      ['cape', 188, 143, 'M0 85L180 94 163 177 145 268H0Z'],
      ['arm', 217, 170, 'M169 143L239 174 209 199 299 215 292 267 165 252Z'],
      ['left', 232, 337, 'M200 319L269 335 226 512H126Z'],
      ['right', 308, 342, 'M280 337L349 320 391 512H259Z'],
    ],
  },
  8: {
    cell: 1,
    size: 0.15,
    foot: [265, 505],
    grip: [390, 286],
    brow: [286, 38],
    bones: [
      ['head', 260, 117, 'M97 0H406V130L296 137 150 76Z'],
      ['cape', 132, 125, 'M0 72L146 83 95 220 0 279Z'],
      ['arm', 169, 175, 'M70 177L196 199 274 241 259 312 71 283Z'],
      ['left', 181, 411, 'M95 388L238 420 209 512H98Z'],
      ['right', 325, 410, 'M275 412L366 380 435 512H259Z'],
    ],
  },
  9: {
    cell: 2,
    size: 0.165,
    foot: [252, 505],
    grip: [340, 275],
    brow: [265, 29],
    bones: [
      ['head', 275, 78, 'M130 0H379V101L295 90 206 57Z'],
      ['cape', 111, 72, 'M0 4L153 36 91 100 0 169Z'],
      ['arm', 125, 173, 'M17 163L129 172 259 218 269 338 24 310Z'],
      ['left', 168, 375, 'M85 350L205 373 199 512H47Z'],
      ['right', 351, 376, 'M291 364L379 342 454 512H269Z'],
    ],
  },
  2: {
    cell: 3,
    size: 0.15,
    foot: [245, 497],
    grip: [361, 292],
    brow: [349, 97],
    bones: [
      ['head', 359, 156, 'M199 51L370 47 476 120 426 184 334 161Z'],
      ['cape', 131, 173, 'M0 125L152 134 103 250 0 343Z'],
      ['arm', 177, 206, 'M121 171L217 212 316 258 272 334 93 317Z'],
      ['left', 173, 369, 'M65 349L223 378 190 512H0Z'],
      ['right', 310, 395, 'M265 379L354 369 418 512H241Z'],
    ],
  },
  10: {
    cell: 4,
    size: 0.155,
    foot: [255, 498],
    grip: [398, 308],
    brow: [377, 100],
    bones: [
      ['head', 377, 169, 'M238 55L399 55 509 128 455 188 347 157Z'],
      ['arm', 236, 209, 'M157 194L274 225 371 264 357 342 131 318Z'],
      ['left', 188, 394, 'M38 362L225 398 235 512H19Z'],
      ['right', 348, 395, 'M299 380L383 372 478 512H270Z'],
    ],
  },
  3: {
    cell: 9,
    size: 0.15,
    foot: [289, 485],
    grip: [391, 285],
    brow: [293, 75],
    bones: [
      ['head', 316, 152, 'M109 0H423V171L302 169 185 95Z'],
      ['cape', 157, 220, 'M0 216L200 186 199 409 153 480H0Z'],
      ['arm', 265, 237, 'M241 218L314 246 365 253 356 298 226 294Z'],
      ['left', 262, 380, 'M203 357L307 382 294 505H182Z'],
      ['right', 362, 387, 'M323 385L403 366 462 499H326Z'],
    ],
  },
  4: {
    cell: 10,
    size: 0.156,
    foot: [300, 482],
    grip: [406, 290],
    brow: [248, 80],
    bones: [
      ['head', 289, 151, 'M88 -8H397V174L292 181 114 112Z'],
      ['cape', 160, 233, 'M0 205L175 197 187 396 142 499H0Z'],
      ['arm', 241, 236, 'M221 220L303 232 351 261 337 311 187 286Z'],
      ['left', 249, 420, 'M194 409L299 423 301 508H192Z'],
      ['right', 387, 410, 'M345 413L427 401 461 512H340Z'],
    ],
  },
  5: {
    cell: 6,
    size: 0.171,
    foot: [273, 498],
    grip: [388, 380],
    brow: [283, 37],
    bones: [
      ['head', 274, 107, 'M96 0H423V124L340 141 291 126 219 137 103 147Z'],
      ['rider', 279, 247, 'M129 142L246 128 325 139 367 174 363 257 236 276 160 267Z'],
      ['arm', 217, 365, 'M151 349L290 352 284 399 180 418Z'],
      ['cape', 177, 332, 'M0 298L173 290 163 363 74 402Z'],
      ['left', 235, 437, 'M180 421L266 434 238 512H144Z'],
      ['right', 333, 435, 'M295 434L374 416 431 508H311Z'],
    ],
  },
  6: {
    cell: 7,
    size: 0.157,
    foot: [240, 487],
    grip: [442, 330],
    brow: [390, 184],
    bones: [
      ['runner', 142, 147, 'M21 43L195 30 210 92 202 171 72 146Z'],
      ['runner', 265, 174, 'M194 79L385 42 410 147 339 163 253 175 205 147Z'],
      ['head', 383, 245, 'M248 160L376 150 479 145 501 261 394 270 303 227Z'],
      ['runner', 121, 338, 'M46 280L188 220 259 263 203 350 217 393 23 409Z'],
      ['arm', 336, 294, 'M303 283L412 310 402 365 295 343Z'],
      ['left', 79, 408, 'M0 402L109 393 178 487 0 512Z'],
      ['right', 398, 401, 'M371 409L428 384 494 512H395Z'],
    ],
  },
  7: {
    cell: 8,
    size: 0.157,
    foot: [221, 490],
    grip: [450, 379],
    brow: [382, 283],
    bones: [
      ['flag', 77, 143, 'M0 0H283V88L74 108 66 159 18 71Z'],
      ['runner', 240, 149, 'M181 119L337 61 322 145 255 165Z'],
      ['runner', 388, 203, 'M286 164L421 91 474 187 402 201Z'],
      ['runner', 155, 270, 'M65 249L173 202 197 245 179 308 93 300Z'],
      ['head', 397, 327, 'M289 271L403 264 454 299 435 351 353 324Z'],
      ['runner', 100, 403, 'M-21 351L105 310 169 362 177 419 4 442Z'],
      ['arm', 330, 353, 'M321 344L403 363 395 409 305 394Z'],
      ['left', 110, 429, 'M63 424L157 417 194 512H57Z'],
      ['right', 406, 420, 'M398 427L432 398 491 433 461 512H418Z'],
    ],
  },
}
// Advanced jobs use the same anatomy, with separately cut trailing gear.
// Bottom row starts at 476 to preserve the wing tips and staff finials.
function pathRig(cell: number, grip: Point, gear: Bone): Rig {
  const bottom = cell >= 15,
    d = bottom ? 49 : 0
  return {
    cell,
    size: 0.142,
    foot: [282, bottom ? 526 : 468],
    grip,
    brow: [306, 51 + d],
    bones: [
      gear,
      [
        'head',
        298,
        118 + d,
        bottom ? 'M192 69H444V199L344 191 271 166 197 133Z' : 'M107 10H420V151L274 127 161 107Z',
      ],
      [
        'arm',
        242,
        225 + d,
        bottom ? 'M217 257L331 278 353 320 332 339 213 325Z' : 'M186 222L272 234 327 233 333 291 186 279Z',
      ],
      ['left', 247, 370 + d, bottom ? 'M219 408L312 435 301 541H189Z' : 'M214 342L295 358 281 478H168Z'],
      ['right', 354, 370 + d, bottom ? 'M336 428L412 398 459 540H330Z' : 'M309 352L389 336 450 476H304Z'],
    ],
  }
}
rigs[11] = pathRig(12, [323, 257], ['cape', 166, 159, 'M29 47L177 69 164 403 26 376Z'])
rigs[12] = pathRig(13, [316, 261], ['flag', 187, 132, 'M-26 26L148 52 183 139 99 271 -26 279Z'])
rigs[13] = pathRig(14, [308, 260], ['cape', 184, 292, 'M16 321L194 264 196 415 34 458Z'])
rigs[14] = pathRig(15, [325, 297], ['flag', 153, 117, 'M24 0H246L214 91 165 120 54 171Z'])
rigs[15] = pathRig(16, [300, 300], ['runner', 137, 119, 'M0 0H226L152 80 172 145 15 124Z'])
rigs[16] = pathRig(17, [320, 305], ['runner', 122, 123, 'M5 0H225L159 86 180 162 14 175Z'])

const sheets: HTMLImageElement[] = []
const sheetNames = ['kin-forms', 'kin-bands', 'kin-paths'] as const
async function loadSheet(index: number) {
  return sheets[index] ?? (sheets[index] = await sheet(sheetNames[index]))
}
export async function loadForm(id: number) {
  const image = await loadSheet(Math.floor(rigs[id].cell / 6))
  // Runners are a secondary effect. Don't block the crowd on their atlas.
  if (id === 6 || id === 7 || id === 4) void loadSheet(0).catch(() => {})
  return image
}
export function volunteer(c: C) {
  c.drawImage(sheets[1], 1070, 550, 400, 350, 0, 0, 60, 53)
}
const layers = new Map<number, HTMLCanvasElement[]>()
function parts(id: number) {
  const cached = layers.get(id)
  if (cached) return cached
  const { cell, bones } = rigs[id],
    tile = cell % 6
  const base = surface(536, 560),
    c = base.getContext('2d')!
  // Leave room for ears and the King's crown over the nominal cell edge.
  const x = (tile % 3) * 512,
    y = tile >= 3 ? (cell >= 15 ? 476 : 512) : 0
  const h = cell >= 15 ? 548 : cell >= 12 ? 476 : 512
  const l = id === 12 ? -24 : id === 7 ? -24 : id === 10 || id === 4 ? -1 : 0
  const r = id === 11 ? 479 : id === 6 ? 485 : id === 3 ? 485 : 512
  const top = id === 4 ? -7 : 0
  c.drawImage(sheets[Math.floor(cell / 6)], x + l, y + top, r - l, h - top, l + 24, top + 12, r - l, h - top)
  const pieces = bones.map(([, , , d]) => {
    const part = surface(536, 560),
      g = part.getContext('2d')!,
      mask = new Path2D(d)
    g.save()
    g.translate(24, 12)
    g.clip(mask)
    g.drawImage(base, -24, -12)
    g.restore()
    c.save()
    c.translate(24, 12)
    c.globalCompositeOperation = 'destination-out'
    c.fill(mask)
    c.globalCompositeOperation = 'source-over'
    c.clip(mask)
    c.lineWidth = 18
    c.strokeStyle = '#321c21'
    // Limit the seam backing to opaque pixels in the painting.
    c.stroke(mask)
    c.restore()
    return part
  })
  c.globalCompositeOperation = 'destination-in'
  const original = surface(536, 560)
  original
    .getContext('2d')!
    .drawImage(sheets[Math.floor(cell / 6)], x + l, y + top, r - l, h - top, l + 24, top + 12, r - l, h - top)
  c.drawImage(original, 0, 0)
  const result = [base, ...pieces]
  layers.set(id, result)
  return result
}
export function drawForm(
  c: C,

  id: number,
  p: Pose,
  f: number,
  mode: 'walk' | 'work' | 'idle' | 'fight',
  wear: Wear,
  extras: Wear,

  job: number,
  grade: number,
) {
  const {
      foot: [ox, oy],
      size,
      bones,
      brow,
      grip,
    } = rigs[id],
    art = parts(id)
  const phase = (f * Math.PI) / (mode === 'walk' ? 8 : mode === 'work' ? 16 : 20)
  const stride = mode === 'walk' ? Math.cos(phase) : p.lean * 0.028
  const dx = (p.hips[0] - 260) * scale * 0.75,
    dy = (p.hips[1] - 639) * scale * 0.63 + Math.sin(phase) * 0.68
  const shift = p.lean * 0.15 + Math.sin(phase) * 1.8
  c.save()
  c.translate(dx, dy)
  c.scale(size, size)
  c.translate(-ox, -oy)
  c.drawImage(art[0], -24, -12)
  bones.forEach(([kind, x, y], n) => {
    let angle = 0,
      u = 0,
      v = 0
    const beat = mode === 'fight' ? Math.max(0, 1 - Math.abs(f - (id === 3 || id === 4 ? 11 : 23)) / 8) : 0
    const side = kind === 'left' ? 1 : -1
    switch (kind) {
      case 'head':
        angle = p.look * 0.55 + shift
        u = shift * 0.4
        v = Math.sin(phase + 0.6) * 0.55
        break
      case 'rider':
        angle = shift + beat * 4
        u = shift * 0.21
        v = Math.sin(phase) * 0.52 + beat * 1.2
        break
      case 'runner':
        angle = (id === 7 ? 9 : 4) * Math.sin(phase * 2 + n)
        if (mode === 'fight') {
          const surge = Math.max(0, 1 - Math.abs(f - 14 - n * 2) / 7)
          u = surge * (id === 6 ? 4 : -2)
          v -= surge * (id === 7 ? 6 : 3)
        }
        v += 1.12 * Math.sin(phase * 2 + n)
        break
      case 'flag':
        angle = shift * 1.7 + p.flutter * 0.22 + (id === 14 ? Math.sin(phase * 3) * 8 : 0)
        break
      case 'left':
      case 'right':
        angle = side * stride * 20
        v = -dy * 0.43 - Math.max(0, side * stride) * 2.5
        break
      case 'arm':
        angle = mode === 'work' ? p.lean * 0.85 - 10 : stride * -18 + p.lean * 1.5 + shift
        angle -= beat * (id === 9 ? 20 : id === 2 ? 16 : id === 8 ? 6 : 12)
        break
      case 'cape':
        angle = p.flutter * 0.4 + shift
        break
    }
    c.save()
    // The lookout springs clear of the other riders, then settles back.
    if (id === 5 && kind === 'head' && mode === 'fight') {
      v -= Math.max(0, 1 - Math.abs(f - 14) / 6) * 6
      angle += Math.max(0, 1 - Math.abs(f - 19) / 6) * 13
    }
    c.translate(x + u / size, y + v / size)
    c.rotate(rad(angle))
    c.translate(-x, -y)
    c.drawImage(art[n + 1], -24, -12)
    if (kind === 'head' && wear[0]) {
      c.fillStyle = '#371b19'
      c.fillRect(brow[0] - 31, brow[1] - 7, 61, 19)
      c.fillStyle = wear[0] === 1 ? '#3aafa7' : '#ffce57'
      c.fillRect(brow[0] - 29, brow[1] - 4, 57, 10)
      c.fillStyle = '#fff3b4'
      c.fillRect(...brow, 9, 10)
    }
    c.restore()
  })
  c.restore()
  const ax = (grip[0] - ox) * size + dx - 9,
    ay = (grip[1] - oy) * size + dy - 5
  const reach = mode === 'fight' ? Math.max(0, 1 - Math.abs(f - (id === 3 || id === 4 ? 11 : 23)) / 8) : 0
  const point = mode === 'fight' && id === 4 ? command(f) : 0
  const hx =
    mode === 'work'
      ? (p.hand[0] - 260) * scale
      : ax + 9 + point * 10 + ([11, 12, 13].includes(id) ? 8 : 0) + reach * (id === 9 ? 10 : 4)
  const hy =
    mode === 'work'
      ? (p.hand[1] - 830) * scale
      : ay + 5 - point * 7 - reach * (id === 3 ? 15 : id === 4 ? 0 : 5)
  if (mode !== 'work') p.shield = [260 + hx / scale, 830 + hy / scale]
  const trim = ['#be773f', '#5fdac7', '#ffd769']
  if (mode === 'work' || [1, 3, 4, 11, 12, 13].includes(id)) {
    for (const [n, color] of ['#251522', '#71391d', wear[1] ? trim[wear[1]] : '#a56235'].entries()) {
      c.beginPath()
      c.moveTo(ax, ay)
      c.lineTo((ax + hx) * 0.5 - 4, (ay + hy) * 0.5 + 5)
      c.lineTo(hx, hy)
      c.strokeStyle = color
      c.lineWidth = [6.5, 4.6, 1.8][n]
      c.lineJoin = 'round'
      c.stroke()
    }
  }
  for (const [index, k] of [wear[1], ...extras].entries())
    if (k) {
      c.fillStyle = trim[k]
      c.fillRect(ax - 3 + index * 2, ay + index, 2, 2)
    }
  if (mode === 'work') {
    c.scale(scale, scale)
    tool(c, [hx / scale, hy / scale], p.angle, job, grade)
  } else {
    c.translate(hx, hy)
    focusItem(c, id, 0, wear[2], mode === 'fight' ? f : 0, p.angle)
  }
}
export function runner(c: C) {
  if (!sheets[0]) return volunteer(c)
  c.drawImage(sheets[0], 1074, 562, 411, 419, 0, 0, 60, 60)
}
export function hawk(c: C) {
  c.drawImage(sheets[2], 40, 480, 197, 196, 0, 0, 60, 60)
}

export function portraits() {
  for (const el of document.querySelectorAll<HTMLCanvasElement>('canvas[data-face]')) {
    const id = Number(el.dataset.face),
      c = el.getContext('2d')!
    void (id ? loadForm(id) : sheet('watch'))
      .then((image) => {
        if (!el.isConnected) return
        c.clearRect(0, 0, 96, 96)
        if (!id) c.drawImage(image, 0, 208, 492, 640, 14, 0, 70, 96)
        else {
          const { cell } = rigs[id],
            n = cell % 6,
            l = id === 7 ? -24 : 0
          c.drawImage(
            sheets[Math.floor(cell / 6)],
            (n % 3) * 512 + l,
            n >= 3 ? (cell >= 15 ? 476 : 512) : 0,
            id === 6 || id === 11 || id === 3 ? 485 : 512 - l,
            cell >= 15 ? 548 : cell >= 12 ? 476 : 512,
            0,
            0,
            96,
            96,
          )
        }
      })
      .catch(() => {
        el.hidden = true
      })
  }
}
