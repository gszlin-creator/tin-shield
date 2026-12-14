// The city behind the street, in the street's design language at back-row density
// (docs/ART-STYLE.md: mid rows coarser, far rows coarser still, all under depth blur).
// Each "variant" is a block of two to four houses that city.ts strings along a row. No lean:
// unevenness comes from mismatched storey heights, jetties that differ per house, settled
// courses, a broken ruin with a tree out of it, and clutter (laundry, lanterns, window boxes).
// Origin: the block's left edge at x = 0, ground at y = 0, ground-floor front face at z = 0.
import {
  C, GLOW, MISS, U, ashlar, beam, capsule, clamp01, ellipsoid, fbm, hash, ivy, laundry, mix,
  noise, opening, pick, rbox, rubble, shade, smin, tileRoof, wallLantern, windowBox,
  type Hit, type V3,
} from './kit'
import { Building, vox } from './building'

const SLATE = [0x4e5666, 0x46505e, 0x58606e, 0x3e4652, 0x525a64]
const COPPER = [0x4e8a7a, 0x5a9a86, 0x447a6c]
const WASH = [0xb8a688, 0xa89676, 0xc4b08e, 0x9c8c74, 0xb4a07e]
const DEPTH = 1.9
const G = 1.6 // ground storey
const S = 1.3 // upper storeys

type Kind = 'timber' | 'stone' | 'ruin' | 'tower' | 'warehouse'
type Roof = 'eave' | 'gable' | 'cap' | 'dome' | 'none'

interface House {
  x0: number
  w: number
  kind: Kind
  storeys: number
  roof: Roof
  slate?: boolean
  jetty?: number
  chimney?: boolean
  pipe?: boolean
  dormer?: boolean
  lamp?: boolean
  boxes?: boolean
  seed: number
}

interface Extra {
  bridge?: [number, number, number] // x0, x1, y
  laundry?: [number, number, number] // x0, x1, y
}

const BLOCKS: { houses: Omit<House, 'x0'>[]; extra?: Extra }[] = [
  { houses: [
    { w: 2.1, kind: 'timber', storeys: 3, roof: 'eave', jetty: 0.16, chimney: true, boxes: true, seed: 1 },
    { w: 1.8, kind: 'stone', storeys: 4, roof: 'gable', slate: true, lamp: true, seed: 2 },
    { w: 2.3, kind: 'timber', storeys: 3, roof: 'eave', jetty: 0.12, dormer: true, seed: 3 },
  ], extra: { laundry: [2.0, 4.0, G + S * 1.8] } },
  { houses: [
    { w: 1.7, kind: 'tower', storeys: 5, roof: 'cap', slate: true, seed: 4 },
    { w: 2.4, kind: 'timber', storeys: 4, roof: 'gable', jetty: 0.18, boxes: true, lamp: true, seed: 5 },
  ] },
  { houses: [
    { w: 2.6, kind: 'ruin', storeys: 2, roof: 'none', seed: 6 },
    { w: 2.2, kind: 'stone', storeys: 3, roof: 'eave', chimney: true, boxes: true, seed: 7 },
  ] },
  { houses: [
    { w: 1.9, kind: 'timber', storeys: 4, roof: 'gable', jetty: 0.14, seed: 8 },
    { w: 1.6, kind: 'timber', storeys: 3, roof: 'gable', jetty: 0.2, slate: true, boxes: true, seed: 9 },
    { w: 2.2, kind: 'stone', storeys: 5, roof: 'eave', slate: true, chimney: true, seed: 10 },
  ], extra: { bridge: [1.6, 3.6, G + S * 2] } },
  { houses: [
    { w: 3.0, kind: 'warehouse', storeys: 3, roof: 'eave', seed: 11 },
    { w: 2.0, kind: 'timber', storeys: 4, roof: 'gable', jetty: 0.15, pipe: true, seed: 12 },
  ] },
  { houses: [
    { w: 2.0, kind: 'tower', storeys: 4, roof: 'dome', pipe: true, seed: 13 },
    { w: 2.3, kind: 'timber', storeys: 4, roof: 'eave', jetty: 0.14, dormer: true, lamp: true, chimney: true, seed: 14 },
  ] },
  { houses: [
    { w: 1.6, kind: 'stone', storeys: 5, roof: 'gable', slate: true, seed: 15 },
    { w: 2.0, kind: 'ruin', storeys: 1, roof: 'none', seed: 16 },
    { w: 2.1, kind: 'timber', storeys: 3, roof: 'eave', jetty: 0.18, boxes: true, chimney: true, seed: 17 },
  ] },
  { houses: [
    { w: 2.4, kind: 'timber', storeys: 4, roof: 'eave', jetty: 0.12, dormer: true, boxes: true, seed: 18 },
    { w: 1.8, kind: 'stone', storeys: 3, roof: 'gable', pipe: true, lamp: true, seed: 19 },
  ], extra: { laundry: [1.2, 3.3, G + S * 1.4] } },
]

