import { Group, MeshBasicMaterial, type Mesh } from 'three'
import { capsule, ellipsoid, hash3, joint, limb, rbox, sculpt, sculptDistance, smin, type SculptRig, type V3 } from '../sculpt'
import type { SpeciesDef } from './kit'

// ---------------------------------------------------------------------------
// Stonebound (docs/ART-STYLE.md).
// Living stone, the biggest race (tanks): a boulder trunk, layered shoulder slabs, a small blocky
// head sunk between them with glowing slits under a heavy brow, huge fists on oversized forearms,
// short stump legs. Cracks glow cyan, moss and lichen sit on the top surfaces, crystals grow out.
// Kit: one rusted iron band across the chest with a carved brass rune plate, and an iron cestus
// over the right fist (the weapon). Authored in local units (≈1.48 tall); the figure scales the root.
// ---------------------------------------------------------------------------

const C = {
  stone: 0x767e8c, stoneWarm: 0x8c8882, stoneCool: 0x5c687c, stoneLo: 0x50545e, seam: 0x4c4e56,
  moss: 0x5e8a36, mossHi: 0x7eaa46, lichen: 0xaab474,
  glow: 0xa8fbff, glowMid: 0x4ad8ec, glowLo: 0x2a8a9e,
  crystal: 0x2aa8c4, crystalHi: 0x72e0f4,
  iron: 0x5e4a40, rust: 0xa45a30, rustHi: 0xc87a44, brass: 0xc8964a, brassLo: 0x8e6430,
  steel: 0xb8c0c8, steelLo: 0x7a848e,
}

const PELVIS_Y = 0.45
const THIGH = 0.17, SHIN = 0.14, UPPER = 0.24, FORE = 0.3

// --- Helpers ---------------------------------------------------------------------------

/** Point p in the frame of a box centred on c and rotated by (rx, ry, rz). */
function local(p: V3, c: V3, rx: number, ry: number, rz: number): V3 {
  let x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]
  // Undo z, then y, then x rotation.
  let cs = Math.cos(-rz), sn = Math.sin(-rz)
  ;[x, y] = [x * cs - y * sn, x * sn + y * cs]
  cs = Math.cos(-ry); sn = Math.sin(-ry)
  ;[x, z] = [x * cs + z * sn, -x * sn + z * cs]
  cs = Math.cos(-rx); sn = Math.sin(-rx)
  ;[y, z] = [y * cs - z * sn, y * sn + z * cs]
  return [x, y, z]
}
/** A tilted slab: a soft-cornered box rotated about its centre. */
function slab(p: V3, c: V3, h: V3, r: number, rx = 0, ry = 0, rz = 0): number {
  return rbox(local(p, c, rx, ry, rz), [0, 0, 0], h, r)
}

/** Smooth value noise in 0..1 at cell size s. */
function vnoise(p: V3, s: number): number {
  const x = p[0] / s, y = p[1] / s, z = p[2] / s
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z)
  const fx = x - x0, fy = y - y0, fz = z - z0
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz)
  let n = 0
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) {
    n += hash3(x0 + a, y0 + b, z0 + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)
  }
  return n
}

/** A glowing crack drawn as a 2D polyline on the face of a part looking down +z (or ±x). */
interface Crack { axis: 'z' | 'x' | '-z'; pts: [number, number][]; w: number }
function crackDist(p: V3, k: Crack): number {
  const [u, v] = k.axis === 'x' ? [p[2], p[1]] : [p[0], p[1]]
  if (k.axis === 'z' && p[2] < 0) return 99
  if (k.axis === '-z' && p[2] > 0) return 99
  let best = 99
  for (let i = 0; i < k.pts.length - 1; i++) {
    const [ax, ay] = k.pts[i], [bx, by] = k.pts[i + 1]
    const dx = bx - ax, dy = by - ay
    const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)))
    best = Math.min(best, Math.hypot(u - ax - dx * t, v - ay - dy * t))
  }
  return best / k.w
}

/**
 * Paint living stone: warm and cool grey patches, a darker underside, glowing cracks with a halo,
 * moss and lichen on surfaces that face up. `shape` is the part's distance function (for the up test).
 */
