import { drawForm } from './animation/formation'
import { actionPose, focusItem } from './animation/identity'
import { channel } from './animation/channel'
import { drawHero } from './animation/actor'
import { targets, bench, surface, sample, flash, ore, scale, floor, sparks } from './animation/pixels'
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

// One performance per class. Skill identity lives in the impact art.
const bowPose: Pose[] = [
  [12, -4, -4, -3, 2],
  [30, 5, 12, 4, -2],
  [47, -2, 0, 0, 0],
]
const raisePose: Pose[] = [
  [24, -4, -8, -1, -4],
  [45, 3, -3, 4, -2],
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
  const hand: Point = [
    344 + x * 25 + lean * 5 + (job === 5 ? 92 : job === 3 ? 46 : 0),
    [540, 503 + Math.max(0, lean) * 6, 540, 464, 540, 540, 448][job] + y * 30 + lean * 3,
  ]
  // Solve the grip backwards from the cutting edge as it reaches the work surface.
  if (targets[job]) {
    const [tx, ty] = targets[job]
    const offset =
      job === 6
        ? axis(angle, 300)
        : add(axis(angle, job === 1 ? 275 : 244), axis(angle + 90, job === 1 ? 135 : 92))
    const distance = Math.min(...impacts[job].map((t) => Math.abs(f - Math.round(t * 0.32))))
    const weight = Math.max(0, 1 - distance / 2)
    hand[0] += weight * (260 + (tx - 42) / scale - offset[0] - hand[0])
    hand[1] += weight * (830 + (ty - floor) / scale - offset[1] - hand[1])
  }
  return {
    hips: [260 + lean * 4, 640 + lean * 3],
    lean,
    look: lean * 0.45,
    hand,
    angle,
    near: [164, 780 - Math.max(0, lean) * 2],
    far: [374, 774],
    shield: [0, 0],
    flutter: -lean,
  }
}
function attackPose(role: number, f: number): Body {
  if (f === 0 || f === 39) return pose('shield', 0)
  if (!role) return pose('shield', f)
  const [, lean, angle, x, y] = interpolate(role === 1 ? bowPose : raisePose, f * 2.5)
  if (role === 1) {
    const wind = Math.max(0, 1 - Math.abs(f - 6) / 6)
    const follow = Math.max(0, Math.min(1, (f - 6) / 4, (39 - f) / 7))
    const shift = follow * 54 - wind * 49 + x * 5
    return {
      hips: [260 + shift, 640 + wind * 34 + follow * 18 + lean],
      lean: lean + 6 * follow - 7 * wind,
      look: -3 * follow,
      near: [165, 780 - 19 * follow],
      far: [343 + 90 * follow, 774 - 38 * Math.sin(follow * Math.PI)],
      hand: [282 - wind * 40 - follow * 90, 540 + 50 * follow + y * 7],
      shield: [404 + shift + 123 * follow - 111 * wind, 552 - 78 * follow - 53 * wind + y * 4],
      angle: angle - 30 * wind,
      flutter: lean - 14 * follow,
    }
  }

  const lift = Math.max(0, Math.min(1, (f - 2) / 12, (39 - f) / 12))
  return {
    hips: [260 + lean * 2, 640 + 16 * Math.sin(f * 0.32) * lift],
    lean: lean * 0.35 - lift * 5,
    look: -8 * lift,
    near: [165, 780],
    far: [343, 774],
    hand: [282 + lift * 85 + x * 8, 540 - lift * 90 + y * 6],
    shield: [404 + lift * 67 + x * 5, 552 - lift * 267 + y * 4],
    angle: angle - 34 * lift,
    flutter: lean + lift * 11,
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
  extras: Wear = [0, 0, 0],
) {
  const body = Number(panel.dataset.body) || 0
  const job = Number(panel.dataset.job),
    work = job >= 0
  const walking = !work && panel.classList.contains('enter')
  const guard = panel.classList.contains('guard')
  const combat = panel.classList.contains('battle') && (panel.classList.contains('strike') || guard)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let resting = !work && ((!walking && !combat) || reduced)
  const loop = work && panel.hasAttribute('data-working') && !reduced
  const actor = panel.querySelector<HTMLElement>('.actor')!
  const enemy = panel.querySelector<HTMLElement>('.enemy')
  const canvas = surface(160, 112),
    ctx = canvas.getContext('2d')!
  const buffer = surface(384, 300),
    c = buffer.getContext('2d')!
  const mode = work ? 'mine' : walking ? 'walk' : 'shield'
  const effects =
    !resting && combat && !guard && enemy ? channel(panel, actor, enemy, role, cast, body) : null
  const count = work ? 32 : walking ? 16 : guard ? 20 : 40
  const duration = work ? period : walking ? 1000 : guard ? 750 : !role ? 1600 : 1050
  let start = performance.now() - (loop ? elapsed : 0)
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
    if (!resting && !work && step >= count) {
      // Stay on this canvas so the flat fallback never appears between beats.
      effects?.remove()
      actor.style.removeProperty('translate')
      enemy?.style.removeProperty('translate')
      panel.classList.remove('strike', 'guard', 'enter')
      resting = true
      start = now
      last = -1
      cache.clear()
    }
    if (resting && last === -1) canvas.dataset.motion = 'idle'
    const f = resting ? (Math.floor((now - start) / 250) % 8) * 5 : step % count
    if (last !== f) {
      last = f
      const p = resting
        ? pose('shield', 0)
        : work
          ? workPose(job, f)
          : walking
            ? pose('walk', f)
            : guard
              ? pose('shield', f <= 11 ? f : Math.round(((20 - f) * 11) / 9))
              : attackPose(role, f)
      if (!resting && !work && !walking && !guard) actionPose(p, body, role, f)
      let frame = cache.get(f)
      if (!frame) {
        c.clearRect(0, 0, 384, 300)
        c.save()
        c.translate(126, 276)
        if (resting) p.look = 2 * Math.sin((f * Math.PI) / 20)
        c.scale(3, 3)
        paintCharacter(
          c,
          image,
          body,
          role,
          p,
          f,
          resting ? 'idle' : work ? 'work' : walking ? 'walk' : 'fight',
          wear,
          extras,
          job,
          grade,
        )
        c.restore()
        frame = sample(buffer, 128, 100)
        if (form) tint(frame.getContext('2d')!, form)
        cache.set(f, frame)
      }
      ctx.clearRect(0, 0, 160, 112)
      if (job === 0) ore(ctx, ...rock)
      if (targets[job]) bench(ctx, job)
      if (body === 5 && effects && enemy && actor.offsetHeight) {
        // The tower tips around the bottom scout's feet. Move the pivot to
        // span the actual lane, keeping the lookout on the target at impact.
        const unit = actor.offsetHeight / 64
        const fall = Math.min(1, Math.max(0, (f - 9) / 15), Math.max(0, (39 - f) / 12))
        const tip = fall * fall * (3 - 2 * fall)
        const span = (enemy.offsetLeft - actor.offsetLeft - enemy.offsetWidth * 0.24) / unit
        const lift =
          (actor.offsetTop + actor.offsetHeight - enemy.offsetTop - enemy.offsetHeight * 0.59) / unit
        const angle = Math.acos(Math.max(0.14, Math.min(0.84, (lift - 11) / 78)))
        const travel = (span - Math.sin(angle) * 78) * tip
        actor.style.translate = Math.round(travel) * unit + 'px 0'
        ctx.save()
        ctx.imageSmoothingEnabled = false
        ctx.translate(42, floor - Math.round(11 * tip))
        ctx.rotate(angle * tip - 0.095 * Math.sin((Math.PI * Math.min(f, 9)) / 9))
        ctx.drawImage(frame, -42, 5 - floor)
        ctx.restore()
      } else ctx.drawImage(frame, 0, 5)
      if (loop && job === 2) {
        const x = Math.round(42 + (p.hand[0] + axis(p.angle, 473)[0] + 40 - 260) * scale)
        const ripple = 3 + (f % 8)
        ctx.fillStyle = '#7ed7ff'
        ctx.fillRect(x - ripple, 95, 4, 1)
        ctx.fillRect(x + ripple - 3, 95, 4, 1)
      }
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
          const end = add(origin.hand, axis(origin.angle, job === 2 ? 473 : job === 4 ? 263 : 240))
          if (job === 2) end[0] += 40
          const [x, y] =
            job === 0
              ? rock
              : (targets[job] ?? [
                  Math.round(42 + (end[0] - 260) * scale),
                  Math.round(floor + (end[1] - 830) * scale),
                ])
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
      if (!resting && walking) actor.style.translate = (((f - 15) * 24 * scale) / 64) * 125 + '% 0'
      if (!resting && guard && enemy) {
        const unit = actor.offsetHeight / 64
        const gap = enemy.offsetLeft - actor.offsetLeft - enemy.offsetWidth * 0.4
        const edge = (p.shield[0] + 80 - 260) * scale
        const approach = Math.max(0, gap - edge * unit)
        const brace = Math.sin((Math.PI * f) / 20)
        enemy.style.translate = -Math.round((approach * brace) / unit) * unit + 'px 0'
        flash(ctx, Math.round(42 + edge), Math.round(floor + (p.shield[1] - 830) * scale), f - 11, [
          '#cceeff',
          '#fffef0',
          '#68adfc',
        ])
      }
      if (!resting) effects?.draw(p, f)
      canvas.dataset.frame = String(f)
    }
    if (!reduced && (loop || !work)) requestAnimationFrame(tick)
  }
  tick(performance.now())
}

