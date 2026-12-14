import { Group } from 'three'
import type { MonsterId } from '../../data/monsters'
import { capsule, ellipsoid, eyeSlit, rbox, sculpt, type Field, type V3 } from '../sculpt'
import { eyesAt, hang, sh, speckle, union, type Creature, type Shape } from './creatures'

/**
 * Dungeon monsters in the signature-silhouette recipe (docs/ART-STYLE.md, Monsters): one bold shape each,
 * rounded masses, a few strong features, pattern for detail, plus a little worn kit. Local units match the
 * heroes (a goblin is about 1 tall). Bodies face +z; named joints feed the gait code in monsters.ts.
 */

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** A string of beads hanging between two points with sag, as small spheres. */
export function beads(p: V3, a: V3, b: V3, sag: number, n: number, r: number): number {
  let d = 1
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = a[0] + (b[0] - a[0]) * t
    const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag
    const z = a[2] + (b[2] - a[2]) * t
    d = Math.min(d, ellipsoid(p, [x, y, z], [r, r, r]))
  }
  return d
}


/** Overlapping scalloped plates (fur tufts, scales, feathers): how close to a plate's free edge, and a per-plate id. */
export function plates(s: number, y: number, rowH: number, colW: number): [number, number] {
  const r0 = Math.floor(y / rowH)
  for (const r of [r0 + 1, r0]) {
    const cu = s / colW + (r & 1) * 0.5
    const c = Math.floor(cu)
    const u = cu - c - 0.5
    const yb = r * rowH - 0.5 * rowH * (1 - 4 * u * u)
    if (y >= yb) return [1 - Math.min(1, (y - yb) / rowH), hash(r, c, 7)]
  }
  return [0, 0]
}

export function hash(a: number, b: number, c: number): number {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return v - Math.floor(v)
}

export function shade(hex: number, f: number): number {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * f))
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * f))
  const b = Math.min(255, Math.round((hex & 255) * f))
  return (r << 16) | (g << 8) | b
}

export function lerpc(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t)
}

/** A tone from a small palette by noise, so large areas break up into three or four related colours. */
export function pal(p: V3, tones: number[], scale = 26, salt = 0): number {
  return tones[Math.floor(speckle([p[0] + salt, p[1], p[2]], scale) * tones.length) % tones.length]
}

/** Smallest of any number of distances. */
export const lo = (...n: number[]): number => Math.min(...n)

/** The best (nearest) of some coloured shapes, without blending. */
export function nearest(...shapes: Shape[]): Shape {
  let best = shapes[0]
  for (const s of shapes) if (s[0] < best[0]) best = s
  return best
}


// ------------------------------------------------------------------ bilge rat

const RAT = { fur: 0x8c7258, furHi: 0xa88a68, furLo: 0x6a5240, tuft: 0x5e4838, rust: 0x9a6a44, belly: 0xc4ac8a, skin: 0xd88a88, skinDk: 0xb06a6c, tooth: 0xeedc9c, toothDk: 0xb8a468, eye: 0xff7a40, dark: 0x2a1c14, whisker: 0xe8e0cc, cord: 0x5a3a20, leather: 0x7a4a28, brass: 0xd4a444, brassDk: 0x8a6a28, bone: 0xe8e0c8, iron: 0x8a8e96, rust2: 0x9a5a34, claw: 0xd8ccae, scar: 0xdcc0a4 }

