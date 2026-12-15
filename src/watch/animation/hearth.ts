import type { Pose } from './poses'

export const hearths = [
  'Watch hearth',
  'Fletching room',
  'Mystic library',
  'Bunk hollow',
  'Feast hall',
  'Moss den',
  'Throne room',
  'Rue grotto',
]
export const roomOf = (body: number, role: number) => (body ? [0, 4, 5, 6, 6, 3, 3, 3, 4, 4, 7][body] : role)

// Forty held frames over five seconds. Use the same phase after a work tick
// rebuilds the panel so a long idle can finish even while the crew is busy.
export function homePose(p: Pose, room: number, f: number) {
  const t = (f * Math.PI) / 20
  const breath = Math.sin(t * 2)
  const lift = (1 - Math.cos(t)) / 2
  p.hips[1] += 10 * breath
  p.flutter = 6 * breath
  switch (room) {
    case 0: // Inspect the boss of the shield.
      p.look = 11 * lift
      p.hand = [282 + 72 * lift, 540 - 62 * lift]
      p.shield = [404 - 28 * lift, 552 - 85 * lift]
      p.angle = -28 * lift
      break
    case 1:
      p.look = 6 * breath
      p.angle = -27 * lift
      p.hand = [301 + 62 * lift, 545 - 84 * lift]
      p.shield = [435, 557 - 44 * lift]
      p.lean = -6 * lift
      break
    case 2:
      p.shield = [423, 530 - 98 * lift]
      p.hand = [322, 540 - 78 * lift]
      p.look = -9 * lift
      p.angle = 14 * breath
      break
    case 3:
      p.hips[0] += 32 * Math.sin(t)
      p.lean = 8 * breath
      p.look = 10 * Math.sin(t)
      break
    case 4:
      p.look = 15 * lift
      p.lean = 9 * lift
      p.hips[1] += 35 * lift
      p.angle = 22 * lift
      break
    case 5:
      p.lean = 8 * lift
      p.look = 19 * lift
      p.hips[1] += 48 * lift
      break
    case 6:
      p.look = -8 * lift
      p.lean = -4 * lift
      p.angle = 45 * lift
      break
    case 7:
      p.look = -12 * Math.sin(t)
      p.lean = 6 * breath
      p.hips[0] += 21 * breath
  }
}

export function hearthDetail(c: CanvasRenderingContext2D, room: number, f: number) {
  const t = (f * Math.PI) / 20
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col
    c.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const cream = '#fff0ac',
    ink = '#201727'
  const glint = (x: number, y: number, col: string) => {
    r(x - 2, y, 5, 1, col)
    r(x, y - 2, 1, 5, col)
    r(x, y, 1, 1, '#fffbe6')
  }
  if (room === 0) {
    if (f > 14 && f < 23) glint(58 + f - 14, 56, '#ffdf88')
  } else if (room === 1) {
    // A feather drifts off the bench.
    const x = 90 + 6 * Math.sin(t * 2),
      y = 17 + f * 2
    for (let k = 0; k < 8; k++) r(x + k / 2, y - k, k < 6 ? 3 : 2, 2, k % 2 ? '#da6032' : '#ffb953')
    r(x - 1, y, 2, 3, cream)
  } else if (room === 2) {
    const y = 46 + 4 * Math.sin(t)
    for (let k = -11; k <= 11; k++) {
      const h = y + Math.round(Math.abs(k) * -0.32)
      r(88 + k, h, 1, 12, ink)
      r(88 + k, h + 1, 1, 8, k === 0 ? '#a76746' : cream)
      if (k % 10) r(88 + k, h + 4, 1, 1, '#99673e')
    }
    glint(88 + 8 * Math.sin(t), y - 9, '#de90ff')
  } else if (room === 3 || room === 5) {
    for (let j = 0; j < 2; j++) {
      const age = (f + 20 * j) % 40,
        x = 74 + age * 0.4,
        y = (room === 5 ? 45 : 37) - age * 0.72
      if (age > 29) continue
      r(x, y, 5, 1, cream)
      r(x, y + 4, 5, 1, cream)
      for (let k = 1; k < 4; k++) r(x + 4 - k, y + k, 1, 1, cream)
    }
  } else if (room === 4) {
    r(83, 85, 21, 6, ink)
    r(85, 91, 17, 5, ink)
    r(84, 86, 19, 4, '#b25229')
    r(87, 90, 13, 4, '#834025')
    r(86, 85, 15, 2, '#ffbd56')
    for (let k = 0; k < 3; k++)
      r(87 + 5 * k + Math.sin(t + k) * 2, 81 - ((f + k * 13) % 20), 1, 4, '#fff0bbac')
  } else if (room === 6) {
    const y = 61 - 31 * Math.abs(Math.sin(t))
    const w = Math.round(3 * Math.abs(Math.cos(t * 3)))
    r(85 - w, y, 2 * w + 3, 9, ink)
    r(86 - w, y + 1, 2 * w + 1, 7, '#f2962a')
    r(86, y + 1, 1, 5, cream)
    if (y < 32) glint(89, y, cream)
  } else {
    for (let n = 0; n < 6; n++) {
      const age = (f + n * 7) % 40
      const x = 8 + n * 15 + Math.sin(t + n) * 7
      r(x, 10 + age * 2, 3, 2, '#ee71ae')
      r(x + 2, 9 + age * 2, 2, 1, '#ffe1ce')
    }
  }
}
