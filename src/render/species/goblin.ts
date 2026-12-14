import { Group, type Mesh } from 'three'
import { capsule, ellipsoid, eyeSlit, hash3, joint, limb, rbox, sculpt, sculptDistance, smin, type Field, type SculptRig, type V3 } from '../sculpt'
import type { SpeciesDef } from './kit'

// ---------------------------------------------------------------------------
// Goblin (approved reference, docs/ART-STYLE.md): squat, pot-bellied, long-eared, big pointed
// nose, slit eyes. Ochre tunic, laced leather vest, satchel, red scarf, a slim dagger.
// Local units; the figure scales the root to the species height (RENDER.sculpt.height).
// ---------------------------------------------------------------------------

const C = {
  skin: 0x86b64c, skinLo: 0x5e8a34, skinHi: 0xa6d064, blush: 0xd88a62, lip: 0x3a2418,
  white: 0xf4f0e0, brow: 0x3a4a1c, hair: 0x2e2014, lid: 0x4a6e26, iris: 0xf0c040,
  tunic: 0xc8783a, vest: 0x7a5232, vestHi: 0x94683e, belt: 0x3e2a1a, brass: 0xe0b44a,
  pants: 0x6a7448, wrap: 0xd8c8a0, wrapLo: 0xb0a07a, shoe: 0x5e3a22, shoeHi: 0x7c5030,
  scarf: 0xc8342a, scarfHi: 0xe85a3a, steel: 0xc8d0d8, steelLo: 0x8a96a4,
}

const PELVIS_Y = 0.283
const THIGH = 0.1, SHIN = 0.095, UPPER = 0.11, FORE = 0.1

function head(): Group {
  const g = new Group()
  const field: Field = (p) => {
    const [x, y, z] = p
    const ax = Math.abs(x)
    // Soft-cornered box skull and a narrower muzzle, plus the big pointed nose with a bulb tip.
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
    if (z > 0.06) {
      for (const sx of [-1, 1]) {
        const ex = x - sx * 0.044, ey = y - 0.108
        if (z > 0.075) {
          const e = eyeSlit(ex, ey, sx, C.iris, C.lid)
          if (e !== null) return [d, e]
        }
        // Brows: thick, angled up at the outer end (cheeky).
        const by = 0.16 + (ax - 0.02) * 0.45
        if (Math.sign(x) === sx && ax > 0.012 && ax < 0.08 && Math.abs(y - by) < 0.008 && z > 0.075) return [d, C.brow]
      }
      // Wide grin, curling up at the corners, with two little tusks.
      const gy = 0.026 + ax * ax * 8
      if (ax < 0.066 && Math.abs(y - gy) < 0.006 && z > 0.07) return [d, C.lip]
      if (Math.abs(ax - 0.035) < 0.007 && y > gy - 0.003 && y < gy + 0.016 && z > 0.07) return [d, C.white]
      if (Math.hypot(ax - 0.072, y - 0.07) < 0.016 && z > 0.07) return [d, C.blush]
    }
    if (y < 0.03) return [d, C.skinLo]
    if (y > 0.17 && hash3(Math.round(x * 300), Math.round(y * 300), Math.round(z * 300)) > 0.8) return [d, C.skinLo]
    return [d, C.skin]
  }
  g.add(sculpt('goblin-head', field, [-0.13, -0.02, -0.12], [0.13, 0.27, 0.2]))
  // Big swept ears, pink inside, a brass ring in the left one.
  for (const sx of [-1, 1]) {
    const ear: Field = (p) => {
      const [dd, t] = capsule(p, [sx * 0.085, 0.11, -0.01], [sx * 0.24, 0.16, -0.06], 0.04, 0.006, [1, 1, 0.45])
      const inner = p[2] > -0.02 + t * -0.03 && t > 0.15 && t < 0.85 && dd < -0.006
      const ring = sx > 0 && Math.abs(Math.hypot(p[0] - sx * 0.15, p[1] - 0.105) - 0.013) < 0.004 && Math.abs(p[2] + 0.035) < 0.01
      if (ring) return [-1, C.brass]
      return [dd, inner ? C.blush : t > 0.9 ? C.skinLo : C.skin]
    }
    g.add(sculpt(`goblin-ear${sx}`, ear, sx < 0 ? [-0.26, 0.05, -0.1] : [0.06, 0.05, -0.1], sx < 0 ? [-0.06, 0.2, 0.04] : [0.26, 0.2, 0.04]))
  }
  return g
}

