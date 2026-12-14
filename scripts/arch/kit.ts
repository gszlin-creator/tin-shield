// Shared voxel-sculpt kit for street buildings (docs/ART-STYLE.md, "Buildings and environment").
// Signed-distance fields that return [distance, colour]; colour | GLOW marks unlit glow voxels.
// Extracted from the architecture study (docs/art/arch-studies.ts). Used by scripts/arch/build.ts.
import { capsule, ellipsoid, rbox, smin, type V3 } from '../../src/render/sculpt'

export { capsule, ellipsoid, rbox, smin }
export type { V3 }
export const GLOW = 0x1000000
export function hash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
export type Hit = [number, number]
export const MISS: Hit = [9, 0]
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
export const sstep = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const U = (a: Hit, b: Hit): Hit => (b[0] < a[0] ? b : a)
export function shade(hex: number, k: number): number {
  const g = hex & GLOW
  const r = Math.min(255, ((hex >> 16) & 255) * k), gg = Math.min(255, ((hex >> 8) & 255) * k), b = Math.min(255, (hex & 255) * k)
  return g | (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(b)
}
export function mix(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t)
}
/** Smooth value noise, 0..1. */
export function noise(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const h = (a: number, b: number, c: number): number => hash(xi + a, yi + b, zi + c)
  const l = (a: number, b: number, t: number): number => a + (b - a) * t
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w)
}
export const fbm = (x: number, y: number, z: number): number => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.1

// --- Palette: wood, stone and iron, flame-lit at dusk; teal rune light and brass are the accents ---
export const C = {
  stone: [0x857e72, 0x786f64, 0x8e8576, 0x6e675e, 0x7f776a, 0x958b7a],
  stoneDark: [0x5e5850, 0x544e48, 0x665f56],
  golem: [0x8a7a62, 0x7e6e58, 0x968468],
  mortar: 0x3a342e,
  wood: [0x4a3626, 0x3e2e20, 0x56402c, 0x342618, 0x5e4630],
  plaster: [0x8a7458, 0x7e6a50, 0x947c5e, 0x746248],
  clay: [0x8a4a32, 0x7a4230, 0x9a5638, 0x6e3c2c, 0x84503a],
  glaze: [0x3e5e58, 0x466a62, 0x365450],
  iron: 0x2c2a2c, ironHi: 0x4a4848, rust: 0x5e3a26,
  brass: 0xc0903a, brassHi: 0xe8c068,
  leaf: [0x2e4a26, 0x36562a, 0x40622e, 0x4c6e34, 0x5a7a3a],
  leafWarm: [0x8a4a24, 0x9a5a28, 0x6e3a20],
  bark: [0x6a5a4a, 0x5a4c40, 0x7a6854],
  cob: [0x6e675c, 0x625c54, 0x78706a, 0x5a544e, 0x827a6c],
  dirt: 0x2e2822,
  fire: 0xffc068 | GLOW, fireHi: 0xfff0c8 | GLOW, ember: 0xff8a3a | GLOW,
  rune: 0x7ae8e0 | GLOW, runeLo: 0x3aa8a8 | GLOW,
  lantern: 0xff7a3a | GLOW,
}
export const pick = (arr: number[], h: number): number => arr[Math.floor(h * arr.length) % arr.length]

// --- Shared parts -------------------------------------------------------------------------------

/**
 * Coursed ashlar on a wall face in the x/y plane. Courses have their own heights and a slight tilt
 * each (settled, not leaning), blocks vary in width, stand proud by different amounts, have
 * chipped corners, and a few are missing or replaced. Returns relief (+z) and colour.
 */