export const BACK_VARIANTS = BLOCKS.length

/** Top of the walls (eaves) for a house. */
const top = (h: House): number => G + S * (h.storeys - 1) + (hash(h.seed, 1, 1) - 0.5) * 0.3

/** Front face z of storey s (jetties step out, per house). */
const front = (h: House, s: number): number => (h.kind === 'timber' ? Math.min(s, 3) * (h.jetty ?? 0) : 0)

function glass(x: number, y: number, seed: number, lit: boolean): number {
  if (lit) return (Math.abs(((x * 8) % 1 + 1) % 1 - 0.5) > 0.4 ? 0x1a1410 : hash(Math.floor(y), seed, 3) > 0.5 ? 0xe0943e : 0xc87a34) | GLOW
  return shade(0x262a34, 0.85 + noise(x * 5, y * 5, seed) * 0.35)
}

/** Window grid for one storey of a house; returns [distance to nearest opening, lit, frame distance]. */
function windows(h: House, x: number, y: number, s: number, x0: number, x1: number, y0: number, y1: number): { d: number; lit: boolean; sill: number } {
  const w = x1 - x0
  const n = Math.max(1, Math.floor(w / 0.85))
  const ww = h.kind === 'warehouse' ? 0.36 : 0.3
  const wh = Math.min(0.62, (y1 - y0) * 0.5)
  let best = 9, lit = false, sill = 9
  for (let i = 0; i < n; i++) {
    if (hash(h.seed, s, i + 40) < 0.18) continue
    const cx = x0 + (i + 0.5) * (w / n) + (hash(h.seed, s, i) - 0.5) * 0.12
    const cy = y0 + (y1 - y0) * 0.5 + (hash(h.seed, s, i + 9) - 0.5) * 0.08
    const tall = hash(h.seed, s, i + 20) > 0.6
    const hh = tall ? wh * 1.2 : wh
    const d = opening(x, y, cx - ww / 2, cx + ww / 2, cy - hh / 2, cy + hh / 2, h.kind === 'stone' && tall)
    if (d < best) { best = d; lit = hash(h.seed, s, i + 30) < 0.38 }
    sill = Math.min(sill, Math.max(Math.abs(x - cx) - ww / 2 - 0.06, Math.abs(y - (cy - hh / 2 - 0.03)) - 0.035))
  }
  return { d: best, lit, sill }
}

