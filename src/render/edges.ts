import { hd } from './kesh/art'
import type { SeasonId } from '../data/weather'
import { put, U, type Stamp } from './blocks'
import { CANAL, PLOTS } from './buildings'
import { besideCanal } from './canal'
import { hash } from './hash'
import { RENDER } from './config'
import type { FlameSpot } from './flames'

/** The inner faces of the two town walls, in world units. The cobbles run right up to them. */
export function streetBounds(): { left: number; right: number } {
  const last = PLOTS[PLOTS.length - 1]
  return { left: PLOTS[0].x - RENDER.edges.leftPad, right: last.x + last.w + RENDER.edges.rightPad }
}

function leafTones(season: SeasonId, snowy: boolean): readonly number[] {
  const spec = RENDER.edges
  if (snowy || season === 'winter') return spec.leavesWinter
  if (season === 'autumn') return spec.leavesAutumn
  if (season === 'spring') return spec.leavesSpring
  return spec.leavesSummer
}

function pick(list: readonly number[], a: number): number {
  return list[Math.floor(a * list.length) % list.length]
}

/**
 * An old gnarled tree that has pushed up through the cobbles: a twisting trunk that leans and kinks,
 * crooked branches, sparse clumps of leaves, roots over the ground, and heaved, cracked setts around it.
 * Block units.
 */
export function gnarledTree(out: Stamp[], x: number, z: number, size: number, seed: number, leaves: readonly number[]): void {
  const spec = RENDER.edges
  // Heaved cobbles: tilted-up setts at odd heights with dark earth in the cracks.
  put(out, x - size * 0.3, 0, z - size * 0.22, size * 0.6, 0.45, size * 0.44, spec.earth, { roughness: 1 })
  for (let k = 0; k < 14; k++) {
    const a = hash(seed, 300 + k) * Math.PI * 2
    const r = size * (0.12 + hash(seed, 320 + k) * 0.18)
    const lift = 0.6 + hash(seed, 340 + k) * 1.4
    put(out, x + Math.cos(a) * r - 1.2, 0, z + Math.sin(a) * r * 0.7 - 1, 2.4, lift, 2, pick(spec.stones, hash(seed, 360 + k)), { roughness: 1 })
  }
  // Roots snaking out over the stones.
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + hash(seed, 380 + k)
    let rx = x
    let rz = z
    for (let s = 0; s < 4; s++) {
      rx += Math.cos(a) * 1.6
      rz += Math.sin(a) * 1.2
      const t = 2.2 - s * 0.45
      put(out, rx - t / 2, 0, rz - t / 2, t, 1.6 - s * 0.3, t, s % 2 ? spec.barkDark : spec.bark)
    }
  }
  // The trunk: thick stacked chunks that wander and kink as they climb.
  const height = size * (0.62 + hash(seed, 1) * 0.2)
  const steps = 9
  let tx = x
  let tz = z
  let lean = (hash(seed, 2) - 0.5) * 1.6
  const top: [number, number, number][] = []
  for (let s = 0; s < steps; s++) {
    const t = Math.max(2, size * 0.2 * (1 - s / (steps + 3)))
    const h = height / steps + 0.2
    const y = (s * height) / steps
    put(out, tx - t / 2, y, tz - t / 2, t, h, t, (s + seed) % 3 === 0 ? spec.barkDark : spec.bark)
    // Burls and knots.
    if (hash(seed, 20 + s) > 0.6) put(out, tx - t / 2 - 0.6, y + h * 0.3, tz - 0.6, 1.2, 1.4, 1.2, spec.barkDark)
    if (hash(seed, 40 + s) > 0.7) lean = -lean * 0.8
    tx += lean + (hash(seed, 60 + s) - 0.5) * 1.1
    tz += (hash(seed, 80 + s) - 0.5) * 0.6
    if (s >= steps - 4) top.push([tx, y + h, tz])
  }
  // Crooked branches: short chains that turn as they go, ending in sparse leaf clumps.
  const branches = 4 + Math.floor(hash(seed, 5) * 2)
  for (let b = 0; b < branches; b++) {
    const [bx0, by0, bz0] = top[b % top.length]
    let bx = bx0
    let by = by0
    let bz = bz0
    const dir = b % 2 ? 1 : -1
    for (let s = 0; s < 4; s++) {
      const t = Math.max(1, 1.8 - s * 0.35)
      bx += dir * (1.6 + hash(seed, 100 + b * 7 + s) * 1.6)
      by += 0.6 + hash(seed, 120 + b * 7 + s) * 1.8
      bz += (hash(seed, 140 + b * 7 + s) - 0.5) * 1.6
      put(out, bx - t / 2, by, bz - t / 2, t + 1, t, t, spec.bark)
    }
    const lumps = 2 + Math.floor(hash(seed, 160 + b) * 2)
    for (let k = 0; k < lumps; k++) {
      const r = size * (0.08 + hash(seed, 180 + b * 5 + k) * 0.07)
      const cx = bx + (hash(seed, 200 + b * 5 + k) - 0.5) * r * 2
      const cy = by + (hash(seed, 220 + b * 5 + k) - 0.3) * r
      put(out, cx - r, cy, bz - r * 0.8, r * 2, r * 1.2, r * 1.6, pick(leaves, hash(seed, 240 + b * 5 + k)), { roughness: 1 })
    }
  }
}

