import { Group, type Mesh } from 'three'
import { capsule, ellipsoid, eyeAlmond, hash3, joint, limb, rbox, sculpt, sculptDistance, smin } from '../sculpt'
import type { Field, SculptRig, V3 } from '../sculpt'
import type { SpeciesDef } from './kit'

// ---------------------------------------------------------------------------
// Mirefolk: frog folk of the swamp, in the character design language (docs/ART-STYLE.md).
// Creature first: a wide flat head that runs straight into a pear-shaped body, eye domes on top,
// a grin that wraps round the jaw, a pale puffed throat, long banded frog legs with big webbed feet.
// Slim kit: woven reed sash and fringe kilt, a coral-bead necklace with a shell (the one accent),
// and a fishing trident. Authored in local units; the figure scales the root to the species height.
// ---------------------------------------------------------------------------

const C = {
  skin: 0x7cab44, skinLo: 0x5a8530, spot: 0x4c722a, wart: 0x9cc85c,
  belly: 0xeee0b2, bellyLo: 0xd6c48e, blush: 0xe48a6a, lip: 0x2c3a14,
  iris: 0xf2b832, crease: 0x3c5a20, nostril: 0x2e4016, pad: 0xc8d07a, web: 0x86ae4a,
  reed: 0xc8a85e, reedLo: 0x9e7f40, reedDk: 0x6c5628,
  coral: 0xe4553a, coralHi: 0xff8a5c, shell: 0xf2e4c8, shellLo: 0xd8c09a,
  wood: 0x8a6842, woodLo: 0x6a4e30, steel: 0xc8d0d8, steelLo: 0x8a96a4, brass: 0xe0b44a,
  pad1: 0x5c9a3c, pad2: 0x7cba50, padLo: 0x46782c,
}

const PELVIS_Y = 0.48
const THIGH = 0.21, SHIN = 0.2, UPPER = 0.15, FORE = 0.145
const HIP_Y = -0.03
/** Sole points in ankle space (heel, toe tips): used to put the feet on the floor in each pose. */
const SOLE: V3[] = [[0, -0.045, -0.035], [0, -0.045, 0.16], [0.06, -0.045, 0.14], [-0.06, -0.045, 0.14]]

/** Mottled hide: darker blotches on a coarse grid, small pale warts on a fine one. */
function mottle(p: V3, base: number, spots = true): number {
  const s = 0.062
  const cx = Math.floor(p[0] / s), cy = Math.floor(p[1] / s), cz = Math.floor(p[2] / s)
  const h = hash3(cx, cy, cz)
  if (spots && h > 0.5) {
    const ox = (cx + 0.3 + 0.4 * hash3(cy, cz, cx)) * s, oy = (cy + 0.3 + 0.4 * hash3(cz, cx, cy)) * s, oz = (cz + 0.3 + 0.4 * hash3(cx + 7, cy, cz)) * s
    if (Math.hypot(p[0] - ox, p[1] - oy, p[2] - oz) < s * (0.16 + 0.22 * h)) return C.spot
  }
  return wart(p) < 0 && hash3(cy, cx, cz) > 0.5 ? C.wart : base
}
/** Distance-like bump term for warts (negative inside a wart). */
function wart(p: V3): number {
  const s = 0.03
  const cx = Math.floor(p[0] / s), cy = Math.floor(p[1] / s), cz = Math.floor(p[2] / s)
  if (hash3(cx + 3, cy, cz) < 0.55) return 1
  const ox = (cx + 0.5) * s, oy = (cy + 0.5) * s, oz = (cz + 0.5) * s
  return Math.hypot(p[0] - ox, p[1] - oy, p[2] - oz) - 0.0075
}
const bump = (p: V3, d: number): number => (Math.abs(d) < 0.012 ? d - Math.max(0, -wart(p)) * 0.7 : d)

/** Rotate (x, z) about y. */
const roty = (x: number, z: number, a: number): [number, number] => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]

// --- Head: wide, flat, merging into the body ------------------------------------------------
const DOME_X = 0.076, DOME_Y = 0.136, DOME_Z = 0.058
const DOME_R: V3 = [0.056, 0.052, 0.054]
const EYE_TILT = 0.38