/** Moss patches: how close to a top edge, the noise cell, how much each part's bias counts, and the cut-off. */
const MOSS = { edge: 0.045, cell: 0.045, bias: 0.5, over: 0.63 }

function stonePaint(p: V3, shape: (p: V3) => number, cracks: Crack[], lowY: number, mossBias = 0): number {
  for (const k of cracks) {
    const c = crackDist(p, k)
    if (c < 1) return C.glow
    if (c < 2.2) return C.glowLo
  }
  // Moss: small cushions on the top edges only (open above, solid below, the top falling away
  // close by), so the stone reads first and the green is an accent.
  const up = shape([p[0], p[1] + 0.024, p[2]]) > 0 && shape([p[0], p[1] - 0.03, p[2]]) < 0
  if (up) {
    const r = MOSS.edge, y = p[1] - 0.02
    const edge = shape([p[0] + r, y, p[2]]) > 0 || shape([p[0] - r, y, p[2]]) > 0 || shape([p[0], y, p[2] + r]) > 0 || shape([p[0], y, p[2] - r]) > 0
    const m = vnoise(p, MOSS.cell) + mossBias * MOSS.bias
    if (edge && m > MOSS.over) return vnoise(p, 0.022) > 0.62 ? C.mossHi : C.moss
  }
  if (hash3(Math.round(p[0] * 55), Math.round(p[1] * 55), Math.round(p[2] * 55)) > 0.985 && p[1] > lowY + 0.05) return C.lichen
  if (p[1] < lowY) return C.stoneLo
  const n = vnoise([p[0] + 3.1, p[1], p[2]], 0.1)
  return n > 0.62 ? C.stoneWarm : n < 0.36 ? C.stoneCool : C.stone
}

/** A crystal cluster: tapered hexagon-ish prisms from a base point. */
function crystals(p: V3, base: V3, tips: V3[], r: number): [number, number] {
  let best = 1, hi = false
  for (const tip of tips) {
    const [d, t] = capsule(p, base, tip, r, r * 0.15, [1, 1, 1])
    if (d < best) { best = d; hi = t > 0.55 || p[0] - base[0] > 0 }
  }
  return [best, hi ? C.crystalHi : C.crystal]
}

// --- Parts -----------------------------------------------------------------------------

/** Iron band from the left shoulder down to the right hip, in torso space. */
const bandY = (x: number): number => 0.4 + x * 0.85

function torsoShape(p: V3): number {
  let d = rbox(p, [0, 0.22, 0.02], [0.24, 0.2, 0.21], 0.1)
  d = smin(d, rbox(p, [0, 0.47, 0.02], [0.3, 0.2, 0.24], 0.11), 0.1)
  d = smin(d, rbox(p, [0, 0.64, -0.1], [0.22, 0.15, 0.17], 0.13), 0.08)
  // Weathered front slabs, kept as hard unions so their edges read as separate stones.
  d = Math.min(d, slab(p, [0.12, 0.5, 0.18], [0.15, 0.15, 0.08], 0.04, -0.12, 0.08, 0.1))
  d = Math.min(d, slab(p, [-0.13, 0.47, 0.17], [0.15, 0.17, 0.08], 0.04, -0.08, -0.1, -0.07))
  d = Math.min(d, slab(p, [0.02, 0.2, 0.16], [0.18, 0.13, 0.08], 0.05, 0.15, 0, 0.05))
  // Back slab with a ridge.
  d = Math.min(d, slab(p, [0, 0.5, -0.24], [0.2, 0.2, 0.07], 0.04, 0.2, 0, 0.06))
  return d
}

const TORSO_CRACKS: Crack[] = [
  { axis: 'z', pts: [[-0.21, 0.62], [-0.16, 0.54], [-0.19, 0.46], [-0.12, 0.38], [-0.14, 0.31]], w: 0.008 },
  { axis: 'z', pts: [[0.19, 0.27], [0.13, 0.2], [0.16, 0.12], [0.1, 0.06]], w: 0.008 },
  { axis: '-z', pts: [[0.1, 0.66], [0.04, 0.55], [0.09, 0.45], [0.02, 0.35]], w: 0.008 },
]

