import { drawHero } from './animation/actor'
import { bench, surface, sample, flash, ore, scale, floor, sparks } from './animation/pixels'
import { pose, axis, add, type Point, type Pose as Body } from './animation/poses'
import { palettes, type Wear } from './rig'
import { period } from './idle'

// Percent of cycle, torso lean, tool angle at the grip, hand X/Y offsets.
type Pose = [number, number, number, number, number]
const rest: Pose = [0, 0, 0, 0, 0]
const finish: Pose = [100, 0, 0, 0, 0]
const trades: Pose[][] = [
  // Pick: wind up, drive into rock, pause, pull free.
  [
    [29, -7, -35, 0, -4],
    [41, -8, -36, 0, -4],
    [53, 10, 73, 1, 3],
    [62, 8, 68, 1, 3],
    [78, -3, 42, -1, 0],
  ],
  // Axe: draw across the chest and chop twice at waist height.
  [
    [16, -5, -12, -3, -1],
    [28, 8, 47, 3, 0],
    [37, 6, 40, 2, 1],
    [60, -6, -18, -4, -2],
    [73, 9, 52, 3, 1],
    [80, 6, 48, 2, 1],
  ],
  // Rod: flick out, wait for a bite, reel back.
  [
    [12, -4, -18, -1, -2],
    [25, 6, 26, 2, 1],
    [58, 3, 19, 2, 1],
    [65, 6, 30, 2, 3],
    [73, -7, -16, -2, -3],
    [86, -4, -9, -1, -1],
  ],
  // Hammer: two short taps and a heavy finishing blow.
  [
    [10, -2, -10, 1, -2],
    [19, 4, 57, 1, 2],
    [30, -2, -6, 1, -2],
    [39, 4, 56, 1, 2],
    [57, -6, -24, 1, -4],
    [71, 7, 65, 1, 3],
    [78, 4, 56, 1, 2],
  ],
  // Pan: slide, flip and catch.
  [
    [16, 3, 43, 1, 1],
    [36, 6, 55, 3, 2],
    [46, -4, 9, 0, -3],
    [64, 1, 30, 0, -1],
    [74, 5, 50, 2, 2],
    [86, 2, 36, 1, 1],
  ],
  // Flask: swirl twice, raise to inspect, pour.
  [
    [12, 3, 10, 2, 1],
    [22, 2, 1, -1, 2],
    [31, 3, 14, 2, 1],
    [42, 1, 0, -1, 0],
    [56, -4, -8, 0, -3],
    [73, 5, 83, 3, -1],
    [82, 5, 87, 3, 0],
  ],
  // Chisel: set point and cut three strokes.
  [
    [16, 5, 97, 1, 0],
    [29, 6, 112, 0, 3],
    [36, 5, 92, 1, 1],
    [50, 7, 117, 2, 3],
    [58, 5, 96, 2, 0],
    [70, 6, 114, 0, 3],
    [82, 2, 87, 0, 0],
  ],
]
const impacts = [[56.25], [28, 73], [65], [19, 39, 71], [46], [42, 77], [29, 50, 70]]