/** Coursed stone in a box, block units: courses of blocks in running bond, each a slightly different tone. */
function masonry(out: Stamp[], x0: number, y0: number, z0: number, w: number, h: number, d: number, seed: number): void {
  const spec = RENDER.edges
  const course = 3
  for (let y = y0, row = 0; y < y0 + h; y += course, row++) {
    const ch = Math.min(course, y0 + h - y)
    let z = z0 - (row % 2 ? 2 : 0)
    let n = 0
    while (z < z0 + d) {
      const len = 4 + hash(seed + row, n) * 3
      const a = Math.max(z, z0)
      const b = Math.min(z + len, z0 + d)
      const inset = hash(n, seed + row * 3) * 0.3
      put(out, x0 + inset, y, a, w - inset * 2, ch - 0.15, b - a - 0.15, pick(spec.stones, hash(row * 7 + n, seed)))
      z += len
      n += 1
    }
  }
}

/**
 * A town wall across one end of the street. The street runs out through an arched gate with a
 * half-raised portcullis; a round tower with a slate cap stands behind, and a torch burns at the gate.
 * `inner` is the x of the face that looks onto the street; `side` is -1 for the left end, 1 for the right.
 */
function townWall(out: Stamp[], inner: number, side: -1 | 1, night: boolean, seed: number, baked = false): void {
  const spec = RENDER.edges
  const t = spec.wallThick
  const x0 = side < 0 ? inner - t : inner
  const g0 = spec.gateZ0
  const g1 = spec.gateZ1
  const mid = (g0 + g1) / 2
  const half = (g1 - g0) / 2
  const spring = spec.gateHeight * 0.62
  const rise = spec.gateHeight - spring
  // The baked wall (scripts/arch/townwall.ts) has the masonry, gate, tower and brackets; keep only the light
  // beyond the gate and the torches, which stay live.
  if (baked) {
    gateBeyond(out, x0, t, side, night)
    torches(out, inner, side, night, spring)
    return
  }
  // Solid wall either side of the gate.
  masonry(out, x0, 0, spec.wallFrom, t, spec.wallHeight, g0 - spec.wallFrom, seed)
  masonry(out, x0, 0, g1, t, spec.wallHeight, spec.wallTo - g1, seed + 1)
  // Over the gate: columns that stop at the arch, so the opening is round-topped.
  for (let z = g0; z < g1; z += 2) {
    const u = (z + 1 - mid) / half
    const open = spring + rise * Math.sqrt(Math.max(0, 1 - u * u))
    masonry(out, x0, open, z, t, spec.wallHeight - open, 2, seed + 2 + z)
  }
  // Voussoirs: a ring of lighter stones around the arch, and a keystone.
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI
    const z = mid - Math.cos(a) * (half + 1)
    const y = spring + Math.sin(a) * (rise + 1)
    put(out, x0 - 0.3, y - 1, z - 1.2, t + 0.6, 2.4, 2.4, spec.stones[2])
  }
  put(out, x0 - 0.5, spring + rise, mid - 1.6, t + 1, 3.6, 3.2, spec.stones[2])
  // The way out: the light (left) or darkness (right) beyond the gate, and a portcullis half raised.
  gateBeyond(out, x0, t, side, night)
  const px = x0 + t / 2 - 0.4
  for (let z = g0 + 1.5; z < g1 - 1; z += 3) put(out, px, spring * 0.55, z, 0.8, spring + rise, 0.8, spec.iron, { metalness: 0.4 })
  for (let y = spring * 0.55; y < spec.gateHeight; y += 4) put(out, px, y, g0, 0.8, 0.8, g1 - g0, spec.iron, { metalness: 0.4 })
  for (let z = g0 + 1.5; z < g1 - 1; z += 3) put(out, px + 0.1, spring * 0.55 - 1.2, z + 0.1, 0.6, 1.2, 0.6, spec.iron)
  // Battlements along the top, and a walkway lip on the inner face.
  for (let z = spec.wallFrom; z < spec.wallTo - 2; z += 6) masonry(out, x0, spec.wallHeight, z, t, 4, 3.5, seed + 400 + z)
  put(out, side < 0 ? inner - 0.2 : inner - 0.8, spec.wallHeight - 1, spec.wallFrom, 1, 1, spec.wallTo - spec.wallFrom, spec.stones[3])
  // Round tower behind the street, with arrow slits and a steep slate cap.
  const cx = x0 + t / 2
  const r = spec.towerRadius
  const towerH = spec.wallHeight + 22
  for (let dz = -r; dz < r; dz += 2) {
    const hw = Math.sqrt(Math.max(0, r * r - (dz + 1) * (dz + 1)))
    masonry(out, cx - hw, 0, spec.towerZ + dz, hw * 2, towerH, 2, seed + 600 + dz)
  }
  for (let y = 14; y < towerH - 6; y += 16) put(out, cx - 0.6 + side * -r * 0.7, y, spec.towerZ + r * 0.7, 1.2, 4.5, 1, spec.gateDark)
  for (let k = 0; k < 9; k++) {
    const cr = (r + 1.5) * (1 - k / 9)
    const tone = spec.slate[k % spec.slate.length]
    put(out, cx - cr, towerH + k * 3, spec.towerZ - cr, cr * 2, 3, cr * 2, tone, { roughness: 0.7 })
  }
  put(out, cx - 0.3, towerH + 27, spec.towerZ - 0.3, 0.6, 5, 0.6, spec.iron)
  for (const [fx, z] of torchBrackets(inner, side)) put(out, fx, spring - 2, z, 1.2, 1, 1.2, spec.iron)
  torches(out, inner, side, night, spring)
}

