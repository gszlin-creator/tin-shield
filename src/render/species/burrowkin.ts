import { Group, MathUtils, type Mesh } from 'three'
import { capsule, ellipsoid, eyeBead, hash3, joint, limb, rbox, sculpt, sculptDistance, smin, type Field, type SculptRig, type V3 } from '../sculpt'
import type { SpeciesDef } from './kit'

// ---------------------------------------------------------------------------
// Burrowkin species study (docs/ART-STYLE.md): badger folk, the smallest race, stocky miners.
// Creature first: a low barrel body with a hunch, short bowed legs, huge digging forearms,
// a wedge-shaped badger head with the black-and-white mask. A miner's pick and a brass lantern.
// Authored in local units; the figure scales the root to the species height.
// ---------------------------------------------------------------------------

const C = {
  fur: 0x8a8078, furHi: 0xa39888, furLo: 0x6c625a,
  dark: 0x564840, darkHi: 0x6a5848, mask: 0x4a3832,
  cream: 0xf0e6cc, creamLo: 0xcfc2a2, blush: 0xd89480,
  nose: 0x1c1616, noseHi: 0x5a4a48, earIn: 0x5a3c36, lid: 0x7c5640,
  claw: 0xeadfc4, clawLo: 0xb8a88a,
  leather: 0x8a5c36, leatherHi: 0xa87444, strap: 0x4e3420,
  brass: 0xe0b44a, brassLo: 0xa87c2c, glass: 0xffd478, glassHi: 0xfff0b8,
  kerchief: 0xcc8e32, kerchiefHi: 0xe8b04c,
  wood: 0x8a5a32, woodLo: 0x6a4224, steel: 0xc8d0d8, steelLo: 0x8a96a4,
}

const PELVIS_Y = 0.212
const EYE = [0.054, 0.128] // eye centre (x, y) on the head
const THIGH = 0.074, SHIN = 0.07, UPPER = 0.085, FORE = 0.085

// Mane lock roots over the hunch (waist space).
const MANE: V3[] = [
  [0, 0.29, -0.05], [0.045, 0.285, -0.06], [-0.045, 0.285, -0.06], [0.09, 0.27, -0.06], [-0.09, 0.27, -0.06],
  [0.02, 0.27, -0.1], [-0.025, 0.27, -0.1], [0.07, 0.25, -0.11], [-0.07, 0.25, -0.11], [0.12, 0.245, -0.03], [-0.12, 0.245, -0.03],
]
const mx0 = (p: V3): number => p[0] + p[2]

/**
 * Layered fur: rows of tufts that overhang the row below, staggered around the body.
 * Returns how far the surface is pushed out here, and whether this is a tuft tip (lighter).
 */
function tufts(p: V3, step: number, amp: number, cols = 9): [number, boolean] {
  const ang = Math.atan2(p[0], p[2])
  const ci = Math.floor((ang / (2 * Math.PI) + 0.5) * cols * 2)
  // Each column of tufts gets its own vertical offset so the rows break up into staggered locks.
  const yy = p[1] + hash3(ci, 3, 7) * step
  const row = Math.floor(yy / step)
  const v = yy / step - row
  const u = (ang / (2 * Math.PI) + 0.5) * cols * 2 - ci
  const across = Math.sin(u * Math.PI) // round-ended lock across its column
  const bump = amp * Math.pow(1 - v, 0.8) * (0.3 + 0.7 * across)
  return [bump, v < 0.22 && across > 0.6 && hash3(ci, row, 1) > 0.45]
}