function torso(): Mesh {
  return sculptDistance('stonebound-torso', (p) => {
    const [x, y, z] = p
    let d = torsoShape(p)
    // The iron band, proud of the stone, and the rune plate riveted onto it at the front.
    const inBand = Math.abs(y - bandY(x)) < 0.034
    if (inBand) d = Math.min(d, torsoShape(p) - 0.016)
    const plate = slab(p, [0.0, 0.405, 0.285], [0.07, 0.085, 0.03], 0.018, -0.1, 0, 0)
    d = Math.min(d, plate)
    // Moss cushions on top grow a little proud.
    if (d > 0.012) return [d, C.stone]
    if (plate <= 0.002 && plate <= d + 0.004) {
      const lp = local(p, [0, 0.405, 0.285], -0.1, 0, 0)
      const lx = lp[0], ly = lp[1]
      const rune = (Math.abs(lx) < 0.009 && Math.abs(ly) < 0.06) || (Math.abs(Math.abs(lx) - (0.03 - (ly - 0.03) * 0.6)) < 0.009 && ly > 0.0 && ly < 0.06) || (Math.abs(Math.abs(lx) - 0.028) < 0.008 && ly < -0.01 && ly > -0.06)
      if (lp[2] > 0.018) return [plate, rune ? C.glow : C.brass]
      if (Math.abs(lx) > 0.055 || Math.abs(ly) > 0.07) return [plate, C.brassLo]
      return [plate, C.brass]
    }
    if (inBand && d < torsoShape(p) + 0.001) {
      const along = x / 0.75
      const rivet = Math.abs(Math.abs(y - bandY(x)) - 0.0) < 0.012 && Math.abs(((along * 9) % 1 + 1) % 1 - 0.5) < 0.12
      if (rivet) return [d - 0.006, C.rustHi]
      return [d, Math.abs(y - bandY(x)) > 0.024 ? C.iron : vnoise(p, 0.04) > 0.55 ? C.rustHi : C.rust]
    }
    const col = stonePaint(p, torsoShape, TORSO_CRACKS, 0.1, 0.05)
    if (col === C.moss || col === C.mossHi) d -= 0.008
    // Pebbles sitting in the moss on the upper back.
    if (y > 0.62 && z < 0 && hash3(Math.round(x * 30), Math.round(y * 30), Math.round(z * 30)) > 0.9 && col !== C.moss) return [d, C.stoneCool]
    return [d, col]
  }, [-0.38, -0.06, -0.33], [0.38, 0.82, 0.34])
}

function pelvisPart(): Mesh {
  const shape = (p: V3): number => smin(rbox(p, [0, -0.02, 0], [0.23, 0.09, 0.18], 0.07), slab(p, [0, -0.05, 0.12], [0.18, 0.07, 0.07], 0.04, 0.2), 0.04)
  return sculptDistance('stonebound-pelvis', (p) => {
    const d = shape(p)
    return [d, stonePaint(p, shape, [], -0.06)]
  }, [-0.28, -0.13, -0.22], [0.28, 0.09, 0.22])
}

/** The eye slit in head space: [inside, near the core, glint] for a point on the face plane. */
function eyeSlitAt(x: number, y: number): [boolean, boolean, boolean] {
  for (const s of [-1, 1]) {
    const ex = x - s * 0.058, ey = y - 0.118
    // Inner corners tucked down under the brow: a determined look.
    const t = ey - s * ex * 0.16
    const h = 0.016 * Math.sqrt(Math.max(0, 1 - (ex / 0.04) ** 2))
    if (Math.abs(ex) < 0.04 && Math.abs(t) < h) {
      return [true, Math.abs(t) < h * 0.55 && Math.abs(ex) < 0.03, Math.hypot(ex - s * 0.014, ey - 0.004) < 0.0065]
    }
  }
  return [false, false, false]
}

let glowMat: MeshBasicMaterial | null = null
/** Unlit vertex colours: the eye glow ignores the light so it reads as a light source. */
function glowMaterial(): MeshBasicMaterial {
  if (!glowMat) glowMat = new MeshBasicMaterial({ vertexColors: true })
  return glowMat
}

