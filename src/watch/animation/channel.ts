import { volunteer, runner, hawk } from './formation'
import { ramps, skillEffect } from './effects'
import { scale, surface } from './pixels'
import type { Pose } from './poses'

export function channel(
  panel: HTMLElement,
  actor: HTMLElement,
  enemy: HTMLElement,

  role: number,
  cast: number,
  id: number,
) {
  const layer = surface(1, 1),
    ctx = layer.getContext('2d')!
  layer.className = 'channel'
  panel.append(layer)
  const count = Number(panel.dataset.throws) || 0
  const crowd = id === 6 || id === 7
  const charge = id === 4
  const royal = id === 3 || charge
  const courier = crowd || royal || id === 14 ? surface(60, 60) : null
  if (courier) (id === 14 ? hawk : crowd || charge ? runner : volunteer)(courier.getContext('2d')!)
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
    if (courier) {
      const amount = count || (id === 7 ? 6 : id === 6 ? 3 : 1)
      const ground = charge || id === 7
      const feet = (actor.offsetTop + actor.offsetHeight) / unit
      for (let j = 0; j < amount; j++) {
        const t = (age + 13 - j * 2) / 13
        if (t < 0 || t > 1) continue
        const start = actor.offsetLeft / unit + (charge ? -16 : id === 3 ? 21 : 15)
        const rise = feet - (ground ? 10 : id === 6 ? 24 + j * 9 : 47)
        const end = ground ? Math.min(feet - 9, (enemy.offsetTop + enemy.offsetHeight) / unit - 9) : high
        ctx.save()
        ctx.translate(
          Math.round(start + (target - start) * t),
          Math.round(
            rise +
              (end - rise) * t -
              (ground
                ? Math.abs(Math.sin(t * 13 + j)) * 4 + (j % 2) * 6
                : 4 * t * (1 - t) * (id === 6 ? 13 + j * 4 : 23)),
          ),
        )
        ctx.rotate(
          ground ? 0.18 * Math.sin(t * 15 + j) : id === 14 ? -0.6 * Math.cos(t * Math.PI) : Math.PI * 2 * t,
        )
        const size = id === 3 || charge ? 28 : id === 14 ? 26 : 20
        ctx.drawImage(courier, -size / 2, -size / 2, size, size)
        ctx.restore()
      }
      if (age >= 0 && age < 7)
        star(
          target,
          ground ? Math.min(feet - 9, (enemy.offsetTop + enemy.offsetHeight) / unit - 9) : high,
          7 - age,
        )
    }
    const recovery = cast === 4
    const tx = recovery ? actor.offsetLeft / unit : cast === 2 ? x : target
    const ty = recovery ? actor.offsetTop / unit + 36 : cast === 2 ? y : high
    if (cast >= 0 && role !== 1 && f >= impact - 8 && f < impact) {
      const power = (f - impact + 8) / 8
      for (let n = 0; n < 5; n++) {
        const a = n * Math.PI * 0.4 + power
        const r = 17 - 9 * power
        dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 0, color)
      }
    }
    if ([1, 11, 12].includes(id) && age >= -6 && age <= 3) {
      const t = (age + 6) / 9
      const end = x + (target - x) * Math.min(1, t * 1.5)
      for (let n = 0; n < 16; n++) {
        const u = end - n
        dot(
          u,
          high + (id === 11 ? Math.round((t - 0.6) * n * 1.9) : 0),
          n < 3 ? 1 : 0,
          n % 3 ? '#ffdd92' : '#fffceb',
        )
      }
    }
    if (id === 2 || id === 8 || id === 9 || id === 10) {
      if (age >= -6 && age <= 5) {
        const t = (age + 6) / 11
        const ground = (enemy.offsetTop + enemy.offsetHeight) / unit
        if (id === 2)
          for (let j = -1; j <= 1; j++)
            for (let k = 0; k < 19; k++)
              dot(target + k - 12 + j * 5, high + 12 - k - 6 * t, 0, k % 2 ? '#ffcc88' : '#fff4cf')
        else if (id === 8) {
          for (let n = 0; n < 32; n++) {
            const angle = (n * Math.PI) / 16
            dot(
              target + Math.cos(angle) * t * 28,
              high + Math.sin(angle) * t * 18,
              1,
              n % 2 ? '#ffe691' : '#dc7431',
            )
          }
        } else
          for (let j = 0; j < 13; j++) {
            const h = Math.sin(Math.PI * t) * Math.abs(Math.sin(j * 4)) * (id === 9 ? 26 : 14)
            const u = target + (j - 6) * 3
            for (let v = 0; v < h; v++)
              dot(u + (id === 10 ? Math.sin(v / 4) * 2 : 0), ground - v, 0, id === 10 ? '#a3e465' : '#f99b53')
            dot(u, ground - h, 1, id === 10 ? '#f4b1f3' : '#ffdf93')
          }
      }
    }
    if (role === 0) {
      // The Warden steps through a shield punch. Its ripple bridges the lane.
      if (!id && age >= -5 && age < 0) {
        const t = (age + 5) / 5
        const cx = x + 8 + (target - x - 8) * t
        const cy = y + (high - y) * t
        for (let n = -8; n <= 8; n++) {
          const edge = cx - (n * n) / 12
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
    if (role === 1) {
      if (!courier && age >= -9 && age < 0) {
        const t = (age + 9) / 9
        const a = x + (target - x) * t,
          b = y + (high - y) * t - 5 * Math.sin(t * Math.PI)
        if (id === 13) {
          for (let j = -1; j <= 1; j++)
            for (let n = 0; n < 13; n++)
              dot(a - n, b + j * (2 + Math.round(9 * (1 - t))), 0, n < 3 ? '#fff9ba' : '#9cffa2')
        } else {
          for (let n = 0; n < 17; n++) dot(a - n, b, 0, n > 12 ? '#89ffe0' : '#f8d483')
          for (let n = -2; n <= 2; n++) dot(a - Math.abs(n), b + n, 0, '#fff4c2')
        }
      }
      if (!courier && cast < 0 && age >= 0 && age < 6) star(target, high, 6 - age)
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
      if (id === 15 || id === 16) {
        for (let n = 0; n < 24; n++) {
          const a = (n * Math.PI) / 12
          if (id === 15)
            dot(tx + Math.cos(a) * power * 22, ty + Math.sin(a) * power * 6 - 35 * power, 0, '#a3fff8')
          else if (age >= -6 && age < 4)
            dot(tx + Math.sin(n * 1.7) * 3, ty - n * 3, 1, n % 3 ? '#b078ff' : '#fff6ab')
        }
      }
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