// --- Head: a wedge with a long snout, the black mask stripes, small round ears ------------
function head(): Group {
  const g = new Group()
  const field: Field = (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    // Broad soft-cornered skull, wide jowls at the base, and a long tapering snout: the wedge.
    let d = rbox(p, [0, 0.1, -0.015], [0.098, 0.072, 0.088], 0.055)
    d = smin(d, ellipsoid(p, [0, 0.07, 0.0], [0.118, 0.066, 0.09]), 0.03)
    const [sn] = capsule(p, [0, 0.1, 0.04], [0, 0.062, 0.2], 0.064, 0.024, [1, 0.82, 1])
    d = smin(d, sn, 0.045)
    // Lower jaw tucked under the snout.
    d = smin(d, capsule(p, [0, 0.05, 0.03], [0, 0.046, 0.15], 0.042, 0.016)[0], 0.02)
    // Raised brow ridges over the eyes (they carry the expression: low inner end, determined).
    let brow = 1
    for (const sx of [-1, 1]) brow = Math.min(brow, capsule(p, [sx * 0.03, 0.168, 0.074], [sx * 0.08, 0.182, 0.046], 0.009, 0.006)[0])
    // Bead eyes sit slightly proud of the mask so the light catches them.
    let eyeB = 1
    for (const sx of [-1, 1]) eyeB = Math.min(eyeB, ellipsoid(p, [sx * EYE[0], EYE[1], 0.074], [0.026, 0.03, 0.016]))
    // Cheek ruff: a few cream tufts sweeping down and back.
    let ruff = 1
    for (const sx of [-1, 1]) {
      for (const [yy, zz, l] of [[0.075, 0.03, 0.05], [0.05, 0.0, 0.055], [0.03, -0.035, 0.045]] as V3[]) {
        ruff = Math.min(ruff, capsule(p, [sx * 0.095, yy, zz], [sx * (0.1 + l * 0.6), yy - l * 0.7, zz - l * 0.5], 0.022, 0.004)[0])
      }
    }
    // Nose: a big black leathery button at the tip.
    const nose = ellipsoid(p, [0, 0.07, 0.21], [0.03, 0.022, 0.022])
    if (nose <= 0) return [nose, (y > 0.08 && Math.abs(x) < 0.02) || (z > 0.226 && y > 0.07) ? C.noseHi : C.nose]
    if (brow <= 0 && brow < d) return [brow, C.creamLo]
    if (ruff <= 0 && ruff < d) return [ruff, ruff > -0.006 && y < 0.04 ? C.creamLo : C.cream]
    d = Math.min(d, eyeB, brow, ruff, nose)
    // Fur tufts on the back of the head.
    if (z < -0.03) {
      const [b] = tufts([x, y, z], 0.03, 0.01, 7)
      d -= b
    }
    if (d > 0) return [d, C.fur]
    // --- Paint ---
    const snoutMid = 0.1 - (z - 0.04) * 0.24
    // Eyes inside the mask stripe: a warm brown lid ring so the bead reads against the black.
    for (const sx of [-1, 1]) {
      const ex = x - sx * EYE[0], ey = y - EYE[1]
      if (z > 0.03 && Math.sign(x) === sx) {
        const e = eyeBead(ex, ey, sx, 1.3)
        if (e !== null) return [d, e]
        // Ring: a heavy brown upper lid, a pale lower lid that frames the bead.
        if (Math.hypot(ex / 0.0275, ey / 0.0335) < 1) return [d, ey < -0.01 ? C.creamLo : C.lid]
        // Cream brow tuft above the eye, low at the inner end: a stubborn, determined look.
        const by = EYE[1] + 0.05 + (ax - 0.035) * 0.35
        if (Math.abs(y - by) < 0.0075 && ax > 0.028 && ax < 0.082) return [d, C.creamLo]
      }
    }
    // Mouth: a curved line where snout meets jaw, turning up at the corner, with one little fang.
    const my = 0.056 + Math.max(0, 0.12 - z) * 0.3
    if (z > 0.085 && z < 0.19 && Math.abs(y - my) < 0.0045 && ax > 0.01) return [d, C.nose]
    if (z > 0.15 && z < 0.166 && Math.abs(ax - 0.02) < 0.006 && y < my && y > my - 0.016) return [d, C.cream]
    // Chin and throat: dark, like a real badger.
    if (z > 0.0 && y < my - 0.004 && ax < 0.05) return [d, C.darkHi]
    // The stripes: cream down the middle, black from beside the nose over each eye to the ear, cream cheeks.
    const zc = Math.max(-0.06, z)
    const xs = 0.024 + (0.17 - zc) * 0.24
    const hw = 0.016 + (0.17 - zc) * 0.032
    const stripe = Math.abs(ax - xs) < hw && z < 0.165 && y > (z > 0.03 ? snoutMid - 0.008 : 0.095)
    if (stripe) return [d, C.mask]
    if (ax <= xs && z > -0.08) return [d, z < -0.05 ? C.creamLo : C.cream]
    if (z > -0.04 && y < 0.15) {
      if (Math.hypot(ax - 0.09, y - 0.078, z - 0.055) < 0.022) return [d, C.blush]
      return [d, y < 0.035 ? C.creamLo : C.cream]
    }
    if (y < 0.03) return [d, C.furLo]
    return [d, hash3(Math.round(x * 140), Math.round(y * 140), Math.round(z * 140)) > 0.7 ? C.furHi : C.fur]
  }
  g.add(sculptDistance('burrowkin-head', field, [-0.17, -0.03, -0.14], [0.17, 0.25, 0.25]))
  // Small round ears set far back on the sides: dark cups with a cream rim.
  for (const sx of [-1, 1]) {
    const ear: Field = (p) => {
      const c: V3 = [sx * 0.088, 0.178, -0.05]
      let d = ellipsoid(p, c, [0.034, 0.03, 0.016])
      d = Math.max(d, -ellipsoid(p, [c[0] - sx * 0.002, c[1] - 0.002, c[2] + 0.014], [0.022, 0.019, 0.012]))
      const r = Math.hypot((p[0] - c[0]) / 0.034, (p[1] - c[1]) / 0.03)
      return [d, r > 0.72 ? C.cream : p[2] > c[2] + 0.004 ? C.earIn : C.mask]
    }
    g.add(sculpt(`burrowkin-ear${sx}`, ear, [sx * 0.088 - 0.05, 0.13, -0.09], [sx * 0.088 + 0.05, 0.23, -0.01]))
  }
  return g
}

