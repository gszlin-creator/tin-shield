import { Group, type Mesh } from 'three'
import { capsule, ellipsoid, eyeAlmond, hash3, joint, limb, rbox, sculpt, sculptDistance, smin, type Field, type SculptRig } from '../sculpt'
import type { SpeciesDef } from './kit'

// ---------------------------------------------------------------------------
// Human warden in the character design language (docs/ART-STYLE.md).
// The baseline adventurer: about 5.5 heads tall, slim but sturdy, quilted gambeson under a deep
// blue tabard with brass trim, belt and pouch, leather bracers and boots, a slim arming sword and
// a small round shield (the shared buckler, shield.ts). Local units (≈1.02 tall); the figure
// scales the root to the species height.
// ---------------------------------------------------------------------------

const C = {
  skin: 0xf0bc94, skinLo: 0xd39a74, blush: 0xe88a74, lip: 0xa04a3a, mouth: 0x8a3a2e,
  hair: 0x8a4a22, hairHi: 0xa8602c, hairLo: 0x6a3418, brow: 0x5a2c14,
  iris: 0x3a7ec0, crease: 0xc0805e,
  gamb: 0xd8b27a, gambLo: 0xb48c58, tabard: 0x2a56a8, tabardHi: 0x3a6cc4, tabardLo: 0x1e4084,
  brass: 0xe0b04a, brassLo: 0xa87a2a,
  leather: 0x8a5230, leatherHi: 0xa66a3c, leatherLo: 0x643820,
  pants: 0x7a6448, pantsLo: 0x64503a,
  boot: 0x7a4626, bootHi: 0x9a5e34, sole: 0x4a2c1a,
  steel: 0xd0d8e0, steelLo: 0x8a98a8,
}

const PELVIS_Y = 0.5
const THIGH = 0.205, SHIN = 0.2, UPPER = 0.165, FORE = 0.15

// --- Head: moderate skull, real face, swept fringe and a tied-back tail -------------------------
function head(): Group {
  const g = new Group()
  const EYE_X = 0.035, EYE_Y = 0.086, K = 1.0, HS = 0.9 // HS: head scale, keeps the head moderate
  const field: Field = (q) => {
    const p: [number, number, number] = [q[0] / HS, q[1] / HS, q[2] / HS]
    const [x, y, z] = p
    const ax = Math.abs(x)
    // Skull: a bevelled box blended with a rounder cranium; a narrower jaw tapering to the chin.
    let d = smin(rbox(p, [0, 0.1, -0.004], [0.072, 0.07, 0.074], 0.038), ellipsoid(p, [0, 0.105, -0.008], [0.078, 0.082, 0.084]), 0.025)
    const jawW = 0.052 + Math.max(0, y - 0.02) * 0.35
    d = smin(d, rbox(p, [0, 0.045, 0.012], [Math.min(jawW, 0.066), 0.032, 0.06], 0.026), 0.03)
    // Small nose and ears.
    d = Math.min(d, capsule(p, [0, 0.08, 0.066], [0, 0.054, 0.086], 0.009, 0.011)[0])
    for (const sx of [-1, 1]) d = smin(d, capsule(p, [sx * 0.07, 0.085, -0.01], [sx * 0.08, 0.07, -0.016], 0.016, 0.01, [0.6, 1, 1])[0], 0.008)
    // Hair: a volume cap over the crown and back, a swept fringe across the brow (right to left).
    let hair = smin(ellipsoid(p, [0, 0.13, -0.016], [0.086, 0.078, 0.088]), rbox(p, [0, 0.1, -0.04], [0.08, 0.06, 0.05], 0.04), 0.02)
    hair = Math.max(hair, -(y - 0.148 + Math.max(0, 0.01 - z) * 1.6 + Math.max(0, ax - 0.05) * 1.4)) // hairline: open face, low temples and back
    const fringe = Math.min(
      capsule(p, [-0.06, 0.175, 0.045], [0.05, 0.128, 0.076], 0.026, 0.011, [1, 0.7, 0.8])[0],
      capsule(p, [-0.03, 0.185, 0.03], [0.074, 0.112, 0.052], 0.022, 0.01, [1, 0.8, 0.9])[0],
      capsule(p, [0.02, 0.2, 0.0], [-0.072, 0.13, 0.05], 0.022, 0.012, [1, 0.8, 0.9])[0],
    )
    hair = smin(hair, fringe, 0.02)
    if (hair <= 0 && hair < d + 0.004) {
      const streak = Math.sin(x * 160 + z * 60 - y * 40)
      return [hair * HS, streak > 0.6 ? C.hairHi : y < 0.1 && z < -0.03 ? C.hairLo : C.hair]
    }
    d = Math.min(d, hair)
    if (d > 0) return [d * HS, C.skin]
    d *= HS
    // Face paint on the front plane.
    if (z > 0.045) {
      for (const sx of [-1, 1]) {
        const ex = x - sx * EYE_X, ey = y - EYE_Y
        if (z > 0.055) {
          const e = eyeAlmond(ex, ey, sx, C.iris, C.crease, K)
          if (e !== null) return [d, e]
        }
        // Brows: thick, a confident lift at the outer end, the left one cocked higher.
        const lift = sx > 0 ? 0.006 : 0
        const by = EYE_Y + 0.027 + lift + (ax - 0.016) * (sx > 0 ? 0.32 : 0.12)
        if (Math.sign(x) === sx && ax > 0.012 && ax < 0.058 && Math.abs(y - by) < 0.0055 && z > 0.05) return [d, C.brow]
      }
      // Mouth: a small lopsided smirk, the left corner tucked up.
      const my = 0.04 + (x > 0 ? x * x * 9 + x * 0.12 : x * x * 3)
      if (ax < 0.026 && y > my - 0.002 && y < my + 0.004 && z > 0.06) return [d, C.mouth]
      if (Math.hypot(ax - 0.05, y - 0.06) < 0.012 && z > 0.04) return [d, C.blush]
      if (y < 0.06 && Math.abs(x) < 0.01 && y > 0.055 && z > 0.08) return [d, C.skinLo]
    }
    if (y < 0.02) return [d, C.skinLo]
    return [d, C.skin]
  }
  g.add(sculpt('human-head', field, [-0.11, -0.01, -0.12], [0.11, 0.24, 0.12]))
  // Tied-back tail: a leather tie and a tapering swept tail.
  const tail = sculpt('human-tail', (p) => {
    const [d, t] = capsule(p, [0, 0, 0], [0.008, -0.1, -0.05], 0.022, 0.008, [1.15, 1, 0.9])
    const knot = rbox(p, [0, -0.004, 0.0], [0.024, 0.01, 0.022], 0.008)
    if (knot <= 0) return [knot, C.leather]
    return [Math.min(d, knot), t > 0.8 ? C.hairLo : Math.sin(p[0] * 300) > 0.5 ? C.hairHi : C.hair]
  }, [-0.04, -0.13, -0.09], [0.04, 0.03, 0.04])
  tail.position.set(0, 0.117, -0.088)
  tail.rotation.x = 0.35
  g.add(tail)
  return g
}