export function ashlar(x: number, y: number, seed: number, pal: number[] = C.stone): { rel: number; c: number } {
  let y0 = 0
  let row = 0
  let ch = 0.22
  for (; row < 40; row++) {
    ch = 0.17 + hash(row, seed, 1) * 0.14
    const tilt = (hash(row, seed, 2) - 0.5) * 0.035
    if (y < y0 + ch + tilt * x) break
    y0 += ch
  }
  const tilt = (hash(row, seed, 2) - 0.5) * 0.035
  const fy = y - y0 - tilt * x
  const w = 0.3 + hash(row, seed, 3) * 0.36
  const off = hash(row, seed, 4) * w
  const u = x + off + 40
  const col = Math.floor(u / w)
  const bw = w * (0.8 + hash(row, col, seed) * 0.4)
  const fx = u - col * w
  const gap = 0.018
  if (fy < gap || fx < gap || fx > bw) return { rel: -0.035, c: C.mortar }
  const h = hash(row, col, seed + 9)
  if (h > 0.965) return { rel: -0.07, c: C.dirt }
  const edge = Math.min(fx - gap, bw - fx, fy - gap, ch - fy)
  const chip = hash(row, col, seed + 3) * 0.03
  const bevel = edge < chip + 0.02 ? (chip + 0.02 - edge) * 0.9 : 0
  let c = pick(pal, hash(row, col, seed + 5))
  if (h > 0.92) c = pick(C.stoneDark, hash(row, col, 4))
  const pit = hash(Math.floor(x * 40), Math.floor(y * 40), seed) > 0.93 ? 0.012 : 0
  return { rel: 0.004 + hash(row, col, seed + 1) * 0.03 - bevel - pit, c: shade(c, 0.88 + hash(row, col, seed + 6) * 0.2) }
}

/** Rough rubble walling: irregular rounded stones of many sizes (cheaper, older construction). */
export function rubble(x: number, y: number, seed: number): { rel: number; c: number } {
  const S = 0.16
  let best = 9, second = 9, id = 0
  const gx = Math.floor(x / S), gy = Math.floor(y / (S * 0.8))
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const cx = (gx + a + 0.15 + hash(gx + a, gy + b, seed) * 0.7) * S
    const cy = (gy + b + 0.15 + hash(gx + a, gy + b, seed + 1) * 0.7) * S * 0.8
    const d = Math.hypot((x - cx) * 0.8, y - cy)
    if (d < best) { second = best; best = d; id = (gx + a) * 131 + (gy + b) } else if (d < second) second = d
  }
  const seam = second - best
  if (seam < 0.016) return { rel: -0.03, c: C.mortar }
  const c = pick(C.stone, hash(id, seed, 2))
  return { rel: Math.min(0.03, seam * 0.4) + hash(id, seed, 3) * 0.015, c: shade(c, 0.82 + hash(id, seed, 4) * 0.24) }
}

/** Opening on a wall face: rectangle with optional round head. Returns signed distance in x/y. */
export function opening(x: number, y: number, x0: number, x1: number, y0: number, y1: number, arch: boolean): number {
  const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2
  if (arch && y > y1 - hw) return Math.hypot(x - cx, y - (y1 - hw)) - hw
  return Math.max(Math.abs(x - cx) - hw, y0 - y, y - y1)
}

/** Leaded window glass with warm light behind it. */
export function litGlass(x: number, y: number, bright: number): number {
  const lead = Math.abs(((x * 9) % 1 + 1) % 1 - 0.5) > 0.42 || Math.abs(((y * 7) % 1 + 1) % 1 - 0.5) > 0.42
  if (lead) return 0x1a1410
  return bright > 0.5 ? C.fire : 0xd88a3a | GLOW
}

/** Hanging foliage curtain on a face at z = zf: ragged bottom edge, holes, warm and cool leaves. */
export function ivy(p: V3, x0: number, x1: number, yTop: number, drop: number, zf: number, seed: number): Hit {
  const [x, y, z] = p
  if (x < x0 - 0.1 || x > x1 + 0.1 || y > yTop + 0.12 || y < yTop - drop - 0.4) return MISS
  const edgeX = Math.min(x - x0, x1 - x) / Math.max(0.01, (x1 - x0) / 2)
  const len = drop * (0.35 + 0.65 * fbm(x * 3.2, seed, 0)) * Math.min(1, edgeX * 1.6 + 0.2)
  const strand = Math.abs(((x * 11 + noise(x * 8, y * 2, seed) * 2) % 1 + 1) % 1 - 0.5) < 0.22
  const bottom = yTop - len - (strand ? 0.18 * noise(x * 20, seed, 1) : 0)
  const th = 0.05 + 0.06 * fbm(x * 6, y * 6, seed + 3) * clamp01((y - bottom) / 0.3 + 0.2)
  const dz = z - zf
  const inside = Math.max(bottom - y, y - yTop - 0.06, dz - th, -dz - 0.02, x0 - x, x - x1)
  if (inside > 0) return [inside, 0]
  if (hash(Math.floor(x * 70), Math.floor(y * 70), Math.floor(z * 70) + seed) > 0.8 && dz > th * 0.5) return [0.01, 0]
  const n = fbm(x * 5, y * 5, seed + 7)
  const c = n > 0.66 && hash(Math.floor(x * 14), Math.floor(y * 14), seed) > 0.4 ? pick(C.leafWarm, n) : pick(C.leaf, n * 1.3 - 0.15 + (y - bottom) * 0.08)
  return [inside, shade(c, 0.85 + dz * 2)]
}

