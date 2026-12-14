import { Group, MathUtils, Vector3, type Mesh, type Object3D } from 'three'
import { capsule, ellipsoid, eyeBead, hash3, joint, rbox, sculpt, sculptDistance, smin, type Field, type SculptRig, type V3 } from '../sculpt'
import type { SpeciesDef } from './kit'

// ---------------------------------------------------------------------------
// Corvi (docs/ART-STYLE.md): crow folk, tall and gangly scouts.
// Creature first: a stooped bird body in layered feather plates, a crow head with a long
// two-tone hooked beak and a ragged crest, wing-arms with long feather fringes, digitigrade
// legs (backward-bending ankle) with scaly shins and talons, and a fanned tail.
// Kit: a ragged dark-red mantle and scarf, a belt of trinket pouches, a hooked blade.
// Local units (≈1.16 tall); the figure scales the root to the species height.
// ---------------------------------------------------------------------------

const C = {
  feather: 0x4a5078, featherLo: 0x363b5c, featherAlt: 0x525a88,
  sheenBlue: 0x5874c4, sheenPurple: 0x6c56aa, sheenHi: 0x8098e0,
  beak: 0xdcc48e, beakLo: 0xb48440, beakTip: 0x6e4a24, eyeRing: 0xb0a8c8, brow: 0x6478c8,
  scale: 0x6a6672, scaleLo: 0x4c4956, talon: 0xe0d2a8, talonLo: 0xa89870,
  scarf: 0x9a2a2c, scarfHi: 0xc4443a, scarfLo: 0x6e1c22,
  belt: 0x5a3a22, leather: 0x8a5a32, leatherHi: 0xa8723e, brass: 0xe0b44a, brassLo: 0xa87a2a,
  steel: 0xc8d0d8, steelLo: 0x8a96a4, grip: 0x3e2a1a,
}

const PELVIS_Y = 0.53
const UPPER = 0.16, FORE = 0.16

// --- Feather plates ------------------------------------------------------------------------
/**
 * Overlapping scalloped feather rows. s runs around the surface, y up it. Returns how close the
 * point is to the free (lower) edge of its feather (1 at the edge, 0 at the root) and a per-feather id.
 * Each row's rounded tips hang over the row below, so lifting by `edge` gives real layered plates.
 */
function plume(s: number, y: number, rowH: number, colW: number): [number, number] {
  const r0 = Math.floor(y / rowH)
  for (const r of [r0 + 1, r0]) {
    const cu = s / colW + (r & 1) * 0.5
    const c = Math.floor(cu)
    const u = cu - c - 0.5
    const yb = r * rowH - 0.5 * rowH * (1 - 4 * u * u)
    if (y >= yb) return [1 - Math.min(1, (y - yb) / rowH), hash3(r, c, 7)]
  }
  return [0, 0]
}

/**
 * Colour of a feather plate: blue-black body; a thin iridescent band along the free edge of only
 * some feathers (mostly blue, the odd purple), so the coat reads glossy rather than speckled.
 */
function plumeCol(edge: number, id: number, base = C.feather): number {
  if (edge > 0.82 && id > 0.6) return id > 0.92 ? C.sheenPurple : C.sheenBlue
  return id < 0.06 ? C.featherAlt : base
}

/** A feathered surface: lift the plates (negative distance) and paint them. */
function feathered(d: number, s: number, y: number, rowH: number, colW: number, lift: number): [number, number] {
  const [edge, id] = plume(s, y, rowH, colW)
  return [d - edge * lift, plumeCol(edge, id)]
}

/** A tapered limb from a to b (any direction): a rounded-square section, painted by paint(t, local p) → [bump, colour]. */
function bone(key: string, parent: Object3D, a: V3, b: V3, ra: number, rb: number, paint: (t: number, p: V3) => [number, number]): Mesh {
  const dir = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const L = dir.length()
  const field: Field = (p) => {
    const t = MathUtils.clamp(-p[1] / L, 0, 1)
    const hw = ra + (rb - ra) * t
    const d = rbox(p, [0, -L / 2, 0], [hw, L / 2 + hw * 0.4, hw * 0.95], hw * 0.55)
    if (d > 0.03) return [d, 0]
    const [bump, col] = paint(t, p)
    return [d - bump, col]
  }
  const pad = Math.max(ra, rb) + 0.03
  const m = sculptDistance(key, field, [-pad, -L - pad, -pad], [pad, pad, pad])
  m.position.set(a[0], a[1], a[2])
  m.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), dir.normalize())
  parent.add(m)
  return m
}

