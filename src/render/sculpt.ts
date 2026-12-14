import { BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils, Mesh, type Object3D } from 'three'
import { RENDER } from './config'
import { addOutline, heroBody } from './rig'

// ---------------------------------------------------------------------------
// The character design language's sculpting kit (docs/ART-STYLE.md). Heroes, villagers and
// monsters are built from signed-distance shapes (soft-cornered boxes, tapered limbs, blended
// blobs) voxelised at RENDER.sculpt.res, with cavity shading baked into the vertex colours.
// A part is a Field: for a point in the part's local space, the distance to its surface
// (negative inside) and the colour there.
// ---------------------------------------------------------------------------

export type V3 = [number, number, number]
export type Field = (p: V3) => [number, number]

const len = (x: number, y: number, z: number): number => Math.hypot(x, y, z)

/** Ellipsoid centred on c with radii r. */
export function ellipsoid(p: V3, c: V3, r: V3): number {
  const k = len((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2])
  return (k - 1) * Math.min(r[0], r[1], r[2])
}

/** Box centred on c with half-size h and corner radius r: flat planes, bevelled edges. The base shape of the style. */
export function rbox(p: V3, c: V3, h: V3, r: number): number {
  const qx = Math.abs(p[0] - c[0]) - h[0] + r
  const qy = Math.abs(p[1] - c[1]) - h[1] + r
  const qz = Math.abs(p[2] - c[2]) - h[2] + r
  return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
}

/** Tapered capsule from a (radius ra) to b (radius rb), optionally squashed per axis. Returns [distance, t along a→b]. */
export function capsule(p: V3, a: V3, b: V3, ra: number, rb: number, squash: V3 = [1, 1, 1]): [number, number] {
  const px = (p[0] - a[0]) / squash[0], py = (p[1] - a[1]) / squash[1], pz = (p[2] - a[2]) / squash[2]
  const bx = (b[0] - a[0]) / squash[0], by = (b[1] - a[1]) / squash[1], bz = (b[2] - a[2]) / squash[2]
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)))
  return [len(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t), t]
}

/** Smooth union: blends two shapes over distance k (cheeks into skull, belly into chest). */
export function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

export function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}