function headField(): Field {
  return (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    // Upper jaw and skull: flat top and bottom planes, a round lozenge in plan (a wide frog snout).
    const plan = (rx: number, rz: number, cz: number): number => (Math.hypot(x / rx, (z - cz) / rz) - 1) * Math.min(rx, rz)
    let d = Math.max(rbox(p, [0, 0.062, 0.0], [0.152, 0.056, 0.135], 0.045), plan(0.152, 0.135 - Math.max(0, y - 0.03) * 0.45, 0.0))
    // Lower jaw and the puffed pale throat, tucked just under the upper jaw so the grin reads as a crease.
    const throat = smin(Math.max(rbox(p, [0, -0.002, -0.004], [0.14, 0.05, 0.126], 0.045), plan(0.14, 0.126, -0.004)),
      rbox(p, [0, -0.03, 0.0], [0.11, 0.05, 0.09], 0.05), 0.04)
    d = smin(d, throat, 0.012)
    // Eye domes on top of the head.
    const dome = Math.min(ellipsoid(p, [DOME_X, DOME_Y, DOME_Z], DOME_R), ellipsoid(p, [-DOME_X, DOME_Y, DOME_Z], DOME_R))
    d = smin(d, dome, 0.035)
    if (!(z > 0.05 && y < 0.12)) d = bump(p, d)
    if (d > 0) return [d, C.skin]
    // Eyes on the domes, facing forward and a little outward.
    for (const sx of [-1, 1]) {
      const [lx, lz0] = roty(x - sx * DOME_X, z - DOME_Z, sx * 0.32)
      // Tip the eye up a little so it sits on the front of the dome, facing the street camera.
      const ly = (y - DOME_Y) * Math.cos(EYE_TILT) - lz0 * Math.sin(EYE_TILT)
      const lz = (y - DOME_Y) * Math.sin(EYE_TILT) + lz0 * Math.cos(EYE_TILT)
      if (lz > 0.024 && Math.hypot(lx, ly, lz) < 0.075) {
        const e = eyeAlmond(lx, ly, sx, C.iris, C.crease, 1.7)
        if (e !== null) return [d, e]
        // Heavy brow ridge over each eye, lifted at the outer end (cocky).
        const by = 0.05 + sx * lx * 0.36
        if (Math.abs(ly - by) < 0.0095 && Math.abs(lx) < 0.044) return [d, C.lip]
      }
    }
    const front = z > 0.0
    if (front) {
      // The grin: a very wide line wrapping round the jaw, curling up toward the eyes at the corners.
      const gy = 0.024 + ax * ax * 0.5 + Math.max(0, ax - 0.095) ** 2 * 10
      if (Math.abs(y - gy) < 0.006 && ax < 0.15) return [d, C.lip]
      if (y < gy) return [d, y < -0.03 ? C.bellyLo : C.belly]
      // Nostrils: two small pits high on the snout.
      if (Math.hypot(ax - 0.024, y - 0.098) < 0.0055 && z > 0.1) return [d, C.nostril]
      // Blush under the eyes, above the grin corners.
      if (Math.hypot(ax - 0.1, y - 0.074) < 0.015 && z > 0.05) return [d, C.blush]
      if (z > 0.06 && y < 0.11) return [d, C.skin]
    } else if (y < 0.02) return [d, C.skinLo]
    return [d, mottle(p, C.skin, dome > 0.012)]
  }
}

// --- Body parts ---------------------------------------------------------------------------
function trunkField(): Field {
  return (p) => {
    const [x, y, z] = p
    let d = smin(ellipsoid(p, [0, 0.1, 0.015], [0.152, 0.135, 0.128]), rbox(p, [0, 0.2, -0.005], [0.135, 0.065, 0.098], 0.055), 0.05)
    d = bump(p, d)
    if (d > 0) return [d, C.skin]
    // Woven reed sash from the left shoulder to the right hip.
    const sy = 0.14 + x * 0.95
    if (Math.abs(y - sy) < 0.02) {
      const w = Math.sin((x + y) * 160) * Math.sin((y - sy) * 160)
      return [d - 0.004, Math.abs(y - sy) > 0.016 ? C.reedDk : w > 0 ? C.reed : C.reedLo]
    }
    // Pale belly on the front.
    if (z > 0.02 && (x / 0.118) ** 2 + ((y - 0.1) / 0.16) ** 2 < 1) return [d, y < 0.02 ? C.bellyLo : C.belly]
    return [d, mottle(p, y < 0.02 ? C.skinLo : C.skin)]
  }
}