function rat(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const trunk: Field = (p) => {
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.34, -0.3], [0.2, 0.22, 0.3]), 0),
      sh(ellipsoid(p, [0, 0.36, 0.0], [0.17, 0.2, 0.26]), 0),
      sh(ellipsoid(p, [0, 0.27, 0.27], [0.14, 0.15, 0.2]), 0),
      // Shoulder blades and a hip bone showing through: a hunted, wiry look.
      sh(ellipsoid(p, [0.1, 0.38, 0.12], [0.06, 0.1, 0.12]), 0),
      sh(ellipsoid(p, [-0.1, 0.38, 0.12], [0.06, 0.1, 0.12]), 0),
    ]
    let [d] = union(0.09, ...shapes)
    // Layered fur: scalloped tufts in rows, lifted off the body and tipped lighter.
    const around = Math.atan2(p[0], p[1] - 0.3) * 0.2
    const [edge, id] = plates(around, p[2] + 0.7, 0.07, 0.09)
    d -= edge * 0.016
    let c = id > 0.8 ? RAT.rust : id < 0.18 ? RAT.furLo : RAT.fur
    if (edge > 0.78 && id > 0.35) c = RAT.furHi
    if (p[1] < 0.22) c = lerpc(RAT.belly, RAT.fur, smooth(0.14, 0.24, p[1]))
    // Bare mangy patches with scabs, and a pale old scar across the flank.
    if (speckle(p, 18) > 0.94 && p[1] > 0.3) c = speckle(p, 40) > 0.7 ? RAT.skinDk : RAT.skin
    if (Math.abs(p[2] + 0.12 - 0.6 * (p[1] - 0.3)) < 0.011 && p[0] > 0.1 && p[1] < 0.45) c = RAT.scar
    const legs: Shape[] = []
    for (const sx of [-1, 1]) {
      legs.push(sh(capsule(p, [sx * 0.11, 0.2, 0.22], [sx * 0.13, 0.04, 0.3], 0.055, 0.045)[0], RAT.fur))
      legs.push(sh(ellipsoid(p, [sx * 0.13, 0.025, 0.32], [0.055, 0.03, 0.07]), RAT.skin))
      legs.push(sh(ellipsoid(p, [sx * 0.15, 0.17, -0.36], [0.09, 0.15, 0.16]), RAT.fur))
      legs.push(sh(ellipsoid(p, [sx * 0.15, 0.025, -0.28], [0.06, 0.03, 0.11]), RAT.skin))
      // Toes and hooked claws.
      for (const dx of [-0.03, 0, 0.03]) {
        legs.push(sh(ellipsoid(p, [sx * 0.13 + dx, 0.02, 0.385], [0.014, 0.016, 0.03]), RAT.skinDk))
        legs.push(sh(capsule(p, [sx * 0.13 + dx, 0.02, 0.41], [sx * 0.13 + dx, 0.008, 0.45], 0.008, 0.002)[0], RAT.claw))
      }
    }
    // A scavenged collar: studded leather, with a coin, a key, a knucklebone and a bent spoon.
    const cord = Math.hypot(Math.hypot(p[0], (p[1] - 0.25) * 1.15) - 0.15, p[2] - 0.27) - 0.02
    const stud = Math.abs(Math.sin(Math.atan2(p[0], p[1] - 0.25) * 6)) > 0.97 && cord < 0.03 ? -0.01 : 1
    const coin = rbox(p, [0.06, 0.1, 0.4], [0.035, 0.035, 0.008], 0.006)
    const key = lo(rbox(p, [-0.05, 0.11, 0.4], [0.008, 0.045, 0.008], 0.004), rbox(p, [-0.05, 0.145, 0.4], [0.02, 0.01, 0.008], 0.004))
    const knuckle = lo(ellipsoid(p, [0.0, 0.1, 0.41], [0.022, 0.032, 0.02]), ellipsoid(p, [0.0, 0.07, 0.41], [0.026, 0.02, 0.022]))
    const spoon = lo(capsule(p, [0.11, 0.2, 0.4], [0.12, 0.1, 0.4], 0.008, 0.008)[0], ellipsoid(p, [0.12, 0.08, 0.4], [0.022, 0.03, 0.008]))
    const [dl, cl] = union(0.04, sh(d, c), ...legs)
    return nearest([dl, cl], sh(cord, RAT.leather), sh(stud, RAT.brass), sh(coin, RAT.brass), sh(key, RAT.iron), sh(knuckle, RAT.bone), sh(spoon, RAT.iron))
  }
  body.add(sculpt('v3:rat:trunk', trunk, [-0.4, -0.02, -0.65], [0.4, 0.65, 0.6]))

  const head: Field = (p) => {
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.24, 0.38], [0.11, 0.11, 0.13]), RAT.fur),
      sh(capsule(p, [0, 0.23, 0.42], [0, 0.16, 0.64], 0.08, 0.03)[0], p[1] < 0.17 && p[2] > 0.5 ? RAT.belly : RAT.fur),
      sh(ellipsoid(p, [0, 0.15, 0.665], [0.038, 0.032, 0.032]), RAT.skin),
      // A heavy brow ridge over the eyes: the scowl.
      sh(ellipsoid(p, [-0.06, 0.31, 0.42], [0.06, 0.02, 0.05]), RAT.furLo),
      sh(ellipsoid(p, [0.06, 0.31, 0.42], [0.06, 0.02, 0.05]), RAT.furLo),
      sh(Math.max(ellipsoid(p, [-0.1, 0.36, 0.32], [0.075, 0.09, 0.022]), -ellipsoid(p, [-0.15, 0.4, 0.32], [0.035, 0.035, 0.06])), RAT.skinDk),
      sh(ellipsoid(p, [0.1, 0.37, 0.32], [0.08, 0.1, 0.022]), RAT.skin),
      sh(rbox(p, [-0.014, 0.1, 0.63], [0.013, 0.045, 0.01], 0.006), p[1] < 0.08 ? RAT.tooth : RAT.toothDk),
      sh(rbox(p, [0.014, 0.1, 0.63], [0.013, 0.045, 0.01], 0.006), p[1] < 0.08 ? RAT.tooth : RAT.toothDk),
      // Neck ruff.
      sh(ellipsoid(p, [0, 0.2, 0.26], [0.13, 0.12, 0.08]), RAT.furHi),
    ]
    for (const sx of [-1, 1]) for (const dy of [-0.02, 0.02, 0.05]) shapes.push(sh(capsule(p, [sx * 0.04, 0.19 + dy, 0.62], [sx * 0.2, 0.2 + dy * 2.2, 0.55], 0.004, 0.002)[0], RAT.whisker))
    const [d0, c0] = union(0.03, ...shapes)
    const [edge, id] = plates(Math.atan2(p[0], p[1] - 0.24) * 0.2, p[2] * 1.2, 0.05, 0.07)
    const d = d0 - (p[2] < 0.5 ? edge * 0.008 : 0)
    let c = c0
    if (c0 === RAT.fur && edge > 0.8 && id > 0.4) c = RAT.furHi
    if (d < 0.014 && p[2] > 0.58 && Math.abs(p[0]) < 0.03 && p[1] < 0.19 && p[1] > 0.14) c = RAT.dark
    c = eyesAt(p, d, c, 0.3, 0.075, 0.38, (ex, ey, side) => eyeSlit(ex, ey, side, RAT.eye, RAT.dark, 1.3))
    return [d, c]
  }
  joints.head = hang(body, sculpt('v3:rat:head', head, [-0.3, 0.0, 0.15], [0.3, 0.55, 0.8]), [0, 0.24, 0.3])

  const tail: Field = (p) => {
    const pts: V3[] = [[0, 0.3, -0.52], [0, 0.12, -0.8], [0.14, 0.04, -1.08], [0.3, 0.16, -1.3]]
    const rs = [0.065, 0.055, 0.042, 0.026]
    let t = 1
    for (let i = 0; i < 3; i++) t = Math.min(t, capsule(p, pts[i], pts[i + 1], rs[i], rs[i + 1])[0])
    const [edge, id] = plates(Math.atan2(p[0], p[1] - 0.1) * 0.1, -p[2] * 1.0, 0.035, 0.05)
    t -= edge * 0.009
    // A knot of rusty wire near the tip.
    const wire = Math.abs(p[2] + 1.22) < 0.02 && t < 0.02 ? -0.01 : 1
    const c = id > 0.7 ? RAT.skinDk : edge > 0.8 ? shade(RAT.skin, 1.1) : RAT.skin
    return wire < t ? [wire, RAT.rust2] : [t, c]
  }
  joints.tail = hang(body, sculpt('v3:rat:tail', tail, [-0.1, 0.0, -1.4], [0.45, 0.4, -0.4]), [0, 0.3, -0.52])
  body.position.z = 0.3
  return { body, joints, size: [0.5, 1.3, 0.65] }
}