/** A fur-tufted limb: like the kit's limb() but with layered tufts pushed out of the surface. */
function furLimb(key: string, a: V3, b: V3, ra: number, rb: number, amp: number, paint: (t: number, p: V3, tip: boolean) => number, pad = 0.06): Mesh {
  const L = a[1] - b[1]
  const field: Field = (p) => {
    const t = MathUtils.clamp((a[1] - p[1]) / L, 0, 1)
    const hw = ra + (rb - ra) * t
    const [bump, tip] = tufts(p, 0.03, amp, 5)
    const d = rbox(p, [0, (a[1] + b[1]) / 2, 0], [hw, L / 2 + hw * 0.4, hw * 0.95], hw * 0.55) - bump
    return [d, paint(t, p, tip)]
  }
  const lo: V3 = [Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.min(a[2], b[2]) - pad]
  const hi: V3 = [Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, Math.max(a[2], b[2]) + pad]
  return sculptDistance(key, field, lo, hi)
}

/** Short miner's pick along local +y (handle), head across z at the top. */
function pick(): Mesh {
  const TOP = 0.36
  return sculpt('burrowkin-pick', (p) => {
    const [x, y, z] = p
    // Handle: wood, thickening toward the head, leather-wrapped grip at the bottom.
    const [hd] = capsule(p, [0, -0.04, 0], [0, TOP, 0], 0.016, 0.019)
    // Head: a curved double pick, a long point forward and a blunt chisel back.
    const bend = (zz: number): number => TOP - zz * zz * 2.0
    const tf = Math.max(-0.13, Math.min(0.17, z))
    const r = tf >= 0 ? 0.026 * (1 - tf / 0.18) + 0.003 : 0.026 * (1 + tf / 0.17) + 0.006
    const sp = Math.hypot(x * 1.15, y - bend(tf)) - r
    const head = Math.max(sp, Math.abs(z) - (z >= 0 ? 0.17 : 0.13))
    const collar = rbox(p, [0, TOP - 0.004, 0], [0.027, 0.034, 0.03], 0.009)
    const d = Math.min(hd, head, collar)
    if (d > 0) return [d, C.steel]
    if (collar <= 0 && collar <= head) return [d, Math.abs(y - TOP + 0.004) < 0.007 ? C.brassLo : C.brass]
    if (head <= 0 && head < hd) return [d, y < bend(tf) - 0.01 ? C.steelLo : C.steel]
    if (y < 0.08) return [d, Math.sin(y * 300) > 0 ? C.strap : C.leather]
    return [d, Math.sin(y * 90 + x * 200) > 0.6 ? C.woodLo : C.wood]
  }, [-0.045, -0.065, -0.16], [0.045, 0.4, 0.2])
}