function pelvisField(): Field {
  return (p) => {
    const [x, y, z] = p
    let d = rbox(p, [0, -0.005, -0.01], [0.12, 0.07, 0.095], 0.055)
    // Reed kilt: a flared shell with a fringe of strips at the hem, and a woven waistband.
    const rad = Math.hypot(x, z / 0.82)
    const r = 0.13 + (0.03 - y) * 0.32
    let kilt = Math.max(Math.abs(rad - r) - 0.011, y - 0.035, -0.072 - y)
    const ang = Math.atan2(x, z)
    const strip = Math.sin(ang * 15)
    if (y < -0.01 && strip < -0.6) kilt = 1
    if (kilt <= 0 && kilt <= d) return [kilt, y > 0.012 ? (Math.sin(ang * 40) > 0 ? C.reedDk : C.reedLo) : strip > 0.45 ? C.reedLo : C.reed]
    d = Math.min(d, kilt)
    return [d, z > 0.04 ? C.bellyLo : C.skinLo]
  }
}

/** Coral-bead necklace hugging the top of the chest, dipping at the front to a scallop shell (the accent). */
function necklaceField(): Field {
  return (p) => {
    const [x, y, z] = p
    const ang = Math.atan2(x, z)
    const ry = 0.205 - 0.055 * Math.max(0, Math.cos(ang))
    // Ring radius follows the trunk surface at that height.
    const rr = 0.142 + (0.2 - ry) * 0.35
    const ring = Math.hypot(Math.hypot(x, z / 0.8) - rr, (y - ry) * 1.1) - 0.015 - 0.006 * Math.cos(ang * 16)
    const sp: V3 = [x, y - 0.12, z - 0.128]
    const sa = Math.atan2(sp[0], sp[1] + 0.01)
    const sr = Math.hypot(sp[0], sp[1] + 0.01)
    const shell = Math.max(sr - 0.034, -sp[1] - 0.006, Math.abs(sp[2] + sr * 0.15) - 0.009)
    if (shell < ring) return [shell, Math.abs(Math.sin(sa * 4.5)) < 0.3 ? C.shellLo : C.shell]
    return [ring, Math.cos(ang * 16) > 0.55 ? C.coralHi : C.coral]
  }
}

/** Long webbed hand hanging down local y: palm, four splayed fingers with pale pads, webbing between. */
function handField(): Field {
  const tips: [number, V3][] = [[-0.022, [0.004, -0.098, -0.03]], [-0.007, [0.0, -0.108, -0.01]], [0.008, [0.0, -0.104, 0.012]], [0.022, [0.004, -0.09, 0.032]]]
  return (p) => {
    let d = rbox(p, [0, -0.024, 0.0], [0.017, 0.028, 0.026], 0.014)
    let padD = 1
    for (const [bz, tip] of tips) {
      d = smin(d, capsule(p, [0, -0.04, bz], tip, 0.0095, 0.0065)[0], 0.01)
      padD = Math.min(padD, ellipsoid(p, tip, [0.011, 0.01, 0.011]))
    }
    // Webbing: a thin sheet between the fingers with a scalloped edge.
    const zz = p[2]
    const edge = -0.078 - 0.01 * Math.cos(zz * 140)
    const web = Math.max(Math.abs(p[0]) - 0.004, edge - p[1], p[1] + 0.03, Math.abs(zz) - 0.03)
    d = Math.min(d, web)
    if (padD <= 0) return [padD, C.pad]
    d = Math.min(d, padD)
    return [d, web <= 0 && Math.abs(p[0]) < 0.006 ? C.web : p[1] > -0.03 ? C.skin : C.skinLo]
  }
}