// Each class has a distinct basic strike followed by its six skill poses.
// Shield translations use percentages of the shared rig, independent of scale.
const attacks: Pose[][][] = [
  [
    [
      [21, -4, -6, -3, 1],
      [36, 6, 8, 5, -1],
    ],
    [
      [18, -5, -8, -4, 2],
      [32, 6, 9, 6, 0],
      [49, 1, -4, 0, 0],
      [62, 4, 6, 4, 0],
    ],
    [
      [24, -7, -17, -1, -9],
      [44, 8, 19, 4, 6],
      [52, 5, 12, 3, 4],
    ],
    [
      [18, -4, -13, -1, -6],
      [34, 3, -7, 4, -7],
      [72, 3, -7, 4, -7],
    ],
    [
      [20, 5, 12, 0, 5],
      [39, 8, 14, 6, 4],
      [57, 8, 14, 6, 4],
    ],
    [
      [20, -6, -10, -3, -5],
      [44, -4, -12, -2, -4],
      [55, 9, 7, 6, -2],
    ],
    [
      [13, -3, 4, -2, 2],
      [28, 6, 14, 4, 3],
      [41, -5, -11, -3, -3],
      [58, 7, -8, 6, -6],
    ],
  ],
  [
    [
      [12, -4, -4, -3, 2],
      [30, 5, 12, 4, -2],
      [47, -2, 0, 0, 0],
    ],
    [
      [11, 3, 6, 2, 2],
      [23, 7, 16, 5, -1],
      [40, -4, -6, -3, -3],
    ],
    [
      [20, -6, -12, -4, 1],
      [41, 9, 16, 5, 4],
      [66, 4, 9, 2, 3],
    ],
    [
      [22, 4, 18, 1, 6],
      [39, 8, 25, 3, 9],
      [61, -3, -6, 0, -1],
    ],
    [
      [15, -5, -6, -3, -2],
      [25, 4, 3, 5, -3],
      [39, -4, -4, -3, 1],
      [51, 4, 2, 5, 1],
    ],
    [
      [20, 5, 9, 1, 4],
      [42, -6, -17, -2, -7],
      [68, -2, -5, 2, -3],
    ],
    [
      [18, 6, 15, 1, 5],
      [36, -6, -20, 2, -10],
      [59, 8, 16, 5, 6],
    ],
  ],
  [
    [
      [24, -4, -8, -1, -4],
      [45, 3, -3, 4, -2],
    ],
    [
      [24, -7, -20, 0, -10],
      [42, -3, -9, 3, -7],
      [60, 5, 10, 4, 2],
    ],
    [
      [21, -4, -9, -3, 2],
      [42, 4, 5, 5, -3],
      [58, -2, -9, 1, -3],
    ],
    [
      [22, -3, -18, 0, -8],
      [52, 1, -14, 3, -6],
      [76, 0, -10, 2, -5],
    ],
    [
      [23, -8, -14, -4, -6],
      [37, 7, 7, 6, -1],
      [53, 5, 6, 4, 0],
    ],
    [
      [24, 4, 8, -2, 4],
      [55, -5, -12, -1, -7],
      [74, -3, -7, 0, -4],
    ],
    [
      [27, 6, 15, -4, 5],
      [45, -7, -19, 2, -11],
      [57, 2, 6, 6, -3],
      [71, -3, -4, 2, -1],
    ],
  ],
]
function interpolate(sequence: Pose[], percent: number) {
  const keys = [rest, ...sequence, finish]
  const i = keys.findIndex((k) => k[0] > percent)
  const a = keys[i - 1],
    b = keys[i]
  return a.map((v, k) => v + ((b[k] - v) * (percent - a[0])) / (b[0] - a[0]))
}

function workPose(job: number, f: number): Body {
  if (job === 0) return pose('mine', f)
  const [, lean, tilt, x, y] = interpolate(trades[job], (f * 100) / 32)
  const angle = [0, 31, 46, 34, 46, 11, 37][job] + tilt
  return {
    hips: [260 + lean * 4, 640 + lean * 3],
    lean,
    look: lean * 0.45,
    hand: [344 + x * 25 + lean * 5, [540, 503, 540, 482, 540, 540, 448][job] + y * 30 + lean * 3],
    angle,
    near: [164, 780 - Math.max(0, lean) * 2],
    far: [374, 774],
    shield: [0, 0],
    flutter: -lean,
  }
}
function attackPose(role: number, cast: number, f: number): Body {
  if (!role && cast < 0) return pose('shield', f)
  const [, lean, angle, x, y] = interpolate(attacks[role][cast + 1], f * 2.5)
  const reach = x * [14, 21, 9][role],
    rise = role === 2 ? Math.min(0, y * 8) : 0
  return {
    hips: [260 + reach, 640 + lean * 3 + rise],
    lean,
    angle,
    look: -lean * 0.6,
    near: [165 + reach * 0.55, 780 + rise - Math.max(0, lean) * 3],
    far: [343 + reach * 1.25, 774 + rise - Math.abs(lean) * 3],
    hand: [283 + reach + (role === 2 ? x * 16 : -x * 9), 540 + y * 14 + rise],
    shield: [404 + reach + x * 13, 552 + y * 12 + rise],
    flutter: -lean * 1.4,
  }
}
function tint(ctx: CanvasRenderingContext2D, form: number) {
  const img = ctx.getImageData(0, 0, 128, 59),
    d = img.data
  for (let k = 0; k < d.length; k += 4) {
    if (!d[k + 3]) continue
    const weight = Math.min(
      1,
      Math.max(0, (d[k + 1] - d[k] + 55) / 20),
      Math.max(0, (d[k + 1] - d[k + 2] - 6) / 35),
    )
    const light = d[k + 1] / 174
    for (const [n, c] of palettes[form].entries()) d[k + n] = d[k + n] * (1 - weight) + weight * light * c
  }
  ctx.putImageData(img, 0, 0)
}