const FACE_Z = 0.115
function head(): Group {
  const g = new Group()
  const brow = (p: V3, side: number): number => slab(p, [side * 0.062, 0.163, 0.118], [0.078, 0.025, 0.036], 0.012, 0.15, 0, side * 0.24)
  const shape = (p: V3): number => {
    let d = rbox(p, [0, 0.115, 0], [0.128, 0.105, FACE_Z], 0.04)
    // A boulder jaw, wider than the skull, no mouth: just a seam where it meets the skull.
    d = smin(d, rbox(p, [0, 0.04, 0.008], [0.142, 0.052, FACE_Z + 0.004], 0.03), 0.025)
    d = Math.min(d, brow(p, -1), brow(p, 1))
    return d
  }
  g.add(sculpt('stonebound-head', (p) => {
    const [x, y, z] = p
    let d = shape(p)
    // Crystal sprouting from the top-left of the skull, leaning back.
    const [cd, cc] = crystals(p, [0.07, 0.19, -0.04], [[0.11, 0.31, -0.08], [0.05, 0.28, -0.1], [0.13, 0.26, -0.02]], 0.022)
    if (cd < d && cd <= 0) return [cd, cc]
    d = Math.min(d, cd)
    if (d > 0.01) return [d, C.stone]
    if (z > FACE_Z - 0.03) {
      const [inEye] = eyeSlitAt(x, y)
      // Sockets are carved two voxels deep; the glow mesh fills them.
      if (inEye) return z > FACE_Z - 0.018 ? [1, C.stone] : [d, C.seam]
      const [rim] = eyeSlitAt(x * 0.86, y + (y > 0.118 ? -0.006 : 0.006))
      if (rim && z > FACE_Z - 0.01) return [d, C.seam]
      // Jaw seam, glowing faintly at the centre.
      if (Math.abs(y - 0.072 - Math.abs(x) * 0.1) < 0.005 && Math.abs(x) < 0.11) return [d, Math.abs(x) < 0.025 ? C.glowMid : C.seam]
    }
    const col = stonePaint(p, shape, [{ axis: 'x', pts: [[0.1, 0.02], [0.05, 0.06], [0.06, 0.1], [0.0, 0.15]], w: 0.006 }], 0.0, y > 0.19 ? 0.3 : -1)
    if (col === C.moss || col === C.mossHi) d -= 0.008
    return [d, col]
  }, [-0.16, -0.02, -0.13], [0.16, 0.33, 0.16]))
  const eyes = sculpt('stonebound-eyes', (p) => {
    const [inEye, core, glint] = eyeSlitAt(p[0], p[1])
    if (!inEye || p[2] < FACE_Z - 0.022 || p[2] > FACE_Z - 0.008) return [1, 0]
    return [-1, glint ? 0xffffff : core ? 0xd8ffff : 0x48e4f4]
  }, [-0.11, 0.09, FACE_Z - 0.03], [0.11, 0.15, FACE_Z])
  eyes.material = glowMaterial()
  eyes.castShadow = false
  g.add(eyes)
  return g
}

function shoulderSlab(side: number): Mesh {
  const shape = (p: V3): number => {
    let d = slab(p, [side * 0.04, 0.03, 0], [0.16, 0.07, 0.16], 0.04, 0.05, 0, side * -0.4)
    d = Math.min(d, slab(p, [side * -0.03, 0.11, -0.02], [0.11, 0.05, 0.12], 0.035, -0.08, 0, side * -0.18))
    return d
  }
  return sculptDistance(`stonebound-shoulder${side}`, (p) => {
    let d = shape(p)
    if (side > 0) {
      const [cd, cc] = crystals(p, [0.0, 0.14, -0.04], [[0.04, 0.33, -0.1], [-0.04, 0.29, -0.08], [0.1, 0.27, -0.02], [-0.0, 0.25, 0.04]], 0.028)
      if (cd < d && cd <= 0) return [cd, cc]
      d = Math.min(d, cd)
    } else {
      // Pebbles in the moss on the right shoulder.
      for (const [px, pz, r] of [[-0.06, 0.04, 0.026], [0.0, -0.06, 0.02], [-0.11, -0.04, 0.018]]) {
        const pd = ellipsoid(p, [px, 0.165, pz], [r, r * 0.8, r])
        if (pd <= 0 && pd < d) return [pd, C.stoneWarm]
        d = Math.min(d, pd)
      }
    }
    if (d > 0.01) return [d, C.stone]
    const col = stonePaint(p, shape, [{ axis: 'z', pts: [[side * 0.14, 0.06], [side * 0.08, 0.03], [side * 0.04, 0.06]], w: 0.006 }], -0.02, 0.2)
    if (col === C.moss || col === C.mossHi) d -= 0.01
    return [d, col]
  }, [-0.22, -0.08, -0.2], [0.22, 0.36, 0.2])
}