function paintCharacter(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement,
  body: number,
  role: number,
  p: Body,
  f: number,
  mode: 'idle' | 'work' | 'walk' | 'fight',
  wear: Wear,
  extras: Wear,
  job: number,
  grade: number,
) {
  if (body) return drawForm(c, body, p, f, mode, wear, extras, job, grade)
  c.save()
  c.scale(scale, scale)
  c.translate(-260, -830)
  drawHero(
    c,
    image,
    mode === 'work' ? 'mine' : mode === 'walk' ? 'walk' : 'shield',
    f,
    p,
    job,
    grade,
    wear,
    role,
    role !== 0 && mode !== 'work',
    extras,
  )
  c.restore()
  if (role && mode !== 'work') {
    c.translate((p.shield[0] - 253) * scale, (p.shield[1] - 830) * scale)
    focusItem(c, 0, role, wear[2], mode === 'fight' ? f : 0, p.angle)
  }
}
export function paintRack(image: HTMLImageElement, body: number, role: number, form: number, extras: Wear) {
  for (const el of document.querySelectorAll<HTMLCanvasElement>('canvas[data-look]')) {
    const buffer = surface(384, 300),
      g = buffer.getContext('2d')!
    g.translate(126, 276)
    g.scale(3, 3)
    paintCharacter(
      g,
      image,
      body,
      role,
      pose('shield', 0),
      0,
      'idle',
      el.dataset.look!.split(',').map(Number) as Wear,
      extras,
      -1,
      0,
    )
    const frame = sample(buffer, 128, 100)
    if (form) tint(frame.getContext('2d')!, form)
    el.getContext('2d')!.drawImage(frame, 0, 0, 96, 96, 0, 0, 96, 96)
  }
}