// ------------------------------------------------------------------ barnacle acolyte

const ACO = { robe: 0x4f7f7a, robeHi: 0x6a9a92, robeLo: 0x35605e, hem: 0x6fa09a, hood: 0x35605e, hoodHi: 0x4a7a76, barn: 0xe8dec4, barnDk: 0x9ab0b8, barnPore: 0x4a4a48, skin: 0x8aa89a, skinDk: 0x5c7a72, glow: 0xffc050, hollow: 0x0c1616, brass: 0xd4a444, brassDk: 0x8a6a28, rope: 0x6a5030, bead: 0xcab07a, beadDk: 0x8a6a40, gold: 0xe0b848, algae: 0x4a7a3a, cover: 0x8a3a30, coverHi: 0xb0503e, iron: 0x7a8088, smoke: 0xc8d0d0 }
const aLean = (p0: V3): V3 => [p0[0], p0[1], p0[2] - 0.2 * smooth(0.4, 1.5, p0[1])]

function acolyte(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const trunk: Field = (p0) => {
    const p = aLean(p0)
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.38, 0], [0.42, 0.4, 0.36]), 0),
      sh(ellipsoid(p, [0, 0.85, 0.02], [0.29, 0.5, 0.25]), 0),
      sh(ellipsoid(p, [0, 1.22, 0.02], [0.27, 0.2, 0.22]), 0),
    ]
    let [d] = union(0.14, ...shapes)
    const ang = Math.atan2(p[2], p[0])
    // Heavy cloth: deep vertical folds that deepen toward the hem.
    const fold = Math.sin(ang * 9 + p[1] * 2.5) * (0.014 + 0.018 * (1 - smooth(0, 1.1, p[1])))
    d += fold
    const wave = 0.05 + 0.035 * Math.sin(ang * 6)
    d = Math.max(d, wave - p[1])
    // Colour: lit fold crests, shadowed troughs, wet algae-stained lower robe, a gold-stitched hem band.
    let c = fold > 0.012 ? ACO.robeHi : fold < -0.012 ? ACO.robeLo : ACO.robe
    if (p[1] < 0.45) c = lerpc(c, shade(ACO.robeLo, 0.8), smooth(0.45, 0.0, p[1]) * 0.7)
    if (p[1] < 0.5 && speckle(p, 8) > 0.72) c = ACO.algae
    if (p[1] < wave + 0.1) c = Math.floor(ang * 10) % 2 === 0 ? ACO.gold : ACO.hem
    // A second layer: a shoulder cape with a scalloped edge.
    const cape = Math.max(ellipsoid(p, [0, 1.12, 0.0], [0.33, 0.3, 0.29]), p[1] - 1.3)
    const capeEdge = 0.86 + 0.04 * Math.sin(ang * 8)
    const capeD = Math.max(cape, capeEdge - p[1]) - 0.0
    const lumps: Shape[] = []
    for (const [x, y, z, r] of [[-0.24, 1.18, 0.0, 0.09], [-0.3, 1.04, 0.05, 0.08], [-0.2, 1.1, -0.1, 0.075], [-0.33, 0.9, -0.02, 0.07], [-0.16, 1.28, -0.04, 0.065], [-0.28, 0.78, 0.04, 0.06], [0.18, 1.2, -0.14, 0.06], [0.0, 1.02, -0.26, 0.07]] as const) {
      lumps.push(sh(ellipsoid(p, [x, y, z], [r, r * 0.85, r]), speckle(p, 44) > 0.78 ? ACO.barnPore : speckle(p, 40) > 0.5 ? ACO.barnDk : ACO.barn))
    }
    // Rope belt with a knot, a string of prayer beads with a tassel, a drowned book and a key.
    const belt = Math.abs(Math.hypot(p[0], p[2] * 1.15) - 0.3 + (p[1] - 0.72) * 0.18) < 0.028 && Math.abs(p[1] - 0.72) < 0.03 ? -0.01 : 1
    const knot = ellipsoid(p, [0.05, 0.72, 0.3], [0.045, 0.05, 0.045])
    const strand = beads(p, [0.12, 0.72, 0.29], [-0.14, 0.72, 0.3], 0.34, 12, 0.026)
    const tassel = capsule(p, [0.05, 0.7, 0.3], [0.07, 0.45, 0.32], 0.018, 0.03)[0]
    const book = rbox(p, [-0.26, 0.6, 0.2], [0.08, 0.1, 0.035], 0.012)
    const bookEdge = rbox(p, [-0.26, 0.6, 0.2], [0.075, 0.095, 0.04], 0.01)
    const key = lo(capsule(p, [0.2, 0.7, 0.28], [0.22, 0.5, 0.3], 0.01, 0.01)[0], ellipsoid(p, [0.22, 0.46, 0.3], [0.03, 0.03, 0.01]))
    const kelp = lo(capsule(p, [0.22, 1.28, -0.08], [0.26, 0.55, -0.2], 0.03, 0.012)[0], capsule(p, [-0.1, 1.3, -0.12], [-0.12, 0.6, -0.26], 0.03, 0.012)[0])
    const [dd, cc] = union(0.04, sh(d, c), sh(capeD, speckle(p, 30) > 0.6 ? ACO.hoodHi : ACO.hood), ...lumps)
    return nearest([dd, cc], sh(belt, ACO.rope), sh(knot, ACO.rope), sh(strand, speckle(p, 30) > 0.5 ? ACO.beadDk : ACO.bead), sh(tassel, ACO.gold), sh(book, ACO.cover), sh(bookEdge * 1.0 + 0.012 - 0.012, ACO.cover), sh(key, ACO.iron), sh(kelp, ACO.algae))
  }
  body.add(sculpt('v3:acolyte:trunk', trunk, [-0.65, -0.02, -0.5], [0.65, 1.5, 0.75]))

  const head: Field = (p0) => {
    const p = aLean(p0)
    const cowl = ellipsoid(p, [0, 1.36, 0.1], [0.2, 0.22, 0.22])
    const crook = capsule(p, [0, 1.42, 0.0], [0, 1.3, 0.3], 0.17, 0.1)[0]
    // Gaunt face under the hood: a pale skull with sunken sockets, a nose slit and a brow ridge of cloth.
    const face = ellipsoid(p, [0, 1.3, 0.2], [0.11, 0.13, 0.1])
    const brow = ellipsoid(p, [0, 1.38, 0.28], [0.13, 0.03, 0.06])
    const [d0, c0] = union(0.06, sh(cowl, speckle(p, 28) > 0.7 ? ACO.hoodHi : ACO.hood), sh(crook, ACO.hood), sh(face, ACO.skin), sh(brow, ACO.hood))
    const fold = Math.sin(Math.atan2(p[0], p[2] - 0.1) * 7) * 0.008
    const d = d0 + (p[1] > 1.45 ? fold : 0)
    let c = c0
    if (d < 0.014 && p[2] > 0.25 && p[1] > 1.18 && p[1] < 1.4 && Math.abs(p[0]) < 0.12) {
      c = ACO.skin
      if (p[1] < 1.3 && Math.abs(p[0]) < 0.018 && p[1] > 1.24) c = ACO.hollow // nose slit
      if (p[1] < 1.22) c = ACO.skinDk // jaw shadow
    }
    c = eyesAt(p, d, c, 1.33, 0.05, 0.27, (ex, ey, side) => eyeSlit(ex, ey, side, ACO.glow, ACO.hollow, 1.5))
    return [d, c]
  }
  joints.head = hang(body, sculpt('v3:acolyte:head', head, [-0.4, 1.0, -0.4], [0.4, 1.75, 0.7]), [0, 1.2, 0.2])

  const armR: Field = (p0) => {
    const p = aLean(p0)
    const arm = capsule(p, [0.24, 1.2, 0.02], [0.34, 0.7, 0.26], 0.075, 0.055)[0]
    const cuff = ellipsoid(p, [0.34, 0.74, 0.26], [0.085, 0.07, 0.085])
    const hand = ellipsoid(p, [0.34, 0.66, 0.28], [0.07, 0.065, 0.07])
    const chain = capsule(p, [0.34, 0.62, 0.28], [0.36, 0.3, 0.34], 0.012, 0.012)[0]
    const links = Math.floor(p[1] * 30) % 2 === 0 ? 0 : 0.004
    const censer = ellipsoid(p, [0.36, 0.2, 0.34], [0.11, 0.12, 0.11])
    const holes = Math.sin(Math.atan2(p[2] - 0.34, p[0] - 0.36) * 7) > 0.8 && Math.abs(p[1] - 0.2) < 0.05
    const rim = Math.abs(p[1] - 0.2) < 0.012 && Math.hypot(p[0] - 0.36, p[2] - 0.34) < 0.115 ? -0.01 : 1
    const cap = ellipsoid(p, [0.36, 0.32, 0.34], [0.05, 0.04, 0.05])
    const smoke = lo(ellipsoid(p, [0.36, 0.4, 0.34], [0.025, 0.03, 0.025]), ellipsoid(p, [0.39, 0.47, 0.32], [0.03, 0.035, 0.03]), ellipsoid(p, [0.35, 0.56, 0.3], [0.035, 0.04, 0.035]))
    const [d, c] = union(0.04, sh(arm, ACO.robe), sh(cuff, ACO.gold), sh(hand, ACO.skin), sh(chain + links, ACO.brassDk), sh(censer, holes ? ACO.hollow : p[1] > 0.22 ? ACO.brass : ACO.brassDk), sh(cap, ACO.brass))
    return nearest([rim < d ? rim : d, rim < d ? ACO.brassDk : c], sh(smoke, ACO.smoke))
  }
  joints.armR = hang(body, sculpt('v3:acolyte:armR', armR, [0.05, 0.0, -0.15], [0.7, 1.4, 0.7]), [0.24, 1.2, 0.22])

  const armL: Field = (p0) => {
    const p = aLean(p0)
    const arm = capsule(p, [-0.24, 1.0, 0.02], [-0.42, 0.45, 0.2], 0.08, 0.06)[0]
    const cuff = ellipsoid(p, [-0.43, 0.5, 0.2], [0.09, 0.06, 0.08])
    const hand = ellipsoid(p, [-0.44, 0.35, 0.22], [0.1, 0.1, 0.08])
    const fingers = lo(...[-0.05, 0, 0.05].map((dx) => capsule(p, [-0.44 + dx, 0.3, 0.24], [-0.45 + dx, 0.14, 0.3], 0.022, 0.016)[0]))
    const nails = lo(...[-0.05, 0, 0.05].map((dx) => capsule(p, [-0.45 + dx, 0.15, 0.3], [-0.455 + dx, 0.1, 0.32], 0.012, 0.003)[0]))
    const wrap = lo(...[0, 1, 2, 3].map((i) => ellipsoid(p, [-0.43 + Math.cos(i * 1.6) * 0.07, 0.47 + i * 0.012, 0.22 + Math.sin(i * 1.6) * 0.06], [0.03, 0.03, 0.03])))
    const [d, c] = union(0.04, sh(arm, speckle(p, 30) > 0.8 ? ACO.robeLo : ACO.robe), sh(cuff, ACO.gold), sh(hand, ACO.skin), sh(fingers, ACO.skin), sh(wrap, ACO.bead))
    return nearest([d, c], sh(nails, ACO.barn))
  }
  joints.armL = hang(body, sculpt('v3:acolyte:armL', armL, [-0.7, 0.0, -0.1], [-0.05, 1.2, 0.6]), [-0.24, 1.0, 0.2])
  return { body, joints, size: [1.0, 1.1, 1.6] }
}

