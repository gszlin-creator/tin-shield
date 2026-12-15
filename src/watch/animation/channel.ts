import { drawHero } from './actor'
import { ramps, skillEffect } from './effects'
import { frames } from '../rig'
import { scale, surface, sample } from './pixels'
import type { Pose } from './poses'

// Sample the equipped shield independently so it can leave the hand and return.
function shieldSprite(image: HTMLImageElement, index: number) {
  const sheet = surface(108, 108),
    c = sheet.getContext('2d')!
  const frame = frames[index]
  c.translate(54, 54)
  c.scale(scale * 3, scale * 3)
  c.translate(-430, -390)
  c.beginPath()
  for (const [x, y] of frame.shield) c.lineTo(x, y)
  c.clip()
  c.drawImage(image, frame.x, -158)
  return sample(sheet, 36, 36)
}

export function inFlight(f: number) {
  return f >= 10 && f < 33
}

export function channel(
  panel: HTMLElement,
  actor: HTMLElement,
  enemy: HTMLElement,
  image: HTMLImageElement,
  shield: number,
  role: number,
  cast: number,
) {
  const layer = surface(1, 1),
    ctx = layer.getContext('2d')!
  layer.className = 'channel'
  panel.append(layer)
  const disc = role === 1 ? shieldSprite(image, shield) : null
  const count = Number(panel.dataset.throws) || 0
  const minion = count ? surface(54, 72) : null
  if (minion) {
    const g = minion.getContext('2d')!
    g.scale(0.097, 0.097)
    g.translate(0, -125)
    drawHero(g, image, 'walk', 4)
  }
  const color = ramps[role][2]
  function dot(x: number, y: number, r: number, fill: string) {
    ctx.fillStyle = fill
    ctx.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2 + 1, r * 2 + 1)
  }
  function star(x: number, y: number, size: number) {
    for (let n = -size; n <= size; n++) {
      dot(x + n, y, 0, color)
      dot(x, y + n, 0, color)
    }
    dot(x, y, 1, '#fff6bd')
  }
  function draw(p: Pose, f: number) {
    const unit = actor.offsetHeight / 64
    if (!unit) return
    const width = Math.round(panel.clientWidth / unit),
      height = Math.round(panel.clientHeight / unit)
    if (layer.width !== width || layer.height !== height) {
      layer.width = width
      layer.height = height
    }
    ctx.clearRect(0, 0, width, height)
    ctx.imageSmoothingEnabled = false
    const x = actor.offsetLeft / unit + (p.shield[0] - 260) * scale
    const y = (actor.offsetTop + actor.offsetHeight) / unit + (p.shield[1] - 830) * scale
    const target = (enemy.offsetLeft - enemy.offsetWidth * 0.31) / unit
    const high = (enemy.offsetTop + enemy.offsetHeight * 0.53) / unit

    // Anchor the graphic on the contact frame. Recovery follows the goblin.
    const impact = [24, 21, 25][role]
    const age = f - impact
    if (minion) {
      for (let j = 0; j < count; j++) {
        const t = (age + 15 - j * 4) / 15
        if (t < 0 || t > 1) continue
        const start = actor.offsetLeft / unit + 9
        const rise = actor.offsetTop / unit + 24
        ctx.save()
        ctx.translate(
          Math.round(start + (target - start) * t),
          Math.round(rise + (high - rise) * t - 4 * t * (1 - t) * (23 + j * 11)),
        )
        ctx.rotate(Math.PI * 2 * t)
        ctx.drawImage(minion, -9, -12, 18, 24)
        ctx.restore()
      }
      if (count === 2 && age >= 4 && age < 9) star(target, high, 10 - age)
    }
    const recovery = cast === 4
    const tx = recovery ? actor.offsetLeft / unit : cast === 2 ? x : target
    const ty = recovery ? actor.offsetTop / unit + 36 : cast === 2 ? y : high
    if (cast >= 0 && !disc && f >= impact - 8 && f < impact) {
      const power = (f - impact + 8) / 8
      for (let n = 0; n < 5; n++) {
        const a = n * Math.PI * 0.4 + power
        const r = 17 - 9 * power
        dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 0, color)
      }
    }
    if (role === 0) {
      // The Warden steps through a shield punch. Its ripple bridges the lane.
      if (age >= -5 && age < 0) {
        const t = (age + 5) / 5
        const cx = x + 8 + (target - x - 8) * t
        const cy = y + (high - y) * t
        for (let n = -8; n <= 8; n++) {
          const edge = cx - n * n / 12
          dot(edge, cy + n, 0, '#fff1ae')
          dot(edge - 2, cy + n, 0, color)
        }
      }
      if (cast < 0 && age >= 0 && age < 7) {
        if (age < 3) star(target, high, 5 - age)
        for (let i = 0; i < 8; i++) {
          const d = (i + 1) * 0.37
          dot(
            target + Math.cos(d) * age * 3,
            high - Math.sin(d) * age * 4 + age * age * 0.4,
            0,
            i % 2 ? color : '#ffedaa',
          )
        }
      }
      skillEffect(ctx, role, cast, age, tx, ty)
      return
    }
    if (disc) {
      if (!inFlight(f)) {
        skillEffect(ctx, role, cast, age, tx, ty)
        return
      }
      const trajectory = (frame: number) => {
        const t = Math.max(0, Math.min(1, (frame - 10) / 22))
        const reach = Math.sin(Math.PI * t) * (cast === 3 ? 1 - 0.36 * Math.abs(Math.sin(2 * Math.PI * t)) : 1)
        const arc = [-9, -13, -5, 7, -6, 5, -17][cast + 1]
        return [x + (target - x) * reach, y + (high - y) * reach + Math.sin(t * Math.PI * 2) * arc]
      }
      for (let n = 5; n > 0; n--) {
        const [a, b] = trajectory(f - n * 0.6)
        dot(a, b, n < 3 ? 1 : 0, n < 3 ? color : '#4e9888')
      }
      const [a, b] = trajectory(f)
      ctx.save()
      ctx.translate(Math.round(a), Math.round(b))
      ctx.rotate(((f - 10) * Math.PI) / 3.67)
      ctx.drawImage(disc, -18, -18)
      ctx.restore()
      if (cast < 0 && Math.abs(f - 21) <= 2) star(a + 6, b, 6 - Math.abs(f - 21) * 2)
    } else {
      if (f < 5) return
      const power = Math.max(0, Math.min(1, (f - 5) / 9, (34 - f) / 8))
      if (power > 0)
        for (let n = 0; n < 24; n++) {
          const angle = f * 0.13 + (n * Math.PI) / 12
          dot(
            x + Math.cos(angle) * 16 * power,
            y + Math.sin(angle) * 16 * power,
            n % 6 ? 0 : 1,
            n % 6 ? color : '#fff4b4',
          )
        }
      if (power > 0) star(x, y, Math.round(6 * power))
      if (f >= 16 && f <= (cast < 0 ? 29 : 25)) {
        const t = Math.min(1, (f - 16) / 9)
        for (let n = 0; n < 7; n++) {
          const u = Math.max(0, t - n * 0.047)
          const a = x + (tx - x) * u,
            b = y + (ty - y) * u - Math.sin(Math.PI * u) * (cast === 0 ? 18 : 7)
          if (n === 0) star(a, b, 4 + Math.max(0, f - 24))
          else dot(a, b, n < 4 ? 1 : 0, color)
        }
      }
    }
    skillEffect(ctx, role, cast, age, tx, ty)
  }
  return { draw, remove: () => layer.remove() }
}