/** A clay-tile roof slope: ridge along x at height `ridge`, eave at z = zEave. Tiles in rows with overlap steps. */
export function tileRoof(p: V3, x0: number, x1: number, zRidge: number, ridge: number, zEave: number, slope: number, seed: number, pal: number[], sag = 0.05): Hit {
  const [x, y, z] = p
  if (x < x0 - 0.05 || x > x1 + 0.05) return MISS
  const run = Math.abs(z - zRidge)
  const maxRun = Math.abs(zEave - zRidge)
  if (run > maxRun + 0.05) return MISS
  const t = (x - x0) / (x1 - x0)
  const sagY = -sag * Math.sin(Math.PI * Math.pow(t, 0.8)) - sag * 0.4 * noise(x * 1.5, seed, 0)
  const row = Math.floor(run / 0.13)
  const fr = (run % 0.13) / 0.13
  const tileW = 0.12
  const tc = Math.floor((x + (row % 2) * tileW * 0.5) / tileW)
  const ft = ((x + (row % 2) * tileW * 0.5) / tileW) % 1
  const curve = 0.012 * Math.sin(Math.PI * ft)
  const surf = ridge + sagY - run * slope + fr * 0.03 + curve
  const missing = hash(row, tc, seed) > 0.985
  const d = Math.max(y - surf, surf - 0.1 - y, x0 - x, x - x1, run - maxRun) * 0.7
  if (d > 0) return [d, 0]
  if (run < 0.06) return [d, shade(pick(pal, 0.2), 0.7)]
  if (missing) return [d + (y > surf - 0.04 ? 0.05 : 0), 0x2a1e18]
  let c = pick(pal, hash(row, tc, seed + 2))
  if (hash(row, tc, seed + 4) > 0.88) c = mix(c, 0x4a5236, 0.5)
  const gap = ft < 0.08 ? 0.75 : 1
  return [d, shade(c, (0.8 + fr * 0.3) * gap)]
}

/** Square timber from a to b, half-thickness h, with a gentle bow (not a lean) and grain. */
export function beam(p: V3, a: V3, b: V3, h: number, seed: number, bow = 0): Hit {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const L = Math.hypot(dx, dy, dz)
  const d: V3 = [dx / L, dy / L, dz / L]
  const ax = p[0] - a[0], ay = p[1] - a[1], az = p[2] - a[2]
  const s = ax * d[0] + ay * d[1] + az * d[2]
  if (s < -h - 0.05 || s > L + h + 0.05) return MISS
  const t = clamp01(s / L)
  const px = ax - d[0] * s, py = ay - d[1] * s + bow * Math.sin(Math.PI * t), pz = az - d[2] * s
  const hh = h * (0.92 + 0.16 * noise(s * 3, seed, 0))
  const r = Math.hypot(px, py, pz)
  const dist = Math.max(r * 0.9 - hh, -s - 0.01, s - L - 0.01)
  if (dist > 0) return [dist, 0]
  const base = pick(C.wood, hash(seed, 1, 7))
  const grain = noise(s * 30, (px + py + pz) * 60, seed)
  const end = Math.min(s, L - s) < 0.02
  return [dist, end ? shade(base, 1.3) : shade(base, 0.82 + grain * 0.3)]
}