function body(): SculptRig {
  const j: Record<string, Group> = {}
  const root = new Group()
  const pelvis = joint('pelvis', root, 0, PELVIS_Y, 0, j)
  // Hips: breeches with a tunic hem over them.
  pelvis.add(sculpt('goblin-hips', (p) => [rbox(p, [0, -0.005, 0], [0.1, 0.062, 0.074], 0.04), p[1] > 0.02 ? C.tunic : C.pants], [-0.12, -0.08, -0.09], [0.12, 0.08, 0.09]))
  const waist = joint('waist', pelvis, 0, 0.01, 0, j)
  // Torso: a little pot belly under a narrow chest; tunic, laced leather vest, belt, satchel strap.
  waist.add(sculptDistance('goblin-torso', (p) => {
    const [x, y, z] = p
    let d = rbox(p, [0, 0.07, 0.012], [0.104, 0.075, 0.084], 0.05)
    d = smin(d, rbox(p, [0, 0.16, -0.004], [0.11, 0.05, 0.07], 0.04), 0.04)
    if (d > 0) return [d, C.tunic]
    const ax = Math.abs(x)
    if (y < 0.025) return [d, ax < 0.015 && z > 0.05 ? C.brass : C.belt]
    if (Math.abs(y - (0.13 + x * 1.3)) < 0.012 && (z > 0.02 || z < -0.03)) return [d, C.belt]
    // Open vest: leather at the sides and back, tunic showing in a V down the front with lacing.
    const vOpen = z > 0.02 && ax < 0.02 + (y - 0.03) * 0.3
    if (vOpen) return [d, Math.abs(Math.sin(y * 200)) < 0.3 && ax < 0.02 ? C.wrap : y > 0.18 ? C.skin : C.tunic]
    return [d, hash3(Math.round(x * 90), Math.round(y * 90), Math.round(z * 90)) > 0.85 ? C.vestHi : C.vest]
  }, [-0.14, -0.02, -0.11], [0.14, 0.23, 0.11]))
  const satchel = sculpt('goblin-satchel', (p) => [ellipsoid(p, [0, 0, 0], [0.025, 0.035, 0.04]), p[1] > 0.015 ? C.vestHi : C.vest], [-0.04, -0.05, -0.05], [0.04, 0.05, 0.05])
  satchel.position.set(0.112, 0.03, 0.01)
  waist.add(satchel)
  // Scarf round the neck with a knot, tails hanging at the back.
  const neck = joint('neck', waist, 0, 0.205, 0.005, j)
  neck.add(sculpt('goblin-scarf', (p) => {
    let d = ellipsoid(p, [0, 0.005, 0], [0.07, 0.03, 0.06])
    d = smin(d, ellipsoid(p, [-0.035, -0.01, 0.05], [0.022, 0.025, 0.018]), 0.015)
    return [d, Math.abs(Math.sin(p[0] * 120 + p[1] * 60)) < 0.25 ? C.scarfHi : C.scarf]
  }, [-0.08, -0.04, -0.07], [0.08, 0.04, 0.08]))
  const tail = sculpt('goblin-scarftail', (p) => {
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
    sh.add(limb('goblin-upper', [0, 0.01, 0], [0, -UPPER, 0], 0.036, 0.03, (t) => (t < 0.25 ? C.vest : C.skin)))
    const el = joint(`elbow${n}`, sh, 0, -UPPER, 0, j)
    el.add(limb('goblin-fore', [0, 0, 0], [0, -FORE, 0], 0.032, 0.028, (t, p) => (t > 0.45 ? (Math.sin(p[1] * 260 + p[0] * 40) > 0 ? C.wrap : C.wrapLo) : C.skin)))
    const wr = joint(`wrist${n}`, el, 0, -FORE, 0, j)
    // Hand: a soft mitten with a thumb, slightly oversized.
    wr.add(sculpt('goblin-hand', (p) => {
      let d = rbox(p, [0, -0.032, 0.004], [0.026, 0.036, 0.029], 0.015)
      d = smin(d, capsule(p, [0, -0.015, 0.02], [0, -0.04, 0.042], 0.012, 0.009)[0], 0.012)
      return [d, p[1] < -0.055 ? C.skinLo : C.skin]
    }, [-0.04, -0.08, -0.04], [0.04, 0.01, 0.06]))
    const hip = joint(`hip${n}`, pelvis, side * 0.056, -0.03, 0, j)
    hip.add(limb('goblin-thigh', [0, 0.01, 0], [0, -THIGH, 0], 0.047, 0.038, (t, p) => (t > 0.85 && Math.sin(p[0] * 300) > 0 ? C.wrap : C.pants)))
    const kn = joint(`knee${n}`, hip, 0, -THIGH, 0, j)
    kn.add(limb('goblin-shin', [0, 0, 0], [0, -SHIN, 0], 0.036, 0.03, (t, p) => (t > 0.55 ? (Math.sin(p[1] * 280) > 0 ? C.wrap : C.wrapLo) : C.skin)))
    const an = joint(`ankle${n}`, kn, 0, -SHIN, 0, j)
    // Pointed shoe with a curled toe.
    an.add(sculpt('goblin-shoe', (p) => {
      let d = capsule(p, [0, -0.025, -0.02], [0, -0.035, 0.085], 0.03, 0.016, [1, 0.75, 1])[0]
      d = smin(d, ellipsoid(p, [0, -0.012, 0.105], [0.01, 0.013, 0.01]), 0.012)
      d = Math.max(d, -(p[1] + 0.058))
      return [d, p[1] < -0.05 ? 0x3a2414 : p[1] > -0.012 ? C.shoeHi : C.shoe]
    }, [-0.04, -0.07, -0.06], [0.04, 0.01, 0.13]))
  }
  return { root, j }
}

/** A slim dagger: steel with a fuller, brass guard, wrapped grip. */
function dagger(): Mesh {
  const m = sculpt('goblin-dagger', (p) => {
    const [x, y, z] = p
    if (y < 0.06 && y > -0.01 && Math.abs(x) < 0.009 && Math.abs(z) < 0.008) return [-1, Math.sin(y * 400) > 0 ? C.belt : C.vest]
    if (y >= 0.06 && y < 0.075 && Math.abs(x) < 0.03 && Math.abs(z) < 0.009) return [-1, C.brass]
    const w = 0.016 * (1 - Math.max(0, (y - 0.075) / 0.2) ** 2)
    if (y >= 0.075 && y < 0.28 && Math.abs(x) < w && Math.abs(z) < 0.007) return [-1, Math.abs(x) < 0.004 ? C.steelLo : C.steel]
    return [1, 0]
  }, [-0.035, -0.015, -0.012], [0.035, 0.285, 0.012])
  m.rotation.x = Math.PI / 2 - 0.3
  m.position.set(0, -0.04, 0.02)
  return m
}

export const GOBLIN: SpeciesDef = {
  id: 'goblin',
  roles: {
    skin: C.skin, skinLo: C.skinLo, skinHi: C.skinHi, hair: C.hair, cloth: C.tunic, pants: C.pants,
    accent: C.scarf, accentHi: C.scarfHi, plate: C.vest, plateHi: C.vestHi, trim: C.brass, metal: C.steel, metalLo: C.steelLo,
  },
  variants: [{}, { skin: 0x76a842, skinLo: 0x52802c, skinHi: 0x96c45a }, { skin: 0x98b84e, skinLo: 0x6c8c34, skinHi: 0xb4d468 }],
  outfit: 'cloth',
  body,
  weapon: () => ({ object: dagger(), base: [0, 0.075, 0], tip: [0, 0.28, 0] }),
  shield: { at: [0.042, 0.055, 0], scale: 0.72 },
  // Swagger idle: weight on the left leg, hand on hip, dagger twirled low, head cocked.
  idle: {
    pelvis: [0, 0.15, 0.06], waist: [0.18, -0.1, -0.05], neck: [-0.1, 0.1, 0.12], head: [-0.05, 0.15, 0.08],
    shoulderL: [0.1, 0, 0.75], elbowL: [-2.0, 0.3, 0], wristL: [0, 0, 0.3],
    shoulderR: [-0.35, 0, -0.25], elbowR: [-0.9, 0, 0], wristR: [0.2, 0, 0],
    hipL: [-0.05, 0, 0.05], kneeL: [0.1, 0, 0], ankleL: [-0.05, 0, -0.05],
    hipR: [-0.3, 0.3, -0.2], kneeR: [0.25, 0, 0], ankleR: [0.05, 0, 0.15],
  },
  sole: [[0, -0.058, -0.045], [0, -0.058, 0.1]],
  hunch: 0.14,
  carry: { at: [0, 0.11, -0.15], size: 0.17 },
}