/** Big webbed frog foot: heel under the ankle, four long splayed toes with pads and webbing. */
function footField(): Field {
  const tips: V3[] = [[-0.064, -0.034, 0.136], [-0.022, -0.034, 0.162], [0.022, -0.034, 0.162], [0.064, -0.034, 0.136]]
  return (p) => {
    const sq: V3 = [1, 0.62, 1]
    let d = capsule(p, [0, -0.012, -0.022], [0, -0.028, 0.05], 0.032, 0.028, sq)[0]
    let padD = 1
    for (const t of tips) {
      d = smin(d, capsule(p, [t[0] * 0.3, -0.03, 0.05], t, 0.013, 0.009, [1, 0.8, 1])[0], 0.016)
      padD = Math.min(padD, ellipsoid(p, [t[0] * 1.03, t[1], t[2] + 0.006], [0.015, 0.011, 0.014]))
    }
    // Webbing: a thin fan between the toes, its front edge scalloped.
    const ang = Math.atan2(p[0], p[2] + 0.02)
    const rr = Math.hypot(p[0], p[2] + 0.02)
    const web = Math.max(Math.abs(p[1] + 0.036) - 0.005, rr - (0.15 - 0.022 * Math.abs(Math.sin(ang * 5.6))), Math.abs(ang) - 0.44, 0.06 - rr)
    d = Math.min(d, web)
    d = Math.max(d, -(p[1] + 0.045))
    if (padD <= 0 && p[1] >= -0.045) return [padD, C.pad]
    d = Math.min(d, Math.max(padD, -(p[1] + 0.045)))
    if (web <= 0 && d >= web - 0.001) return [d, C.web]
    return [d, p[1] < -0.036 ? C.skinLo : mottle(p, C.skin)]
  }
}

/** Fishing trident along local +y: driftwood shaft, reed binding, brass collar, three barbed steel tines. */
function tridentField(): Field {
  return (p) => {
    const [x, , z] = p
    const y = p[1] + 0.06 // the shaft was trimmed by 0.06 so the thrust stays in frame
    const ax = Math.abs(x)
    if (y > -0.37 && y < 0.4 && Math.hypot(x, z) < 0.0115) {
      const bound = (y > 0.3 && y < 0.38) || (y > -0.06 && y < 0.04)
      return [-1, bound ? (Math.sin(y * 420) > 0 ? C.reed : C.reedDk) : Math.sin(y * 90 + x * 300) > 0.7 ? C.woodLo : C.wood]
    }
    if (y >= 0.4 && y < 0.425 && Math.hypot(x, z) < 0.016) return [-1, C.brass]
    if (Math.abs(z) < 0.0075) {
      // Crossbar, centre tine, side tines curving out, and small barbs.
      if (y >= 0.425 && y < 0.445 && ax < 0.05) return [-1, C.steelLo]
      if (y >= 0.445 && y < 0.6 && ax < 0.008 * (1 - Math.max(0, y - 0.56) / 0.045)) return [-1, ax < 0.003 ? C.steelLo : C.steel]
      const sxc = 0.042 + (y - 0.445) * 0.06
      if (y >= 0.43 && y < 0.55 && Math.abs(ax - sxc) < 0.0075 * (1 - Math.max(0, y - 0.515) / 0.04)) return [-1, C.steel]
      if (y > 0.5 && y < 0.53 && ax > sxc - 0.022 && ax < sxc && Math.abs(y - 0.53 + (sxc - ax) * 0.9) < 0.006) return [-1, C.steelLo]
    }
    return [1, 0]
  }
}

