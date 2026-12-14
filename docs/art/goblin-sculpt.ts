// Reference only (not compiled): the mock library that produced docs/art/goblin-reference.png and eye-styles.png (run from mock/ in a checkout).
// New work should import the shared kit from src/render/sculpt.ts instead of copying these helpers.
import * as THREE from 'three'

// ---------------------------------------------------------------------------
// Sculpted goblin study (style E + MrMustache-style organic shapes + JRPG charm). Not game code.
// Parts are signed-distance shapes (tapered capsules, blended ellipsoids) voxelised finer than
// today's rig, with cavity shading baked into the colours.
// ?view=lineup|face  &w=1200&h=700  &res=72
// ---------------------------------------------------------------------------

const q = new URLSearchParams(location.search)
const RES = Number(q.get('res') ?? 100)
import { heroBody, addOutline } from '../../src/render/rig'

// --- SDF helpers -----------------------------------------------------------------------
export type V3 = [number, number, number]
const len = (x: number, y: number, z: number): number => Math.hypot(x, y, z)
export function ellipsoid(p: V3, c: V3, r: V3): number {
  const k0 = len((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2])
  return (k0 - 1) * Math.min(r[0], r[1], r[2])
}
/** Tapered capsule from a (radius ra) to b (radius rb). Returns [distance, t along the bone]. */
export function capsule(p: V3, a: V3, b: V3, ra: number, rb: number, squash: V3 = [1, 1, 1]): [number, number] {
  const px = (p[0] - a[0]) / squash[0], py = (p[1] - a[1]) / squash[1], pz = (p[2] - a[2]) / squash[2]
  const bx = (b[0] - a[0]) / squash[0], by = (b[1] - a[1]) / squash[1], bz = (b[2] - a[2]) / squash[2]
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)))
  return [len(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t), t]
}
export function rbox(p: V3, c: V3, h: V3, r: number): number {
  const qx = Math.abs(p[0] - c[0]) - h[0] + r, qy = Math.abs(p[1] - c[1]) - h[1] + r, qz = Math.abs(p[2] - c[2]) - h[2] + r
  return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
}
export function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
export function hash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/** Field: distance (negative inside) and the colour at that point. */
export type Field = (p: V3) => [number, number]

