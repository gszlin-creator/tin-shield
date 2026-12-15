import type { Pose } from './poses'
import { rad } from './poses'

// The king holds the point through the last runner's contact.
export const command = (f: number) => Math.max(0, Math.min(1, (f - 5) / 6, (34 - f) / 7))

// Each job follows its own wind-up, contact and recovery while preserving
// the three timing windows used by the combat simulator and VFX layer.
export function actionPose(p: Pose, id: number, role: number, f: number) {
  if (!id && !role) return
  const pulse = (at: number, w: number) => Math.max(0, 1 - Math.abs(f - at) / w)
  const wind = pulse(8, 8),
    strike = pulse(23, 10)
  if (id === 5) {
    p.hips[1] += 58 * wind - 65 * pulse(17, 6) + 51 * pulse(24, 5)
    p.hips[0] = 260 - 24 * wind
    p.lean = 11 * strike - 5 * wind
  } else if (id === 8) {
    // Belly first, a second smaller bounce on recovery.
    p.hips = [260 + 165 * strike - 37 * wind, 639 + 53 * wind - 71 * pulse(18, 6) - 29 * pulse(29, 4)]
    p.lean = -15 * strike + 7 * wind
  } else if (id === 9) {
    p.hips = [260 + 88 * strike, 639 - 110 * pulse(16, 7) + 77 * pulse(24, 4)]
    p.lean = 22 * pulse(24, 6) - 15 * pulse(15, 8)
  } else if (id === 1 || id === 12 || id === 11) {
    const lunge = pulse(24, id === 12 ? 6 : 10)
    p.hips = [
      260 + (id === 12 ? 198 : id === 1 ? 119 : 50) * lunge - 41 * wind,
      639 + (id === 11 ? 54 * lunge : -36 * pulse(18, 5)),
    ]
    p.lean = (id === 11 ? 21 : 12) * lunge - (id === 12 ? 10 : 6) * wind
    p.flutter += 9 * wind - 12 * lunge
  } else if (id === 2) {
    p.hips[1] += 48 * wind - 67 * pulse(20, 6)
    p.lean += 10 * pulse(22, 6)
  } else if (id === 6 || id === 7) {
    p.hips[0] = 260 + strike * (id === 7 ? 103 : 75)
    p.hips[1] = 639 + 34 * wind
    p.lean = 10 * strike - 5 * wind
  } else if (id === 4) {
    const point = command(f)
    p.hips = [260 + 26 * point, 639 + 20 * wind]
    p.lean = 7 * point
    p.flutter = 14 * point
  } else if (id === 3) {
    p.lean = 14 * pulse(12, 6) - 9 * wind
    p.hips[1] = 639 + 38 * wind - 22 * pulse(13, 5)
    p.flutter = p.lean
  } else if (id === 10 || id === 15 || id === 16) {
    const lift = pulse(17, 15)
    p.hips = [
      260 + (id === 16 ? 69 : 0) * strike,
      639 + (id === 10 ? 55 * strike : id === 15 ? -131 * lift : -65 * wind),
    ]
    p.lean = id === 10 ? 16 * strike : id === 15 ? -6 * lift : 14 * strike - 10 * wind
    p.flutter = -22 * lift
  } else if (role === 1) {
    if (id === 13) p.hips = [260 - 76 * pulse(16, 10), 639 + 63 * pulse(12, 11)]
    if (id === 14) p.lean = 10 * pulse(11, 7)
    const draw = pulse(12, 12)
    p.shield = [404 + 93 * draw, 552 - 67 * draw]
    p.hand = [282 - 111 * draw, 540 - 63 * draw]
    p.angle = -8 * draw
    if (id !== 14) p.lean = -8 * draw + 5 * pulse(16, 4)
  } else if (role === 2) {
    const lift = pulse(17, 17)
    p.shield = [404 + 36 * lift, 552 - 145 * lift]
    p.lean -= 4 * lift
    p.flutter -= 12 * lift
  }
}