function fist(side: number): Mesh {
  const shape = (p: V3): number => {
    let d = rbox(p, [0, -0.12, 0.01], [0.155, 0.12, 0.15], 0.055)
    // Knuckle stones along the bottom front.
    for (const kx of [-0.096, -0.032, 0.032, 0.096]) d = Math.min(d, rbox(p, [kx, -0.205, 0.085], [0.03, 0.045, 0.07], 0.016))
    // Thumb block on the inner side.
    d = smin(d, rbox(p, [side * -0.14, -0.1, 0.08], [0.04, 0.065, 0.05], 0.02), 0.02)
    return d
  }
  return sculptDistance(`stonebound-fist${side}`, (p) => {
    const d = shape(p)
    if (d > 0) return [d, C.stone]
    // Finger seams between the knuckle stones, and a dark ring where the fist meets the wrist.
    if (p[2] > 0.04 && p[1] < -0.12 && [-0.064, 0, 0.064].some((sx) => Math.abs(p[0] - sx) < 0.006)) return [d, C.seam]
    if (p[1] > -0.012) return [d, C.seam]
    const col = stonePaint(p, shape, [{ axis: 'x', pts: [[-0.1, -0.03], [-0.03, -0.09], [0.02, -0.07], [0.09, -0.15]], w: 0.007 }], -0.21, -1)
    return [d, col === C.stone ? C.stoneWarm : col]
  }, [-0.21, -0.27, -0.16], [0.21, 0.01, 0.21])
}

function foot(side: number): Mesh {
  const shape = (p: V3): number => {
    let d = rbox(p, [0, -0.035, 0.035], [0.125, 0.045, 0.15], 0.03)
    for (const tx of [-0.075, 0, 0.075]) d = Math.min(d, rbox(p, [tx + side * 0.01, -0.045, 0.17], [0.032, 0.035, 0.04], 0.014))
    return Math.max(d, -(p[1] + 0.08))
  }
  return sculptDistance(`stonebound-foot${side}`, (p) => {
    const d = shape(p)
    return [d, p[1] < -0.065 ? C.stoneLo : stonePaint(p, shape, [], -0.06, -0.25)]
  }, [-0.15, -0.085, -0.13], [0.15, 0.02, 0.22])
}

// --- Build -----------------------------------------------------------------------------

function body(): SculptRig {
  const j: Record<string, Group> = {}
  const root = new Group()
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  pelvis.add(pelvisPart())
  const waist = joint('waist', pelvis, 0, 0.04, 0, j)
  waist.add(torso())
  const neck = joint('neck', waist, 0, 0.6, 0.17, j)
  const hd = joint('head', neck, 0, 0.0, 0.0, j)
  hd.add(head())
  const stoneLimb = (cracky: boolean) => (t: number, p: V3): number => {
    if (cracky && p[2] > 0.06 && Math.abs(p[0] + 0.02 - Math.sin(p[1] * 40) * 0.02) < 0.007 && t > 0.2 && t < 0.7) return C.glow
    const n = vnoise([p[0] + 1.7, p[1], p[2]], 0.09)
    return t > 0.92 ? C.stoneLo : n > 0.62 ? C.stoneWarm : n < 0.36 ? C.stoneCool : C.stone
  }
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    const sh = joint(`shoulder${n}`, waist, side * 0.35, 0.6, 0, j)
    // The slabs ride on the trunk, so raised arms swing out from under them.
    const slabMesh = shoulderSlab(side)
    slabMesh.position.set(side * 0.35, 0.6, 0)
    waist.add(slabMesh)
    sh.add(limb(`stonebound-upper${n}`, [0, 0, 0], [0, -UPPER, 0], 0.085, 0.078, stoneLimb(false), 0.13))
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    el.add(limb(`stonebound-fore${n}`, [0, 0, 0], [0, -FORE, 0], 0.09, 0.112, (t, p) => {
      // A rusted iron cuff on the left forearm only.
      if (side > 0 && t > 0.62 && t < 0.8) return Math.abs(t - 0.71) < 0.03 ? C.rustHi : C.rust
      return stoneLimb(side < 0)(t, p)
    }, 0.16))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    wr.add(fist(side))
    const hip = joint(`hip${n}`, pelvis, side * 0.15, -0.06, 0, j)
    hip.add(limb(`stonebound-thigh${n}`, [0, 0, 0], [0, -THIGH, 0], 0.115, 0.1, stoneLimb(false), 0.15))
    const kn = joint(`knee${n}`, hip, 0, -THIGH, 0, j)
    kn.add(limb(`stonebound-shin${n}`, [0, 0, 0], [0, -SHIN, 0], 0.1, 0.12, stoneLimb(side > 0), 0.15))
    const an = joint(`ankle${n}`, kn, 0, -SHIN, 0, j)
    an.add(foot(side))
  }
  return { root, j }
}