/** A flat feather blade from a to b, thin across `flat` (0 = x, 2 = z). Iridescent tip, lighter quill. */
function featherBlade(p: V3, a: V3, b: V3, w: number, flat: 0 | 2, notch: number): [number, number] {
  const sq: V3 = flat === 0 ? [0.45, 1, 1] : [1, 1, 0.4]
  const [d, t] = capsule(p, a, b, w, w * 0.45, sq)
  // A ragged notch near the tip.
  const nd = notch > 0.5 && t > 0.75 ? Math.max(d, -capsule(p, b, [b[0], b[1] + 0.01, b[2]], w * 0.5, w * 0.5, sq)[0]) : d
  const col = t > 0.8 ? (notch > 0.2 ? C.sheenBlue : C.sheenPurple) : t < 0.25 ? C.feather : C.featherAlt
  return [nd, col]
}

// --- Head -------------------------------------------------------------------------------
function head(): Group {
  const g = new Group()
  const EYE_A = 0.5 // eyes turned out to the sides, bird-like
  const raw: Field = (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    // Skull: a bevelled box, long front-to-back, swelling at the brow and the back.
    let d = smin(rbox(p, [0, 0.085, -0.005], [0.066, 0.068, 0.078], 0.045), ellipsoid(p, [0, 0.09, -0.01], [0.074, 0.074, 0.086]), 0.03)
    d = smin(d, rbox(p, [0, 0.07, 0.055], [0.048, 0.042, 0.04], 0.03), 0.03) // forehead into beak base
    // Beak: heavy at the base, long, with a slight hook. Upper bone, lower amber.
    const [ud, ut] = capsule(p, [0, 0.085, 0.07], [0, 0.058, 0.25], 0.036, 0.009, [0.78, 0.82, 1])
    const hook = capsule(p, [0, 0.062, 0.245], [0, 0.036, 0.262], 0.009, 0.004)[0]
    const [ld, lt] = capsule(p, [0, 0.042, 0.07], [0, 0.044, 0.225], 0.03, 0.006, [0.74, 0.6, 1])
    const upper = smin(ud, hook, 0.012)
    // Ragged crest: swept feather spikes off the crown.
    let crest = 1
    const spikes: [number, number, V3, number][] = [
      [0, 0.02, [0, 0.235, -0.02], 0.02], [0.018, -0.02, [0.035, 0.225, -0.08], 0.017], [-0.02, -0.03, [-0.04, 0.215, -0.1], 0.016],
      [0.005, -0.06, [0.01, 0.2, -0.15], 0.016], [-0.012, 0.045, [-0.02, 0.21, 0.04], 0.013],
    ]
    for (const [cx, cz, tip, r] of spikes) crest = Math.min(crest, capsule(p, [cx, 0.13, cz], tip, r, 0.006, [0.65, 1, 1])[0])
    // Eyes sit on small glossy domes, turned out to the sides; a thick feather brow ridge above each.
    let brow = 1, dome = 1
    const eyes: { sx: number; ex: number; ey: number; en: number }[] = []
    for (const sx of [-1, 1]) {
      const a = sx * EYE_A
      const cx = sx * 0.054, cy = 0.1, cz = 0.05
      const T: V3 = [Math.cos(a), 0, -Math.sin(a)], N: V3 = [Math.sin(a), 0, Math.cos(a)]
      const at = (u: number, v: number, w: number): V3 => [cx + T[0] * u + N[0] * w, cy + v, cz + T[2] * u + N[2] * w]
      const ex = (x - cx) * T[0] + (z - cz) * T[2]
      const en = (x - cx) * N[0] + (z - cz) * N[2]
      eyes.push({ sx, ex, ey: y - cy, en })
      dome = Math.min(dome, ellipsoid(p, at(0, 0, -0.004), [0.026, 0.03, 0.026]))
      // Curious: the left brow arches high, the right one drops low and cocks inward.
      const inner = sx > 0 ? at(-sx * 0.026, 0.036, 0.0) : at(-sx * 0.026, 0.022, 0.004)
      const outer = sx > 0 ? at(sx * 0.03, 0.05, -0.006) : at(sx * 0.03, 0.04, -0.008)
      brow = Math.min(brow, capsule(p, inner, outer, 0.011, 0.008)[0])
    }
    const skull = smin(d, dome, 0.01)
    d = Math.min(smin(skull, upper, 0.02), ld, crest, brow)
    if (d > 0) return [d, C.feather]
    if (crest <= 0 && crest < skull) {
      const tip = p[1] > 0.19
      return [d, tip ? C.sheenBlue : C.feather]
    }
    if (brow <= 0 && brow < skull + 0.002) return [d, C.brow]
    if (ld <= 0 && ld <= upper && ld < skull - 0.004) return [d, lt > 0.85 ? C.beakTip : C.beakLo]
    if (upper <= 0 && upper < skull - 0.004) {
      if (y < 0.052 && ut < 0.5) return [d, C.beakTip] // mandible line
      if (Math.hypot(ax - 0.016, y - 0.082) < 0.005 && z < 0.14 && z > 0.1) return [d, C.beakLo] // nostril slit
      return [d, ut > 0.82 || hook <= 0 ? C.beakTip : y > 0.082 && ut < 0.6 ? 0xeedaa8 : C.beak]
    }
    for (const { sx, ex, ey, en } of eyes) {
      if (en < -0.03) continue
      const e = eyeBead(ex, ey, sx, 1.0)
      if (e !== null) return [d, e]
      if (Math.hypot(ex / 0.0195, ey / 0.0245) < 1) return [d, C.eyeRing]
      if (Math.hypot(ex / 0.042, ey / 0.046) < 1) return [d, C.feather] // a clean patch round the eye
    }
    // Feathers: smooth on the face, overlapping plates over the crown and nape.
    if (z > 0.02 && y < 0.15) return [d, y < 0.035 ? C.featherLo : y > 0.125 ? C.featherAlt : C.feather]
    const s = Math.atan2(x, z) * 0.08
    return feathered(d, s, y + z * 0.35, 0.034, 0.04, 0.008)
  }
  // The head is authored small and scaled up as a whole, so eyes, beak and crest grow together.
  const HS = 1.22
  const field: Field = (p) => {
    const [d, c] = raw([p[0] / HS, p[1] / HS, p[2] / HS])
    return [d * HS, c]
  }
  g.add(sculptDistance('corvi-head', field, [-0.12, -0.03, -0.21], [0.12, 0.3, 0.34]))
  return g
}