// --- The warden -----------------------------------------------------------------------------------
function body(): SculptRig {
  const j: Record<string, Group> = {}
  const root = new Group()
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  // Hips: breeches, with the tabard skirt hanging front and back below the belt.
  pelvis.add(sculptDistance('human-hips', (p) => {
    const [x, y, z] = p
    let d = rbox(p, [0, -0.01, 0], [0.098, 0.06, 0.066], 0.04)
    const skirtW = 0.062 + Math.max(0, -y) * 0.12
    const skirt = rbox(p, [0, -0.06, 0], [skirtW, 0.1, 0.074], 0.012)
    const panel = Math.max(skirt, -(Math.abs(z) - 0.05)) // front and back panels only
    d = Math.min(d, panel)
    if (panel <= 0 && Math.abs(z) > 0.05) {
      const edge = Math.abs(x) > skirtW - 0.012 || y < -0.145
      return [d, edge ? C.brass : y < -0.12 ? C.tabardLo : C.tabard]
    }
    return [d, y > 0.03 ? C.gamb : C.pants]
  }, [-0.13, -0.18, -0.1], [0.13, 0.08, 0.1]))
  const waist = joint('waist', pelvis, 0, 0.01, 0, j)
  // Torso: a slim waist under a fuller chest; quilted gambeson, a blue tabard with brass trim, belt.
  waist.add(sculptDistance('human-torso', (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    let d = rbox(p, [0, 0.07, 0.004], [0.092, 0.08, 0.062], 0.04)
    d = smin(d, rbox(p, [0, 0.18, 0.0], [0.118, 0.07, 0.07], 0.045), 0.05)
    d = smin(d, ellipsoid(p, [0, 0.165, 0.03], [0.1, 0.06, 0.05]), 0.03)
    if (d > 0) return [d, C.gamb]
    // Belt with a brass buckle.
    if (y < 0.03 && y > -0.006) return [d, ax < 0.016 && z > 0.04 ? (ax < 0.008 && Math.abs(y - 0.012) < 0.006 ? C.leatherLo : C.brass) : C.leather]
    // Tabard: front and back panels narrowing to the shoulders, trimmed in brass.
    const tw = 0.074 - Math.max(0, y - 0.15) * 0.25
    if (Math.abs(z) > 0.02 && y < 0.24) {
      if (ax < tw - 0.012) {
        // A brass star device on the chest.
        if (z > 0 && Math.abs(Math.hypot(x, y - 0.15) - 0.018) < 0.005) return [d, C.brass]
        if (z > 0 && Math.hypot(x, y - 0.15) < 0.006) return [d, C.brass]
        return [d, hash3(Math.round(x * 80), Math.round(y * 80), Math.round(z * 80)) > 0.85 ? C.tabardHi : C.tabard]
      }
      if (ax < tw) return [d, C.brass]
    }
    // Quilting on the gambeson.
    const quilt = Math.abs(Math.sin((y + ax * 0.5) * 160)) < 0.2
    return [d, quilt ? C.gambLo : C.gamb]
  }, [-0.15, -0.03, -0.1], [0.15, 0.27, 0.11]))
  // Pouch on the left hip, a scabbard loop hint on the right.
  const pouch = sculpt('human-pouch', (p) => {
    const d = rbox(p, [0, 0, 0], [0.018, 0.026, 0.024], 0.01)
    return [d, p[1] > 0.012 ? C.leatherHi : Math.abs(p[2]) < 0.004 && p[1] > 0 ? C.brass : C.leather]
  }, [-0.03, -0.04, -0.04], [0.03, 0.04, 0.04])
  pouch.position.set(0.102, -0.012, 0.02)
  waist.add(pouch)
  // Neck with the gambeson's standing collar.
  const neck = joint('neck', waist, 0, 0.255, 0.0, j)
  neck.add(sculpt('human-neck', (p) => {
    const col = rbox(p, [0, 0.0, 0], [0.052, 0.018, 0.046], 0.018)
    const nk = capsule(p, [0, -0.01, 0.004], [0, 0.05, 0.004], 0.03, 0.028)[0]
    if (col <= 0) return [col, Math.abs(p[1] - 0.012) < 0.004 ? C.gambLo : C.gamb]
    return [Math.min(col, nk), C.skin]
  }, [-0.07, -0.03, -0.06], [0.07, 0.07, 0.06]))
  const hd = joint('head', neck, 0, 0.03, 0.004, j)
  const headMesh = head()
  headMesh.position.y = -0.005
  hd.add(headMesh)
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    const sh = joint(`shoulder${n}`, waist, side * 0.135, 0.215, 0, j)
    // Padded upper sleeve with a small roll at the shoulder (no boxy pauldron).
    sh.add(limb(`human-upper`, [0, 0.02, 0], [0, -UPPER, 0], 0.038, 0.03, (t, p) => (Math.abs(Math.sin(p[1] * 150)) < 0.18 ? C.gambLo : t < 0.15 ? C.gambLo : C.gamb)))
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    // Forearm: gambeson cuff, then a laced leather bracer.
    el.add(limb(`human-fore`, [0, 0, 0], [0, -FORE, 0], 0.033, 0.027, (t, p) => {
      if (t < 0.2) return C.gamb
      if (t > 0.92) return C.skin
      if (Math.abs(t - 0.28) < 0.04 || Math.abs(t - 0.86) < 0.04) return C.leatherLo
      return Math.abs(p[0]) < 0.004 && p[2] > 0 && Math.sin(p[1] * 400) > 0 ? C.brass : C.leather
    }))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    // Hand: a soft fist with a thumb, fingerless leather glove.
    wr.add(sculpt('human-hand', (p) => {
      let d = rbox(p, [0, -0.028, 0.004], [0.022, 0.032, 0.025], 0.013)
      d = smin(d, capsule(p, [0, -0.012, 0.018], [0, -0.034, 0.036], 0.01, 0.008)[0], 0.01)
      return [d, p[1] > -0.024 ? C.leatherLo : p[1] < -0.05 ? C.skinLo : C.skin]
    }, [-0.035, -0.07, -0.035], [0.035, 0.01, 0.05]))
    const hip = joint(`hip${n}`, pelvis, side * 0.052, -0.03, 0, j)
    hip.add(limb(`human-thigh`, [0, 0.02, 0], [0, -THIGH, 0], 0.05, 0.038, (t) => (t < 0.1 ? C.pants : C.pants)))
    const kn = joint(`knee${n}`, hip, 0, -THIGH, 0, j)
    // Shin inside a tall boot with a folded cuff.
    kn.add(limb(`human-shin`, [0, 0, 0], [0, -SHIN, 0], 0.04, 0.03, (t, p) => {
      if (t < 0.12) return C.pants
      if (t < 0.24) return C.bootHi
      return Math.abs(p[0]) < 0.004 && p[2] > 0 ? C.leatherLo : C.boot
    }))
    const an = joint(`ankle${n}`, kn, 0, -SHIN, 0, j)
    an.add(sculpt('human-boot', (p) => {
      let d = rbox(p, [0, -0.034, 0.03], [0.034, 0.026, 0.068], 0.022)
      d = smin(d, capsule(p, [0, 0.0, 0], [0, -0.03, 0], 0.032, 0.034)[0], 0.02)
      d = Math.max(d, -(p[1] + 0.06))
      return [d, p[1] < -0.05 ? C.sole : p[1] > -0.02 ? C.bootHi : C.boot]
    }, [-0.05, -0.07, -0.06], [0.05, 0.04, 0.12]))
  }
  return { root, j }
}