export function sculpt(field: Field, min: V3, max: V3, outline = q.has('outline')): THREE.Mesh {
  const s = 1 / RES
  const nx = Math.ceil((max[0] - min[0]) * RES), ny = Math.ceil((max[1] - min[1]) * RES), nz = Math.ceil((max[2] - min[2]) * RES)
  const cells = new Map<number, number>()
  const id = (x: number, y: number, z: number): number => (x + 2) + (y + 2) * 1024 + (z + 2) * 1048576
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) {
    const p: V3 = [min[0] + (x + 0.5) * s, min[1] + (y + 0.5) * s, min[2] + (z + 0.5) * s]
    const [d, c] = field(p)
    if (d <= 0) cells.set(id(x, y, z), c)
  }
  const FACES: [V3, number[][]][] = [
    [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
    [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
    [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
    [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
  ]
  const pos: number[] = [], nor: number[] = [], col: number[] = []
  const tmp = new THREE.Color()
  const order = [0, 1, 2, 0, 2, 3]
  for (const [key, hex] of cells) {
    const x = (key % 1024) - 2, y = (Math.floor(key / 1024) % 1024) - 2, z = Math.floor(key / 1048576) - 2
    let exposed = false
    for (const [n] of FACES) if (!cells.has(id(x + n[0], y + n[1], z + n[2]))) { exposed = true; break }
    if (!exposed) continue
    // Cavity shading: voxels in creases (many filled neighbours) darken; ridges lighten a touch.
    let filled = 0
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) if (cells.has(id(x + a, y + b, z + c))) filled++
    const cav = THREE.MathUtils.clamp(1.12 - (filled / 125) * 0.4, 0.86, 1.06)
    const grain = 1 + (hash(x, y, z) - 0.5) * 0.03
    tmp.setHex(hex).multiplyScalar(cav * grain)
    for (const [n, quad] of FACES) {
      if (cells.has(id(x + n[0], y + n[1], z + n[2]))) continue
      for (const i of order) {
        const qv = quad[i]
        pos.push(min[0] + (x + qv[0]) * s, min[1] + (y + qv[1]) * s, min[2] + (z + qv[2]) * s)
        nor.push(n[0], n[1], n[2])
        col.push(tmp.r, tmp.g, tmp.b)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  const mesh = new THREE.Mesh(geo, heroBody())
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (outline) addOutline(mesh)
  return mesh
}

// --- The goblin ------------------------------------------------------------------------
/** Eye style mock: a = small bead, b = almond with coloured iris, c = heavy-lidded slit. */
export const EYE = q.get('eye') ?? 'b'
function eyeStyle(style: string, ex: number, ey: number, sx: number): number | null {
  if (style === 'a') {
    if (Math.hypot(ex - sx * 0.005, ey - 0.008) < 0.0055) return 0xfff4d8
    return Math.hypot(ex / 0.015, ey / 0.019) < 1 ? 0x2a1a10 : null
  }
  if (style === 'c') {
    const r = Math.hypot(ex / 0.026, ey / 0.02)
    if (ey > 0.003 && ey < 0.013 && Math.abs(ex) < 0.029) return 0x4a6e26 // heavy upper lid
    if (r < 1 && ey <= 0.003) {
      if (Math.hypot(ex - sx * 0.011, ey + 0.002) < 0.005) return 0xfff4d0
      return Math.abs(ex) < 0.005 ? 0x2a140a : 0xf0c040
    }
    return null
  }
  const t = ey - sx * ex * 0.25
  const h = 0.018 * Math.sqrt(Math.max(0, 1 - (ex / 0.029) ** 2))
  if (t > h && t < h + 0.008 && Math.abs(ex) < 0.027) return 0x3e5a22 // upper lid crease
  if (Math.abs(t) > h) return null
  if (Math.hypot(ex - sx * 0.006, ey - 0.007) < 0.005) return 0xfff4d8
  if (Math.abs(ex) < 0.007) return 0x3a1a0c
  if (Math.abs(ex) < 0.015) return 0xd89030
  return 0xe6dab6
}

export const C = {
  skin: 0x86b64c, skinLo: 0x5e8a34, skinHi: 0xa6d064, blush: 0xd88a62, lip: 0x3a2418,
  white: 0xf4f0e0, iris: 0xf0b830, pupil: 0x2a140c, brow: 0x3a4a1c, hair: 0x2e2014,
  tunic: 0xc8783a, tunicLo: 0x8a4a20, vest: 0x7a5232, vestHi: 0x94683e, belt: 0x3e2a1a, brass: 0xe0b44a,
  pants: 0x6a7448, wrap: 0xd8c8a0, wrapLo: 0xb0a07a, shoe: 0x5e3a22, shoeHi: 0x7c5030,
  scarf: 0xc8342a, scarfHi: 0xe85a3a, steel: 0xc8d0d8, steelLo: 0x8a96a4,
}

const PELVIS_Y = 0.283
const THIGH = 0.1, SHIN = 0.095, UPPER = 0.11, FORE = 0.1

export interface Goblin { root: THREE.Group; j: Record<string, THREE.Group> }

function joint(name: string, parent: THREE.Object3D, x: number, y: number, z: number, j: Record<string, THREE.Group>): THREE.Group {
  const g = new THREE.Group()
  g.name = name
  g.position.set(x, y, z)
  parent.add(g)
  j[name] = g
  return g
}

function head(): THREE.Group {
  const g = new THREE.Group()
  const field: Field = (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    // Soft-cornered box skull and a narrower muzzle: flat planes, bevelled edges (MrMustache), plus a short pointed nose.
    let d = smin(rbox(p, [0, 0.105, 0], [0.098, 0.09, 0.088], 0.05), ellipsoid(p, [0, 0.1, 0.0], [0.108, 0.1, 0.098]), 0.03)
    d = smin(d, rbox(p, [0, 0.045, 0.022], [0.084, 0.045, 0.072], 0.032), 0.02)
    d = Math.min(d, capsule(p, [0, 0.09, 0.08], [0, 0.052, 0.168], 0.026, 0.014)[0], ellipsoid(p, [0, 0.05, 0.168], [0.02, 0.018, 0.018]))
    // Hair tuft on top: a few swept spikes.
    let hairD = 1
    for (const [hx, hz, tip] of [[-0.02, -0.01, [-0.05, 0.25, -0.04]], [0.015, 0, [0.02, 0.24, -0.06]], [0.04, -0.02, [0.07, 0.22, -0.05]]] as [number, number, V3][]) {
      hairD = Math.min(hairD, capsule(p, [hx, 0.18, hz], tip, 0.022, 0.005)[0])
    }
    if (hairD < d && hairD <= 0) return [hairD, C.hair]
    d = Math.min(d, hairD)
    if (d > 0) return [d, C.skin]
    // Paint.
    const front = z > 0.06
    if (front) {
      for (const sx of [-1, 1]) {
        const ex = x - sx * 0.044, ey = y - 0.108
        if (z > 0.075) {
          const e = eyeStyle(EYE, ex, ey, sx)
          if (e !== null) return [d, e]
        }
        // Brows: thick, angled up at the outer end (cheeky).
        const by = 0.16 + (ax - 0.02) * 0.45
        if (Math.sign(x) === sx && ax > 0.012 && ax < 0.08 && Math.abs(y - by) < 0.008 && z > 0.075) return [d, C.brow]
      }
      // Wide grin, curling up at the corners, with two little tusks.
      const gy = 0.026 + (ax * ax) * 8
      if (ax < 0.066 && Math.abs(y - gy) < 0.006 && z > 0.07) return [d, C.lip]
      if (Math.abs(ax - 0.035) < 0.007 && y > gy - 0.003 && y < gy + 0.016 && z > 0.07) return [d, C.white]
      if (Math.hypot(ax - 0.072, y - 0.07) < 0.016 && z > 0.07) return [d, C.blush]
    }
    if (y < 0.03) return [d, C.skinLo]
    if (y > 0.17 && hash(Math.round(x * 300), Math.round(y * 300), Math.round(z * 300)) > 0.8) return [d, C.skinLo]
    return [d, C.skin]
  }
  g.add(sculpt(field, [-0.13, -0.02, -0.12], [0.13, 0.27, 0.2]))
  // Big swept ears, pink inside, a brass ring in the left one.
  for (const sx of [-1, 1]) {
    const ear: Field = (p) => {
      const [dd, t] = capsule(p, [sx * 0.085, 0.11, -0.01], [sx * 0.24, 0.16, -0.06], 0.04, 0.006, [1, 1, 0.45])
      const inner = p[2] > -0.02 + t * -0.03 && t > 0.15 && t < 0.85 && dd < -0.006
      const ring = sx > 0 && Math.abs(Math.hypot(p[0] - sx * 0.15, p[1] - 0.105) - 0.013) < 0.004 && Math.abs(p[2] + 0.035) < 0.01
      if (ring) return [-1, C.brass]
      return [dd, inner ? C.blush : t > 0.9 ? C.skinLo : C.skin]
    }
    g.add(sculpt(ear, sx < 0 ? [-0.26, 0.05, -0.1] : [0.06, 0.05, -0.1], sx < 0 ? [-0.06, 0.2, 0.04] : [0.26, 0.2, 0.04]))
  }
  return g
}

/** A limb hanging down local y from a to b: a rounded square section tapering from ra to rb. */
function limb(a: V3, b: V3, ra: number, rb: number, paint: (t: number, p: V3) => number, pad = 0.06): THREE.Mesh {
  const L = a[1] - b[1]
  const field: Field = (p) => {
    const t = THREE.MathUtils.clamp((a[1] - p[1]) / L, 0, 1)
    const hw = ra + (rb - ra) * t
    const d = rbox(p, [0, (a[1] + b[1]) / 2, 0], [hw, L / 2 + hw * 0.4, hw * 0.95], hw * 0.55)
    return [d, paint(t, p)]
  }
  const min: V3 = [Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.min(a[2], b[2]) - pad]
  const max: V3 = [Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, Math.max(a[2], b[2]) + pad]
  return sculpt(field, min, max)
}

export function buildGoblin(): Goblin {
  const j: Record<string, THREE.Group> = {}
  const root = new THREE.Group()
  root.scale.setScalar(Number(q.get('scale') ?? 1.22))
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  // Hips: breeches with a tunic hem over them.
  pelvis.add(sculpt((p) => {
    const d = rbox(p, [0, -0.005, 0], [0.1, 0.062, 0.074], 0.04)
    return [d, p[1] > 0.02 ? C.tunic : C.pants]
  }, [-0.12, -0.08, -0.09], [0.12, 0.08, 0.09]))
  const waist = joint('waist', pelvis, 0, 0.01, 0, j)
  // Torso: a little pot belly under a narrow chest; tunic, laced leather vest, belt, satchel strap.
  waist.add(sculpt((p) => {
    const [x, y, z] = p
    let d = rbox(p, [0, 0.07, 0.012], [0.104, 0.075, 0.084], 0.05)
    d = smin(d, rbox(p, [0, 0.16, -0.004], [0.11, 0.05, 0.07], 0.04), 0.04)
    if (d > 0) return [d, C.tunic]
    const ax = Math.abs(x)
    if (y < 0.025) return [d, ax < 0.015 && z > 0.05 ? C.brass : C.belt]
    // Satchel strap from the left shoulder to the right hip.
    if (Math.abs(y - (0.13 + x * 1.3)) < 0.012 && (z > 0.02 || z < -0.03)) return [d, C.belt]
    // Open vest: leather at the sides and back, tunic showing in a V down the front with lacing.
    const vOpen = z > 0.02 && ax < 0.02 + (y - 0.03) * 0.3
    if (vOpen) return [d, Math.abs(Math.sin(y * 200)) < 0.3 && ax < 0.02 ? C.wrap : (y > 0.18 ? C.skin : C.tunic)]
    return [d, hash(Math.round(x * 90), Math.round(y * 90), Math.round(z * 90)) > 0.85 ? C.vestHi : C.vest]
  }, [-0.14, -0.02, -0.11], [0.14, 0.23, 0.11]))
  // Satchel on the right hip.
  const satchel = sculpt((p) => {
    const d = ellipsoid(p, [0, 0, 0], [0.025, 0.035, 0.04])
    return [d, p[1] > 0.015 ? C.vestHi : C.vest]
  }, [-0.04, -0.05, -0.05], [0.04, 0.05, 0.05])
  satchel.position.set(0.112, 0.03, 0.01)
  waist.add(satchel)
  // Scarf round the neck with a knot.
  const neck = joint('neck', waist, 0, 0.205, 0.005, j)
  neck.add(sculpt((p) => {
    let d = ellipsoid(p, [0, 0.005, 0], [0.07, 0.03, 0.06])
    d = smin(d, ellipsoid(p, [-0.035, -0.01, 0.05], [0.022, 0.025, 0.018]), 0.015)
    return [d, Math.abs(Math.sin(p[0] * 120 + p[1] * 60)) < 0.25 ? C.scarfHi : C.scarf]
  }, [-0.08, -0.04, -0.07], [0.08, 0.04, 0.08]))
  // Scarf tails hanging at the back.
  const tail = sculpt((p) => {
    const [d] = capsule(p, [0, 0, 0], [0.01, -0.09, -0.02], 0.016, 0.012, [1.4, 1, 0.5])
    return [d, p[1] < -0.08 ? C.scarfHi : C.scarf]
  }, [-0.04, -0.12, -0.05], [0.05, 0.03, 0.03])
  tail.position.set(-0.03, 0.0, -0.06)
  tail.rotation.x = 0.3
  neck.add(tail)
  const hd = joint('head', neck, 0, 0.02, 0, j)
  hd.add(head())
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    const sh = joint(`shoulder${n}`, waist, side * 0.122, 0.17, 0, j)
    sh.add(limb([0, 0.01, 0], [0, -UPPER, 0], 0.036, 0.03, (t) => (t < 0.25 ? C.vest : C.skin)))
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    el.add(limb([0, 0, 0], [0, -FORE, 0], 0.032, 0.028, (t, p) => (t > 0.45 ? (Math.sin(p[1] * 260 + p[0] * 40) > 0 ? C.wrap : C.wrapLo) : C.skin)))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    // Hand: a soft mitten with a thumb, slightly oversized.
    wr.add(sculpt((p) => {
      let d = rbox(p, [0, -0.032, 0.004], [0.026, 0.036, 0.029], 0.015)
      d = smin(d, capsule(p, [0, -0.015, 0.02], [0, -0.04, 0.042], 0.012, 0.009)[0], 0.012)
      return [d, p[1] < -0.055 ? C.skinLo : C.skin]
    }, [-0.04, -0.08, -0.04], [0.04, 0.01, 0.06]))
    const hip = joint(`hip${n}`, pelvis, side * 0.056, -0.03, 0, j)
    hip.add(limb([0, 0.01, 0], [0, -THIGH, 0], 0.047, 0.038, (t, p) => (t > 0.85 && Math.sin(p[0] * 300) > 0 ? C.wrap : C.pants)))
    const kn = joint(`knee${n}`, hip, 0, -THIGH, 0, j)
    kn.add(limb([0, 0, 0], [0, -SHIN, 0], 0.036, 0.03, (t, p) => (t > 0.55 ? (Math.sin(p[1] * 280) > 0 ? C.wrap : C.wrapLo) : C.skin)))
    const an = joint(`ankle${n}`, kn, 0, -SHIN, 0, j)
    // Pointed shoe with a curled toe.
    an.add(sculpt((p) => {
      let d = capsule(p, [0, -0.025, -0.02], [0, -0.035, 0.085], 0.03, 0.016, [1, 0.75, 1])[0]
      d = smin(d, ellipsoid(p, [0, -0.012, 0.105], [0.01, 0.013, 0.01]), 0.012)
      d = Math.max(d, -(p[1] + 0.058))
      return [d, p[1] < -0.05 ? 0x3a2414 : p[1] > -0.012 ? C.shoeHi : C.shoe]
    }, [-0.04, -0.07, -0.06], [0.04, 0.01, 0.13]))
  }
  // A slim dagger in the right hand: steel with a fuller, brass guard, wrapped grip.
  const dagger = sculpt((p) => {
    const [x, y, z] = p
    if (y < 0.06 && y > -0.01 && Math.abs(x) < 0.009 && Math.abs(z) < 0.008) return [-1, Math.sin(y * 400) > 0 ? C.belt : C.vest]
    if (y >= 0.06 && y < 0.075 && Math.abs(x) < 0.03 && Math.abs(z) < 0.009) return [-1, C.brass]
    const w = 0.016 * (1 - Math.max(0, (y - 0.075) / 0.2) ** 2)
    if (y >= 0.075 && y < 0.28 && Math.abs(x) < w && Math.abs(z) < 0.007) return [-1, Math.abs(x) < 0.004 ? C.steelLo : C.steel]
    return [1, 0]
  }, [-0.035, -0.015, -0.012], [0.035, 0.285, 0.012])
  dagger.rotation.x = Math.PI / 2 - 0.3
  dagger.position.set(0, -0.04, 0.02)
  j.wristR.add(dagger)
  return { root, j }
}

export type Pose = Partial<Record<string, [number, number, number]>>
export function pose(g: Goblin, p: Pose, hips = 0): void {
  for (const [k, r] of Object.entries(p)) if (r && g.j[k]) g.j[k].rotation.set(r[0], r[1], r[2])
  g.j.pelvis.position.y = PELVIS_Y + hips
}

// Swagger idle: weight on the left leg, hand on hip, dagger twirled low, head cocked.
export const IDLE: Pose = {
  pelvis: [0, 0.15, 0.06], waist: [0.18, -0.1, -0.05], neck: [-0.1, 0.1, 0.12], head: [-0.05, 0.15, 0.08],
  shoulderL: [0.1, 0, 0.75], elbowL: [-2.0, 0.3, 0], wristL: [0, 0, 0.3],
  shoulderR: [-0.35, 0, -0.25], elbowR: [-0.9, 0, 0], wristR: [0.2, 0, 0],
  hipL: [-0.05, 0, 0.05], kneeL: [0.1, 0, 0], ankleL: [-0.05, 0, -0.05],
  hipR: [-0.3, 0.3, -0.2], kneeR: [0.25, 0, 0], ankleR: [0.05, 0, 0.15],
}
// Monogon-style lunge: wide stance, full extension, body twisted into the stab.
export const LUNGE: Pose = {
  pelvis: [0, -0.5, 0], waist: [0.35, -0.35, 0], neck: [-0.2, 0.2, 0], head: [-0.15, 0.25, 0.05],
  shoulderR: [-1.5, 0.15, -0.1], elbowR: [-0.2, 0, 0], wristR: [1.35, 0, 0],
  shoulderL: [0.7, 0, 0.55], elbowL: [-0.9, 0, 0], wristL: [0, 0, -0.3],
  hipR: [-1.0, 0, -0.05], kneeR: [0.85, 0, 0], ankleR: [0.1, 0, 0],
  hipL: [0.55, 0, 0.15], kneeL: [0.55, 0, 0], ankleL: [-0.35, 0, 0],
}