/** Beyond each gate: the bright road out of the city on the left, darkness on the right. Block units. */
function gateBeyond(out: Stamp[], x0: number, t: number, side: -1 | 1, night: boolean): void {
  const spec = RENDER.edges
  const g0 = spec.gateZ0
  const g1 = spec.gateZ1
  if (side < 0) {
    const beyond = night ? spec.gateBeyondNight : spec.gateBeyond
    put(out, x0 - 0.5, 0, g0, 0.5, spec.gateHeight, g1 - g0, beyond, { emissive: beyond, intensity: night ? 0.6 : 1.4, roughness: 1 })
  } else put(out, x0 + t, 0, g0, 0.5, spec.gateHeight, g1 - g0, spec.gateDark, { roughness: 1 })
}

/** A torch on the street side of each gate. The flame itself is animated (flames.ts). Block units. */
function torches(out: Stamp[], inner: number, side: -1 | 1, night: boolean, spring: number): void {
  const spec = RENDER.edges
  for (const [fx, z] of torchBrackets(inner, side)) {
    put(out, fx + 0.2, spring - 1, z + 0.2, 0.8, 2.4, 0.8, spec.wood)
    put(out, fx + 0.2, spring + 1.3, z + 0.2, 0.8, 0.3, 0.8, spec.flame, { emissive: spec.flame, intensity: night ? 1.6 : 0.6 })
  }
}

/** Where the gate torches sit, block units: [x, z] of each bracket. */
function torchBrackets(inner: number, side: -1 | 1): [number, number][] {
  const spec = RENDER.edges
  const fx = side < 0 ? inner + 0.2 : inner - 1.4
  return [[fx, spec.gateZ0 - 3], [fx, spec.gateZ1 + 2]]
}