/** Vertical planks on a face in x/y: boards of uneven length, patched panels, nails. */
export function planks(x: number, y: number, seed: number, horizontal = false): { rel: number; c: number } {
  const [u, v] = horizontal ? [y, x] : [x, y]
  const bw = 0.11
  const board = Math.floor(u / bw)
  const fu = u - board * bw
  const cut = hash(board, seed, 3) * 1.2
  const seg = Math.floor((v + cut) / 0.9)
  if (fu < 0.012) return { rel: -0.02, c: 0x1a120c }
  if (((v + cut) % 0.9) < 0.01) return { rel: -0.01, c: 0x1a120c }
  const patch = noise(x * 1.6, y * 1.6, seed) > 0.68
  let c = pick(C.wood, hash(board, seg, seed))
  if (patch) c = mix(c, 0x6a5a44, 0.35)
  const nail = Math.abs(((v + cut) % 0.9) - 0.05) < 0.012 && Math.abs(fu - bw / 2) < 0.012
  if (nail) return { rel: 0.01, c: C.ironHi }
  const warp = Math.sin((fu / bw) * Math.PI) * 0.008
  return { rel: warp + hash(board, seg, seed + 1) * 0.01, c: shade(c, 0.85 + noise(u * 40, v * 3, seed) * 0.3) }
}

/** Iron fire cage on a bracket: flame and embers. Origin at the cage base. */
export function fireCage(p: V3, seed: number): Hit {
  const [x, y, z] = p
  const r = Math.hypot(x, z)
  if (y > 0.02 && y < 0.24 && r < 0.075) {
    const t = (y - 0.02) / 0.22
    const fr = 0.07 * (1 - t * 0.8) * (0.85 + noise(y * 30, seed, x * 20) * 0.3)
    if (r < fr) return [-0.01, t < 0.4 && r < fr * 0.6 ? C.fireHi : t > 0.7 ? C.ember : C.fire]
  }
  if (y > -0.02 && y < 0.16 && Math.abs(r - 0.085) < 0.012) {
    const bar = Math.floor((Math.atan2(z, x) + 4) * 2.4) % 2 === 0
    if (bar || y < 0.01 || Math.abs(y - 0.15) < 0.012) return [-0.005, C.iron]
  }
  if (y < 0.0 && y > -0.06 && r < 0.09) return [Math.max(r - 0.09, -0.06 - y, y), C.iron]
  return MISS
}

/** Wooden crate with a diagonal brace and iron corners. */
export function crate(p: V3, hx: number, hy: number, hz: number, seed: number): Hit {
  const d = rbox(p, [0, hy, 0], [hx, hy, hz], 0.012)
  if (d > 0) return [d, 0]
  const [x, y, z] = p
  const edge = Math.min(hx - Math.abs(x), hy - Math.abs(y - hy), hz - Math.abs(z)) < 0.025
  const corner = (hx - Math.abs(x) < 0.03 ? 1 : 0) + (hy - Math.abs(y - hy) < 0.03 ? 1 : 0) + (hz - Math.abs(z) < 0.03 ? 1 : 0) >= 2
  if (corner) return [d, C.iron]
  if (edge) return [d, shade(C.wood[2], 0.9)]
  const diag = Math.abs((x / hx) - ((y - hy) / hy)) < 0.12
  const c = diag ? C.wood[4] : pick(C.wood, hash(Math.floor((y + 1) * 14), seed, 1))
  return [d, shade(c, 0.85 + hash(Math.floor(x * 30), Math.floor(y * 30), seed) * 0.15)]
}

export function barrel(p: V3, R: number, Hh: number, seed: number): Hit {
  const [x, y, z] = p
  if (y < -0.01 || y > Hh + 0.01) return [Math.max(-y, y - Hh), 0]
  const t = y / Hh
  const r = R * (0.86 + 0.14 * Math.sin(Math.PI * t))
  const rr = Math.hypot(x, z)
  const hoop = Math.abs(t - 0.14) < 0.035 || Math.abs(t - 0.86) < 0.035
  const d = Math.max(rr - r - (hoop ? 0.01 : 0), -y, y - Hh)
  if (d > 0) return [d, 0]
  if (hoop) return [d, hash(Math.round(Math.atan2(z, x) * 8), seed, 1) > 0.7 ? C.rust : C.iron]
  if (y > Hh - 0.02) return [d, shade(C.wood[2], 0.7)]
  const a = (Math.atan2(z, x) + 4) * 7
  return [d, a % 1 < 0.1 ? 0x24180f : shade(pick(C.wood, hash(Math.floor(a), seed, 2)), 0.95 + hash(Math.floor(a), seed, 3) * 0.3)]
}