// ------------------------------------------------------------------ sump eel

const EEL = { olive: 0x7c8c3c, oliveHi: 0x9aaa4e, oliveLo: 0x5a6a2c, band: 0x3c4020, belly: 0xe2d6a2, bellyLo: 0xc4b87c, fin: 0xdc8a3c, finDk: 0xa8582c, finHi: 0xf0a858, tusk: 0xf2ecd0, tuskDk: 0xc8bc90, gape: 0x4a1c24, tongue: 0xc8606a, amber: 0xffc040, dark: 0x1a1a0c, iron: 0x6a6e76, hook: 0xaab0b8, line: 0xd8cca0, scar: 0xe8dcb0, barb: 0xdca060 }

function eel(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const trunk: Field = (p) => {
    const pts: V3[] = [[0, 0.06, -0.1], [-0.28, 0.36, -0.05], [0.22, 0.66, 0.0], [-0.12, 0.96, 0.08], [0.0, 1.1, 0.2]]
    const rs = [0.18, 0.16, 0.14, 0.13, 0.14]
    let seg = 1
    let t = 0
    let near: V3 = pts[0]
    for (let i = 0; i < pts.length - 1; i++) {
      const [e, tt] = capsule(p, pts[i], pts[i + 1], rs[i], rs[i + 1])
      if (e < seg) {
        seg = e
        t = i + tt
        near = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * tt, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * tt, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * tt]
      }
    }
    // Overlapping diamond scales over the whole body, with a lighter edge on each scale.
    const around = Math.atan2(p[0] - near[0], p[2] - near[2]) * 0.14
    const [edge, id] = plates(around, t * 0.9, 0.07, 0.09)
    const banded = Math.floor(t * 4.5) % 2 === 0
    const belly = p[2] - near[2] > 0.06 && Math.abs(p[0] - near[0]) < 0.1 && p[1] < 0.75
    let c = belly ? (edge > 0.8 ? EEL.belly : EEL.bellyLo) : banded ? (id > 0.6 ? EEL.oliveLo : EEL.band) : id > 0.75 ? EEL.oliveHi : EEL.olive
    if (!belly && edge > 0.82) c = banded ? EEL.oliveLo : EEL.oliveHi
    // An old scar and a ragged bite taken out of the tail side.
    if (Math.abs(p[1] - 0.5 - (p[0] + 0.1) * 0.5) < 0.012 && p[2] < 0.05) c = EEL.scar
    const shapes: Shape[] = [sh(seg - edge * 0.012, c)]
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[i + 1]
      const fx = (a[0] + b[0]) / 2, fy = (a[1] + b[1]) / 2, fz = (a[2] + b[2]) / 2 - rs[i] * 0.95
      shapes.push(sh(ellipsoid(p, [fx, fy, fz], [0.02, 0.17, 0.12]), Math.abs(p[2] - fz) < 0.02 || Math.sin(p[1] * 60 + i) > 0.7 ? EEL.finHi : i % 2 ? EEL.fin : EEL.finDk))
    }
    const grate = Math.hypot(Math.hypot(p[0], p[2]) - 0.34, p[1] - 0.03) - 0.045
    const bars = lo(rbox(p, [0, 0.03, 0], [0.34, 0.025, 0.025], 0.01), rbox(p, [0, 0.03, 0], [0.025, 0.025, 0.34], 0.01))
    const [d, c2] = union(0.06, ...shapes)
    return nearest([d, c2], sh(lo(grate, bars), EEL.iron))
  }
  body.add(sculpt('v3:eel:trunk', trunk, [-0.55, -0.02, -0.5], [0.55, 1.4, 0.45]))
  const head: Field = (p) => {
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 1.2, 0.34], [0.18, 0.16, 0.26]), EEL.olive),
      sh(ellipsoid(p, [0, 1.04, 0.38], [0.15, 0.07, 0.24]), EEL.belly),
      sh(capsule(p, [-0.1, 1.08, 0.56], [-0.11, 1.28, 0.6], 0.028, 0.008)[0], p[1] > 1.2 ? EEL.tusk : EEL.tuskDk),
      sh(capsule(p, [0.1, 1.08, 0.56], [0.11, 1.26, 0.6], 0.028, 0.008)[0], p[1] > 1.2 ? EEL.tusk : EEL.tuskDk),
      sh(ellipsoid(p, [-0.13, 1.3, 0.3], [0.055, 0.055, 0.055]), EEL.olive),
      sh(ellipsoid(p, [0.13, 1.3, 0.3], [0.055, 0.055, 0.055]), EEL.olive),
      // Heavy brow ridges over the bulging eyes, a tongue in the gape, nostril bumps, chin barbels.
      sh(ellipsoid(p, [-0.13, 1.35, 0.31], [0.07, 0.025, 0.06]), EEL.oliveLo),
      sh(ellipsoid(p, [0.13, 1.35, 0.31], [0.07, 0.025, 0.06]), EEL.oliveLo),
      sh(ellipsoid(p, [-0.04, 1.26, 0.58], [0.018, 0.018, 0.018]), EEL.oliveHi),
      sh(ellipsoid(p, [0.04, 1.26, 0.58], [0.018, 0.018, 0.018]), EEL.oliveHi),
      sh(capsule(p, [-0.05, 1.0, 0.5], [-0.09, 0.84, 0.58], 0.012, 0.004)[0], EEL.barb),
      sh(capsule(p, [0.05, 1.0, 0.5], [0.09, 0.84, 0.58], 0.012, 0.004)[0], EEL.barb),
      // A rusted iron collar clamped round the neck, with a broken chain hanging from it.
      sh(Math.max(Math.abs(Math.hypot(p[0], p[2] - 0.12) - 0.19) - 0.022, Math.abs(p[1] - 1.02) - 0.03), EEL.iron),
      sh(lo(...[0, 1, 2].map((i) => ellipsoid(p, [0.17, 0.95 - i * 0.06, 0.2 + (i % 2) * 0.012], [0.02, 0.032, 0.012]))), EEL.hook),
    ]
    const [d0, c0] = union(0.05, ...shapes)
    const [edge, id] = plates(Math.atan2(p[0], p[1] - 1.2) * 0.14, p[2] * 0.9, 0.06, 0.08)
    const d = d0 - (p[1] > 1.12 && p[2] < 0.55 ? edge * 0.01 : 0)
    let c = c0
    if (c0 === EEL.olive) c = edge > 0.8 ? EEL.oliveHi : id > 0.8 ? EEL.oliveLo : EEL.olive
    if (d < 0.015 && p[2] > 0.45 && Math.abs(p[1] - 1.11) < 0.025) c = Math.abs(p[0]) < 0.05 ? EEL.tongue : EEL.gape
    if (d < 0.014 && p[2] > 0.3 && p[1] > 1.24) {
      for (const side of [-1, 1]) {
        const e = eyeSlit(p[0] - side * 0.13, p[1] - 1.3, side, EEL.amber, EEL.dark, 1.5)
        if (e !== null && Math.abs(p[0] - side * 0.13) < 0.06) c = e
      }
    }
    return [d, c]
  }
  joints.head = hang(body, sculpt('v3:eel:head', head, [-0.4, 0.6, 0.0], [0.4, 1.5, 0.8]), [0, 1.05, 0.15])
  return { body, joints, size: [0.8, 1.2, 1.5] }
}