/** Brass lantern with a warm glass, hung from the belt. */
function lantern(): Mesh {
  return sculpt('burrowkin-lantern', (p) => {
    const [x, y, z] = p
    const ring = Math.max(Math.abs(Math.hypot(x, y - 0.012) - 0.012) - 0.003, Math.abs(z) - 0.003)
    const cap = smin(rbox(p, [0, -0.012, 0], [0.026, 0.008, 0.026], 0.006), ellipsoid(p, [0, -0.004, 0], [0.016, 0.01, 0.016]), 0.006)
    const glass = rbox(p, [0, -0.045, 0], [0.021, 0.026, 0.021], 0.008)
    const base = rbox(p, [0, -0.077, 0], [0.027, 0.008, 0.027], 0.005)
    const bars = Math.max(glass - 0.004, Math.min(Math.abs(Math.abs(x) - 0.012), Math.abs(Math.abs(z) - 0.012)) - 0.003)
    const d = Math.min(ring, cap, glass, base, bars)
    if (d > 0) return [d, C.brass]
    if (bars <= 0 && glass > -0.003) return [d, C.brassLo]
    if (glass <= 0 && cap > 0 && base > 0) return [d, Math.abs(y + 0.045) < 0.01 ? C.glassHi : C.glass]
    return [d, y > -0.012 ? C.brass : C.brassLo]
  }, [-0.035, -0.09, -0.035], [0.035, 0.03, 0.035])
}