// --- Body ---------------------------------------------------------------------------------
function body(): SculptRig {
  const j: Record<string, Group> = {}
  const root = new Group()
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  // Hips: a feathered bird rump.
  pelvis.add(sculptDistance('corvi-pelvis', (p) => {
    const d = smin(rbox(p, [0, -0.01, -0.005], [0.074, 0.055, 0.066], 0.04), ellipsoid(p, [0, -0.01, -0.04], [0.06, 0.05, 0.06]), 0.03)
    if (d > 0.03) return [d, 0]
    return feathered(d, Math.atan2(p[0], p[2]) * 0.07, p[1], 0.06, 0.065, 0.013)
  }, [-0.11, -0.1, -0.12], [0.11, 0.08, 0.1]))
  // Tail: a fan of long feathers, built pointing down and tipped back.
  const tail = sculpt('corvi-tail', (p) => {
    let best: [number, number] = [1, 0]
    for (let i = 0; i < 5; i++) {
      const f = (i - 2) / 2
      const r = featherBlade(p, [f * 0.02, 0, 0], [f * 0.11, -0.28 + Math.abs(f) * 0.04 - (i === 1 ? 0.03 : 0), 0], 0.03, 2, hash3(i, 3, 1))
      if (r[0] < best[0]) best = r
    }
    return best
  }, [-0.16, -0.32, -0.04], [0.16, 0.04, 0.04])
  tail.position.set(0, 0.0, -0.06)
  tail.rotation.x = 0.95
  pelvis.add(tail)

  const waist = joint('waist', pelvis, 0, 0.01, 0, j)
  // Torso: tall and thin, stooped forward, with a puffed bird breast and a hunched back.
  waist.add(sculptDistance('corvi-torso', (p) => {
    const [x, y, z] = p
    const q: V3 = [x, y, z - Math.max(0, y) * 0.22] // the stoop: chest drifts forward as it rises
    let d = rbox(q, [0, 0.13, -0.005], [0.07, 0.13, 0.058], 0.045)
    d = smin(d, ellipsoid(q, [0, 0.2, 0.025], [0.078, 0.1, 0.066]), 0.04)
    d = smin(d, rbox(q, [0, 0.27, -0.015], [0.098, 0.035, 0.055], 0.035), 0.04)
    d = smin(d, ellipsoid(q, [0, 0.26, -0.05], [0.07, 0.06, 0.04]), 0.03)
    if (d > 0.03) return [d, 0]
    const ax = Math.abs(x)
    // Belt with a brass buckle.
    if (y < 0.045 && y > 0.005 && d > -0.02) return [d - 0.004, ax < 0.016 && z > 0.04 ? C.brass : C.belt]
    return feathered(d, Math.atan2(x, q[2]) * 0.075, y, 0.064, 0.07, 0.014)
  }, [-0.14, -0.04, -0.12], [0.14, 0.34, 0.16]))
  // Pouches and trinkets on the belt (a corvid collector).
  const pouch = (key: string, x: number, z: number, ry: number, r: V3): void => {
    const m = sculpt(key, (p) => {
      let d = rbox(p, [0, 0, 0], r, Math.min(r[0], r[1], r[2]) * 0.7)
      const flap = p[1] > r[1] * 0.25
      d = Math.min(d, rbox(p, [0, r[1] * 0.55, 0.004], [r[0] + 0.003, r[1] * 0.35, r[2] + 0.004], 0.006))
      const stud = Math.hypot(p[0], p[1] - r[1] * 0.15) < 0.006 && p[2] > 0
      return [d, stud ? C.brass : flap ? C.leatherHi : C.leather]
    }, [-0.05, -0.05, -0.04], [0.05, 0.05, 0.04])
    m.position.set(x, 0.015, z)
    m.rotation.y = ry
    waist.add(m)
  }
  pouch('corvi-pouchA', 0.075, 0.05, 0.6, [0.022, 0.028, 0.016])
  pouch('corvi-pouchB', -0.082, 0.035, -0.9, [0.018, 0.024, 0.014])
  pouch('corvi-pouchC', 0.088, -0.035, 1.9, [0.016, 0.02, 0.013])
  // Dangling trinkets: a coin, a key and a little bell on cords.
  waist.add(sculpt('corvi-trinkets', (p) => {
    const [x, y, z] = p
    let best: [number, number] = [1, 0]
    const take = (d: number, c: number): void => { if (d < best[0]) best = [d, c] }
    take(capsule(p, [0.03, 0.01, 0.06], [0.032, -0.03, 0.065], 0.003, 0.003)[0], C.belt)
    take(Math.max(Math.hypot(x - 0.032, y + 0.045) - 0.014, Math.abs(z - 0.066) - 0.003), Math.hypot(x - 0.032, y + 0.045) < 0.007 ? C.brassLo : C.brass)
    take(capsule(p, [-0.03, 0.01, 0.062], [-0.035, -0.02, 0.066], 0.003, 0.003)[0], C.belt)
    take(Math.max(Math.abs(Math.hypot(x + 0.036, y + 0.028) - 0.008) - 0.003, Math.abs(z - 0.066) - 0.003), C.brass)
    take(rbox(p, [-0.037, -0.055, 0.066], [0.003, 0.02, 0.003], 0.002), C.brass)
    take(rbox(p, [-0.032, -0.07, 0.066], [0.006, 0.004, 0.003], 0.002), C.brass)
    take(capsule(p, [-0.005, 0.0, 0.066], [-0.006, -0.025, 0.07], 0.003, 0.003)[0], C.belt)
    take(ellipsoid(p, [-0.006, -0.038, 0.07], [0.011, 0.013, 0.011]), y < -0.045 ? C.brassLo : C.brass)
    return best
  }, [-0.06, -0.1, 0.03], [0.06, 0.03, 0.1]))

  // Ragged mantle over the shoulders and a scarf, the one strong accent.
  waist.add(sculpt('corvi-mantle', (p) => {
    const [x, y, z] = p
    const q: V3 = [x, y, z - Math.max(0, y) * 0.22]
    const outer = ellipsoid(q, [0, 0.265, -0.02], [0.13, 0.1, 0.098])
    const inner = ellipsoid(q, [0, 0.265, -0.02], [0.112, 0.085, 0.08])
    const ang = Math.atan2(x, q[2] + 0.02)
    const tooth = Math.abs(((ang * 4.2) % 1 + 1) % 1 - 0.5) * 2 // zig-zag ragged hem
    const hem = 0.19 - (Math.abs(ang) > 1.6 ? 0.05 : 0) + tooth * 0.03 + hash3(Math.floor(ang * 4.2), 1, 2) * 0.02
    let d = Math.max(outer, -inner, hem - y, y - 0.33)
    // Open at the front so the breast shows.
    d = Math.max(d, -(Math.abs(x) - 0.02 - Math.max(0, 0.3 - y) * 0.5) - (q[2] < 0.03 ? 1 : 0))
    // Scarf: a thick wrap round the neck base, knotted on the left, tails behind.
    const wrap = rbox(q, [0, 0.33, -0.01], [0.062, 0.022, 0.058], 0.02)
    const knot = ellipsoid(q, [0.035, 0.31, 0.05], [0.02, 0.022, 0.018])
    const tails = Math.min(
      capsule(p, [0.035, 0.3, 0.06], [0.05, 0.2, 0.085], 0.014, 0.01, [1.4, 1, 0.5])[0],
      capsule(p, [0.04, 0.3, 0.06], [0.07, 0.22, 0.07], 0.012, 0.008, [1.4, 1, 0.5])[0],
    )
    d = Math.min(d, smin(wrap, knot, 0.012), tails)
    if (d > 0) return [d, C.scarf]
    const fold = Math.abs(Math.sin(ang * 9 + y * 30))
    return [d, y < hem + 0.012 ? C.scarfLo : fold < 0.22 ? C.scarfHi : C.scarf]
  }, [-0.15, 0.13, -0.14], [0.15, 0.37, 0.16]))

  const neck = joint('neck', waist, 0, 0.32, 0.06, j)
  // Neck: a short ruff of hackle feathers leaning forward.
  neck.add(sculptDistance('corvi-neck', (p) => {
    const d = capsule(p, [0, -0.02, -0.01], [0, 0.07, 0.015], 0.045, 0.04)[0]
    if (d > 0.03) return [d, 0]
    return feathered(d, Math.atan2(p[0], p[2]) * 0.06, p[1], 0.04, 0.045, 0.009)
  }, [-0.08, -0.08, -0.08], [0.08, 0.12, 0.08]))
  const hd = joint('head', neck, 0, 0.045, 0.01, j)
  hd.add(head())

  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    // --- Wing-arm ---
    const sh = joint(`shoulder${n}`, waist, side * 0.1, 0.27, 0.035, j)
    bone(`corvi-upper${n}`, sh, [0, 0.015, 0], [0, -UPPER, 0], 0.038, 0.028, (_t, p) => {
      const [edge, id] = plume(Math.atan2(p[0], p[2]) * 0.04, p[1], 0.035, 0.035)
      return [edge * 0.008, plumeCol(edge, id)]
    })
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    bone(`corvi-fore${n}`, el, [0, 0, 0], [0, -FORE, 0], 0.028, 0.021, (t, p) => {
      const [edge, id] = plume(Math.atan2(p[0], p[2]) * 0.03, p[1], 0.03, 0.03)
      return t > 0.82 ? [0, Math.sin(p[1] * 300) > 0 ? C.scale : C.scaleLo] : [edge * 0.006, plumeCol(edge, id)]
    })
    // The fringe: long flight feathers hanging from the back of the forearm, longest at the wrist.
    el.add(sculpt(`corvi-fringe${n}`, (p) => {
      let best: [number, number] = [1, 0]
      for (let i = 0; i < 7; i++) {
        const y0 = 0.0 - i * 0.025
        const len = 0.12 + i * 0.022 + (hash3(i, side, 4) - 0.5) * 0.03
        const r = featherBlade(p, [-side * 0.006, y0, -0.016], [-side * (0.035 + 0.014 * (i % 2)), y0 - len * 0.78, -0.02 - len * 0.55], 0.03, 0, hash3(i, side, 9))
        if (r[0] < best[0]) best = r
      }
      return best
    }, [-0.1, -0.48, -0.25], [0.1, 0.04, 0.03]))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    // Hand: a narrow scaly palm with three long clawed fingers, curled.
    wr.add(sculpt(`corvi-hand${n}`, (p) => {
      let d = rbox(p, [0, -0.022, 0.004], [0.018, 0.026, 0.016], 0.011)
      let claw = 1
      for (const f of [-1, 0, 1]) {
        const base: V3 = [f * 0.012, -0.042, 0.008]
        const mid: V3 = [f * 0.016, -0.075, 0.022]
        const tip: V3 = [f * 0.015, -0.088, 0.045]
        d = smin(d, capsule(p, base, mid, 0.008, 0.006)[0], 0.008)
        claw = Math.min(claw, capsule(p, mid, tip, 0.006, 0.002)[0])
      }
      const thumb = capsule(p, [0, -0.02, 0.016], [0, -0.035, 0.04], 0.007, 0.003)[0]
      claw = Math.min(claw, thumb)
      const dd = Math.min(d, claw)
      if (claw < d) return [dd, p[1] < -0.08 || thumb < d ? C.talonLo : C.talon]
      return [dd, Math.sin(p[1] * 320) > 0.2 ? C.scaleLo : C.scale]
    }, [-0.04, -0.11, -0.03], [0.04, 0.01, 0.07]))

    // --- Digitigrade leg: thigh forward, shin back, then a long scaly tarsus forward to the toes ---
    const hip = joint(`hip${n}`, pelvis, side * 0.05, -0.03, 0.0, j)
    const KNEE: V3 = [side * 0.006, -0.12, 0.07]
    bone(`corvi-thigh${n}`, hip, [0, 0.02, 0], KNEE, 0.052, 0.04, (_t, p) => {
      const [edge, id] = plume(Math.atan2(p[0], p[2]) * 0.05, p[1], 0.035, 0.04)
      return [edge * 0.009, plumeCol(edge, id)]
    })
    const kn = joint(`knee${n}`, hip, KNEE[0], KNEE[1], KNEE[2], j)
    const ANKLE: V3 = [0, -0.19, -0.095]
    bone(`corvi-shin${n}`, kn, [0, 0, 0], ANKLE, 0.036, 0.022, (t, p) => {
      if (t < 0.45) {
        const [edge, id] = plume(Math.atan2(p[0], p[2]) * 0.04, p[1], 0.03, 0.035)
        return [edge * 0.008 + (t > 0.35 ? 0.004 : 0), plumeCol(edge, id)] // ragged feather cuff
      }
      return [0, Math.sin(p[1] * 220) > 0.8 ? C.scaleLo : C.scale]
    })
    const an = joint(`ankle${n}`, kn, ANKLE[0], ANKLE[1], ANKLE[2], j)
    // Tarsus and foot in one part, so the toes stay planted on y = 0 at rest.
    an.add(sculptDistance(`corvi-foot${n}`, (p) => {
      const top: V3 = [0, 0, 0], heel: V3 = [0, -0.15, 0.04]
      const [td] = capsule(p, top, heel, 0.022, 0.018, [1, 1, 0.85])
      let toes = 1, claws = 1
      const toeEnds: V3[] = [[-0.045, -0.172, 0.115], [0, -0.172, 0.13], [0.045, -0.172, 0.115], [0, -0.17, -0.03]]
      for (const e of toeEnds) {
        toes = Math.min(toes, capsule(p, heel, e, 0.015, 0.009)[0])
        const dirz = e[2] > heel[2] ? 1 : -1
        claws = Math.min(claws, capsule(p, e, [e[0] * 1.15, -0.182, e[2] + dirz * 0.028], 0.009, 0.002)[0])
      }
      let d = smin(td, toes, 0.02)
      d = Math.max(d, -(p[1] + 0.19))
      const dd = Math.min(d, claws)
      if (claws < d) return [dd, C.talon]
      // Scutes: bands across the front of the tarsus and the toes.
      const band = Math.sin((p[1] + p[2] * 0.5) * 230) > 0.8
      return [dd, band ? C.scaleLo : p[1] < -0.165 ? C.scaleLo : C.scale]
    }, [-0.08, -0.2, -0.08], [0.08, 0.04, 0.18]))
  }
  return { root, j }
}