// --- Rig ----------------------------------------------------------------------------------
function body(): SculptRig {
  const j: Record<string, Group> = {}
  const root = new Group()
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  pelvis.add(sculpt('mirefolk-pelvis', pelvisField(), [-0.17, -0.1, -0.15], [0.17, 0.08, 0.15]))
  const waist = joint('waist', pelvis, 0, 0.01, 0, j)
  waist.add(sculptDistance('mirefolk-trunk', trunkField(), [-0.18, -0.05, -0.15], [0.18, 0.28, 0.16]))
  waist.add(sculpt('mirefolk-necklace', necklaceField(), [-0.19, 0.07, -0.16], [0.19, 0.24, 0.18]))
  const neck = joint('neck', waist, 0, 0.24, 0.025, j)
  const head = joint('head', neck, 0, 0.01, 0, j)
  head.add(sculpt('mirefolk-head', headField(), [-0.17, -0.09, -0.17], [0.17, 0.2, 0.17]))
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    const sh = joint(`shoulder${n}`, waist, side * 0.135, 0.2, 0.0, j)
    sh.add(limb('mirefolk-upperarm', [0, 0.01, 0], [0, -UPPER, 0], 0.034, 0.027, (t, p) => mottle(p, t > 0.8 ? C.skinLo : C.skin)))
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    el.add(limb('mirefolk-forearm', [0, 0, 0], [0, -FORE, 0], 0.03, 0.024, (t, p) => (t > 0.5 && t < 0.85 ? (Math.sin(p[1] * 260 + p[0] * 60) > 0 ? C.reed : C.reedLo) : mottle(p, C.skin))))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    wr.add(sculpt('mirefolk-hand', handField(), [-0.03, -0.125, -0.05], [0.03, 0.01, 0.05]))
    const hip = joint(`hip${n}`, pelvis, side * 0.07, HIP_Y, 0, j)
    // Big frog thighs and shins, banded darker across.
    const band = (t: number, p: V3, w: number): number => (Math.sin(t * w) > 0.72 ? C.spot : mottle(p, C.skin, false))
    hip.add(limb('mirefolk-thigh', [0, 0.02, 0], [0, -THIGH, 0], 0.064, 0.038, (t, p) => band(t, p, 15)))
    const kn = joint(`knee${n}`, hip, 0, -THIGH, 0, j)
    kn.add(limb('mirefolk-shin', [0, 0, 0], [0, -SHIN, 0], 0.04, 0.026, (t, p) => band(t, p, 14)))
    const an = joint(`ankle${n}`, kn, 0, -SHIN, 0, j)
    an.add(sculpt('mirefolk-foot', footField(), [-0.1, -0.06, -0.07], [0.1, 0.03, 0.2]))
  }
  return { root, j }
}

/** The trident, gripped high on the shaft. */
function trident(): Mesh {
  const m = sculpt('mirefolk-trident', tridentField(), [-0.07, -0.44, -0.02], [0.07, 0.55, 0.02])
  m.rotation.x = Math.PI / 2
  m.position.set(0, -0.045, -0.14)
  return m
}

export const MIREFOLK: SpeciesDef = {
  id: 'mirefolk',
  roles: {
    skin: C.skin, skinLo: C.skinLo, skinHi: C.wart, accent: C.coral, accentHi: C.coralHi,
    cloth: C.reed, clothLo: C.reedLo, plate: C.reed, plateLo: C.reedLo, trim: C.brass, metal: C.steel, metalLo: C.steelLo,
  },
  variants: [
    {},
    { skin: 0x6a9e3e, skinLo: 0x4c7a2a, skinHi: 0x8cbc52 },
    { skin: 0x8aae4a, skinLo: 0x668832, skinHi: 0xaccc64 },
  ],
  outfit: 'cloth',
  body,
  weapon: () => ({ object: trident(), base: [0, 0.3, 0], tip: [0, 0.54, 0] }),
  shield: { at: [0.045, 0.065, 0], scale: 0.85 },
  // Attitude idle: deep frog crouch, knees splayed wide, trident planted, throat out, head cocked.
  idle: {
    pelvis: [0.35, 0.12, 0], waist: [0.1, -0.08, 0.04], neck: [-0.3, 0.1, 0.0], head: [-0.12, 0.18, 0.16],
    shoulderR: [-0.6, -0.6, -1.75], elbowR: [-2.05, 0, 0], wristR: [-0.81, -1.81, -0.52],
    shoulderL: [0.05, 0, 0.65], elbowL: [-1.19, 0, 0], wristL: [0.3, 0, 0.2],
    hipL: [-1.6, 0, 0.75], kneeL: [2.6, 0, 0], ankleL: [-1.2, -0.3, -0.5],
    hipR: [-1.55, 0, -0.7], kneeR: [2.55, 0, 0], ankleR: [-1.2, 0.3, 0.5],
  },
  sole: SOLE,
  hunch: 0.06,
  carry: { at: [0, 0.14, -0.2], size: 0.18 },
}