export const FLOWERS = [0xc84a3a, 0xe0a040, 0x9a5ab0, 0xe8d8b0, 0xd86a6a]
/** Planter box (timber, iron corners) spilling leaves and flowers. Origin at the box's front-bottom centre. */
export function windowBox(p: V3, hw: number, seed: number): Hit {
  const [x, y, z] = p
  let h: Hit = MISS
  const box = rbox(p, [0, 0.06, -0.08], [hw, 0.06, 0.08], 0.01)
  if (box < h[0]) h = [box, Math.abs(Math.abs(x) - hw) < 0.02 ? C.iron : shade(C.wood[2], 0.8 + hash(Math.floor(y * 40), seed, 1) * 0.2)]
  const leafy = ellipsoid(p, [0, 0.16, -0.06], [hw * 1.05, 0.12, 0.13]) + (fbm(x * 14, y * 14, z * 14 + seed) - 0.5) * 0.08
  const trail = Math.max(Math.abs(z + 0.0) - 0.04, Math.abs(((x * 9 + seed) % 1 + 1) % 1 - 0.5) - 0.18, y - 0.1, -0.18 - y + noise(x * 9, seed, 0) * 0.12, Math.abs(x) - hw)
  const lf = Math.min(leafy, trail)
  if (lf < h[0] && hash(Math.floor(x * 70), Math.floor(y * 70), Math.floor(z * 70)) < 0.86) {
    const flower = hash(Math.floor(x * 22), Math.floor(y * 22), Math.floor(z * 22) + seed) > 0.72 && y > 0.12
    h = [lf, flower ? pick(FLOWERS, hash(Math.floor(x * 22), seed, 3)) : pick(C.leaf, fbm(x * 6, y * 6, seed) + 0.1)]
  }
  return h
}
/** Railing from x0 to x1 at height hgt, top rail and square balusters every 0.11. Base at y = 0. */
export function railing(p: V3, x0: number, x1: number, hgt: number, seed: number): Hit {
  const [x, y, z] = p
  if (x < x0 - 0.05 || x > x1 + 0.05 || y < -0.02 || y > hgt + 0.05 || Math.abs(z) > 0.06) return MISS
  const top = rbox(p, [(x0 + x1) / 2, hgt, 0], [(x1 - x0) / 2 + 0.03, 0.025, 0.035], 0.008)
  const bot = rbox(p, [(x0 + x1) / 2, 0.05, 0], [(x1 - x0) / 2, 0.02, 0.025], 0.005)
  const bx = x0 + Math.round((x - x0) / 0.11) * 0.11
  const bal = rbox(p, [bx, hgt / 2, 0], [0.014, hgt / 2, 0.014], 0.004)
  const d = Math.min(top, bot, bal)
  return [d, d === top ? shade(C.wood[4], 1.05) : shade(pick(C.wood, hash(Math.round(bx * 9), seed, 1)), 0.9)]
}
/** Clothes line between a and b, sagging, with shirts and cloths pegged on it. */
export function laundry(p: V3, a: V3, b: V3, seed: number): Hit {
  const [x, y, z] = p
  const t = (x - a[0]) / (b[0] - a[0])
  if (t < -0.02 || t > 1.02) return MISS
  const ly = a[1] + (b[1] - a[1]) * t - 0.28 * Math.sin(Math.PI * clamp01(t))
  const lz = a[2] + (b[2] - a[2]) * t
  let h: Hit = [Math.hypot(y - ly, z - lz) - 0.01, 0xb8a88a]
  const n = 6
  const i = Math.floor(t * n)
  const ct = (i + 0.5) / n
  const cw = 0.07 + hash(i, seed, 1) * 0.06, chh = 0.14 + hash(i, seed, 2) * 0.14
  const cx = a[0] + (b[0] - a[0]) * ct
  const cly = a[1] + (b[1] - a[1]) * ct - 0.28 * Math.sin(Math.PI * ct)
  const sway = 0.02 * Math.sin((y - cly) * 8 + i)
  const cloth = rbox([x, y, z - sway], [cx, cly - chh / 2, lz], [cw, chh / 2, 0.012], 0.006)
  if (cloth < h[0] && hash(i, seed, 4) > 0.15) h = [cloth, shade(pick([0xb8ae98, 0x8a5a4a, 0x5a6a7a, 0xa89068, 0x6a4a5a], hash(i, seed, 3)), 0.85 + (cly - y) * 0.5)]
  return h
}
export function sack(p: V3, seed: number): Hit {
  const d = ellipsoid(p, [0, 0.13, 0], [0.13, 0.14, 0.11]) + (noise(p[0] * 20, p[1] * 20, seed) - 0.5) * 0.02
  const tie = capsule(p, [0, 0.24, 0], [0, 0.32, 0], 0.03, 0.04)[0]
  const dd = Math.min(d, tie)
  return [dd, dd === tie ? 0x8a6a3a : shade(0xa08a64, 0.8 + noise(p[0] * 30, p[1] * 30, seed) * 0.3)]
}
export function ropeCoil(p: V3): Hit {
  const [x, y, z] = p
  const r = Math.hypot(x, z)
  const layer = Math.floor(y / 0.035)
  if (layer < 0 || layer > 3) return [Math.max(-y, y - 0.14), 0]
  const rr = 0.13 - layer * 0.015
  const d = Math.hypot(r - rr, ((y % 0.035) - 0.0175)) - 0.018
  return [Math.max(d, -y), Math.abs(((Math.atan2(z, x) * 6 + y * 80) % 1 + 1) % 1 - 0.5) > 0.35 ? 0x6a4e2a : 0x9a7a4a]
}
export function pot(p: V3, seed: number, big = false): Hit {
  const s = big ? 1.5 : 1
  const [x, y, z] = p
  const r = Math.hypot(x, z)
  const pd = Math.max(r - (0.06 + y * 0.12) * s, -y, y - 0.12 * s)
  let h: Hit = pd < 0 ? [pd, shade(C.clay[2], 0.85 + (y / 0.12) * 0.2)] : [pd, 0]
  const pl = ellipsoid(p, [0, 0.17 * s, 0], [0.09 * s, 0.1 * s, 0.09 * s]) + (fbm(x * 18, y * 18, z * 18 + seed) - 0.5) * 0.05
  if (pl < h[0]) h = [pl, hash(Math.floor(x * 40), Math.floor(y * 40), seed) > 0.85 ? pick(FLOWERS, hash(seed, 1, 1)) : pick(C.leaf, fbm(x * 8, y * 8, seed))]
  return h
}
/** Iron bracket lantern: arm from the wall (-z) and a glowing cage. Origin at the lantern centre. */
export function wallLantern(p: V3): Hit {
  const arm = Math.min(capsule(p, [0, 0.14, -0.22], [0, 0.14, 0], 0.012, 0.012)[0], capsule(p, [0, 0.14, 0], [0, 0.08, 0], 0.01, 0.01)[0])
  const cage = rbox(p, [0, 0, 0], [0.05, 0.075, 0.05], 0.012)
  const cap = rbox(p, [0, 0.085, 0], [0.065, 0.015, 0.065], 0.008)
  let h: Hit = [arm, C.iron]
  if (cap < h[0]) h = [cap, C.iron]
  if (cage < h[0]) {
    const frame = Math.abs(Math.abs(p[0]) - 0.045) < 0.012 || Math.abs(Math.abs(p[2]) - 0.045) < 0.012 && Math.abs(p[0]) > 0.035
    h = [cage, frame ? C.iron : C.fire]
  }
  return h
}
/** Hanging shop sign: brass bracket from the wall, two chains, a board with a painted emblem. */
export function hangSign(p: V3, emblem: number, board: number): Hit {
  const [x, y, z] = p
  let h: Hit = [capsule(p, [0, 0.42, -0.02], [0, 0.42, 0.5], 0.018, 0.018)[0], C.brass]
  for (const cz of [0.12, 0.42]) {
    const ch = capsule(p, [0, 0.42, cz], [0, 0.28, cz], 0.007, 0.007)[0]
    if (ch < h[0]) h = [ch, C.iron]
  }
  const b = rbox(p, [0, 0.14, 0.27], [0.02, 0.15, 0.2], 0.015)
  if (b < h[0]) {
    const em = Math.hypot((y - 0.14) / 0.08, (z - 0.27) / 0.1) < 1
    const rim = Math.abs(Math.abs(z - 0.27) - 0.18) < 0.02 || Math.abs(Math.abs(y - 0.14) - 0.13) < 0.02
    h = [b, rim ? C.wood[3] : em ? emblem : board]
  }
  void x
  return h
}

