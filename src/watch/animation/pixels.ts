const scale = 0.098
const floor = 97
function surface(width: number, height: number) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return el
}
function sample(img: CanvasImageSource, width: number, height: number) {
  const el = surface(width, height),
    c = el.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(img, 0, 0, width, height)
  c.globalAlpha = 0.42
  c.imageSmoothingEnabled = false
  c.drawImage(img, 0, 0, width, height)
  return el
}
function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.fillStyle = '#09091aba'
  ctx.beginPath()
  ctx.ellipse(x, y, r, 3, 0, 0, Math.PI * 2)
  ctx.fill()
}
function flash(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, colors: string[]) {
  if (age < 0 || age >= 9) return
  for (let n = 0; n < 12; n++) {
    const v = ((n % 4) + 1) * 0.87,
      theta = n * 0.61
    const a = x + Math.sin(theta) * v * age,
      b = y - 2 - Math.abs(Math.cos(theta)) * v * age * 1.7 + age * age * 0.37
    if (b > floor + 3) continue
    ctx.fillStyle = colors[n % colors.length]
    ctx.fillRect(Math.round(a), Math.round(b), age < 3 ? 2 : 1, (n % 3) + 1)
  }
  if (age < 3) {
    ctx.fillStyle = '#fff5b6'
    ctx.fillRect(x - 5, y, 11, 1)
    ctx.fillRect(x, y - 5, 1, 11)
  }
}
function ore(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // A raised copper outcrop. Its top edge is registered to the pick tooth.
  shadow(ctx, x + 12, floor, 24)
  const palettes = [
    ['#261a2b', '#603335', '#af5326', '#f78d34', '#ffdc81'],
    ['#1a1828', '#332638', '#59404c', '#93706a', '#bd9794'],
  ]
  function rock(dx: number, dy: number, r: number, copper: boolean) {
    const [ink, shade, mid, warm, hi] = palettes[copper ? 1 : 0]
    const a = x + dx,
      b = y + dy
    for (let k = 0; k < r; k++) {
      const left = a - Math.floor(Math.min(k * 0.85, r * 0.44, (r - k) * 1.6)),
        right = a + Math.floor(Math.min(k * 2 + 1, r * 0.6, (r - k) * 2))
      ctx.fillStyle = ink
      ctx.fillRect(left, b + k, right - left + 1, 1)
      if (k < 1 || k >= r - 1) continue
      ctx.fillStyle = shade
      ctx.fillRect(left + 1, b + k, right - left - 1, 1)
      const ridge = Math.round(a + k * 0.1 + Math.sin(k * 1.6))
      ctx.fillStyle = mid
      ctx.fillRect(left + 1, b + k, ridge - left - 1, 1)
      ctx.fillStyle = warm
      ctx.fillRect(left + 1, b + k, Math.max(1, Math.floor((ridge - left) * 0.46)), 1)
      ctx.fillStyle = hi
      ctx.fillRect(left + 1, b + k, k < r / 3 ? 2 : 1, 1)
      for (let u = left + 2; u < right; u++) {
        const vein = Math.sin(k * 19.6 + u * 2.34 + dx + u * k * 0.013)
        if (vein > 0.82 || vein < -0.89) {
          ctx.fillStyle = vein < 0 ? ink : u < ridge ? hi : mid
          ctx.fillRect(u, b + k, 1, 1)
        }
      }
    }
  }
  rock(18, -10, 24, false)
  rock(26, -3, 19, true)
  rock(10, -4, 20, false)
  rock(1, 0, 16, true)
  rock(18, 5, 11, false)
  rock(32, 7, 9, false)
  rock(-6, 8, 8, false)
}
const sparks = ['#fff8b9', '#ffad33', '#e46a20', '#ffec94']

export { surface, sample, shadow, flash, ore, scale, floor, sparks }

// Small work surfaces share the actor's pixel grid. The top centre is the contact point.
export const targets: Record<number, [number, number]> = { 1: [87, 84], 3: [87, 82], 6: [74, 87] }
export function bench(ctx: CanvasRenderingContext2D, job: number) {
  const wood = job === 1,
    rune = job === 6
  const [x, y] = targets[job]
  const [ink, dark, mid, lit, edge] = wood
    ? ['#211522', '#512733', '#894024', '#bd743b', '#fcc16a']
    : rune
      ? ['#19152a', '#372841', '#71517a', '#ab81c6', '#ffe0ff']
      : ['#171523', '#31263a', '#4c4c63', '#8893ab', '#ffbc61']
  function row(dx: number, dy: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x + dx, y + dy, w, h)
  }
  shadow(ctx, x, floor, 16)
  const h = floor - y
  for (let n = 0; n <= h; n++) {
    const r = wood
      ? 11 + (n > h - 3 ? 2 : 0)
      : rune
        ? Math.min(13, 7 + n)
        : Math.max(6, 14 - Math.max(0, n - 2) * 2, 11 - (h - n) * 2)
    row(-r, n, r * 2, 1, ink)
    if (!n || n === h) continue
    row(1 - r, n, 2 * r - 2, 1, dark)
    row(1 - r, n, r + 1, 1, mid)
    row(2 - r, n, n < 3 ? r + 5 : 2, 1, lit)
    if (wood) for (let i = -8; i < 11; i += 4) row(i + (n % 5 === 0 ? 1 : 0), n, 1, 1, i % 8 ? dark : lit)
  }
  if (wood) {
    row(-10, 1, 20, 3, lit)
    row(-8, 1, 14, 1, edge)
    row(-4, 2, 7, 1, mid)
    row(1, 0, 2, 5, ink)
  } else if (rune) {
    for (let n = 0; n < 7; n++) {
      const d = 3 - Math.abs(n - 3)
      row(-d, n + 2, 1, 1, edge)
      row(d, n + 2, 1, 1, edge)
    }
    row(0, 4, 1, 5, lit)
  } else {
    row(-12, 1, 22, 1, lit)
    row(-7, -1, 14, 2, '#a94326')
    row(-6, -1, 10, 1, edge)
    row(-6, 6, 11, 1, ink)
    row(-8, h - 2, 16, 1, mid)
  }
}