export function animatePanel(
  panel: HTMLElement,
  image: HTMLImageElement,
  wear: Wear,
  form: number,
  grade: number,
  role: number,
  cast: number,
  elapsed: number,
) {
  const job = Number(panel.dataset.job),
    work = job >= 0
  const walking = !work && panel.classList.contains('enter')
  const guard = panel.classList.contains('guard')
  const combat = panel.classList.contains('battle') && (panel.classList.contains('strike') || guard)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!work && ((!walking && !combat) || reduced)) return
  const loop = work && !!panel.querySelector('.vfx') && !reduced
  const actor = panel.querySelector<HTMLElement>('.actor')!
  const enemy = panel.querySelector<HTMLElement>('.enemy')
  const canvas = surface(160, 112),
    ctx = canvas.getContext('2d')!
  const buffer = surface(384, 300),
    c = buffer.getContext('2d')!
  const mode = work ? 'mine' : walking ? 'walk' : 'shield'
  const count = work ? 32 : walking ? 16 : guard ? 20 : 40
  const duration = work ? period : walking ? 1000 : guard ? 750 : !role && cast < 0 ? 1600 : 1050
  const start = performance.now() - (loop ? elapsed : 0)
  const cache = new Map<number, HTMLCanvasElement>()
  const contact = (p: Body): Point => {
    const tip = add(p.hand, add(axis(p.angle, 234), axis(p.angle + 90, 178)))
    return [Math.round(42 + (tip[0] - 260) * scale), Math.round(floor + (tip[1] - 830) * scale)]
  }
  const rock = contact(pose('mine', 18))
  panel.classList.add('articulated')
  canvas.dataset.motion = mode
  actor.append(canvas)
  let last = -1
  function tick(now: number) {
    if (!panel.isConnected) return
    const step = Math.max(0, Math.floor(((now - start) * count) / duration))
    if (!loop && !work && step >= count) {
      canvas.remove()
      panel.classList.remove('articulated')
      actor.style.removeProperty('translate')
      enemy?.style.removeProperty('translate')
      return
    }
    const f = step % count
    if (last !== f) {
      last = f
      const p = work
        ? workPose(job, f)
        : walking
          ? pose('walk', f)
          : guard
            ? pose('shield', f <= 11 ? f : Math.round(((20 - f) * 11) / 9))
            : attackPose(role, cast, f)
      let frame = cache.get(f)
      if (!frame) {
        c.clearRect(0, 0, 384, 300)
        c.save()
        c.translate(126, 276)
        c.scale(3 * scale, 3 * scale)
        c.translate(-260, -830)
        drawHero(c, image, mode, f, p, job, grade, wear, role)
        c.restore()
        frame = sample(buffer, 128, 100)
        if (form) tint(frame.getContext('2d')!, form)
        cache.set(f, frame)
      }
      ctx.clearRect(0, 0, 160, 112)
      if (job === 0) ore(ctx, ...rock)
      if ([1, 3, 6].includes(job)) bench(ctx, job)
      ctx.drawImage(frame, 0, 5)
      if (loop && job === 4 && f >= 14 && f <= 23) {
        const t = (f - 14) / 9
        ctx.fillStyle = '#ffcc54'
        ctx.fillRect(Math.round(77 + t * 9), Math.round(54 + 14 * t - 90 * t * (1 - t)), 4, 3)
      }
      if (loop) {
        for (const t of impacts[job]) {
          const age = f - Math.round(t * 0.32)
          if (age < 0 || age >= 9) continue
          const origin = workPose(job, f - age)
          const end = add(origin.hand, axis(origin.angle, [0, 300, 400, 260, 260, 240, 280][job]))
          const [x, y] =
            job === 0
              ? rock
              : job === 1
                ? [87, 84]
                : job === 3
                  ? [87, 82]
                  : job === 6
                    ? [74, 87]
                    : [Math.round(42 + (end[0] - 260) * scale), Math.round(floor + (end[1] - 830) * scale)]
          flash(
            ctx,
            x,
            job === 2 ? 94 : y,
            age,
            job === 1
              ? ['#e9b467', '#94613b']
              : job === 6
                ? ['#e3acff', '#c073ee']
                : job === 2
                  ? ['#afffff', '#60bdec']
                  : job === 5
                    ? ['#9affdb', '#42cc93']
                    : sparks,
          )
        }
      }
      if (walking) actor.style.translate = (((f - 15) * 24 * scale) / 64) * 125 + '% 0'
      if (combat && enemy) {
        const unit = actor.offsetHeight / 64
        const gap = enemy.offsetLeft - actor.offsetLeft - enemy.offsetWidth * 0.4
        const edge = (p.shield[0] + 80 - 260) * scale
        const approach = Math.max(0, gap - edge * unit)
        const bash = !role && cast < 0
        const brace = guard ? Math.sin((Math.PI * f) / 20) : bash ? Math.max(0, 1 - Math.abs(f - 11) / 7) : 0
        const drive = guard
          ? 0
          : bash
            ? Math.max(0, Math.min(1, (f - 19) / 5, (37 - f) / 11))
            : Math.min(1, f / 10, (39 - f) / 14)
        actor.style.translate = approach * drive + 'px 0'
        enemy.style.translate = -approach * brace + 'px 0'
        if (bash || guard) flash(ctx, 67, 70, f - 11, ['#cceeff', '#fffef0', '#68adfc'])
        if (bash && !guard) flash(ctx, 94, 72, f - 24, sparks)
      }
      canvas.dataset.frame = String(f)
    }
    if (loop || !work) requestAnimationFrame(tick)
  }
  tick(performance.now())
}