/** Walls of one house: stone, timber-framed plaster over a stone ground floor, or a broken ruin. */
function walls(h: House): (p: V3) => Hit {
  const x1 = h.x0 + h.w
  const T = top(h)
  return (p) => {
    const [x, y, z] = p
    if (x < h.x0 - 0.3 || x > x1 + 0.3) return MISS
    let res: Hit = MISS
    for (let s = 0; s < h.storeys; s++) {
      const y0 = s === 0 ? -0.2 : G + S * (s - 1)
      const y1 = s === h.storeys - 1 ? T : G + S * s
      const zf = front(h, s)
      // Each storey's slab, with a little width wobble per floor (settled, not leaning).
      const wob = s === 0 ? 0 : (hash(h.seed, s, 5) - 0.5) * 0.08
      let brk = 0
      if (h.kind === 'ruin') brk = clamp01(fbm(x * 1.6, h.seed, 0) * 1.6 - 0.25) * 1.2 + (noise(x * 6, h.seed, 1) - 0.5) * 0.25
      const yTop = h.kind === 'ruin' && s === h.storeys - 1 ? y1 + 0.6 - brk : y1
      let d = Math.max(-DEPTH - z, z - zf, h.x0 - wob - x, x - x1 - wob, y0 - y, y - yTop)
      // A ruin is a shell: hollow inside, so the tree and the sky show through.
      if (h.kind === 'ruin') d = Math.max(d, -Math.max(-DEPTH + 0.22 - z, z - zf + 0.22, h.x0 + 0.22 - x, x - x1 + 0.22))
      const stoneFloor = s === 0 || h.kind !== 'timber'
      const win = s === 0 && h.kind !== 'ruin'
        ? { d: Math.min(opening(x, y, h.x0 + h.w * 0.62, h.x0 + h.w * 0.62 + 0.55, -0.2, 1.1, true), windows(h, x, y, s, h.x0, h.x0 + h.w * 0.55, 0.1, 1.4).d), lit: hash(h.seed, 0, 31) < 0.4, sill: 9 }
        : windows(h, x, y, s, h.x0 + (h.kind === 'tower' ? 0.3 : 0), x1 - (h.kind === 'tower' ? 0.3 : 0), y0, y1)
      if (win.d < 0) d = Math.max(d, -(z - zf + 0.1))
      if (d > res[0] + 0.02 && res[0] < 0) continue
      let c: number
      if (win.d < 0) {
        const door = s === 0 && x > h.x0 + h.w * 0.6
        c = h.kind === 'ruin' ? 0x1c1814 : door ? shade(pick(C.wood, hash(Math.floor(x * 12), h.seed, 2)), 0.7) : glass(x, y, h.seed + s, win.lit)
      } else if (win.d < 0.06 || win.sill < 0) {
        c = shade(C.stone[5], 1.02)
        d -= 0.025
      } else if (stoneFloor) {
        const a = h.kind === 'ruin' || (h.kind === 'warehouse' && s > 0) ? rubble(x, y, h.seed) : ashlar(x, y, h.seed)
        d -= a.rel * 0.6
        c = shade(a.c, (0.8 + 0.2 * clamp01(y / 1.2)) * (h.kind === 'ruin' && noise(x * 4, y * 4, 3) > 0.62 ? 0.75 : 1))
        if (h.kind === 'ruin' && noise(x * 5, y * 5, h.seed) > 0.66) c = mix(c, pick(C.leaf, noise(x * 9, y * 9, 1)), 0.6)
      } else {
        // Timber frame over plaster: posts at uneven spacing, rails at sill and head, a brace or two.
        const lx = x - h.x0
        const posts = Math.max(2, Math.round(h.w / 0.75))
        const pw = h.w / posts
        const pu = ((lx + (hash(h.seed, s, 7) - 0.5) * 0.2) % pw + pw) % pw
        const ly = y - y0
        const brace = hash(h.seed, s, Math.floor(lx / pw)) > 0.55 && Math.abs((pu / pw) * (y1 - y0) - ly) < 0.06
        const timber = pu < 0.08 || ly < 0.1 || Math.abs(ly - (y1 - y0) * 0.28) < 0.04 || y1 - y < 0.07 || brace
        if (timber) {
          c = shade(pick(C.wood, hash(Math.floor(lx / pw), s, h.seed)), 0.85 + noise(x * 20, y * 3, s) * 0.25)
          d -= 0.03
        } else {
          const n = fbm(x * 2.5, y * 2.5, h.seed)
          c = shade(mix(pick(WASH, hash(h.seed, s, 8)), C.stone[3], clamp01(noise(x * 6, y * 6, 2) - 0.6) * 1.5), 0.86 + n * 0.18)
        }
      }
      res = U(res, [d, c])
    }
    // Jetty beams under each overhang.
    if (h.kind === 'timber') for (let s = 1; s < h.storeys; s++) {
      const yb = G + S * (s - 1)
      res = U(res, beam(p, [h.x0 - 0.06, yb, front(h, s) - 0.05], [x1 + 0.06, yb + 0.02, front(h, s) - 0.05], 0.07, h.seed * 7 + s))
    }
    // Tower: round, with a corbelled ring under the cap, arrow slits, and a door.
    return res
  }
}