/** An iron cestus on the right fist: a studded band round the knuckles and a thin cuff at the wrist. */
function cestus(): Mesh {
  return sculptDistance('stonebound-cestus', (p) => {
    const band = Math.max(rbox(p, [0, -0.19, 0.012], [0.168, 0.038, 0.166], 0.05), -rbox(p, [0, -0.19, 0.012], [0.148, 0.06, 0.146], 0.045))
    const cuff = Math.max(rbox(p, [0, -0.03, 0.01], [0.166, 0.018, 0.164], 0.05), -rbox(p, [0, -0.03, 0.01], [0.148, 0.04, 0.146], 0.045))
    let studs = 1
    for (const kx of [-0.096, -0.032, 0.032, 0.096]) studs = Math.min(studs, ellipsoid(p, [kx, -0.19, 0.178], [0.017, 0.017, 0.012]))
    const d = Math.min(band, cuff, studs)
    if (d > 0) return [d, C.steel]
    if (studs <= 0 && studs <= band) return [d, C.brass]
    const edge = band <= 0 ? Math.abs(p[1] + 0.19) > 0.026 : true
    return [d, edge ? C.steelLo : C.steel]
  }, [-0.2, -0.25, -0.18], [0.2, 0.0, 0.21])
}

export const STONEBOUND: SpeciesDef = {
  id: 'stonebound',
  roles: {
    skin: C.stone, skinLo: C.stoneLo, gem: C.crystal, gemHi: C.crystalHi,
    plate: C.rust, plateHi: C.rustHi, plateLo: C.iron, trim: C.brass, trimLo: C.brassLo, metal: C.steel, metalLo: C.steelLo,
  },
  variants: [{}, { skin: 0x887e74, skinLo: 0x5c5650 }, { skin: 0x6c7684, skinLo: 0x4a505a }],
  outfit: 'accent',
  body,
  weapon: () => ({ object: cestus(), base: [0, -0.06, 0.06], tip: [0, -0.2, 0.19] }),
  shield: { at: [0.14, 0.13, 0], scale: 1.45 },
  // Looming idle: forward hunch, head cocked and sunk, fists hanging heavy, weight on a wide stance.
  idle: {
    pelvis: [0, 0.12, 0.03], waist: [0.28, -0.08, -0.04], neck: [-0.25, 0.12, 0.0], head: [-0.05, 0.12, 0.16],
    shoulderL: [-0.15, 0, 0.16], elbowL: [-0.25, 0, 0], wristL: [0.1, 0, -0.05],
    shoulderR: [0.05, 0, -0.22], elbowR: [-0.45, 0, 0], wristR: [0.15, 0, 0.1],
    hipL: [-0.25, 0, 0.12], kneeL: [0.3, 0, 0], ankleL: [-0.15, 0, -0.1],
    hipR: [0.1, 0.25, -0.16], kneeR: [0.2, 0, 0], ankleR: [-0.25, 0, 0.14],
  },
  sole: [[0, -0.08, -0.1], [0, -0.08, 0.2]],
  hunch: 0.16,
  carry: { at: [0, 0.45, -0.33], size: 0.24 },
}