function blade(): Mesh {
  // Hooked blade (a sickle-kukri) in the right claw: steel with a darker spine, brass guard, wrapped grip.
  const m = sculpt('corvi-blade', (p) => {
    const [x, y, z] = p
    if (y < 0.075 && y > -0.02 && Math.abs(x) < 0.009 && Math.abs(z) < 0.009) return [-1, Math.sin(y * 420) > 0 ? C.grip : C.belt]
    if (y >= 0.075 && y < 0.088 && Math.abs(x) < 0.012 && Math.abs(z) < 0.026) return [-1, C.brass]
    // The blade: an arc that sweeps forward and hooks at the tip.
    const oy = 0.088, oz = 0.2, R = 0.2
    const r = Math.hypot(y - oy, z - oz)
    const phi = Math.atan2(y - oy, oz - z) // 0 at the guard, growing up the arc
    if (phi >= 0 && phi < 1.35 && Math.abs(x) < 0.006) {
      const w = 0.026 * (1 - (phi / 1.35) ** 1.6) + 0.004
      const off = r - R
      if (off > -w * 0.4 && off < w) return [-1, off > w * 0.55 ? 0xe6ecf2 : off < 0 ? C.steelLo : C.steel]
    }
    return [1, 0]
  }, [-0.012, -0.022, -0.03], [0.012, 0.3, 0.2])
  m.rotation.x = Math.PI / 2 - 0.2
  m.position.set(0, -0.045, 0.012)
  return m
}

