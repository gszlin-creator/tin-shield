// Coordinates are in painted-sheet units, with the ground at y=830.
// Targets are defined in world space, so feet can stay planted as the hips move.
export type Point = [number, number]
export type Action = 'walk' | 'mine' | 'shield'
export const lengths: Record<Action, number> = { walk: 16, mine: 32, shield: 40 }
export const add = ([x, y]: Point, [u, v]: Point): Point => [x + u, y + v]
export const sub = ([x, y]: Point, [u, v]: Point): Point => [x - u, y - v]
export const rad = (degrees: number) => (degrees * Math.PI) / 180
export const axis = (degrees: number, len: number): Point => [
  len * Math.sin(rad(degrees)),
  -len * Math.cos(rad(degrees)),
]
export const rotate = ([x, y]: Point, degrees: number): Point => [
  x * Math.cos(rad(degrees)) - y * Math.sin(rad(degrees)),
  x * Math.sin(rad(degrees)) + y * Math.cos(rad(degrees)),
]
export function joint(a: Point, b: Point, l1: number, l2: number, side: number): Point {
  const [x, y] = sub(b, a)
  const d = Math.max(0.01, Math.hypot(x, y))
  const run = (d * d + l1 * l1 - l2 * l2) / (2 * d)
  const bend = side * Math.sqrt(Math.max(0, l1 * l1 - run * run))
  return add(a, [(x * run - y * bend) / d, (y * run + x * bend) / d])
}
export interface Pose {
  hips: Point
  lean: number
  look: number
  near: Point
  far: Point
  hand: Point
  shield: Point
  angle: number
  flutter: number
}
export const pivot: Point = [260, 640]
export function attach(p: Pose, point: Point): Point {
  return add(p.hips, rotate(sub(point, pivot), p.lean))
}
// Timing, pelvis, spine, chin, fist, implement angle, shield, rear and lead ankle.
type Key = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
]
const mine: Key[] = [
  [0, 260, 638, 1, 0, 332, 551, 28, 0, 0, 161, 780, 372, 774],
  [4, 241, 661, -3, -6, 279, 520, 3, 0, 0, 161, 780, 372, 774],
  [9, 220, 620, -10, -6, 151, 360, -32, 0, 0, 161, 780, 372, 774],
  [12, 226, 616, -11, 1, 145, 338, -43, 0, 0, 161, 780, 372, 774],
  [14, 252, 632, -3, 3, 286, 327, 5, 0, 0, 161, 780, 372, 774],
  [16, 292, 667, 9, 4, 467, 450, 46, 0, 0, 161, 780, 372, 774],
  [18, 322, 697, 19, 1, 508, 566, 73, 0, 0, 169, 767, 372, 774],
  [20, 316, 688, 17, 1, 501, 556, 70, 0, 0, 166, 773, 372, 774],
  [22, 311, 694, 17, 1, 497, 566, 73, 0, 0, 161, 780, 372, 774],
  [26, 270, 680, 9, 1, 430, 580, 62, 0, 0, 161, 780, 372, 774],
  [30, 256, 643, 1, 0, 330, 559, 37, 0, 0, 161, 780, 372, 774],
  [32, 260, 638, 1, 0, 332, 551, 28, 0, 0, 161, 780, 372, 774],
]
const shield: Key[] = [
  [0, 260, 639, 0, 0, 282, 540, 0, 404, 552, 165, 780, 343, 774],
  [5, 251, 653, -2, 0, 268, 537, -9, 444, 488, 165, 780, 378, 745],
  [9, 257, 681, 5, -4, 313, 544, -6, 479, 491, 165, 780, 413, 774],
  [11, 231, 690, -3, 3, 271, 543, -13, 429, 466, 165, 780, 413, 774],
  [15, 249, 668, 0, 0, 293, 536, -6, 458, 481, 165, 780, 413, 774],
  [19, 218, 689, -8, 3, 231, 555, -18, 365, 511, 165, 780, 413, 774],
  [22, 313, 657, 4, -5, 242, 566, 0, 522, 497, 165, 780, 473, 714],
  [24, 448, 670, 12, -7, 271, 579, 8, 721, 507, 267, 743, 586, 774],
  [26, 463, 685, 10, -5, 297, 603, 10, 735, 520, 304, 765, 586, 774],
  [30, 408, 647, 3, -1, 383, 531, 3, 601, 541, 310, 780, 535, 743],
  [33, 335, 660, -3, 2, 361, 563, -6, 505, 538, 224, 721, 452, 774],
  [36, 270, 641, 0, 0, 304, 541, -4, 430, 533, 165, 780, 366, 739],
  [40, 260, 639, 0, 0, 282, 540, 0, 404, 552, 165, 780, 343, 774],
]
export function pose(action: Action, frame: number): Pose {
  const t = frame % lengths[action]
  if (action === 'walk') {
    const foot = (phase: number, x: number, y: number): Point => {
      const u = phase % 16
      return [
        x + (u < 8 ? 96 - u * 24 : -96 + (u - 8) * 24),
        y - (u < 8 ? 0 : Math.sin(((u - 8) * Math.PI) / 8) * 58),
      ]
    }
    const sway = Math.cos((Math.PI * t) / 8),
      bob = 12 * Math.sin((Math.PI * t) / 4)
    return {
      hips: [260, 645 + bob],
      lean: 3 + sway * 1.6,
      look: -2 + bob * 0.18,
      near: foot(t, 209, 780),
      far: foot(t + 8, 314, 774),
      hand: [221 - 94 * sway, 600 - 36 * Math.abs(sway)],
      shield: [425 + sway * 39, 540 + bob],
      angle: 6 * sway,
      flutter: 8 + bob * 0.55,
    }
  }
  const keys = action === 'mine' ? mine : shield
  const n = keys.findIndex((k) => k[0] > t)
  const a = keys[n - 1],
    b = keys[n]
  const u = (t - a[0]) / (b[0] - a[0])
  const [, x, y, lean, look, hx, hy, angle, sx, sy, nx, ny, fx, fy] = a.map((v, k) => v + (b[k] - v) * u)
  return {
    hips: [x, y],
    lean,
    look,
    hand: [hx, hy],
    angle,
    shield: [sx, sy],
    near: [nx, ny],
    far: [fx, fy],
    flutter: Math.sin(t * 0.52) * 5 + lean * 0.42,
  }
}
