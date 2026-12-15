import { add, attach, axis, joint, rad, type Point, type Pose } from './poses'
import { tool } from './actor'
import { scale } from './pixels'

const ink = '#241625',
  deep = '#38422a',
  moss = '#698339',
  leaf = '#a6b946',
  rim = '#e4dd77'
const bone = '#ffedb3',
  amber = '#efa137'
const shapes = new Map<string, Path2D>()

// Small crew rig. Keep targets in painted coordinates so the same tools
// still meet the ore, block, float, anvil and rune on their authored frames.
export function worker(c: CanvasRenderingContext2D, p: Pose, f: number, job: number, grade: number) {
  const t = (f * Math.PI) / 16
  const pulse = (at: number, w: number) => Math.max(0, 1 - Math.abs(f - at) / w)
  const taps = pulse(6, 3) + pulse(12, 3) + pulse(23, 4)
  const effort = [
    pulse(18, 5),
    pulse(9, 4) + pulse(23, 4),
    -pulse(23, 5),
    taps,
    -pulse(18, 5),
    Math.sin(t * 2),
    taps,
  ][job]
  const crouch = [14, 27, 24, 21, 18, 12, 30][job] * effort
  const body = {
    ...p,
    hips: add(p.hips, [13 * effort, 10 + crouch + 6 * Math.sin(t)]),
    lean: p.lean + effort * 4,
  }
  c.scale(scale, scale)
  c.translate(-260, -830)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function shape(color: string, path: string, outline = 0) {
    if (!shapes.has(path)) shapes.set(path, new Path2D(path))
    const d = shapes.get(path)!
    if (outline) {
      c.strokeStyle = ink
      c.lineWidth = outline
      c.stroke(d)
    }
    c.fillStyle = color
    c.fill(d)
  }
  function line(a: Point, b: Point, width: number, color: string) {
    c.beginPath()
    c.moveTo(...a)
    c.lineTo(...b)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function part(at: Point, angle: number, paint: () => void) {
    c.save()
    c.translate(...at)
    c.rotate(rad(angle))
    paint()
    c.restore()
  }
  function limb(a: Point, b: Point, l: number, near: boolean, leg = false) {
    const mid = joint(a, b, l, l, leg ? -1 : 1)
    const w = leg ? 51 : 45
    for (const [size, color] of [
      [w + 20, ink],
      [w, deep],
      [w - 12, near ? moss : deep],
    ] as const) {
      const offset: Point = [0, size < w ? -5 : 0]
      line(add(a, offset), add(mid, offset), size, color)
      line(add(mid, offset), add(b, offset), size - 5, color)
    }
    if (near) {
      line(add(mid, [0, -14]), add(b, [0, -14]), 10, leaf)
      line(add(a, [0, -13]), add(mid, [0, -13]), 9, leaf)
    }
  }
  function foot(near: boolean) {
    const ankle = near ? p.near : p.far
    limb(attach(body, [near ? 217 : 303, 645]), ankle, 94, near, true)
    part(ankle, 0, () => {
      shape(near ? moss : deep, 'M-21 -8L15 -10L31 10L63 20L71 40L-30 40Z', 18)
      shape(leaf, 'M-6 7L14 4L49 22L21 20Z')
      shape(bone, 'M27 23L39 22L44 35H28ZM50 26L61 26L68 36H51Z')
      shape('#b88a59', 'M-29 -24L25 -35L28 -13L-24 -1Z', 9)
    })
  }
  const twoHanded = job <= 2
  const other = twoHanded ? add(p.hand, axis(p.angle, 82)) : attach(body, [365, 575 + effort * 21])
  foot(false)
  limb(attach(body, [320, 495]), other, 113, false)
  foot(true)
  part(body.hips, body.lean, () => {
    shape(moss, 'M-66 6L-90 -95L-71 -155L-22 -191L44 -177L83 -119L60 -66L69 9Z', 23)
    shape(leaf, 'M-63 -131L-27 -159L55 -142L65 -91L39 -64L34 -12L-20 -12L-34 -89Z')
    shape(rim, 'M18 -94L64 -109L56 -92L22 -83Z')
    shape(deep, 'M-68 -158L-31 -190L54 -170L72 -132L13 -116Z')
    // Knotted belt, uneven oxblood hide, patch and dangling rope ends.
    shape('#722c24', 'M-74 -20L71 -28L100 54L76 45L57 85L30 62L-3 100L-38 67L-90 76Z', 20)
    shape('#be5028', 'M-41 5L64 -4L54 37L35 25L1 76Z')
    shape('#f18639', 'M-29 2H-6L1 50Z')
    shape('#ce9b67', 'M-68 24L-39 17L-30 48L-64 54Z')
    line([-64, 34], [-40, 30], 7, '#764132')
    shape('#995227', 'M-78 -28L76 -39L82 -11L-78 2Z', 14)
    line([-71, -20], [70, -30], 9, '#f7bc65')
    shape(amber, 'M1 -31L23 -42L45 -22L29 -2L5 -4Z', 10)
    part([-66, -10], p.flutter * 2 + 8 * Math.sin(t * 2), () => {
      shape('#cd8040', 'M0 0L-67 30L-44 38L-58 61L-15 41Z', 12)
    })
  })
  part(attach(body, [282, 470]), p.look + body.lean * 0.67 + 3 * Math.sin(t), () => {
    // Far ear, jaw, chipped near ear, brass hoop and one crooked tooth.
    shape(moss, 'M26 -124L162 -194L146 -126L104 -74Z', 19)
    shape(
      moss,
      'M-113 -90L-97 -167L-50 -208L34 -217L92 -191L118 -150L111 -102L154 -72L134 -51L112 -50L105 -10L46 9L-34 -5L-88 -44Z',
      24,
    )
    shape(leaf, 'M-97 -139L-53 -196L28 -206L81 -184L101 -151L71 -132L10 -149L-51 -113Z')
    shape(rim, 'M-65 -176L-41 -197L25 -205L51 -192L-13 -190Z')
    shape(deep, 'M-89 -107L-61 -90L-30 -43L45 -14L93 -20L47 0L-26 -10L-93 -47Z')
    part([-70, -84], 6 * Math.sin(t * 2) - effort * 9, () => {
      shape(leaf, 'M24 -20L-57 -65L-174 -83L-133 -34L-93 -27L-108 -8L-55 23L5 30Z', 18)
      shape('#984729', 'M-3 -12L-54 -48L-130 -63L-79 -28L-48 5Z')
      shape('#ec9250', 'M-20 -9L-67 -35L-42 -8Z')
      line([-51, 25], [-51, 43], 27, ink)
      line([-51, 23], [-51, 39], 15, amber)
      line([-54, 26], [-54, 28], 9, bone)
    })
    shape(ink, 'M-25 -145L84 -115L75 -78L31 -77L3 -94Z')
    if (f !== 29) {
      shape('#ffb523', 'M8 -120L70 -106L60 -86L30 -91Z')
      shape(ink, 'M45 -113H61V-88H47Z')
      shape('#fff9cf', 'M21 -114H39V-99H26Z')
    }
    shape(rim, 'M-36 -156L10 -153L83 -118L66 -118Z')
    shape(leaf, 'M91 -107L140 -74L116 -67L86 -75Z')
    line([123, -65], [133, -68], 11, ink)
    shape('#c4b658', 'M10 -61L49 -45L112 -47L93 -17L49 -12Z')
    line([10, -55], [60, -40], 12, ink)
    line([60, -40], [112, -45], 10, ink)
    shape(bone, 'M39 -33L31 -65L58 -38Z', 8)
    line([-19, -80], [-9, -69], 9, '#8c4f28')
  })
  limb(attach(body, [207, 505]), p.hand, 121, true)
  tool(c, p.hand, p.angle, job, grade)
  for (const grip of [other, p.hand])
    part(grip, p.angle, () => {
      shape(moss, 'M-36 -18L-9 -33L24 -26L32 9L8 31L-32 18Z', 19)
      line([-24, -13], [13, -15], 13, leaf)
      line([-15, 4], [20, 2], 9, deep)
      line([-21, -18], [-15, -19], 9, rim)
    })
}
