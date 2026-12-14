// Each column in the skill menu has the same combat meaning across classes.
// Layer an impact over the shared performance, using only whole sprite pixels.
export const ramps = [
  ['#492743', '#c45732', '#ffb741', '#fff3bb'],
  ['#103545', '#14837b', '#75e8a5', '#fff5b4'],
  ['#382653', '#794abb', '#dfa0ff', '#fff2dc'],
]
export function skillEffect(
  ctx: CanvasRenderingContext2D,
  role: number,
  cast: number,
  age: number,
  x: number,
  y: number,
) {
  if (cast < 0 || age < 0 || age > 12) return
  const [ink, shade, light, hot] = ramps[role]
  const t = age / 12
  function pixel(dx: number, dy: number, color: string, r = 0) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x + dx) - r, Math.round(y + dy) - r, 1 + r * 2, 1 + r * 2)
  }
  function ray(a: number, b: number, u: number, v: number, color: string, r = 0) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(u - a), Math.abs(v - b))))
    for (let i = 0; i <= steps; i++) pixel(a + ((u - a) * i) / steps, b + ((v - b) * i) / steps, color, r)
  }
  function glint(a: number, b: number, size: number) {
    ray(a - size, b, a + size, b, light)
    ray(a, b - size - 1, a, b + size + 1, light)
    pixel(a, b, hot, size > 2 ? 1 : 0)
  }
  // A broken expanding wave, with the leading edge facing the foe.
  if (cast === 0) {
    for (const delay of [0, 4]) {
      const k = age - delay
      if (k < 0 || k >= 9) continue
      const r = 5 + k * 2
      for (let n = -r; n <= r; n++) {
        const a = Math.round(Math.sqrt(r * r - n * n) * 0.68)
        if (k > 5 && (n + k) % 3 === 0) continue
        pixel(a - 2, n, shade)
        pixel(a - 1, n, light)
        pixel(a, n, Math.abs(n) < r * 0.55 ? hot : light)
      }
    }
    if (age < 6) glint(0, 0, 6 - age)
  } else if (cast === 1) {
    // Fracture into bright, tapered shards.
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + 0.29,
        a = Math.cos(angle),
        b = Math.sin(angle)
      const r = (i % 2 ? 14 : 23) * (0.4 + 0.6 * t)
      const inner = r * t
      ray(a * inner, b * inner, a * r, b * r, ink, 1)
      ray(a * inner, b * inner, a * r, b * r, light)
      pixel(a * r, b * r, hot)
    }
    if (age < 7) glint(0, 0, 8 - age)
  } else if (cast === 2) {
    // Faceted ward on the shield rim.
    const w = 10 + Math.min(4, age)
    const corners = [
      [0, -17],
      [w, -10],
      [w, 6],
      [0, 18],
      [-w, 6],
      [-w, -10],
      [0, -17],
    ]
    for (let n = 0; n < 6; n++) {
      const [a, b] = corners[n],
        [u, v] = corners[n + 1]
      ray(a, b, u, v, shade, 1)
      ray(a, b, u, v, age > 8 ? light : hot)
      if (age < 9) pixel(a, b, light, 1)
    }
    glint(0, -17, 3)
  } else if (cast === 3) {
    for (let i = 0; i < 3; i++) {
      const a = age * 0.26 + (i * 2 * Math.PI) / 3
      glint(15 * Math.cos(a), -12 + 5 * Math.sin(a) - t * 6, 2)
    }
    if (age < 6) ray(-7, 6, 8, -7, hot)
  } else if (cast === 4) {
    for (let i = 0; i < 5; i++) {
      const h = (age + i * 3) % 13
      const a = (i - 2) * 8,
        b = 13 - h * 2
      if (h > 10) continue
      ray(a, b, a, b + 4, shade)
      glint(a, b, h < 6 ? 2 : 1)
    }
  } else {
    for (const side of [-1, 1]) {
      const k = age - (side > 0 ? 4 : 0)
      if (k < 0 || k > 8) continue
      for (let n = -13; n <= 13; n++) {
        const a = side * n,
          b = n * 0.83
        pixel(a, b + 1, shade, 1)
        pixel(a, b, light)
        if (Math.abs(n) < 14 - k) pixel(a, b - 1, hot)
      }
      glint(13 * side, 11, 2)
    }
  }
}