/** Striped cloth awning on two iron arms, scalloped edge. Origin: wall top-centre, sloping out along +z. */
export function awning(p: V3, hw: number, out: number, drop: number, stripes: [number, number]): Hit {
  const [x, y, z] = p
  if (z < -0.02 || z > out + 0.05 || Math.abs(x) > hw + 0.04) return MISS
  const t = clamp01(z / out)
  const sy = -drop * t - 0.02 * Math.sin(Math.PI * t)
  const scallop = z > out - 0.06 ? 0.03 * Math.abs(Math.sin(x * 22)) : 0
  const d = Math.max(Math.abs(y - sy) - 0.012, Math.abs(x) - hw, z - out - scallop, -z) * 0.8
  let h: Hit = d < 0 ? [d, shade(Math.floor((x + hw) / 0.12) % 2 ? stripes[0] : stripes[1], 0.85 + (1 - t) * 0.2)] : [d, 0]
  for (const sx of [-hw + 0.03, hw - 0.03]) {
    const arm = capsule(p, [sx, -0.02, 0], [sx, -drop, out], 0.01, 0.01)[0]
    if (arm < h[0]) h = [arm, C.iron]
  }
  return h
}
export function cat(p: V3): Hit {
  let d = ellipsoid(p, [0, 0.07, 0], [0.1, 0.06, 0.06])
  d = smin(d, ellipsoid(p, [0.09, 0.13, 0.0], [0.045, 0.045, 0.045]), 0.03)
  const ears = Math.min(capsule(p, [0.08, 0.16, 0.025], [0.085, 0.2, 0.025], 0.015, 0.004)[0], capsule(p, [0.08, 0.16, -0.025], [0.085, 0.2, -0.025], 0.015, 0.004)[0])
  const tail = capsule(p, [-0.09, 0.06, 0], [-0.16, 0.0, 0.08], 0.015, 0.012)[0]
  const dd = Math.min(d, ears, tail)
  const eye = Math.hypot(p[0] - 0.125, p[1] - 0.14, Math.abs(p[2]) - 0.02) < 0.012
  return [dd, eye ? 0xe8d040 | GLOW : 0x3a3230]
}
/** Iron ladder down the quay wall into the water. Origin at its top. */
export function ladder(p: V3, len: number): Hit {
  const [x, y, z] = p
  if (y > 0.05 || y < -len) return MISS
  const rails = Math.min(Math.hypot(Math.abs(x) - 0.16, z) - 0.015, 9)
  const rungY = Math.round(y / 0.2) * 0.2
  const rung = Math.max(Math.hypot(y - rungY, z) - 0.012, Math.abs(x) - 0.16)
  const d = Math.min(rails, rung)
  return [d, y < -len + 0.3 ? C.rust : C.ironHi]
}
export function bucket(p: V3): Hit {
  const r = Math.hypot(p[0], p[2])
  const d = Math.max(r - 0.075 - p[1] * 0.12, -p[1], p[1] - 0.16)
  const handle = Math.abs(Math.hypot(p[0], p[1] - 0.16) - 0.08) - 0.008
  if (Math.max(handle, Math.abs(p[2]) - 0.008, 0.16 - p[1]) < Math.min(d, 0)) return [Math.max(handle, Math.abs(p[2]) - 0.008), C.iron]
  const band = Math.abs(p[1] - 0.03) < 0.012 || Math.abs(p[1] - 0.13) < 0.012
  return [d, band ? C.iron : shade(C.wood[2], 0.9)]
}

export type F = (p: V3) => Hit