// ------------------------------------------------------------------ drowned abbess

const ABB = { bronze: 0xa87a3c, bronzeHi: 0xc89a4c, bronzeLo: 0x7a5a2c, verd: 0x5a9a86, verdHi: 0x7ab8a2, verdLo: 0x3c7466, rim: 0xd8b058, veil: 0xcfd4c0, veilLo: 0xa8b0a0, void: 0x0a1418, glow: 0xa8f0e0, skin: 0x9ab8ae, skinDk: 0x6c8c84, kelp: 0x4a7a3c, kelpLo: 0x35602e, rope: 0xb09a68, ribbon: 0xb8483c, ribbonHi: 0xd8685a, iron: 0x7a7e86, coral: 0xe4907a, barn: 0xe6dcc0, gold: 0xe8c050 }
const bLean = (p0: V3): V3 => [p0[0], p0[1], p0[2] - 0.22 * smooth(0.8, 2.4, p0[1])]

function abbess(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const trunk: Field = (p0) => {
    const p = bLean(p0)
    const H = 2.15
    const r = 0.3 + 0.62 * Math.pow(Math.max(0, 1 - p[1] / H), 2.2)
    const q = Math.hypot(p[0], p[2])
    const ang = Math.atan2(p[2], p[0])
    let [dB] = union(0.12, sh(Math.max(q - r, -p[1], p[1] - 2.0), 0), sh(ellipsoid(p, [0, 1.95, 0.0], [0.33, 0.26, 0.3]), 0))
    // Cast-bell relief: raised bands, a row of rivets, an inscription of little glyphs, and a flared lip.
    const band1 = Math.abs(p[1] - 0.5) < 0.04
    const band2 = Math.abs(p[1] - 1.1) < 0.03
    const band3 = Math.abs(p[1] - 1.55) < 0.025
    if (band1 || band2 || band3) dB -= 0.016
    const rivet = Math.abs(p[1] - 0.5) < 0.012 && Math.sin(ang * 22) > 0.9
    // Verdigris streaks running down from the shoulder and the bands, a crack from the lip.
    const streak = speckle([ang * 2, 0, 0], 6) > 0.6
    let col = band1 || band2 || band3 ? ABB.rim : ABB.bronze
    if (!(band1 || band2 || band3)) col = pal(p, [ABB.bronze, ABB.bronze, ABB.bronze, ABB.bronzeHi], 7)
    if (streak && p[1] > 0.3) col = ABB.verd
    if (p[1] > 1.6) col = pal(p, [ABB.verd, ABB.verd, ABB.verdHi], 8)
    if (rivet) col = ABB.gold
    if (p[1] < 0.1) col = ABB.rim
    if (Math.abs(p[0] - 0.25 - 0.08 * Math.sin(p[1] * 9)) < 0.012 && p[2] > 0 && p[1] < 1.0) col = ABB.void
    const kelp = lo(capsule(p, [-0.2, 2.0, -0.2], [-0.3, 0.7, -0.5], 0.05, 0.03)[0], capsule(p, [0.2, 2.0, -0.2], [0.34, 0.8, -0.5], 0.05, 0.03)[0], capsule(p, [0.0, 1.9, -0.3], [-0.05, 0.9, -0.62], 0.04, 0.02)[0])
    const barn = lo(...[[-0.5, 0.25, 0.5], [0.6, 0.2, 0.3], [0.3, 0.45, 0.62], [-0.4, 0.5, -0.45]].map((b) => ellipsoid(p, [b[0], b[1], b[2]] as V3, [0.07, 0.06, 0.07])))
    const chain = lo(capsule(p, [-0.18, 1.92, 0.28], [0, 1.45, 0.45], 0.012, 0.012)[0], capsule(p, [0.18, 1.92, 0.28], [0, 1.45, 0.45], 0.012, 0.012)[0])
    const medal = Math.max(ellipsoid(p, [0, 1.35, 0.46], [0.1, 0.11, 0.07]), 1.25 - p[1])
    const medalRing = Math.abs(Math.hypot((p[0]) / 0.1, (p[1] - 1.35) / 0.11) - 0.72) < 0.1 && p[2] > 0.5
    const keyring = Math.max(Math.abs(Math.hypot(p[1] - 0.95, p[0] + 0.3) - 0.07) - 0.012, Math.abs(p[2] - 0.62) - 0.012)
    const keys = lo(...[0, 1, 2].map((i) => rbox(p, [-0.3 + (i - 1) * 0.045, 0.82, 0.62], [0.012, 0.06, 0.008], 0.005)))
    const ribbons = lo(capsule(p, [-0.1, 2.0, 0.3], [-0.14, 1.3, 0.5], 0.03, 0.02, [1, 1, 0.3])[0], capsule(p, [0.1, 2.0, 0.3], [0.16, 1.2, 0.5], 0.03, 0.02, [1, 1, 0.3])[0])
    const [d, c0] = union(0.05, sh(dB, col), sh(kelp, speckle(p, 26) > 0.5 ? ABB.kelp : ABB.kelpLo), sh(barn, ABB.barn), sh(medal, medalRing ? ABB.gold : ABB.rim), sh(chain, ABB.iron), sh(keys, ABB.iron), sh(ribbons, Math.floor(p[1] * 30) % 4 === 0 ? ABB.gold : p[1] > 1.6 ? ABB.ribbonHi : ABB.ribbon))
    return nearest([d, c0], sh(keyring, ABB.iron))
  }
  body.add(sculpt('v3:abbess:trunk', trunk, [-1.0, -0.02, -0.85], [1.0, 2.2, 1.15], 90))
  const head: Field = (p0) => {
    const p = bLean(p0)
    const hood = ellipsoid(p, [0, 2.32, 0.1], [0.22, 0.28, 0.22])
    const veilBack = ellipsoid(p, [0, 2.18, -0.1], [0.2, 0.34, 0.16])
    // Face: pale gaunt skull under the veil with sunken sockets and brow, topped with a coral crown.
    const face = ellipsoid(p, [0, 2.26, 0.2], [0.11, 0.15, 0.09])
    const brow = ellipsoid(p, [0, 2.37, 0.26], [0.14, 0.025, 0.06])
    const crown = lo(...[-0.12, -0.06, 0, 0.06, 0.12].map((x, i) => capsule(p, [x, 2.55, 0.06], [x * 1.5, 2.7 + (i % 2) * 0.06, 0.04], 0.03, 0.006)[0]))
    const [d0, c0] = union(0.05, sh(hood, ABB.veil), sh(veilBack, ABB.veilLo), sh(face, ABB.skin), sh(brow, ABB.veil), sh(crown, ABB.coral))
    const d = d0 + Math.sin(Math.atan2(p[0], p[2]) * 8) * 0.006
    let c = c0
    if (d < 0.015 && p[2] > 0.25 && p[1] > 2.1 && p[1] < 2.36 && Math.abs(p[0]) < 0.12) {
      c = ABB.skin
      if (p[1] < 2.2) c = ABB.skinDk
    }
    c = eyesAt(p, d, c, 2.3, 0.055, 0.27, (ex, ey, side) => eyeSlit(ex, ey, side, ABB.glow, ABB.void, 1.7))
    return [d, c]
  }
  joints.head = hang(body, sculpt('v3:abbess:head', head, [-0.4, 1.9, -0.35], [0.4, 2.8, 0.6]), [0, 2.0, 0.2])
  const armR: Field = (p0) => {
    const p = bLean(p0)
    const rarm = capsule(p, [0.3, 1.9, 0.0], [0.5, 1.2, 0.3], 0.085, 0.06)[0]
    const cuff = ellipsoid(p, [0.5, 1.2, 0.3], [0.09, 0.06, 0.09])
    const rhand = ellipsoid(p, [0.5, 1.12, 0.32], [0.09, 0.09, 0.08])
    const fingers = lo(...[-0.04, 0, 0.04].map((dx) => capsule(p, [0.5 + dx, 1.08, 0.34], [0.5 + dx, 0.98, 0.38], 0.018, 0.012)[0]))
    const rope = capsule(p, [0.5, 1.1, 0.32], [0.52, 0.45, 0.4], 0.018, 0.018)[0]
    const knot = ellipsoid(p, [0.52, 0.4, 0.4], [0.065, 0.065, 0.065])
    const [d, c] = union(0.05, sh(rarm, pal(p, [ABB.verd, ABB.verdHi, ABB.verdLo], 24)), sh(cuff, ABB.gold), sh(rhand, ABB.skin), sh(fingers, ABB.skin), sh(rope, Math.floor(p[1] * 40) % 2 ? ABB.rope : shade(ABB.rope, 0.8)), sh(knot, ABB.rope))
    return [d, c]
  }
  joints.armR = hang(body, sculpt('v3:abbess:armR', armR, [0.1, 0.2, -0.2], [0.9, 2.1, 0.8]), [0.3, 1.9, 0.2])
  const armL: Field = (p0) => {
    const p = bLean(p0)
    const larm = capsule(p, [-0.3, 1.9, 0.0], [-0.52, 1.1, 0.24], 0.085, 0.06)[0]
    const cuff = ellipsoid(p, [-0.52, 1.14, 0.24], [0.09, 0.06, 0.09])
    const lhand = ellipsoid(p, [-0.54, 1.0, 0.26], [0.1, 0.12, 0.08])
    const fingers = lo(...[-0.05, 0, 0.05].map((dx) => capsule(p, [-0.54 + dx, 0.92, 0.28], [-0.55 + dx, 0.8, 0.32], 0.02, 0.012)[0]))
    const [d, c] = union(0.05, sh(larm, pal(p, [ABB.verd, ABB.verdHi, ABB.verdLo], 24)), sh(cuff, ABB.gold), sh(lhand, ABB.skin), sh(fingers, ABB.skin))
    return [d, c]
  }
  body.add(sculpt('v3:abbess:armL', armL, [-0.9, 0.7, -0.2], [-0.1, 2.1, 0.6]))
  return { body, joints, size: [1.8, 1.6, 2.7] }
}

const BUILDERS: Partial<Record<MonsterId, () => Creature>> = { rat, acolyte, eel, abbess }

export function hasSculpt3(id: MonsterId): boolean {
  return id in BUILDERS
}

export function buildCreature3(id: MonsterId): Creature | null {
  return BUILDERS[id]?.() ?? null
}