const FACES: [V3, number[][]][] = [
  [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
  [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
  [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
]

const cache = new Map<string, BufferGeometry>()

/**
 * A repaint: drawn colour → colour to show. Parts are voxelised once in their reference colours,
 * then each look (skin, class colour, kit tier) gets a copy that shares positions and normals and
 * only swaps the vertex colours, so a street of heroes costs one voxelisation per part.
 */
export type Tint = ReadonlyMap<number, number>

/** Per-vertex drawn colour and the baked cavity and grain factor, kept so a part can be repainted. */
interface Paint {
  hex: Uint32Array
  k: Float32Array
  used: Set<number>
}
const paints = new WeakMap<BufferGeometry, Paint>()
const variants = new Map<string, BufferGeometry>()
let active: Tint | null = null
let resNow: number | null = null

/** Voxels per local unit for parts built now: RENDER.sculpt.res unless withRes set another. */
export function sculptRes(): number {
  return resNow ?? RENDER.sculpt.res
}

/** Build parts inside `fn` at `res` voxels per local unit (a bulky species can go coarser). */
export function withRes<T>(res: number, fn: () => T): T {
  const before = resNow
  resNow = res
  try {
    return fn()
  } finally {
    resNow = before
  }
}

/** Build parts inside `fn` repainted by `tint` (null or empty for the colours as drawn). */
export function withTint<T>(tint: Tint | null, fn: () => T): T {
  const before = active
  active = tint && tint.size ? tint : null
  try {
    return fn()
  } finally {
    active = before
  }
}

function repaint(base: BufferGeometry, key: string, tint: Tint): BufferGeometry {
  const paint = paints.get(base)
  if (!paint) return base
  const swaps = [...tint].filter(([from, to]) => from !== to && paint.used.has(from)).sort((a, b) => a[0] - b[0])
  if (!swaps.length) return base
  const k = `${key}|${swaps.map(([a, b]) => `${a.toString(16)}>${b.toString(16)}`).join(',')}`
  const hit = variants.get(k)
  if (hit) return hit
  const map = new Map(swaps)
  const col = new Float32Array(paint.hex.length * 3)
  const tmp = new Color()
  for (let i = 0; i < paint.hex.length; i++) {
    tmp.setHex(map.get(paint.hex[i]) ?? paint.hex[i]).multiplyScalar(paint.k[i])
    col[i * 3] = tmp.r
    col[i * 3 + 1] = tmp.g
    col[i * 3 + 2] = tmp.b
  }
  const geo = new BufferGeometry()
  const pos = base.getAttribute('position')
  const nor = base.getAttribute('normal')
  if (pos) geo.setAttribute('position', pos)
  if (nor) geo.setAttribute('normal', nor)
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  variants.set(k, geo)
  return geo
}

/** Forget every voxelised part (tests only: they compare builds). */
export function clearSculptCache(): void {
  cache.clear()
  variants.clear()
}

/** Lets a test switch block skipping off to check it changes nothing. */
export const sculptSkip = { on: true }

/** Voxelisation stats, for the performance notes: parts voxelised, their triangles, and the time spent. */
export const sculptStats = { parts: 0, triangles: 0, ms: 0, fieldMs: 0 }

/**
 * Voxelise a field inside the box min..max (local units) into a mesh with the shared hero
 * material. Geometry is cached by key, so give each distinct part a stable key. Inside
 * `withTint` the part is repainted (sharing the cached shape). Set `skip` only for a field
 * that returns a true distance (see voxelise).
 */
export function sculpt(key: string, field: Field, min: V3, max: V3, res: number = sculptRes(), skip = false): Mesh {
  const k = `${key}|${res}`
  let geo = cache.get(k)
  if (!geo) {
    const t0 = performance.now()
    geo = voxelise(field, min, max, res, skip && sculptSkip.on)
    sculptStats.parts += 1
    sculptStats.triangles += (geo.getAttribute('position')?.count ?? 0) / 3
    sculptStats.ms += performance.now() - t0
    cache.set(k, geo)
  }
  if (active) geo = repaint(geo, k, active)
  const mesh = new Mesh(geo, heroBody())
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (RENDER.sculpt.outline) addOutline(mesh)
  return mesh
}

/**
 * Fields that are true distances (they never overstate how far the surface is) may set `skip`:
 * the box is then walked in blocks of SKIP voxels, and blocks whose centre is well clear of the
 * surface are left empty (or filled, deep inside) without evaluating every voxel. Same result,
 * a fraction of the work. Fields that return a flag (±1) instead of a distance must not set it.
 */
const SKIP = 4

/** Voxelise a field into a geometry (positions, normals, vertex colours with cavity and grain baked in). */
export function voxelise(field: Field, min: V3, max: V3, res: number, skip = false): BufferGeometry {
  const s = 1 / res
  const nx = Math.ceil((max[0] - min[0]) * res), ny = Math.ceil((max[1] - min[1]) * res), nz = Math.ceil((max[2] - min[2]) * res)
  // Dense grid with a two-voxel empty border: colour + 1 per filled voxel, 0 for empty.
  const sx = nx + 4, sy = ny + 4
  const grid = new Int32Array(sx * sy * (nz + 4))
  const id = (x: number, y: number, z: number): number => (x + 2) + (y + 2) * sx + (z + 2) * sx * sy
  const tField = performance.now()
  const cell = (x: number, y: number, z: number): void => {
    const [d, c] = field([min[0] + (x + 0.5) * s, min[1] + (y + 0.5) * s, min[2] + (z + 0.5) * s])
    if (d <= 0) grid[id(x, y, z)] = c + 1
  }
  if (skip) {
    // Half the block's diagonal plus a three-voxel margin for paint that nudges the surface.
    const reach = Math.sqrt(3) * (SKIP / 2) * s + 3 * s
    for (let bx = 0; bx < nx; bx += SKIP) for (let by = 0; by < ny; by += SKIP) for (let bz = 0; bz < nz; bz += SKIP) {
      const [d] = field([min[0] + (bx + SKIP / 2) * s, min[1] + (by + SKIP / 2) * s, min[2] + (bz + SKIP / 2) * s])
      const ex = Math.min(nx, bx + SKIP), ey = Math.min(ny, by + SKIP), ez = Math.min(nz, bz + SKIP)
      if (d > reach) continue
      // Deep inside: solid, never seen, so no colour is needed.
      if (d < -reach) {
        for (let x = bx; x < ex; x++) for (let y = by; y < ey; y++) for (let z = bz; z < ez; z++) grid[id(x, y, z)] = 1
        continue
      }
      for (let x = bx; x < ex; x++) for (let y = by; y < ey; y++) for (let z = bz; z < ez; z++) cell(x, y, z)
    }
  } else {
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) cell(x, y, z)
  }
  sculptStats.fieldMs += performance.now() - tField
  const { cavity, cavityMin, cavityMax, grain } = RENDER.sculpt
  const pos: number[] = [], nor: number[] = [], col: number[] = []
  const drawn: number[] = [], factor: number[] = []
  const used = new Set<number>()
  const tmp = new Color()
  const order = [0, 1, 2, 0, 2, 3]
  const faceStep = FACES.map(([n]) => n[0] + n[1] * sx + n[2] * sx * sy)
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) {
    const at = id(x, y, z)
    const v = grid[at]
    if (!v) continue
    if (faceStep.every((step) => grid[at + step])) continue
    const hex = v - 1
    // Cavity shading: voxels in creases (many filled neighbours) darken, ridges lighten a touch.
    let filled = 0
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) if (grid[at + a + b * sx + c * sx * sy]) filled++
    const cav = MathUtils.clamp(1.12 - (filled / 125) * cavity, cavityMin, cavityMax)
    const k = cav * (1 + (hash3(x, y, z) - 0.5) * grain)
    tmp.setHex(hex).multiplyScalar(k)
    used.add(hex)
    FACES.forEach(([n, quad], f) => {
      if (grid[at + faceStep[f]]) return
      for (const i of order) {
        const q = quad[i]
        pos.push(min[0] + (x + q[0]) * s, min[1] + (y + q[1]) * s, min[2] + (z + q[2]) * s)
        nor.push(n[0], n[1], n[2])
        col.push(tmp.r, tmp.g, tmp.b)
        drawn.push(hex)
        factor.push(k)
      }
    })
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  paints.set(geo, { hex: Uint32Array.from(drawn), k: Float32Array.from(factor), used })
  return geo
}

// --- Skeletons -----------------------------------------------------------------------------

/** A sculpted body: its root and the named joints (the same names as the game rig in rig.ts). */
export interface SculptRig {
  root: Group
  j: Record<string, Group>
}

/** Joint rotations (radians about x, y, z) by joint name. */
export type Pose = Partial<Record<string, V3>>

/** Add a named joint (an empty pivot) under `parent` at (x, y, z) and record it in `j`. */
export function joint(name: string, parent: Object3D, x: number, y: number, z: number, j: Record<string, Group>): Group {
  const g = new Group()
  g.name = name
  g.position.set(x, y, z)
  parent.add(g)
  j[name] = g
  return g
}

/** `sculpt` for a field that returns a true distance, so empty and solid blocks can be skipped (see voxelise). */
export function sculptDistance(key: string, field: Field, min: V3, max: V3): Mesh {
  return sculpt(key, field, min, max, sculptRes(), true)
}

/** A limb hanging down local y from a to b: a rounded-square section tapering from half-width ra to rb. */
export function limb(key: string, a: V3, b: V3, ra: number, rb: number, paint: (t: number, p: V3) => number, pad = 0.06): Mesh {
  const L = a[1] - b[1]
  const field: Field = (p) => {
    const t = MathUtils.clamp((a[1] - p[1]) / L, 0, 1)
    const hw = ra + (rb - ra) * t
    return [rbox(p, [0, (a[1] + b[1]) / 2, 0], [hw, L / 2 + hw * 0.4, hw * 0.95], hw * 0.55), paint(t, p)]
  }
  const lo: V3 = [Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.min(a[2], b[2]) - pad]
  const hi: V3 = [Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, Math.max(a[2], b[2]) + pad]
  return sculpt(key, field, lo, hi, sculptRes(), true)
}

/**
 * Eye language (docs/ART-STYLE.md). (ex, ey) is the point relative to the eye centre on a face looking down +z,
 * `side` is -1 or 1 so the glint mirrors, `k` scales the eye (1 = goblin-size head at res 100).
 * Each returns a colour, or null where the point is not part of the eye.
 */
/** Almond (humans, friendly races): cream almond tilted up at the outer corner, coloured iris, dark pupil, glint, lid crease. */
export function eyeAlmond(ex: number, ey: number, side: number, iris: number, crease: number, k = 1): number | null {
  const t = ey - side * ex * 0.25
  const h = 0.018 * k * Math.sqrt(Math.max(0, 1 - (ex / (0.029 * k)) ** 2))
  if (t > h && t < h + 0.008 * k && Math.abs(ex) < 0.027 * k) return crease
  if (Math.abs(t) > h) return null
  if (Math.hypot(ex - side * 0.006 * k, ey - 0.007 * k) < 0.005 * k) return 0xfff4d8
  if (Math.abs(ex) < 0.007 * k) return 0x3a1a0c
  if (Math.abs(ex) < 0.015 * k) return iris
  return 0xe6dab6
}

/** Slit (goblins, monsters): heavy upper lid over a glowing iris with a slit pupil and a small glint. */
export function eyeSlit(ex: number, ey: number, side: number, iris: number, lid: number, k = 1): number | null {
  if (ey > 0.003 * k && ey < 0.013 * k && Math.abs(ex) < 0.029 * k) return lid
  if (Math.hypot(ex / (0.026 * k), ey / (0.02 * k)) < 1 && ey <= 0.003 * k) {
    if (Math.hypot(ex - side * 0.011 * k, ey + 0.002 * k) < 0.005 * k) return 0xfff4d0
    return Math.abs(ex) < 0.005 * k ? 0x2a140a : iris
  }
  return null
}

/** Bead (tiny creatures): small dark-brown eye with one warm glint. */
export function eyeBead(ex: number, ey: number, side: number, k = 1): number | null {
  if (Math.hypot(ex - side * 0.005 * k, ey - 0.008 * k) < 0.0055 * k) return 0xfff4d8
  return Math.hypot(ex / (0.015 * k), ey / (0.019 * k)) < 1 ? 0x2a1a10 : null
}