function tower(h: House): (p: V3) => Hit {
  const cx = h.x0 + h.w / 2
  const r = h.w * 0.46
  const cz = -r + 0.15
  const T = top(h) + 0.6
  return (p) => {
    const [x, y, z] = p
    const rr = Math.hypot(x - cx, z - cz)
    const ang = Math.atan2(z - cz, x - cx)
    const u = (ang + Math.PI) * r
    const a = ashlar(u, y, h.seed)
    let d = Math.max(rr - r - a.rel * 0.5, -y - 0.2, y - T)
    let c = shade(a.c, 0.82 + clamp01(y / 2) * 0.18)
    // Slits on the street side.
    const facing = Math.abs(x - cx) < 0.09 && z > cz
    const slit = facing && ((y > 1.2 && y < 1.75) || (y > 3.0 && y < 3.6) || (y > 4.6 && y < 5.2))
    if (slit && rr > r - 0.12) {
      d = Math.max(d, -(rr - r + 0.1))
      c = glass(x, y, h.seed, y > 3 && y < 3.6)
    }
    const door = Math.abs(x - cx) < 0.28 && y < 1.15 + Math.sqrt(Math.max(0, 0.08 - (x - cx) ** 2)) && z > cz
    if (door && rr > r - 0.1) { d = Math.max(d, -(rr - r + 0.06)); c = shade(C.wood[1], 0.8) }
    let res: Hit = [d, c]
    const ring = Math.max(rr - r - 0.12, Math.abs(y - T + 0.1) - 0.12)
    if (ring < res[0]) res = [ring, shade(C.stone[5], 0.95 + (Math.floor(u / 0.22) % 2) * 0.08)]
    for (let k = 0; k < 14; k++) {
      const ca = (k / 14) * Math.PI * 2
      const cor = rbox(p, [cx + Math.cos(ca) * (r + 0.06), T - 0.3, cz + Math.sin(ca) * (r + 0.06)], [0.06, 0.08, 0.06], 0.01)
      if (cor < res[0]) res = [cor, C.stone[2]]
    }
    if (h.roof === 'cap') {
      const capH = h.w * 1.9
      const t = (y - T) / capH
      const rc = (r + 0.2) * (1 - t) + 0.02
      const cd = Math.max(rr - rc, T - 0.02 - y, y - T - capH) * 0.6
      if (cd < res[0]) {
        const row = Math.floor((y - T) / 0.13)
        const col = Math.floor(((ang + Math.PI) * rc) / 0.12 + (row % 2) * 0.5)
        res = [cd, shade(pick(SLATE, hash(row, col, h.seed)), 0.8 + ((y - T) % 0.13) * 2.2)]
      }
      const fin = capsule(p, [cx, T + capH - 0.05, cz], [cx, T + capH + 0.45, cz], 0.025, 0.015)[0]
      if (fin < res[0]) res = [fin, C.iron]
      const ball = ellipsoid(p, [cx, T + capH + 0.2, cz], [0.06, 0.06, 0.06])
      if (ball < res[0]) res = [ball, C.brass]
    } else if (h.roof === 'dome') {
      // Copper dome gone green, with brass ribs and a rune-lit lantern on top: the magitech accent.
      const dd = ellipsoid(p, [cx, T, cz], [r + 0.12, r * 1.1, r + 0.12])
      if (dd < res[0] && y > T - 0.02) {
        const rib = Math.abs(((ang * 8) / Math.PI % 1 + 1) % 1 - 0.5) > 0.44
        res = [dd, rib ? C.brass : shade(pick(COPPER, noise(x * 3, y * 3, z * 3)), 0.75 + (y - T) / (r * 2.4))]
      }
      const lan = rbox(p, [cx, T + r * 1.1 + 0.18, cz], [0.14, 0.2, 0.14], 0.03)
      if (lan < res[0]) res = [lan, Math.abs(y - (T + r * 1.1 + 0.18)) < 0.13 && (Math.abs(x - cx) < 0.09 || Math.abs(z - cz) < 0.09) ? C.rune : C.brass]
      const lcap = ellipsoid(p, [cx, T + r * 1.1 + 0.4, cz], [0.18, 0.1, 0.18])
      if (lcap < res[0]) res = [lcap, COPPER[1]]
    }
    return res
  }
}