type C = CanvasRenderingContext2D
// Draw the item in logical sprite pixels, always anchored to its grip.
export function focusItem(c: C, id: number, role: number, tier: number, f: number, angle: number) {
  const ink = '#211525',
    brass = ['#cc8542', '#48cbbc', '#ffca51'][tier],
    light = ['#ffe098', '#c2fff9', '#fff6bc'][tier]
  const line = (color: string, width: number, ...a: number[]) => {
    c.beginPath()
    for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
    c.strokeStyle = color
    c.lineWidth = width
    c.lineJoin = 'round'
    c.stroke()
  }
  const bind = (...a: number[]) => {
    line(ink, 4, ...a)
    line(brass, 2, ...a)
  }
  const gem = (x: number, y: number, color: string) => {
    line(ink, 3, x, y - 4, x + 3, y, x, y + 4, x - 3, y, x, y - 4)
    line(color, 2, x, y - 3, x + 2, y, x, y + 3, x - 2, y, x, y - 3)
    c.fillStyle = light
    c.fillRect(x - 1, y - 2, 2, 2)
  }
  c.save()
  const swing = Math.max(0, 1 - Math.abs(f - 23) / 7)
  c.rotate(rad(angle * 0.42 + (id === 11 ? 18 + 64 * swing : id === 1 || id === 12 ? 34 * swing : 0)))
  if (id === 4) c.rotate(rad(83 * command(f)))
  if (id === 3 || id === 4) {
    bind(0, 8, 0, -20)
    bind(-4, -22, 0, -18, 4, -22)
    gem(0, -23, id === 4 ? '#f73752' : '#78f1cd')
  } else if ((id === 0 && role === 1) || id === 13) {
    const pull = 6 + Math.max(0, 1 - Math.abs(f - 12) / 7) * 10
    line('#fceaba', 1, -5, -19, -pull, 0, -5, 19)
    bind(-6, -20, 1, -14, 4, -7, 1, 0, 4, 7, 1, 14, -6, 20)
    line(light, 1, 0, -14, 3, -7, 0, 0, 3, 7, 0, 14)
    if (f < 14 || f > 29) {
      line('#f3c364', 1, -pull, 0, 11, 0)
      line('#e5fafa', 2, 8, -2, 12, 0, 8, 2)
    }
  } else if (!id && role === 2) {
    bind(0, 16, 0, -16)
    bind(-5, -18, 0, -13, 5, -18)
    gem(0, -19, '#c887ff')
  } else if (id === 1 || id === 12) {
    bind(-7, 15, 9, -15)
    line(ink, 6, 8, -14, 16, -26)
    line('#bcdff4', 4, 8, -14, 15, -25)
    line(light, 1, 8, -16, 15, -25)
    line('#d73232', 3, 8, -11, -4, -14, -7, -12)
    line(brass, 2, 5, -16, 11, -12)
    line('#fff3bf', 1, 5, -16, 10, -13)
  } else if (id === 11) {
    bind(0, 6, 3, -16)
    line(ink, 10, -5, -15, 10, -15)
    line('#94b7d9', 7, -5, -15, 10, -15)
    line(light, 1, -5, -18, 10, -18)
    line('#405179', 2, -5, -13, 10, -13)
    line(brass, 3, 1, -19, 1, -11)
    line(light, 1, 0, -19, 0, -11)
  } else if (id === 14 || id === 15 || id === 16 || id === 10) {
    gem(0, -3 + Math.sin(f * 0.31) * 2, id === 14 ? '#ffca67' : id === 16 ? '#d681ff' : '#75fdec')
  } else if (id === 2) {
    for (let k = 0; k < 3; k++) {
      line(ink, 3, 0, k * 3, 7, k * 3 - 4)
      line(light, 1, 0, k * 3, 7, k * 3 - 4)
    }
  } else if (tier) {
    line(ink, 6, -5, 2, 0, -3)
    line(brass, 4, -5, 2, 0, -3)
    line(light, 1, -5, 2, 0, -3)
  }
  c.restore()
}