export const CORVI: SpeciesDef = {
  id: 'corvi',
  roles: {
    skin: C.feather, skinLo: C.featherLo, skinHi: C.featherAlt, accent: C.scarf, accentHi: C.scarfHi, accentLo: C.scarfLo,
    plate: C.leather, plateHi: C.leatherHi, trim: C.brass, trimLo: C.brassLo, metal: C.steel, metalLo: C.steelLo, metalHi: 0xe6ecf2,
  },
  variants: [
    {},
    { skin: 0x54484e, skinLo: 0x3c3238, skinHi: 0x60525a },
    { skin: 0x585e70, skinLo: 0x3e4252, skinHi: 0x686e84 },
  ],
  outfit: 'accent',
  body,
  weapon: () => ({ object: blade(), base: [0, 0.09, 0], tip: [0, 0.283, 0.156] }),
  shield: { at: [0.045, 0.07, 0], scale: 0.85 },
  // Curious idle: weight on the left leg, head cocked, blade twirled low, wings half-fanned.
  idle: {
    pelvis: [0.05, 0.2, 0.06], waist: [0.22, -0.12, -0.06], neck: [-0.15, 0.1, 0.05], head: [0.1, 0.2, 0.42],
    shoulderL: [0.25, 0.1, 0.62], elbowL: [-1.55, 0.5, 0], wristL: [0.3, 0, 0.4],
    shoulderR: [-0.3, 0.1, -0.42], elbowR: [-0.95, 0.2, 0], wristR: [0.6, 0, 0.4],
    hipL: [0.0, 0, 0.02], kneeL: [0, 0, 0], ankleL: [0, 0, -0.05],
    hipR: [-0.35, 0.35, -0.18], kneeR: [0.2, 0, 0], ankleR: [0.15, 0, 0.12],
  },
  sole: [[0, -0.19, -0.03], [0, -0.19, 0.13]],
  hunch: 0.12,
  carry: { at: [0, 0.2, -0.13], size: 0.18 },
}