/** Roof over a house: eaves to the street (ridge along x), or a gable to the street (ridge along z). */
function roof(h: House): (p: V3) => Hit {
  const x1 = h.x0 + h.w
  const T = top(h)
  const zf = front(h, h.storeys - 1)
  const pal = h.slate ? SLATE : C.clay
  if (h.roof === 'eave') {
    const zr = (zf - DEPTH) / 2
    const half = (zf + DEPTH) / 2 + 0.28
    const rise = 1.0 + hash(h.seed, 3, 3) * 0.6
    return (p) => {
      let res = tileRoof(p, h.x0 - 0.18, x1 + 0.18, zr, T + rise, zr + half, rise / half, h.seed, pal, 0.06)
      // Gable-end walls under the slope.
      const [x, y, z] = p
      const g = Math.max(h.x0 - x, x - x1, T - 0.05 - y, y - (T + rise - Math.abs(z - zr) * (rise / half)) + 0.08, -DEPTH - z, z - zf)
      if (g < res[0]) res = [g, shade(pick(WASH, hash(h.seed, 9, 9)), 0.8)]
      if (h.dormer) {
        const dx = x - (h.x0 + h.w * 0.5)
        const dTop = T + 0.85 - Math.abs(dx) * 0.8
        const dorm = Math.max(Math.abs(dx) - 0.38, y - dTop, T - y, z - (zf - 0.25), zr - z)
        if (dorm < res[0]) res = [dorm, Math.abs(dx) < 0.15 && y > T + 0.12 && y < T + 0.5 ? glass(x, y, h.seed, hash(h.seed, 4, 4) < 0.5) : shade(pick(C.wood, 0.4), 0.9)]
        const run = Math.abs(dx)
        const ds = T + 0.95 - run * 0.8
        const dr = Math.max(y - ds, ds - 0.09 - y, run - 0.48, z - (zf - 0.15), zr - z) * 0.7
        if (dr < res[0]) res = [dr, shade(pick(pal, hash(Math.floor(run / 0.12), Math.floor(z / 0.13), h.seed)), 0.85)]
      }
      return res
    }
  }
  // Gable to the street: the ridge runs back from a steep front gable with a barge board.
  const xc = h.x0 + h.w / 2
  const hw = h.w / 2 + 0.16
  const rise = h.w * (0.75 + hash(h.seed, 5, 5) * 0.3)
  return (p) => {
    const [x, y, z] = p
    if (z > zf + 0.3 || z < -DEPTH - 0.2) return MISS
    const run = Math.abs(x - xc)
    const surf = T + rise - run * (rise / hw)
    let res: Hit = MISS
    const d = Math.max(y - surf, surf - 0.12 - y, run - hw, z - (zf + 0.22), -DEPTH - 0.15 - z) * 0.7
    if (d < 0.05) {
      const row = Math.floor(run / 0.13)
      const col = Math.floor(z / 0.12 + (row % 2) * 0.5)
      const edge = z > zf + 0.12
      res = [d, edge ? shade(C.wood[3], 0.9) : shade(pick(pal, hash(row, col, h.seed)), 0.82 + ((run % 0.13) / 0.13) * 0.22)]
    }
    // Gable wall: plaster with an attic window, or stone for stone houses.
    const gw = Math.max(run - h.w / 2, y - surf + 0.1, T - 0.05 - y, z - zf, -DEPTH - z)
    if (gw < res[0]) {
      const attic = opening(x, y, xc - 0.16, xc + 0.16, T + 0.25, T + 0.75, true)
      if (attic < 0) res = [Math.max(gw, -(z - zf + 0.08)), glass(x, y, h.seed + 7, hash(h.seed, 6, 6) < 0.45)]
      else if (h.kind === 'timber') {
        const post = Math.abs(x - xc) < 0.05 || Math.abs(y - T - 0.12) < 0.05
        res = [gw - (post ? 0.03 : 0), post ? C.wood[3] : shade(pick(WASH, hash(h.seed, 7, 7)), 0.88 + fbm(x * 3, y * 3, 1) * 0.15)]
      } else {
        const a = ashlar(x, y, h.seed + 3)
        res = [gw - a.rel * 0.6, a.c]
      }
    }
    return res
  }
}