function body(): SculptRig {
  const j: Record<string, Group> = {}
  const root = new Group()
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  // Hips: wide furry seat, the apron flap hanging in front, a stubby tail behind.
  pelvis.add(sculptDistance('burrowkin-hips', (p) => {
    const [x, y, z] = p
    const [b, tip] = tufts(p, 0.034, 0.014)
    const d = rbox(p, [0, -0.005, -0.005], [0.135, 0.062, 0.105], 0.05) - b
    if (y > 0.025) return [d, C.strap]
    if (z > 0.05 && Math.abs(x) < 0.09) return [d, C.dark]
    return [d, tip ? C.furHi : C.fur]
  }, [-0.16, -0.09, -0.13], [0.16, 0.08, 0.13]))
  pelvis.add(sculpt('burrowkin-tail', (p) => {
    const [d, t] = capsule(p, [0, 0.01, -0.09], [0, -0.035, -0.16], 0.032, 0.018, [1.2, 1, 1])
    const [b] = tufts(p, 0.02, 0.006, 5)
    return [d - b, t > 0.7 ? C.furHi : C.fur]
  }, [-0.06, -0.07, -0.2], [0.06, 0.06, -0.05]))
  const waist = joint('waist', pelvis, 0, 0.01, 0, j)
  // Torso: a round barrel with a heavy hunch over the shoulders. Grey back, dark belly, leather bib and straps.
  waist.add(sculptDistance('burrowkin-torso', (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    let d = rbox(p, [0, 0.105, 0.012], [0.148, 0.11, 0.122], 0.085)
    d = smin(d, ellipsoid(p, [0, 0.205, -0.045], [0.14, 0.085, 0.11]), 0.05)
    for (const sx of [-1, 1]) d = smin(d, ellipsoid(p, [sx * 0.115, 0.2, 0.0], [0.065, 0.058, 0.072]), 0.04)
    // A shaggy mane of locks over the hunch, swept back and down.
    let mane = 1
    for (const [mx, my, mz] of MANE) mane = Math.min(mane, capsule(p, [mx, my, mz], [mx * 1.25, my - 0.06, mz - 0.045], 0.022, 0.004)[0])
    if (mane <= 0 && mane < d) return [mane, mane > -0.008 && hash3(Math.round(mx0(p) * 50), 1, 2) > 0.3 ? C.furHi : C.fur]
    d = smin(d, mane, 0.01)
    // Bib: leather apron over the belly.
    const bib = z > 0.05 && ax < 0.098 - Math.max(0, y - 0.15) * 0.4 && y < 0.205
    const strapF = z > 0.0 && y > 0.17 && Math.abs(ax - 0.07) < 0.016
    const strapB = z < -0.02 && Math.abs(ax - Math.max(0, 0.235 - y) * 0.55) < 0.016 && y > 0.06
    const belt = y < 0.036
    const furry = !bib && !strapF && !strapB && !belt
    let tip = false
    if (furry) {
      const [b, t] = tufts(p, 0.036, 0.016)
      d -= b
      tip = t
    }
    if (d > 0) return [d, C.fur]
    if (belt) return [d, ax < 0.02 && z > 0.08 ? (ax < 0.01 && Math.abs(y - 0.018) < 0.007 ? C.brassLo : C.brass) : C.strap]
    if (bib) {
      const edge = ax > 0.086 - Math.max(0, y - 0.15) * 0.4 || y > 0.193
      if (Math.abs(ax - 0.035) < 0.003 && y > 0.07 && y < 0.15) return [d, C.strap]
      return [d, edge ? C.leatherHi : C.leather]
    }
    if (strapF || strapB) return [d, ax > 0.07 && ax < 0.085 && Math.abs(y - 0.2) < 0.008 ? C.brass : C.strap]
    // Dark underbelly at the sides of the bib, grey fur on the back and hunch.
    if (z > 0.03 && y < 0.17) return [d, tip ? C.darkHi : C.dark]
    if (y > 0.24 && z < 0) return [d, tip ? C.cream : C.furHi]
    return [d, tip ? C.furHi : C.fur]
  }, [-0.18, -0.03, -0.17], [0.18, 0.32, 0.16]))
  // Brass lantern hooked on the left of the belt.
  const lamp = lantern()
  lamp.position.set(0.14, 0.012, 0.075)
  lamp.rotation.set(0.05, -0.5, 0.08)
  waist.add(lamp)
  const neck = joint('neck', waist, 0, 0.24, 0.05, j)
  // Ochre kerchief knotted at the throat.
  neck.add(sculpt('burrowkin-kerchief', (p) => {
    let d = ellipsoid(p, [0, 0.0, 0.0], [0.092, 0.03, 0.078])
    d = smin(d, ellipsoid(p, [0.0, -0.022, 0.07], [0.034, 0.03, 0.02]), 0.016)
    d = smin(d, capsule(p, [0, -0.03, 0.075], [0.01, -0.07, 0.08], 0.02, 0.006, [1.4, 1, 0.6])[0], 0.01)
    return [d, Math.abs(Math.sin(p[0] * 90 + p[1] * 70)) < 0.25 ? C.kerchiefHi : C.kerchief]
  }, [-0.1, -0.09, -0.09], [0.1, 0.04, 0.11]))
  const hd = joint('head', neck, 0, 0.012, 0.01, j)
  hd.add(head())
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    const sh = joint(`shoulder${n}`, waist, side * 0.158, 0.2, 0.0, j)
    sh.add(furLimb(`burrowkin-upper`, [0, 0.012, 0], [0, -UPPER, 0], 0.05, 0.042, 0.011, (t, _p, tip) => (t < 0.2 ? (tip ? C.furHi : C.fur) : tip ? C.darkHi : C.dark)))
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    // Big digging forearm: thicker at the wrist than the elbow, a leather cuff at the wrist.
    el.add(furLimb(`burrowkin-fore`, [0, 0.005, 0], [0, -FORE, 0], 0.046, 0.064, 0.012, (t, p, tip) =>
      t > 0.72 ? (Math.abs(p[1] + FORE * 0.82) < 0.005 ? C.brassLo : C.leather) : tip ? C.darkHi : C.dark))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    // Paw: a broad spade with four long curved cream claws.
    wr.add(sculpt('burrowkin-paw', (p) => {
      let d = rbox(p, [0, -0.03, 0.014], [0.06, 0.032, 0.048], 0.026)
      d = smin(d, capsule(p, [0, -0.02, 0.0], [0, -0.04, 0.05], 0.04, 0.03, [1.3, 0.8, 1])[0], 0.02)
      let claw = 1, tt = 0
      for (const cx of [-0.042, -0.014, 0.014, 0.042]) {
        const [cd, t] = capsule(p, [cx, -0.042, 0.05], [cx * 1.12, -0.08, 0.096], 0.012, 0.0035)
        const [cd2, t2] = capsule(p, [cx * 1.12, -0.08, 0.096], [cx * 1.16, -0.104, 0.088], 0.005, 0.002)
        if (cd < claw) { claw = cd; tt = t * 0.7 }
        if (cd2 < claw) { claw = cd2; tt = 0.7 + t2 * 0.3 }
      }
      if (claw <= 0 && claw < d) return [claw, tt > 0.75 ? C.clawLo : C.claw]
      d = Math.min(d, claw)
      return [d, p[1] < -0.045 ? C.dark : C.darkHi]
    }, [-0.075, -0.115, -0.05], [0.075, 0.015, 0.12]))
    const hip = joint(`hip${n}`, pelvis, side * 0.08, -0.025, 0.0, j)
    hip.add(furLimb(`burrowkin-thigh`, [0, 0.012, 0], [0, -THIGH, 0], 0.056, 0.048, 0.011, (_t, _p, tip) => (tip ? C.darkHi : C.dark)))
    const kn = joint(`knee${n}`, hip, 0, -THIGH, 0, j)
    kn.add(limb(`burrowkin-shin`, [0, 0.0, 0], [0, -SHIN, 0], 0.044, 0.04, (t, p) => (t > 0.45 ? (Math.sin(p[1] * 300) > 0 ? C.leather : C.strap) : C.dark)))
    const an = joint(`ankle${n}`, kn, 0, -SHIN, 0, j)
    // Wide flat hind paw with short claws.
    an.add(sculpt('burrowkin-foot', (p) => {
      let d = rbox(p, [0, -0.024, 0.018], [0.048, 0.024, 0.058], 0.02)
      d = smin(d, ellipsoid(p, [0, -0.01, -0.005], [0.042, 0.032, 0.04]), 0.02)
      let claw = 1
      for (const cx of [-0.03, -0.01, 0.01, 0.03]) claw = Math.min(claw, capsule(p, [cx, -0.032, 0.07], [cx * 1.1, -0.042, 0.098], 0.008, 0.003)[0])
      if (claw <= 0 && claw < d) return [Math.max(claw, -(p[1] + 0.047)), C.claw]
      d = Math.max(Math.min(d, claw), -(p[1] + 0.047))
      return [d, p[1] < -0.04 ? C.noseHi : C.dark]
    }, [-0.065, -0.06, -0.06], [0.065, 0.03, 0.12]))
  }
  return { root, j }
}