/** Slim arming sword: steel blade with a fuller, brass cross and pommel, wrapped grip. */
function sword(): Mesh {
  const m = sculpt('human-sword', (p) => {
    const [x, y, z] = p
    if (y < -0.014 && y > -0.04 && Math.hypot(x, z) < 0.014) return [-1, C.brass] // pommel
    if (y >= -0.014 && y < 0.07 && Math.abs(x) < 0.009 && Math.abs(z) < 0.009) return [-1, Math.sin(y * 420) > 0 ? C.leather : C.leatherLo]
    if (y >= 0.07 && y < 0.085 && Math.abs(x) < 0.05 && Math.abs(z) < 0.01) return [-1, Math.abs(x) > 0.04 ? C.brassLo : C.brass]
    const L = 0.42
    const w = 0.019 * (1 - Math.max(0, (y - 0.085 - L * 0.7) / (L * 0.3)) ** 1.5)
    if (y >= 0.085 && y < 0.085 + L && Math.abs(x) < w && Math.abs(z) < 0.0065) return [-1, Math.abs(x) < 0.004 && y < 0.085 + L * 0.75 ? C.steelLo : C.steel]
    return [1, 0]
  }, [-0.055, -0.045, -0.015], [0.055, 0.51, 0.015])
  m.rotation.x = Math.PI / 2
  m.position.set(0, -0.03, 0.008)
  return m
}