/** Chimneys, pipes, lamps, window boxes: the clutter that makes a row read as lived in. */
function clutter(h: House): (p: V3) => Hit {
  const x1 = h.x0 + h.w
  const T = top(h)
  return (p) => {
    const [x, y, z] = p
    let res: Hit = MISS
    if (h.chimney) {
      const chx = h.x0 + h.w * (0.2 + hash(h.seed, 8, 2) * 0.6)
      const ch = Math.max(Math.abs(x - chx) - 0.2, Math.abs(z + 1.1) - 0.18, y - T - 2.0, T - y)
      if (ch < res[0]) {
        const r = rubble(x * 1.3, y, h.seed)
        res = [ch - r.rel * 0.4, y > T + 1.9 ? C.stone[5] : r.c]
      }
      const pot = Math.max(Math.hypot(x - chx, z + 1.1) - 0.08, T + 1.95 - y, y - T - 2.25)
      if (pot < res[0]) res = [pot, y > T + 2.18 ? 0x2a1e18 : C.clay[2]]
    }
    if (h.pipe) {
      // A brass steam pipe up the wall with collars, a gauge, and a vent hood at the top.
      const px = x1 - 0.18
      const pz = front(h, h.storeys - 1) + 0.1
      const pipe = capsule(p, [px, 0.3, 0.1], [px, T + 0.8, pz], 0.045, 0.045)[0]
      if (pipe < res[0]) {
        const ring = Math.abs(((y * 2.2) % 1 + 1) % 1 - 0.5) > 0.45
        res = [pipe - (ring ? 0.012 : 0), ring ? C.brassHi : shade(C.brass, 0.7 + noise(y * 6, 0, 2) * 0.35)]
      }
      const hood = ellipsoid(p, [px, T + 0.9, pz], [0.1, 0.08, 0.1])
      if (hood < res[0]) res = [hood, C.brassHi]
      const gauge = Math.max(Math.hypot(x - px + 0.1, y - 1.9) - 0.08, Math.abs(z - 0.17) - 0.02)
      if (gauge < res[0]) res = [gauge, Math.hypot(x - px + 0.1, y - 1.9) < 0.05 ? C.rune : C.brass]
    }
    if (h.lamp) res = U(res, wallLantern([x - (h.x0 + h.w * 0.35), y - 1.75, z - 0.24]))
    if (h.boxes) {
      for (let s = 1; s < h.storeys; s++) {
        if (hash(h.seed, s, 50) < 0.35) continue
        const zf = front(h, s)
        const bx = h.x0 + h.w * (0.25 + hash(h.seed, s, 51) * 0.5)
        res = U(res, windowBox([x - bx, y - (G + S * (s - 1) + 0.3), z - zf - 0.1], 0.24, h.seed + s))
      }
    }
    // Shop awning or bench by the door for the lower houses.
    if (h.kind === 'stone' && h.storeys <= 3) {
      const aw = Math.max(Math.abs(x - (h.x0 + h.w * 0.3)) - 0.5, Math.abs(y - 1.55 + (z - 0.1) * 0.5) - 0.03, z - 0.5, -0.02 - z)
      if (aw < res[0]) res = [aw, Math.floor((x - h.x0) / 0.16) % 2 ? 0xd8c8a0 : 0x8a3a2e]
    }
    return res
  }
}

/** A gnarled tree growing out of a ruin's shell, with ivy spilling over the broken wall. */
function ruinTree(h: House): (p: V3) => Hit {
  const cx = h.x0 + h.w * 0.5
  const s = h.seed
  return (p) => {
    const [x, y, z] = p
    const tw = 0.04 * Math.sin(y * 6 + x * 3)
    let wood = capsule([x + tw, y, z], [cx, 0, -0.9], [cx + 0.25, 1.8, -0.8], 0.22, 0.14)[0]
    wood = smin(wood, capsule([x + tw, y, z], [cx + 0.25, 1.8, -0.8], [cx - 0.2, 3.0, -0.7], 0.14, 0.08)[0], 0.08)
    wood = smin(wood, capsule(p, [cx + 0.2, 2.2, -0.8], [cx + 1.0, 2.9, -0.5], 0.08, 0.04)[0], 0.06)
    let res: Hit = [wood, shade(pick(C.bark, noise(x * 20, y * 5, z * 20)), 0.8 + noise(x * 30, y * 6, 1) * 0.3)]
    let can = 9
    for (const [c, r] of [[[cx - 0.1, 3.2, -0.7], [1.1, 0.55, 0.9]], [[cx + 0.9, 2.9, -0.4], [0.7, 0.4, 0.6]], [[cx - 0.8, 2.7, -0.6], [0.6, 0.35, 0.5]]] as [V3, V3][]) can = smin(can, ellipsoid(p, c, r), 0.25)
    can += (fbm(x * 3 + s, y * 3, z * 3) - 0.5) * 0.3
    if (can < res[0]) {
      const up = clamp01((y - 2.4) / 1.2)
      res = [can, hash(Math.floor(x * 14), Math.floor(y * 14), Math.floor(z * 14)) > 0.93 ? pick(C.leafWarm, up) : shade(pick(C.leaf, up * 0.7 + fbm(x * 4, y * 4, z * 4) * 0.4), 0.8 + up * 0.3)]
    }
    res = U(res, ivy(p, h.x0 + 0.1, h.x0 + h.w * 0.55, G + 0.4, 1.4, 0.04, s))
    return res
  }
}