/** The gate torches' flames, world units. */
export function torchFlames(): FlameSpot[] {
  const spec = RENDER.edges
  const spring = spec.gateHeight * 0.62
  const { left, right } = streetBounds()
  const out: FlameSpot[] = []
  for (const [inner, side] of [[left / U, -1], [right / U, 1]] as const) {
    for (const [fx, z] of torchBrackets(inner, side)) out.push({ x: (fx + 0.6) * U, y: (spring + 1.5) * U, z: (z + 0.6) * U, size: RENDER.flames.torchSize })
  }
  return out
}

function barrel(out: Stamp[], x: number, z: number): void {
  const spec = RENDER.edges
  put(out, x, 0, z, 3, 4, 3, spec.wood)
  put(out, x - 0.2, 0.8, z - 0.2, 3.4, 0.5, 3.4, spec.iron)
  put(out, x - 0.2, 2.8, z - 0.2, 3.4, 0.5, 3.4, spec.iron)
  put(out, x + 0.4, 4, z + 0.4, 2.2, 0.3, 2.2, spec.woodLight)
}

/** Old flagstones with earth in the joints, over a box in block units. Skips the canal. */
function flagstones(out: Stamp[], x0: number, x1: number, z0: number, z1: number, step: number): void {
  const spec = RENDER.edges
  for (const [a, b] of besideCanal(x0 * U, x1 * U)) {
    const bx0 = a / U
    const bx1 = b / U
    put(out, bx0, 0, z0, bx1 - bx0, 0.35, z1 - z0, spec.earth, { roughness: 1 })
    for (let z = z0; z < z1; z += step) {
      for (let x = bx0; x < bx1; x += step) {
        const h = hash(Math.round(x), Math.round(z))
        const w = Math.min(step - 0.5 - h * 0.8, bx1 - x)
        put(out, x + h * 0.3, 0, z + h * 0.2, w, 0.5 + h * 0.15, step - 0.5 - (1 - h) * 0.6, pick(spec.flags, hash(z, x)), { roughness: 1 })
      }
    }
  }
}

/** Where the gnarled trees stand (world units): inside each gate and one on the mill quay. */
export function edgeTrees(): { x: number; z: number; size: number; seed: number; variant: number }[] {
  const { left, right } = streetBounds()
  return [
    { x: left + 3 * U, z: 6 * U, size: 1, seed: 201, variant: 1 },
    { x: right - 3 * U, z: 6 * U, size: 0.9, seed: 202, variant: 2 },
    { x: CANAL.gapEnd - 0.55, z: 1.15, size: 0.8, seed: 203, variant: 3 },
  ]
}

/**
 * The street ends and the ground off the street. No grass: the street is a stronghold. A town wall with
 * a gate closes each end, old flagstones fill the yards, and gnarled trees break through the cobbles.
 */
export function edgeStamps(season: SeasonId, snowy: boolean, night = false, bakedTrees = false, bakedWalls = false): Stamp[] {
  const out: Stamp[] = []
  const spec = RENDER.edges
  const leaves = leafTones(season, snowy)
  const { left, right } = streetBounds()
  const lb = left / U
  const rb = right / U
  const far = spec.reach / U
  // Beyond the walls: packed earth and old paving, mostly out of sight.
  put(out, lb - far, 0, -90, far, 0.35, 220, spec.earth, { roughness: 1 })
  put(out, rb, 0, -90, far, 0.35, 220, spec.earth, { roughness: 1 })
  // The yards behind the street.
  if (!hd) flagstones(out, lb, rb, -40, 12, 6)
  if (!hd) townWall(out, lb, -1, night, 11, bakedWalls)
  if (!hd) townWall(out, rb, 1, night, 21, bakedWalls)
  // Gnarled trees in the cracked cobbles inside each gate, and one on the mill quay.
  if (!bakedTrees) for (const t of edgeTrees()) gnarledTree(out, t.x / U, t.z / U, spec.treeSize * t.size, t.seed, leaves)
  // Box barrels by the gates, only with the old block walls (the baked ones carry their own clutter).
  if (!bakedWalls) {
    barrel(out, lb + 1, 44)
    barrel(out, lb + 1.5, 48)
    barrel(out, rb - 4, 46)
  }
  return out
}