export const HUMAN: SpeciesDef = {
  id: 'human',
  roles: {
    skin: C.skin, skinLo: C.skinLo, hair: C.hair, hairHi: C.hairHi, hairLo: C.hairLo,
    accent: C.tabard, accentHi: C.tabardHi, accentLo: C.tabardLo, plate: C.gamb, plateLo: C.gambLo,
    trim: C.brass, trimLo: C.brassLo, pants: C.pants, pantsLo: C.pantsLo, metal: C.steel, metalLo: C.steelLo,
  },
  variants: [
    {},
    { skin: 0xd8a070, skinLo: 0xb8805a, hair: 0x2a1a12, hairHi: 0x4a3222, hairLo: 0x1a100a },
    { skin: 0xa8704a, skinLo: 0x8a5636, hair: 0x1e1410, hairHi: 0x3a2a20, hairLo: 0x120a06 },
    { skin: 0xf6cca8, skinLo: 0xdaa888, hair: 0xd0a050, hairHi: 0xe8c070, hairLo: 0xa87a34 },
  ],
  outfit: 'accent',
  body,
  weapon: () => ({ object: sword(), base: [0, 0.085, 0], tip: [0, 0.505, 0] }),
  shield: { at: [0.05, 0.07, 0], scale: 1 },
  idle: {
    pelvis: [0, 0.2, 0.06], waist: [0.05, -0.14, -0.07], neck: [0.0, 0.08, 0.05], head: [-0.06, 0.16, 0.12],
    shoulderR: [-0.25, 0, -0.3], elbowR: [-1.0, 0, 0], wristR: [2.6, 0, 0.1],
    shoulderL: [0.2, 0, 0.75], elbowL: [-0.25, 0, -1.8], wristL: [0, 0, 0.5],
    hipL: [0.0, 0, 0.06], kneeL: [0.04, 0, 0], ankleL: [0, 0, -0.06],
    hipR: [-0.22, 0.35, -0.18], kneeR: [0.32, 0, 0], ankleR: [-0.05, 0, 0.16],
  },
  sole: [[0, -0.06, -0.025], [0, -0.06, 0.09]],
  hunch: 0,
  carry: { at: [0, 0.15, -0.14], size: 0.18 },
}