function bridge(b: [number, number, number]): (p: V3) => Hit {
  const [x0, x1, y0] = b
  return (p) => {
    const [x, y] = p
    if (x < x0 - 0.2 || x > x1 + 0.2) return MISS
    let res: Hit = MISS
    const body = rbox(p, [(x0 + x1) / 2, y0 + 0.45, -0.3], [(x1 - x0) / 2, 0.45, 0.4], 0.02)
    if (body < res[0]) {
      const win = Math.abs(y - y0 - 0.5) < 0.18 && ((((x - x0) / 0.45) % 1) + 1) % 1 > 0.35
      res = [body, win ? glass(x, y, 77, ((x - x0) / 0.45 | 0) % 2 === 0) : shade(pick(C.wood, hash(Math.floor(y * 8), 2, 2)), 0.85 + noise(x * 10, y * 2, 3) * 0.2)]
    }
    res = U(res, beam(p, [x0, y0, 0.12], [x1, y0, 0.12], 0.06, 81, -0.04))
    res = U(res, tileRoof(p, x0 - 0.1, x1 + 0.1, -0.3, y0 + 1.25, 0.22, 0.55, 83, C.clay, 0.04))
    return res
  }
}

export function backRow(variant: number): Building {
  const g = new Building()
  const spec = BLOCKS[(variant - 1) % BLOCKS.length]
  let x = 0
  const houses: House[] = spec.houses.map((h) => {
    const out = { ...h, x0: x }
    x += h.w + (hash(h.seed, 0, 0) > 0.6 ? 0.04 : 0)
    return out
  })
  for (const h of houses) {
    const T = top(h)
    const lo: V3 = [h.x0 - 0.4, -0.25, -DEPTH - 0.4]
    const hiZ = 0.8
    if (h.kind === 'tower') {
      g.add(vox(tower(h), lo, [h.x0 + h.w + 0.4, T + 0.6 + h.w * 2.1 + 0.6, hiZ]))
    } else {
      g.add(vox(walls(h), lo, [h.x0 + h.w + 0.4, T + 0.7, hiZ]))
      if (h.roof !== 'none') g.add(vox(roof(h), [h.x0 - 0.45, T - 0.2, -DEPTH - 0.4], [h.x0 + h.w + 0.45, T + h.w * 1.1 + 1.2, hiZ]))
    }
    g.add(vox(clutter(h), [h.x0 - 0.4, 0, -1.5], [h.x0 + h.w + 0.4, T + 2.4, hiZ]))
    if (h.kind === 'ruin') g.add(vox(ruinTree(h), [h.x0 - 0.8, 0, -DEPTH], [h.x0 + h.w + 1.0, 4.0, 0.4]))
    // Night: the lit windows spill a little light onto their own walls.
    if (hash(h.seed, 0, 31) < 0.4) g.light(0xffa050, 0.9, 1.6, h.x0 + h.w * 0.3, 0.8, 0.5)
    if (h.lamp) g.light(0xffa050, 1.2, 1.8, h.x0 + h.w * 0.35, 1.7, 0.5)
  }
  const ex = spec.extra
  if (ex?.bridge) g.add(vox(bridge(ex.bridge), [ex.bridge[0] - 0.3, ex.bridge[2] - 0.2, -0.8], [ex.bridge[1] + 0.3, ex.bridge[2] + 1.4, 0.4]))
  if (ex?.laundry) {
    const [a, b, y] = ex.laundry
    g.add(vox((p) => laundry(p, [a, y, 0.35], [b, y + 0.1, 0.35], 5), [a - 0.1, y - 0.9, 0.1], [b + 0.1, y + 0.3, 0.6]))
  }
  return g
}

/**
 * Far skyline pieces beyond the wall (variants): a slate-capped bell tower, a golem-stone stack
 * with a rune crown, and a tall-roofed hall with a lantern spire. Coarse: they live in the haze.
 * Origin: centre of the base, front at z = 0.
 */