/** The pick lives in the right paw, handle running forward out of the fist. */
function held(): Mesh {
  const pk = pick()
  pk.rotation.x = Math.PI / 2
  pk.position.set(0, -0.032, -0.02)
  return pk
}

export const BURROWKIN: SpeciesDef = {
  id: 'burrowkin',
  roles: {
    skin: C.fur, skinHi: C.furHi, skinLo: C.furLo, accent: C.kerchief, accentHi: C.kerchiefHi,
    plate: C.leather, plateHi: C.leatherHi, trim: C.brass, trimLo: C.brassLo, metal: C.steel, metalLo: C.steelLo,
  },
  variants: [
    {},
    { skin: 0x8a7a68, skinHi: 0xa49280, skinLo: 0x6a5c4e },
    { skin: 0x9a948c, skinHi: 0xb4aea4, skinLo: 0x7a746c },
  ],
  outfit: 'accent',
  body,
  weapon: () => ({ object: held(), base: [0, 0.12, 0], tip: [0, 0.36, 0.17] }),
  shield: { at: [0.065, 0.05, 0], scale: 0.8 },
  // Hunched idle: weight dropped onto the bowed left leg, pick resting on the right shoulder, nose up sniffing the air.
  idle: {
    pelvis: [0.05, 0.25, 0.05], waist: [0.36, -0.15, -0.05], neck: [-0.3, 0.1, 0.06], head: [-0.42, 0.25, 0.14],
    shoulderR: [-0.5, 0, -0.35], elbowR: [-0.55, 0, 0], wristR: [-1.96, -0.25, 0],
    shoulderL: [0.2, 0, 0.3], elbowL: [-0.5, 0, 0], wristL: [0.3, 0, -0.15],
    hipL: [-0.3, 0, 0.22], kneeL: [0.3, 0, -0.26], ankleL: [0.0, 0, 0.04],
    hipR: [0.08, 0.3, -0.28], kneeR: [0.2, 0, 0.28], ankleR: [-0.25, 0, 0.0],
  },
  sole: [[0, -0.047, -0.03], [0, -0.047, 0.09]],
  hunch: 0.22,
  carry: { at: [0, 0.16, -0.2], size: 0.17 },
}