export function spire(variant: number): Building {
  const g = new Building()
  const v = ((variant - 1) % 3) + 1
  const seed = 200 + variant
  if (v === 1) {
    const h: House = { x0: -1.1, w: 2.2, kind: 'tower', storeys: 7, roof: 'cap', slate: true, seed }
    g.add(vox(tower(h), [-1.6, -0.25, -2.6], [1.6, top(h) + 6.5, 0.6]))
  } else if (v === 2) {
    // Golem-stone stack: rough blocks set back as they rise, a glowing rune band near the top.
    g.add(vox((p) => {
      const [x, y, z] = p
      let res: Hit = MISS
      let w = 1.4
      let y0 = 0
      for (let k = 0; k < 5; k++) {
        const hh = 1.8 - k * 0.15
        const tw = (hash(k, seed, 1) - 0.5) * 0.3
        const d = rbox([x - tw, y, z + 1], [0, y0 + hh / 2, 0], [w, hh / 2, w * 0.8], 0.1)
        if (d < res[0]) {
          const a = ashlar(x * 0.6, y * 0.6, seed + k, C.golem)
          const band = Math.abs(y - (y0 + hh * 0.5)) < 0.08 && k >= 3
          res = [d - a.rel, band ? C.rune : a.c]
        }
        y0 += hh
        w *= 0.8
      }
      const crown = ellipsoid(p, [0, y0 + 0.4, -1], [0.35, 0.6, 0.35])
      if (crown < res[0]) res = [crown, C.runeLo]
      return res
    }, [-1.7, -0.1, -2.4], [1.7, 9.5, 0.4]))
  } else {
    const h: House = { x0: -1.6, w: 3.2, kind: 'stone', storeys: 4, roof: 'gable', slate: true, seed }
    g.add(vox(walls(h), [-2, -0.25, -DEPTH - 0.4], [2, top(h) + 0.7, 0.8]))
    g.add(vox(roof(h), [-2.1, top(h) - 0.2, -DEPTH - 0.4], [2.1, top(h) + 4.5, 0.8]))
    const t: House = { x0: 0.6, w: 0.9, kind: 'tower', storeys: 6, roof: 'cap', slate: true, seed: seed + 1 }
    g.add(vox(tower(t), [0.1, -0.25, -1.4], [2.0, top(t) + 3, 0.4]))
  }
  return g
}

/**
 * A stretch of the city wall: rubble curtain with merlons, a round tower at one end, ivy and a tree
 * rooted in the wall walk. Strung end to end by city.ts. Origin: left end, ground, front face z = 0.
 */
export function wallStretch(variant: number): Building {
  const g = new Building()
  const seed = 300 + variant
  const L = 8
  const H = 3.4
  g.add(vox((p) => {
    const [x, y, z] = p
    const r = rubble(x, y, seed)
    const batter = Math.max(0, 1 - y / 1.2) * 0.25
    let d = Math.max(-x, x - L, -y - 0.2, y - H, z - r.rel * 0.5 - batter, -1.4 - z)
    // Merlons along the top, some broken away.
    const mx = ((x % 0.7) + 0.7) % 0.7
    const broken = hash(Math.floor(x / 0.7), seed, 2) > 0.8
    const mer = Math.max(-x, x - L, H - 0.05 - y, y - H - (broken ? 0.15 : 0.45), Math.abs(mx - 0.35) - 0.2, z, -0.35 - z)
    let c = shade(r.c, 0.78 + 0.22 * clamp01(y / H))
    if (noise(x * 2, y * 2, seed) > 0.62) c = mix(c, pick(C.leaf, noise(x * 9, y * 9, 1)), 0.55)
    if (mer < d) { d = mer; c = shade(pick(C.stone, hash(Math.floor(x / 0.7), 3, seed)), 0.95) }
    let res: Hit = [d, c]
    res = U(res, ivy(p, 2.2 + hash(variant, 1, 1) * 2, 3.6 + hash(variant, 1, 1) * 2, H - 0.1, 1.8, 0.05, seed))
    return res
  }, [-0.1, -0.25, -1.5], [L + 0.1, H + 0.6, 0.5]))
  const t: House = { x0: -1.1, w: 2.2, kind: 'tower', storeys: 4, roof: hash(variant, 2, 2) > 0.5 ? 'cap' : 'none', slate: true, seed: seed + 1 }
  g.add(vox(tower(t), [-1.6, -0.25, -2.4], [1.6, top(t) + 5, 0.6]))
  if (variant % 2 === 0) {
    const ru: House = { x0: 4.5, w: 2.4, kind: 'ruin', storeys: 1, roof: 'none', seed: seed + 2 }
    g.add(vox(ruinTree(ru), [3.7, H - 1.0, -1.8], [7.9, H + 3.2, 0.4]))
  }
  return g
}
