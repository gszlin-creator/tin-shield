import { Group } from 'three'
import type { MonsterId } from '../../data/monsters'
import { capsule, ellipsoid, eyeBead, eyeSlit, rbox, sculpt, type Field, type V3 } from '../sculpt'
import { eyesAt, hang, sh, speckle, union, type Creature, type Shape } from './creatures'
import { beads, lerpc, lo, nearest, pal, plates, shade, smooth } from './creatures3'

/**
 * The rest of the dungeon cast in the signature-silhouette recipe (see creatures3.ts and docs/ART-STYLE.md):
 * one bold shape each, rounded masses, layered materials, faces with brows, worn kit.
 */

// ------------------------------------------------------------------ cask slime

const SLM = { base: 0x6ec060, hi: 0x9ae078, deep: 0x3e8a48, shine: 0xd8fab0, wood: 0xa8743c, woodHi: 0xc89458, woodDk: 0x6e4a26, iron: 0x7e8288, rust: 0x9a5a34, skull: 0xe8e0c8, gold: 0xe0b848, glass: 0x7ab8d8, dark: 0x16301a, glow: 0xffe070, tooth: 0xeee4c0 }

function slime(): Creature {
  const body = new Group()
  const field: Field = (p) => {
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.3, 0], [0.46, 0.3, 0.42]), 0),
      sh(ellipsoid(p, [0.04, 0.56, -0.05], [0.3, 0.32, 0.27]), 0),
      sh(ellipsoid(p, [0, 0.07, 0], [0.56, 0.09, 0.5]), 0),
    ]
    let [d] = union(0.14, ...shapes)
    // Goo: a ripple in the surface, drips down the front, rising bubbles.
    d += Math.sin(p[0] * 18 + p[1] * 9) * 0.006
    const drips = lo(...[-0.28, -0.08, 0.16, 0.32].map((x, i) => capsule(p, [x, 0.34 + (i % 2) * 0.06, 0.36], [x * 1.05, 0.07, 0.49], 0.04, 0.022)[0]))
    const bubbles = lo(ellipsoid(p, [-0.2, 0.68, 0.1], [0.04, 0.04, 0.04]), ellipsoid(p, [0.16, 0.74, -0.02], [0.05, 0.05, 0.05]), ellipsoid(p, [0.0, 0.5, 0.3], [0.035, 0.035, 0.035]), ellipsoid(p, [-0.3, 0.45, -0.1], [0.03, 0.03, 0.03]))
    // The cask it swallowed: staves splayed like ribs, an iron hoop round them.
    const staves = lo(...[0.1, 0.9, 2.5, 3.4, 4.2, 5.2].map((t) => capsule(p, [Math.cos(t) * 0.17, 0.4, Math.sin(t) * 0.17], [Math.cos(t) * 0.31, 1.0, Math.sin(t) * 0.31], 0.038, 0.03)[0]))
    const hoop = Math.abs(Math.hypot(Math.hypot(p[0], p[2]) - 0.255, p[1] - 0.74)) - 0.02
    // Things it has eaten, showing through: a skull, a coin, a bottle, a chain link.
    const skull = ellipsoid(p, [-0.22, 0.34, 0.3], [0.075, 0.07, 0.07])
    const coin = rbox(p, [0.24, 0.42, 0.32], [0.05, 0.05, 0.01], 0.006)
    const bottle = lo(capsule(p, [0.02, 0.26, 0.42], [0.12, 0.34, 0.4], 0.035, 0.03)[0], capsule(p, [0.12, 0.34, 0.4], [0.17, 0.37, 0.4], 0.015, 0.012)[0])
    const [dd, cc0] = union(0.05, sh(d, 0), sh(drips, 0), sh(bubbles, 0))
    const t = smooth(0.05, 0.85, p[1])
    let c = lerpc(lerpc(SLM.deep, SLM.base, smooth(0.0, 0.35, p[1])), SLM.hi, t)
    if (speckle(p, 30) > 0.9 || (p[1] > 0.45 && speckle(p, 22) > 0.8)) c = SLM.shine
    if (cc0 === 0 && drips < d + 0.01 && drips < bubbles) c = SLM.hi
    if (bubbles < d) c = SLM.shine
    const wood = (q: number) => (Math.sin(q * 80) > 0.5 ? SLM.woodHi : speckle(p, 40) > 0.8 ? SLM.woodDk : SLM.wood)
    let out: Shape = [dd, c]
    out = nearest(out, sh(staves, wood(p[1])), sh(hoop, p[1] > 0.8 ? SLM.iron : SLM.rust), sh(skull, SLM.skull), sh(coin, SLM.gold), sh(bottle, SLM.glass))
    // The face: heavy-lidded eyes under goo brows, a wide mouth with two blunt teeth.
    if (out[0] < 0.014 && p[2] > 0.3 && p[1] > 0.2 && p[1] < 0.62) {
      const mouth = Math.abs(p[1] - 0.25 - Math.sin(p[0] * 12) * 0.012) < 0.022 && Math.abs(p[0]) < 0.22
      if (mouth) out = [out[0], Math.abs(p[0] + 0.06) < 0.03 || Math.abs(p[0] - 0.1) < 0.025 ? SLM.tooth : SLM.dark]
      for (const side of [-1, 1]) {
        const e = eyeSlit(p[0] - side * 0.15, p[1] - 0.45, side, SLM.glow, SLM.deep, 3.3)
        if (e !== null) out = [out[0], e]
      }
    }
    return out
  }
  body.add(sculpt('v4:slime', field, [-0.65, -0.02, -0.6], [0.65, 1.1, 0.62]))
  return { body, joints: {}, size: [1.1, 1.0, 1.05] }
}

// ------------------------------------------------------------------ candle wisp

const CAN = { wax: 0xf0e4c4, waxHi: 0xfff6dc, waxLo: 0xc8b890, tint: 0xe8d09a, soot: 0x2e2620, flame: 0xffb030, flameHi: 0xffe070, core: 0xfff6c0, brass: 0xd0a040, brassDk: 0x8a6a28, book: 0x7a3a30, bookHi: 0x9a4c3c, page: 0xe8dcc0, glow: 0xffa030, dark: 0x3a2a1c, bead: 0x7a4a2a }

function candlewisp(): Creature {
  const body = new Group()
  const field: Field = (p) => {
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.12, 0], [0.42, 0.13, 0.38]), 0),
      sh(ellipsoid(p, [0, 0.3, 0.02], [0.31, 0.16, 0.28]), 0),
      sh(ellipsoid(p, [0, 0.62, 0], [0.19, 0.6, 0.17]), 0),
      sh(ellipsoid(p, [-0.24, 0.42, 0.06], [0.1, 0.4, 0.1]), 0),
      sh(ellipsoid(p, [0.22, 0.34, -0.04], [0.1, 0.32, 0.1]), 0),
      sh(ellipsoid(p, [0.06, 0.3, -0.22], [0.09, 0.28, 0.09]), 0),
    ]
    let [d] = union(0.06, ...shapes)
    // Layered drips running down every candle, like icing tiers.
    const around = Math.atan2(p[0], p[2]) * 0.4
    const [edge, id] = plates(around, 1.4 - p[1], 0.09, 0.13)
    d -= edge * 0.012
    let c = id > 0.7 ? CAN.tint : id < 0.2 ? CAN.waxLo : CAN.wax
    if (edge > 0.82) c = CAN.waxHi
    if (p[1] < 0.2) c = lerpc(CAN.waxLo, c, smooth(0.0, 0.2, p[1]))
    // Wicks, soot rings and flames at three heights.
    const tops: [number, number, number][] = [[0, 1.22, 0], [-0.24, 0.82, 0.06], [0.22, 0.66, -0.04]]
    const flames: Shape[] = []
    for (const [x, y, z] of tops) {
      flames.push(sh(capsule(p, [x, y, z], [x, y + 0.06, z], 0.01, 0.007)[0], CAN.soot))
      flames.push(sh(ellipsoid(p, [x, y + 0.17, z], [0.06, 0.12, 0.06]), p[1] > y + 0.2 ? CAN.flameHi : CAN.flame))
      flames.push(sh(ellipsoid(p, [x, y + 0.14, z + 0.01], [0.03, 0.06, 0.03]), CAN.core))
      if (Math.hypot(p[0] - x, p[2] - z) < 0.16 && Math.abs(p[1] - y) < 0.03) c = CAN.soot
    }
    // A brass candlestick base, a half-melted hymnbook, a rosary wound round the tall candle.
    const stick = lo(ellipsoid(p, [0, 0.03, 0], [0.22, 0.045, 0.2]), capsule(p, [0, 0.03, 0], [0, 0.16, 0], 0.05, 0.03)[0])
    const bookD = rbox(p, [0.26, 0.1, 0.3], [0.13, 0.08, 0.1], 0.025)
    const pages = rbox(p, [0.27, 0.1, 0.3], [0.12, 0.065, 0.105], 0.012)
    const rosary = beads(p, [-0.16, 0.7, 0.1], [0.16, 0.7, 0.1], 0.1, 10, 0.022)
    const cross = lo(rbox(p, [0, 0.5, 0.2], [0.012, 0.06, 0.01], 0.004), rbox(p, [0, 0.54, 0.2], [0.04, 0.012, 0.01], 0.004))
    const arms = lo(capsule(p, [-0.17, 0.5, 0.06], [-0.32, 0.3, 0.26], 0.05, 0.04)[0], capsule(p, [0.17, 0.5, 0.06], [0.32, 0.28, 0.22], 0.05, 0.04)[0], ellipsoid(p, [-0.34, 0.26, 0.28], [0.06, 0.04, 0.06]), ellipsoid(p, [0.34, 0.24, 0.24], [0.06, 0.04, 0.06]))
    const [dd, cc] = union(0.04, sh(d, c), sh(arms, CAN.waxLo))
    let out = nearest([dd, cc], ...flames, sh(stick, CAN.brass), sh(bookD, p[2] < 0.38 && p[1] > 0.12 && pages < 0 ? CAN.page : CAN.book), sh(rosary, CAN.bead), sh(cross, CAN.brass))
    // The face on the tall candle: heavy lids, melted brows, a drooping mouth.
    if (out[0] < 0.014 && p[2] > 0.1 && Math.abs(p[0]) < 0.17 && p[1] > 0.5 && p[1] < 0.95) {
      if (Math.abs(p[1] - 0.58 + Math.sin(p[0] * 20) * 0.015) < 0.014 && Math.abs(p[0]) < 0.09) out = [out[0], CAN.dark]
      for (const side of [-1, 1]) {
        const e = eyeSlit(p[0] - side * 0.065, p[1] - 0.78, side, CAN.glow, CAN.waxLo, 1.5)
        if (e !== null) out = [out[0], e]
        if (Math.abs(p[1] - 0.84 + side * (p[0]) * 0.25) < 0.012 && Math.abs(p[0] - side * 0.065) < 0.045) out = [out[0], CAN.waxLo]
      }
    }
    return out
  }
  body.add(sculpt('v4:candlewisp', field, [-0.5, -0.02, -0.45], [0.5, 1.55, 0.5]))
  return { body, joints: {}, size: [0.9, 0.85, 1.5] }
}

// ------------------------------------------------------------------ pew crab

const CRB = { shell: 0xd8643c, shellHi: 0xf08258, shellLo: 0xa8442c, belly: 0xf0b890, wood: 0x946238, woodHi: 0xb08050, woodDk: 0x6a4228, barn: 0xe6dcc0, cushion: 0xa83a3a, cushionHi: 0xc85a50, brass: 0xd8a844, board: 0x2a2a2a, num: 0xf0e8d0, wax: 0xf0e4c4, flame: 0xffc050, eye: 0x1a1a14, claw: 0xe87848 }

function pewcrab(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const main: Field = (p) => {
    const shapes: Shape[] = [sh(ellipsoid(p, [0, 0.16, 0.02], [0.3, 0.12, 0.23]), 0)]
    let [d] = union(0.06, ...shapes)
    const [edge, id] = plates(Math.atan2(p[0], p[2]) * 0.3, p[1] * 2.2, 0.06, 0.08)
    d -= edge * 0.01
    let c = p[1] < 0.1 ? CRB.belly : id > 0.7 ? CRB.shellHi : id < 0.2 ? CRB.shellLo : CRB.shell
    if (edge > 0.8 && p[1] >= 0.1) c = CRB.shellHi
    const legs: Shape[] = []
    for (const sx of [-1, 1]) {
      for (const z of [-0.12, 0.0, 0.12]) {
        const a = capsule(p, [sx * 0.22, 0.14, z], [sx * 0.42, 0.26, z + 0.02], 0.032, 0.026)[0]
        const b = capsule(p, [sx * 0.42, 0.26, z + 0.02], [sx * 0.52, 0.01, z + 0.05], 0.026, 0.018)[0]
        legs.push(sh(lo(a, b), speckle(p, 30) > 0.8 ? CRB.shellHi : CRB.shellLo))
        legs.push(sh(ellipsoid(p, [sx * 0.42, 0.28, z + 0.02], [0.034, 0.034, 0.034]), CRB.shellHi))
      }
      // Eyestalks with round eyes under heavy lids.
      legs.push(sh(capsule(p, [sx * 0.08, 0.2, 0.17], [sx * 0.1, 0.36, 0.24], 0.022, 0.02)[0], CRB.shell))
      legs.push(sh(ellipsoid(p, [sx * 0.1, 0.39, 0.25], [0.05, 0.05, 0.05]), CRB.shell))
      legs.push(sh(ellipsoid(p, [sx * 0.1, 0.43, 0.25], [0.055, 0.02, 0.055]), CRB.shellLo))
    }
    // The pew it wears: a seat plank, a tall backrest with carved finials, a hymn board, a kneeler, a candle.
    const grain = (q: number) => (Math.sin(q * 90) > 0.6 ? CRB.woodHi : speckle(p, 34) > 0.82 ? CRB.woodDk : CRB.wood)
    const seat = rbox(p, [0, 0.3, -0.04], [0.37, 0.045, 0.22], 0.025)
    const back = rbox(p, [0, 0.52, -0.2], [0.35, 0.2, 0.035], 0.02)
    const finials = lo(ellipsoid(p, [-0.34, 0.76, -0.2], [0.04, 0.045, 0.04]), ellipsoid(p, [0.34, 0.76, -0.2], [0.04, 0.045, 0.04]), rbox(p, [-0.34, 0.7, -0.2], [0.025, 0.07, 0.025], 0.01), rbox(p, [0.34, 0.7, -0.2], [0.025, 0.07, 0.025], 0.01))
    const board = rbox(p, [0.0, 0.66, -0.15], [0.09, 0.06, 0.012], 0.006)
    const nums = board < 0.012 && p[2] > -0.14 && Math.floor((p[0] + 0.09) * 60) % 3 === 0 && Math.abs(p[1] - 0.66) < 0.025
    const kneeler = rbox(p, [-0.17, 0.36, -0.02], [0.13, 0.03, 0.1], 0.02)
    const tassel = lo(ellipsoid(p, [-0.31, 0.34, 0.07], [0.015, 0.03, 0.015]), ellipsoid(p, [-0.03, 0.34, 0.07], [0.015, 0.03, 0.015]))
    const candle = lo(capsule(p, [0.2, 0.34, 0.0], [0.2, 0.44, 0.0], 0.025, 0.022)[0], ellipsoid(p, [0.2, 0.48, 0.0], [0.016, 0.035, 0.016]))
    const plaque = rbox(p, [0.28, 0.32, 0.18], [0.04, 0.012, 0.01], 0.004)
    const barns = lo(...[[0.22, 0.58, -0.16], [-0.2, 0.46, -0.16], [0.3, 0.33, 0.1], [-0.12, 0.62, -0.17]].map((b) => ellipsoid(p, b as V3, [0.04, 0.035, 0.04])))
    const [dl, cl] = union(0.03, sh(d, c), ...legs)
    return nearest([dl, cl], sh(seat, grain(p[0])), sh(back, grain(p[0] + p[1])), sh(finials, CRB.woodHi), sh(board, nums ? CRB.num : CRB.board), sh(kneeler, p[1] > 0.35 ? CRB.cushionHi : CRB.cushion), sh(tassel, CRB.brass), sh(candle, p[1] > 0.45 ? CRB.flame : CRB.wax), sh(plaque, CRB.brass), sh(barns, CRB.barn))
  }
  body.add(sculpt('v4:pewcrab:main', main, [-0.65, -0.02, -0.4], [0.65, 0.85, 0.4]))
  const claws: Field = (p) => {
    const shapes: Shape[] = []
    // One huge right claw and a smaller left one: the broken symmetry.
    for (const [sx, k] of [[1, 1.35], [-1, 0.85]] as const) {
      shapes.push(sh(capsule(p, [sx * 0.2, 0.17, 0.14], [sx * 0.26, 0.2, 0.36], 0.045 * k, 0.04 * k)[0], CRB.shellLo))
      shapes.push(sh(ellipsoid(p, [sx * 0.27, 0.2, 0.46], [0.1 * k, 0.075 * k, 0.12 * k]), pal(p, [CRB.claw, CRB.claw, CRB.shellHi], 20)))
      shapes.push(sh(capsule(p, [sx * 0.24, 0.2, 0.52], [sx * 0.19, 0.19, 0.67 + 0.04 * k], 0.05 * k, 0.012)[0], CRB.claw))
      shapes.push(sh(capsule(p, [sx * 0.3, 0.14, 0.52], [sx * 0.27, 0.15, 0.66 + 0.04 * k], 0.04 * k, 0.012)[0], CRB.belly))
      if (sx > 0) shapes.push(sh(lo(...[0, 1, 2].map((i) => ellipsoid(p, [0.3 + i * 0.012, 0.24 + i * 0.012, 0.42 + i * 0.05], [0.02, 0.02, 0.02]))), CRB.barn))
    }
    const [d, c] = union(0.03, ...shapes)
    return [d, c]
  }
  joints.head = hang(body, sculpt('v4:pewcrab:claws', claws, [-0.5, 0.0, 0.05], [0.55, 0.45, 0.85]), [0, 0.17, 0.14])
  body.position.z = -0.06
  return { body, joints, size: [1.1, 0.95, 0.85] }
}

// ------------------------------------------------------------------ bell mimic

const BEL = { bronze: 0xc8923c, bronzeHi: 0xe0b058, dark: 0x8a5e28, rim: 0xe0b058, verd: 0x5a9a86, tongue: 0xd8606a, tooth: 0xf0e4c0, glow: 0xb8e060, lid: 0x4a3418, rope: 0xc8b078, coin: 0xe8c050, tag: 0xe8dcc0, ink: 0x3a2a18 }

function bellmimic(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const base: Field = (p) => {
    const shapes: Shape[] = []
    const ring = Math.hypot(Math.hypot(p[0], p[2]) - 0.36, p[1] - 0.12) - 0.08
    const ang = Math.atan2(p[2], p[0])
    const ridge = Math.sin(ang * 26) * 0.004
    shapes.push(sh(ring + ridge, Math.abs(p[1] - 0.12) < 0.012 ? BEL.bronzeHi : BEL.rim))
    for (const [x, z] of [[-0.26, 0.24], [0.26, 0.24], [-0.26, -0.24], [0.26, -0.24]]) shapes.push(sh(ellipsoid(p, [x, 0.05, z], [0.075, 0.06, 0.075]), BEL.dark))
    // Only four blunt teeth, and a long tongue lolling out over a spill of coins.
    for (const a of [-0.5, 0.4, 2.7, 3.7]) shapes.push(sh(capsule(p, [Math.cos(a) * 0.3, 0.17, Math.sin(a) * 0.3], [Math.cos(a) * 0.3, 0.27, Math.sin(a) * 0.3], 0.032, 0.012)[0], BEL.tooth))
    shapes.push(sh(capsule(p, [0, 0.3, 0.1], [0, 0.17, 0.4], 0.06, 0.05)[0], BEL.tongue))
    shapes.push(sh(lo(...[[-0.18, 0.5], [0.16, 0.56], [0.0, 0.62], [-0.3, 0.42], [0.28, 0.46]].map(([x, z], i) => ellipsoid(p, [x, 0.04 + (i % 2) * 0.03, z], [0.07, 0.015, 0.07]))), BEL.coin))
    const [d, c] = union(0.02, ...shapes)
    return [d, c]
  }
  body.add(sculpt('v4:bellmimic:base', base, [-0.55, -0.02, -0.5], [0.55, 0.5, 0.75]))
  const dome: Field = (p) => {
    const bell = ellipsoid(p, [0, 0.34, 0], [0.34, 0.3, 0.34])
    const d0 = Math.max(bell, 0.14 - p[1])
    const crown = capsule(p, [0, 0.62, 0], [0, 0.7, 0], 0.07, 0.05)[0]
    const ang = Math.atan2(p[2], p[0])
    // Cast bands with rivets, verdigris down one side, a tangle of rope and a paper tag on the crown.
    const band = Math.abs(p[1] - 0.3) < 0.025 || Math.abs(p[1] - 0.46) < 0.02
    const rivet = Math.abs(p[1] - 0.3) < 0.01 && Math.sin(ang * 18) > 0.9
    const rope = lo(...[0, 1, 2].map((i) => capsule(p, [Math.cos(i * 2.1) * 0.08, 0.68, Math.sin(i * 2.1) * 0.08], [Math.cos(i * 2.1 + 1) * 0.1, 0.74, Math.sin(i * 2.1 + 1) * 0.1], 0.016, 0.016)[0]))
    const tag = rbox(p, [0.12, 0.66, 0.08], [0.05, 0.065, 0.006], 0.004)
    const [d, c0] = union(0.04, sh(d0 + (band ? -0.012 : 0), 0), sh(crown, BEL.dark))
    let c = band ? BEL.rim : pal(p, [BEL.bronze, BEL.bronze, BEL.bronzeHi, BEL.dark], 11)
    if (p[0] < -0.1 && p[1] > 0.3 && speckle(p, 14) > 0.4) c = BEL.verd
    if (p[1] < 0.2) c = BEL.rim
    if (rivet) c = BEL.coin
    let out = nearest([d, c0 === 0 ? c : c0], sh(rope, BEL.rope), sh(tag, p[2] > 0.083 && Math.abs(p[1] - 0.66) < 0.012 ? BEL.ink : BEL.tag))
    if (out[0] < 0.014 && p[2] > 0.2 && p[1] > 0.3) {
      for (const side of [-1, 1]) {
        const brow = Math.abs(p[1] - 0.46 - side * (p[0] - side * 0.1) * 0.0 - 0.0) < 0.0
        void brow
        if (Math.abs(p[1] - 0.46 + (p[0] - side * 0.1) * side * 0.3) < 0.012 && Math.abs(p[0] - side * 0.1) < 0.07) out = [out[0], BEL.lid]
        const e = eyeSlit(p[0] - side * 0.1, p[1] - 0.4, side, BEL.glow, BEL.lid, 2)
        if (e !== null) out = [out[0], e]
      }
    }
    return out
  }
  joints.lid = hang(body, sculpt('v4:bellmimic:dome', dome, [-0.45, 0.1, -0.45], [0.45, 0.85, 0.45]), [0, 0.12, -0.34])
  return { body, joints, size: [0.85, 0.8, 0.8] }
}

// ------------------------------------------------------------------ crate mimic

const CRT = { wood: 0xa87c46, woodHi: 0xc49a5c, woodDk: 0x6e4c28, iron: 0x6a6e76, ironHi: 0x9a9ea6, band: 0xd04830, label: 0xe8dcc0, ink: 0x3a2a18, tongue: 0xd8606a, tooth: 0xf0e8cc, glow: 0xf0c050, dark: 0x181008, rope: 0xd8c898, straw: 0xe4c868, coin: 0xe8c050, gem: 0x58a0d8, lock: 0xb89a48 }

function mimic(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const grain = (p: V3, base = CRT.wood) => (Math.sin(p[1] * 70 + p[0] * 3) > 0.7 ? CRT.woodHi : speckle(p, 22) > 0.84 ? CRT.woodDk : base)
  const base: Field = (p) => {
    const shapes: Shape[] = []
    const hollow = rbox(p, [0, 0.3, 0], [0.31, 0.2, 0.31], 0.02)
    const outer = rbox(p, [0, 0.22, 0], [0.38, 0.22, 0.38], 0.05)
    shapes.push(sh(Math.max(outer, -hollow), grain(p)))
    shapes.push(sh(rbox(p, [0, 0.05, 0], [0.34, 0.04, 0.34], 0.02), CRT.woodDk))
    for (const [x, z] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]]) {
      shapes.push(sh(ellipsoid(p, [x, 0.05, z], [0.08, 0.06, 0.08]), CRT.woodDk))
      for (const dx of [-0.03, 0.03]) shapes.push(sh(capsule(p, [x + dx, 0.03, z + 0.04], [x + dx, 0.0, z + 0.1], 0.012, 0.004)[0], CRT.tooth))
    }
    // Iron corner brackets and a studded band across the front.
    for (const sx of [-1, 1]) shapes.push(sh(rbox(p, [sx * 0.36, 0.22, 0.36], [0.03, 0.22, 0.03], 0.01), CRT.iron))
    const nail = Math.abs(p[1] - 0.12) < 0.012 && Math.floor(p[0] * 30) % 3 === 0 && p[2] > 0.37 ? -0.012 : 1
    shapes.push(sh(rbox(p, [0, 0.12, 0.37], [0.38, 0.04, 0.012], 0.006), CRT.iron))
    // Only four splintered teeth along the front lip, the long tongue, treasure and straw spilling out.
    for (const x of [-0.22, -0.07, 0.08, 0.22]) shapes.push(sh(capsule(p, [x, 0.38, 0.3], [x + 0.01, 0.5, 0.3], 0.03, 0.008)[0], CRT.tooth))
    shapes.push(sh(capsule(p, [0, 0.3, 0.1], [0.04, 0.17, 0.5], 0.06, 0.05)[0], CRT.tongue))
    shapes.push(sh(lo(...[[-0.2, 0.46], [0.16, 0.52], [0.0, 0.58]].map(([x, z], i) => ellipsoid(p, [x, 0.07 + i * 0.02, z], [0.07, 0.016, 0.07]))), CRT.coin))
    shapes.push(sh(ellipsoid(p, [0.2, 0.09, 0.45], [0.035, 0.04, 0.03]), CRT.gem))
    shapes.push(sh(lo(...[-0.28, -0.1, 0.1, 0.26].map((x, i) => capsule(p, [x, 0.4, 0.15 - i * 0.08], [x + 0.06, 0.55, 0.15 - i * 0.1], 0.012, 0.004)[0])), CRT.straw))
    const [d, c] = union(0.015, ...shapes)
    return nearest([d, c], sh(nail, CRT.ironHi))
  }
  body.add(sculpt('v4:mimic:base', base, [-0.55, -0.05, -0.45], [0.55, 0.65, 0.7]))
  const lid: Field = (p) => {
    const slab = rbox(p, [0, 0.46, 0], [0.4, 0.05, 0.4], 0.03)
    const ribs = lo(rbox(p, [-0.2, 0.52, 0], [0.04, 0.03, 0.4], 0.015), rbox(p, [0.2, 0.52, 0], [0.04, 0.03, 0.4], 0.015))
    const handle = lo(capsule(p, [-0.1, 0.56, 0.12], [0.1, 0.56, 0.12], 0.026, 0.026)[0], capsule(p, [-0.1, 0.54, 0.12], [-0.1, 0.5, 0.18], 0.022, 0.022)[0], capsule(p, [0.1, 0.54, 0.12], [0.1, 0.5, 0.18], 0.022, 0.022)[0])
    const brackets = lo(rbox(p, [-0.37, 0.46, 0.3], [0.04, 0.06, 0.1], 0.012), rbox(p, [0.37, 0.46, 0.3], [0.04, 0.06, 0.1], 0.012))
    // The stamped label: red FRAGILE band and a paper tag.
    const stamp = Math.abs(p[0]) < 0.3 && Math.abs(p[2] - 0.0) < 0.06 && p[1] > 0.5
    const label = rbox(p, [0.25, 0.505, -0.2], [0.09, 0.012, 0.07], 0.004)
    const padlock = lo(rbox(p, [0, 0.4, 0.4], [0.04, 0.045, 0.02], 0.01), Math.abs(Math.hypot(p[1] - 0.46, p[0]) - 0.03) - 0.007 + (p[1] < 0.46 ? 1 : 0))
    const [d, c0] = union(0.02, sh(slab, grain(p)), sh(ribs, CRT.woodDk), sh(handle, CRT.rope), sh(brackets, CRT.iron))
    let out = nearest([d, stamp ? CRT.band : c0], sh(label, CRT.label), sh(padlock, CRT.lock))
    if (out[0] < 0.014 && p[2] > 0.3 && p[1] < 0.5) {
      for (const side of [-1, 1]) {
        if (Math.abs(p[1] - 0.485 - (p[0] - side * 0.13) * side * 0.25) < 0.012 && Math.abs(p[0] - side * 0.13) < 0.08) out = [out[0], CRT.dark]
        const e = eyeSlit(p[0] - side * 0.13, p[1] - 0.44, side, CRT.glow, CRT.dark, 2)
        if (e !== null) out = [out[0], e]
      }
    }
    return out
  }
  joints.lid = hang(body, sculpt('v4:mimic:lid', lid, [-0.5, 0.3, -0.5], [0.5, 0.7, 0.5]), [0, 0.42, -0.4])
  return { body, joints, size: [0.9, 0.85, 0.7] }
}

// ------------------------------------------------------------------ lamp wisp

const LMP = { iron: 0x4c5260, ironHi: 0x7a8294, rust: 0x8a5a34, glass: 0xa8d4d8, flame: 0xffb840, flameHi: 0xffe070, core: 0xfff0a8, dark: 0x201810, brass: 0xd0a040, moth: 0xd8d0c0, glow: 0xff9020 }

function wisp(): Creature {
  const body = new Group()
  const field: Field = (p) => {
    const shapes: Shape[] = []
    const rusty = (c: number) => (speckle(p, 30) > 0.84 ? LMP.rust : c)
    shapes.push(sh(rbox(p, [0, 0.0, 0], [0.2, 0.035, 0.2], 0.02), rusty(LMP.iron)))
    shapes.push(sh(rbox(p, [0, 0.64, 0], [0.22, 0.045, 0.22], 0.025), rusty(LMP.iron)))
    shapes.push(sh(ellipsoid(p, [0, 0.74, 0], [0.14, 0.08, 0.14]), LMP.ironHi))
    shapes.push(sh(lo(Math.hypot(Math.hypot(p[0], p[2]) - 0.085, p[1] - 0.86) - 0.022), LMP.ironHi))
    // Cage bars with a cross-brace, and a brass plate riveted on the front.
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) shapes.push(sh(capsule(p, [x, 0.0, z], [x, 0.64, z], 0.026, 0.024)[0], rusty(LMP.iron)))
    shapes.push(sh(lo(rbox(p, [0, 0.32, 0.18], [0.18, 0.016, 0.016], 0.006), rbox(p, [0, 0.32, -0.18], [0.18, 0.016, 0.016], 0.006)), LMP.iron))
    shapes.push(sh(rbox(p, [0, 0.07, 0.21], [0.07, 0.035, 0.01], 0.004), LMP.brass))
    // The flame is the creature: a tall teardrop with a bright core and a trailing tail below.
    shapes.push(sh(ellipsoid(p, [0, 0.34, 0], [0.15, 0.27, 0.15]), p[1] > 0.5 ? LMP.flameHi : LMP.flame))
    shapes.push(sh(ellipsoid(p, [0, 0.3, 0.02], [0.09, 0.17, 0.09]), LMP.core))
    shapes.push(sh(ellipsoid(p, [0, -0.1, -0.02], [0.09, 0.15, 0.09]), LMP.flame))
    shapes.push(sh(ellipsoid(p, [0.02, -0.28, -0.04], [0.05, 0.1, 0.05]), LMP.flameHi))
    // Moths circling it, a hanging ring and a short chain.
    const moth = lo(ellipsoid(p, [-0.3, 0.5, 0.22], [0.045, 0.01, 0.03]), ellipsoid(p, [0.3, 0.2, 0.2], [0.04, 0.01, 0.03]), ellipsoid(p, [0.0, 0.8, 0.3], [0.04, 0.01, 0.025]))
    const chain = lo(...[0, 1, 2].map((i) => ellipsoid(p, [0, 0.98 + i * 0.07, 0], [0.018, 0.04, 0.012])))
    const [d, c0] = union(0.03, ...shapes)
    let out = nearest([d, c0], sh(moth, LMP.moth), sh(chain, LMP.iron))
    // A face in the flame: heavy lids and brows.
    if (out[0] < 0.014 && p[2] > 0.08 && p[1] > 0.2 && p[1] < 0.5 && Math.abs(p[0]) < 0.13) {
      for (const side of [-1, 1]) {
        if (Math.abs(p[1] - 0.42 + (p[0] - side * 0.06) * side * 0.35) < 0.012 && Math.abs(p[0] - side * 0.06) < 0.05) out = [out[0], LMP.glow]
        const e = eyeSlit(p[0] - side * 0.06, p[1] - 0.36, side, LMP.dark, LMP.glow, 1.7)
        if (e !== null) out = [out[0], e]
      }
      if (Math.abs(p[1] - 0.26 - Math.sin(p[0] * 20) * 0.01) < 0.012 && Math.abs(p[0]) < 0.07) out = [out[0], LMP.dark]
    }
    return out
  }
  body.add(sculpt('v4:wisp', field, [-0.35, -0.45, -0.35], [0.35, 1.2, 0.4]))
  return { body, joints: {}, size: [0.6, 0.6, 1.1] }
}

// ------------------------------------------------------------------ drowned smuggler

const SMG = { coat: 0xd8b84a, coatHi: 0xf0d068, coatLo: 0xa88a30, coatWet: 0x8a7028, skin: 0x9cc0b4, skinHi: 0xb8d8cc, skinDk: 0x6c9088, vein: 0x6a88a8, hat: 0xe0c050, kelp: 0x4e8040, kelpLo: 0x35602e, sack: 0xb89a62, sackDk: 0x8a7040, belt: 0x6a4a28, brass: 0xd0a040, iron: 0x80868e, glow: 0xffc860, dark: 0x101820, rope: 0xd8c898, boot: 0x3a2e24, barn: 0xe6dcc0, lamp: 0x4c5260, flame: 0xffc050, pole: 0x6a4a28 }
const sLean = (p0: V3): V3 => [p0[0], p0[1], p0[2] - 0.16 * smooth(0.4, 1.3, p0[1])]

function smuggler(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const trunk: Field = (p0) => {
    const p = sLean(p0)
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.75, 0], [0.31, 0.45, 0.26]), 0),
      sh(ellipsoid(p, [0, 0.36, 0], [0.37, 0.3, 0.3]), 0),
      sh(ellipsoid(p, [0, 1.05, -0.02], [0.3, 0.2, 0.24]), 0),
    ]
    let [d] = union(0.12, ...shapes)
    const ang = Math.atan2(p[2], p[0])
    d += Math.sin(ang * 8 + p[1] * 3) * 0.012
    // Oilskin coat: shiny crests, wet dark lower half, a row of brass buttons, a hem scalloped by the sea.
    d = Math.max(d, 0.04 + 0.03 * Math.sin(ang * 7) - p[1])
    let c = Math.sin(ang * 8 + p[1] * 3) > 0.6 ? SMG.coatHi : speckle(p, 26) > 0.82 ? SMG.coatLo : SMG.coat
    if (p[1] < 0.5) c = lerpc(SMG.coatWet, c, smooth(0.0, 0.5, p[1]))
    const button = Math.abs(p[0]) < 0.014 && p[2] > 0.22 && Math.floor(p[1] * 9) % 2 === 0 && Math.abs((p[1] * 9) % 1 - 0.5) < 0.2
    const belt = Math.abs(Math.hypot(p[0], p[2] * 1.1) - 0.33 + (p[1] - 0.52) * 0.1) < 0.03 && Math.abs(p[1] - 0.52) < 0.03 ? -0.01 : 1
    const buckle = rbox(p, [0, 0.52, 0.32], [0.04, 0.035, 0.012], 0.005)
    const pouches = lo(rbox(p, [0.28, 0.46, 0.14], [0.06, 0.07, 0.05], 0.02), rbox(p, [-0.26, 0.44, 0.18], [0.05, 0.06, 0.045], 0.02))
    const coil = lo(...[0, 1, 2].map((i) => Math.abs(Math.hypot(p[1] - 0.45, p[2] + 0.04) - 0.09 - i * 0.0) - 0.016 + Math.abs(p[0] + 0.34 - i * 0.04) * 0.9))
    const lampPost = capsule(p, [-0.32, 0.5, 0.14], [-0.34, 0.34, 0.2], 0.01, 0.01)[0]
    const lamp = Math.max(rbox(p, [-0.34, 0.26, 0.2], [0.05, 0.07, 0.05], 0.015), -0.0)
    const flame = ellipsoid(p, [-0.34, 0.26, 0.2], [0.028, 0.045, 0.028])
    // The cargo: a lumpy sack lashed to his back, rope-tied, stencilled.
    const sack = ellipsoid(p, [0, 0.98, -0.36], [0.27, 0.32, 0.22])
    const sackTie = Math.abs(p[1] - 1.1) < 0.02 && Math.hypot(p[0], p[2] + 0.36) < 0.28 ? -0.012 : 1
    const stencil = p[2] < -0.5 && Math.abs(p[1] - 0.92) < 0.06 && Math.abs(p[0]) < 0.12 && Math.floor(p[0] * 40) % 2 === 0
    const straps = lo(capsule(p, [0.2, 1.1, 0.1], [0.12, 0.45, 0.28], 0.02, 0.02)[0], capsule(p, [-0.2, 1.1, 0.1], [-0.12, 0.45, 0.28], 0.02, 0.02)[0])
    const boots = lo(rbox(p, [-0.14, 0.05, 0.08], [0.1, 0.06, 0.14], 0.045), rbox(p, [0.14, 0.05, 0.08], [0.1, 0.06, 0.14], 0.045))
    const barn = lo(ellipsoid(p, [0.2, 0.2, 0.2], [0.05, 0.045, 0.05]), ellipsoid(p, [-0.1, 0.12, 0.3], [0.04, 0.035, 0.04]))
    const kelp = lo(capsule(p, [0.22, 1.1, -0.1], [0.3, 0.5, -0.14], 0.03, 0.012)[0], capsule(p, [-0.2, 1.12, -0.1], [-0.28, 0.6, -0.16], 0.03, 0.012)[0])
    const [dd, cc] = union(0.04, sh(d, c), sh(sack, speckle(p, 22) > 0.8 ? SMG.sackDk : SMG.sack))
    return nearest([dd, cc], sh(belt, SMG.belt), sh(buckle, SMG.brass), sh(button ? -0.01 : 1, SMG.brass), sh(pouches, SMG.sackDk), sh(coil, SMG.rope), sh(lampPost, SMG.iron), sh(lamp, SMG.lamp), sh(flame, SMG.flame), sh(sackTie, SMG.rope), sh(stencil && sack < 0.01 ? -0.01 : 1, SMG.dark), sh(straps, SMG.belt), sh(boots, SMG.boot), sh(barn, SMG.barn), sh(kelp, SMG.kelp))
  }
  body.add(sculpt('v4:smuggler:trunk', trunk, [-0.65, -0.02, -0.75], [0.65, 1.35, 0.6], 80))
  const head: Field = (p0) => {
    const p = sLean(p0)
    const skull = ellipsoid(p, [0, 1.3, 0.04], [0.19, 0.2, 0.18])
    const jaw = ellipsoid(p, [0, 1.16, 0.08], [0.14, 0.1, 0.13])
    const brow = ellipsoid(p, [0, 1.34, 0.17], [0.15, 0.035, 0.06])
    const nose = ellipsoid(p, [0, 1.24, 0.2], [0.03, 0.04, 0.035])
    // A sou'wester: brim and dome in yellow oilskin, with a ragged kelp beard under the jaw.
    const brimD = ellipsoid(p, [0, 1.44, 0.02], [0.32, 0.04, 0.3])
    const dome = ellipsoid(p, [0, 1.5, -0.02], [0.2, 0.15, 0.2])
    const tail = ellipsoid(p, [0, 1.38, -0.22], [0.2, 0.06, 0.12])
    const beard = lo(...[-0.08, 0, 0.08].map((x, i) => capsule(p, [x, 1.12, 0.14], [x * 1.4, 0.92 - i * 0.03 + (i === 1 ? 0.0 : 0.05), 0.2], 0.035, 0.012)[0]))
    const [d, c0] = union(0.05, sh(skull, SMG.skin), sh(jaw, SMG.skinDk), sh(brow, SMG.skinDk), sh(nose, SMG.skinHi), sh(brimD, SMG.hat), sh(dome, SMG.hat), sh(tail, SMG.hat), sh(beard, SMG.kelp))
    let c = c0
    if (c0 === SMG.skin && speckle(p, 46) > 0.88) c = SMG.vein
    if (c0 === SMG.hat && Math.abs(p[1] - 1.46) < 0.012) c = SMG.coatLo
    if (d < 0.014 && p[2] > 0.14 && p[1] > 1.16 && p[1] < 1.2 && Math.abs(p[0]) < 0.08) c = SMG.dark
    c = eyesAt(p, d, c, 1.3, 0.07, 0.16, (ex, ey, side) => eyeSlit(ex, ey, side, SMG.glow, SMG.dark, 1.6))
    return [d, c]
  }
  joints.head = hang(body, sculpt('v4:smuggler:head', head, [-0.45, 0.9, -0.4], [0.45, 1.75, 0.5]), [0, 1.1, 0.0])
  const armR: Field = (p0) => {
    const p = sLean(p0)
    const arm = capsule(p, [0.3, 1.0, 0.0], [0.36, 0.62, 0.26], 0.09, 0.07)[0]
    const cuff = ellipsoid(p, [0.37, 0.58, 0.28], [0.09, 0.05, 0.09])
    const hand = ellipsoid(p, [0.38, 0.52, 0.3], [0.08, 0.07, 0.08])
    const pole = capsule(p, [0.38, 0.0, 0.3], [0.38, 1.55, 0.3], 0.022, 0.02)[0]
    const hook = lo(capsule(p, [0.38, 1.55, 0.3], [0.26, 1.6, 0.3], 0.02, 0.014)[0], capsule(p, [0.26, 1.6, 0.3], [0.24, 1.47, 0.3], 0.014, 0.005)[0])
    const [d, c] = union(0.03, sh(arm, SMG.coat), sh(cuff, SMG.coatLo), sh(hand, SMG.skin), sh(pole, SMG.pole), sh(hook, SMG.iron))
    return [d, c]
  }
  joints.armR = hang(body, sculpt('v4:smuggler:armR', armR, [0.1, -0.02, -0.1], [0.65, 1.7, 0.55]), [0.3, 1.0, 0.1])
  const armL: Field = (p0) => {
    const p = sLean(p0)
    const arm = capsule(p, [-0.3, 1.0, 0.0], [-0.4, 0.55, 0.12], 0.09, 0.07)[0]
    const cuff = ellipsoid(p, [-0.4, 0.5, 0.13], [0.09, 0.05, 0.09])
    const hand = ellipsoid(p, [-0.41, 0.42, 0.14], [0.08, 0.08, 0.07])
    const fingers = lo(...[-0.04, 0, 0.04].map((dx) => capsule(p, [-0.41 + dx, 0.37, 0.16], [-0.42 + dx, 0.28, 0.2], 0.018, 0.012)[0]))
    const rope = capsule(p, [-0.42, 0.3, 0.18], [-0.44, 0.02, 0.3], 0.014, 0.014)[0]
    const [d, c] = union(0.03, sh(arm, SMG.coat), sh(cuff, SMG.coatLo), sh(hand, SMG.skin), sh(fingers, SMG.skin), sh(rope, SMG.rope))
    return [d, c]
  }
  joints.armL = hang(body, sculpt('v4:smuggler:armL', armL, [-0.65, -0.05, -0.1], [-0.1, 1.1, 0.5]), [-0.3, 1.0, 0.1])
  return { body, joints, size: [0.9, 1.35, 1.7] }
}

// ------------------------------------------------------------------ the cellar king

const KNG = { fur: 0x86665a, furHi: 0xa08272, furLo: 0x624a42, belly: 0xd4b496, bellyLo: 0xb89878, pink: 0xe29a98, pinkDk: 0xb87a78, rust: 0xa65c2c, gold: 0xe0b040, goldDk: 0xa8802c, tooth: 0xf0e4be, toothDk: 0xc0b080, glow: 0xff7a40, dark: 0x1c1010, nose: 0xd06a74, cape: 0x9a2a34, capeHi: 0xc04048, ermine: 0xf0ece0, ermineDk: 0x2a2224, gem: 0x58a0e0, gemR: 0xe04858, bone: 0xe8e0c8, iron: 0x8a8e96, claw: 0xd8ccae, scar: 0xdcc0a4 }

function king(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const trunk: Field = (p) => {
    const shapes: Shape[] = [
      sh(ellipsoid(p, [0, 0.8, -0.05], [0.64, 0.72, 0.54]), 0),
      sh(ellipsoid(p, [0, 1.25, 0.05], [0.46, 0.4, 0.38]), 0),
      sh(ellipsoid(p, [-0.46, 0.22, 0.2], [0.22, 0.2, 0.32]), 0),
      sh(ellipsoid(p, [0.46, 0.22, 0.2], [0.22, 0.2, 0.32]), 0),
    ]
    let [d] = union(0.14, ...shapes)
    const [edge, id] = plates(Math.atan2(p[0], p[2]) * 0.35, p[1] * 1.3, 0.1, 0.12)
    d -= edge * 0.02
    let c = id > 0.75 ? KNG.furHi : id < 0.2 ? KNG.furLo : KNG.fur
    if (edge > 0.82) c = KNG.furHi
    // Pale paunch with stretch marks, and an old scar across it.
    const paunch = p[2] > 0.28 && p[1] < 1.1 && p[1] > 0.3 && Math.abs(p[0]) < 0.45
    if (paunch) c = Math.sin(p[0] * 24 + p[1] * 6) > 0.85 ? KNG.bellyLo : KNG.belly
    if (paunch && Math.abs(p[1] - 0.7 - (p[0] * 0.5)) < 0.014) c = KNG.scar
    const legs: Shape[] = []
    for (const sx of [-1, 1]) {
      legs.push(sh(rbox(p, [sx * 0.46, 0.04, 0.42], [0.12, 0.05, 0.14], 0.045), KNG.pink))
      for (const dx of [-0.07, 0, 0.07]) legs.push(sh(capsule(p, [sx * 0.46 + dx, 0.04, 0.54], [sx * 0.46 + dx, 0.02, 0.64], 0.018, 0.004)[0], KNG.claw))
    }
    // The royal mantle: a ragged red cape down the back with an ermine collar, a chain and a ring of keys.
    const cape = Math.max(ellipsoid(p, [0, 1.0, -0.3], [0.7, 0.8, 0.34]), -(p[2] + 0.1) - 0.0)
    const capeEdge = 0.28 + 0.05 * Math.sin(Math.atan2(p[2], p[0]) * 9)
    const capeD = Math.max(cape, capeEdge - p[1])
    const collar = Math.abs(Math.hypot(p[0], (p[2] + 0.02) * 1.2) - 0.58) < 0.07 && Math.abs(p[1] - 1.5) < 0.1 ? -0.01 : 1
    const spots = collar < 0.02 && speckle(p, 22) > 0.8
    const chain = lo(...[0, 1, 2, 3, 4, 5].map((i) => ellipsoid(p, [(i - 2.5) * 0.12, 1.12 - Math.abs(i - 2.5) * -0.04 - 0.0 - (2.5 - Math.abs(i - 2.5)) * 0.0, 0.46 - Math.abs(i - 2.5) * 0.04], [0.03, 0.03, 0.02])))
    const medal = ellipsoid(p, [0, 0.98, 0.52], [0.09, 0.1, 0.03])
    const keys = lo(...[0, 1, 2].map((i) => rbox(p, [-0.5 + i * 0.05, 0.5, 0.42], [0.015, 0.07, 0.01], 0.005)))
    const bag = ellipsoid(p, [0.52, 0.5, 0.36], [0.09, 0.11, 0.09])
    const tail = lo(capsule(p, [-0.1, 0.12, -0.5], [-0.3, 0.05, -0.95], 0.08, 0.05)[0], capsule(p, [-0.3, 0.05, -0.95], [-0.1, 0.12, -1.3], 0.05, 0.03)[0])
    const [dl, cl] = union(0.05, sh(d, c), ...legs)
    return nearest([dl, cl], sh(capeD, Math.floor(p[1] * 22) % 5 === 0 ? KNG.capeHi : KNG.cape), sh(collar, spots ? KNG.ermineDk : KNG.ermine), sh(chain, KNG.gold), sh(medal, KNG.gold), sh(keys, KNG.iron), sh(bag, KNG.rust), sh(tail, KNG.pinkDk))
  }
  body.add(sculpt('v4:king:trunk', trunk, [-0.95, -0.02, -1.4], [0.95, 1.7, 0.7], 70))
  const head: Field = (p) => {
    const skull = ellipsoid(p, [0, 1.58, 0.22], [0.3, 0.27, 0.29])
    const snout = capsule(p, [0, 1.5, 0.4], [0, 1.4, 0.74], 0.17, 0.07)[0]
    const nose = ellipsoid(p, [0, 1.42, 0.78], [0.065, 0.055, 0.055])
    const brow = lo(ellipsoid(p, [-0.13, 1.68, 0.42], [0.12, 0.04, 0.08]), ellipsoid(p, [0.13, 1.68, 0.42], [0.12, 0.04, 0.08]))
    const tusks = lo(capsule(p, [-0.07, 1.34, 0.7], [-0.08, 1.14, 0.74], 0.03, 0.008)[0], capsule(p, [0.07, 1.34, 0.7], [0.08, 1.18, 0.74], 0.026, 0.008)[0])
    const earL = Math.max(ellipsoid(p, [-0.26, 1.76, 0.14], [0.11, 0.12, 0.04]), -ellipsoid(p, [-0.3, 1.84, 0.14], [0.05, 0.05, 0.08]))
    const earR = ellipsoid(p, [0.26, 1.8, 0.14], [0.13, 0.15, 0.04])
    // A rusted crown with gold trim, set with a blue and a red stone, bent on one side.
    const band = Math.max(Math.abs(Math.hypot(p[0], p[2] - 0.16) - 0.27) - 0.035, Math.abs(p[1] - 1.84) - 0.05)
    let spikes = 1
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.1 + i * 0.2)
      spikes = Math.min(spikes, capsule(p, [Math.cos(a) * 0.27, 1.88, 0.16 - Math.sin(a) * 0.27], [Math.cos(a) * 0.27 + (i === 4 ? 0.07 : 0), 2.02 - (i === 4 ? 0.06 : 0), 0.16 - Math.sin(a) * 0.27], 0.036, 0.012)[0])
    }
    const crown = Math.min(band, spikes)
    const gems = lo(ellipsoid(p, [0, 1.84, 0.43], [0.03, 0.03, 0.02]), ellipsoid(p, [0.18, 1.84, 0.34], [0.025, 0.025, 0.02]))
    const [d0, c0] = union(0.07, sh(skull, KNG.fur), sh(snout, KNG.fur), sh(nose, KNG.nose), sh(brow, KNG.furLo), sh(tusks, KNG.tooth), sh(earL, KNG.pinkDk), sh(earR, KNG.pink))
    const [edge, id] = plates(Math.atan2(p[0], p[2] - 0.2) * 0.3, p[1] * 1.4, 0.08, 0.1)
    const dh = d0 - (p[1] < 1.76 ? edge * 0.012 : 0)
    let col = c0 === KNG.fur ? (edge > 0.8 ? KNG.furHi : id < 0.2 ? KNG.furLo : KNG.fur) : c0
    let out: Shape = [dh, col]
    out = nearest(out, sh(crown, Math.abs(p[1] - 1.84) < 0.016 ? KNG.gold : speckle(p, 28) > 0.78 ? KNG.goldDk : KNG.rust), sh(gems, p[0] > 0.1 ? KNG.gemR : KNG.gem))
    col = out[1]
    if (out[0] < 0.014 && p[2] > 0.5 && p[1] < 1.35 && p[1] > 1.3 && Math.abs(p[0]) < 0.1) col = KNG.dark
    col = eyesAt(p, out[0], col, 1.63, 0.13, 0.36, (ex, ey, side) => eyeSlit(ex, ey, side, KNG.glow, KNG.dark, 2.2))
    return [out[0], col]
  }
  joints.head = hang(body, sculpt('v4:king:head', head, [-0.5, 1.15, -0.2], [0.5, 2.15, 0.95], 80), [0, 1.45, 0.2])
  const armR: Field = (p) => {
    const arm = capsule(p, [0.55, 1.1, 0.1], [0.66, 0.65, 0.5], 0.15, 0.1)[0]
    const hand = ellipsoid(p, [0.66, 0.6, 0.55], [0.12, 0.1, 0.11])
    const claws = lo(...[0.6, 0.66, 0.72].map((x) => capsule(p, [x, 0.55, 0.64], [x - 0.01, 0.5, 0.76], 0.026, 0.005)[0]))
    // The sceptre: a thighbone topped with a rat skull and a red gem.
    const shaft = capsule(p, [0.66, 0.2, 0.55], [0.66, 1.45, 0.55], 0.03, 0.026)[0]
    const knob = lo(ellipsoid(p, [0.66, 1.52, 0.55], [0.06, 0.05, 0.06]), ellipsoid(p, [0.66, 0.16, 0.55], [0.05, 0.04, 0.05]))
    const skull = ellipsoid(p, [0.66, 1.62, 0.57], [0.07, 0.06, 0.08])
    const gem = ellipsoid(p, [0.66, 1.71, 0.55], [0.03, 0.03, 0.03])
    const [d, c] = union(0.04, sh(arm, KNG.fur), sh(hand, KNG.pink), sh(claws, KNG.claw))
    return nearest([d, c], sh(shaft, KNG.bone), sh(knob, KNG.bone), sh(skull, KNG.bone), sh(gem, KNG.gemR))
  }
  joints.armR = hang(body, sculpt('v4:king:armR', armR, [0.35, 0.05, -0.1], [0.95, 1.85, 0.95], 80), [0.55, 1.1, 0.1])
  const armL: Field = (p) => {
    const arm = capsule(p, [-0.55, 1.1, 0.1], [-0.64, 0.7, 0.46], 0.15, 0.1)[0]
    const hand = ellipsoid(p, [-0.64, 0.64, 0.5], [0.12, 0.1, 0.11])
    const claws = lo(...[-0.7, -0.64, -0.58].map((x) => capsule(p, [x, 0.6, 0.58], [x + 0.01, 0.55, 0.7], 0.026, 0.005)[0]))
    const [d, c] = union(0.04, sh(arm, KNG.fur), sh(hand, KNG.pink), sh(claws, KNG.claw))
    return [d, c]
  }
  body.add(sculpt('v4:king:armL', armL, [-0.95, 0.4, -0.1], [-0.3, 1.3, 0.9], 80))
  body.position.z = 0.3
  return { body, joints, size: [1.8, 2.1, 2.1] }
}

// ------------------------------------------------------------------ gate warden

const WRD = { iron: 0x6e7684, ironHi: 0x9aa4b4, ironDk: 0x3c424e, rust: 0xa6622e, rustHi: 0xc88040, moss: 0x5a7a3a, rag: 0x7a3a34, ragHi: 0xa04a40, hollow: 0x0e1218, glow: 0x80e8ff, wood: 0x6a4a2a, blade: 0xb8c4d0, brass: 0xd0a040, chain: 0x8a8e96, shield: 0x2c4a6a, shieldHi: 0x3e6a92, boss: 0xc8a848, emblem: 0xe0d8b0 }

function warden(): Creature {
  const body = new Group()
  const joints: Record<string, Group> = {}
  const plate = (p: V3, base: number): number => {
    const r = speckle(p, 24)
    if (r > 0.9) return WRD.rust
    if (r > 0.86 && p[1] < 1.2) return WRD.moss
    return base
  }
  const trunk: Field = (p) => {
    const shapes: Shape[] = []
    // Rounded, heavy plate: breastplate, belly bands, tassets, thick greaves and big sabatons.
    shapes.push(sh(ellipsoid(p, [0, 1.2, 0], [0.46, 0.46, 0.34]), plate(p, WRD.iron)))
    for (let i = 0; i < 3; i++) shapes.push(sh(ellipsoid(p, [0, 0.78 - i * 0.09, 0.0], [0.34 - i * 0.02, 0.08, 0.26], ), plate(p, i % 2 ? WRD.ironDk : WRD.iron)))
    shapes.push(sh(rbox(p, [0, 0.64, 0.0], [0.38, 0.05, 0.28], 0.03), WRD.ironDk))
    // A dark void in the middle where the body should be.
    shapes.push(sh(ellipsoid(p, [0, 0.9, 0], [0.26, 0.1, 0.2]), WRD.hollow))
    shapes.push(sh(rbox(p, [0, 0.4, 0.14], [0.26, 0.28, 0.025], 0.02), p[1] < 0.2 ? WRD.ragHi : WRD.rag))
    for (const sx of [-1, 1]) {
      shapes.push(sh(capsule(p, [sx * 0.17, 0.56, 0.0], [sx * 0.18, 0.12, 0.03], 0.12, 0.1)[0], plate(p, WRD.ironDk)))
      shapes.push(sh(ellipsoid(p, [sx * 0.18, 0.4, 0.0], [0.13, 0.04, 0.13]), WRD.iron))
      shapes.push(sh(rbox(p, [sx * 0.18, 0.06, 0.1], [0.12, 0.06, 0.2], 0.05), plate(p, WRD.iron)))
    }
    // Pauldrons: the left a huge layered stack of plates, the right smaller and dented.
    shapes.push(sh(ellipsoid(p, [-0.56, 1.56, 0.0], [0.28, 0.2, 0.26]), plate(p, WRD.ironHi)))
    shapes.push(sh(ellipsoid(p, [-0.58, 1.44, 0.0], [0.3, 0.1, 0.28]), WRD.iron))
    shapes.push(sh(ellipsoid(p, [-0.6, 1.34, 0.0], [0.3, 0.08, 0.28]), WRD.ironDk))
    shapes.push(sh(ellipsoid(p, [0.5, 1.52, 0.0], [0.22, 0.16, 0.22]), plate(p, WRD.ironHi)))
    shapes.push(sh(ellipsoid(p, [0.5, 1.4, 0.0], [0.24, 0.07, 0.23]), WRD.iron))
    shapes.push(sh(ellipsoid(p, [0, 1.62, 0.02], [0.24, 0.1, 0.22]), WRD.ironDk))
    // A breastplate ridge with rivets, belt with keys and a chain looped across the chest.
    shapes.push(sh(rbox(p, [0, 1.2, 0.32], [0.025, 0.36, 0.03], 0.012), WRD.ironHi))
    const riv = Math.abs(p[0]) < 0.3 && p[2] > 0.28 && Math.abs(p[1] - 0.9) < 0.012 && Math.floor(p[0] * 26) % 2 === 0
    shapes.push(sh(lo(...[0, 1, 2].map((i) => rbox(p, [0.26 + i * 0.045, 0.52, 0.24], [0.014, 0.07, 0.01], 0.005))), WRD.brass))
    const chain = lo(...[0, 1, 2, 3, 4, 5].map((i) => ellipsoid(p, [-0.32 + i * 0.12, 1.4 - i * 0.12, 0.34], [0.034, 0.025, 0.02])))
    const [d, c] = union(0.05, ...shapes)
    // Moss on the top of the pauldrons and rust streaks under the rivets.
    let col = c
    if (p[1] > 1.5 && speckle(p, 18) > 0.6 && p[0] < -0.3) col = WRD.moss
    return nearest([d, col], sh(chain, WRD.chain), sh(riv ? -0.01 : 1, WRD.rustHi))
  }
  body.add(sculpt('v4:warden:trunk', trunk, [-0.9, -0.02, -0.45], [0.9, 1.8, 0.5], 72))
  const head: Field = (p) => {
    const helm = rbox(p, [0, 1.8, 0.02], [0.2, 0.22, 0.2], 0.1)
    const crest = capsule(p, [0, 1.98, 0.08], [0, 2.1, -0.28], 0.04, 0.025)[0]
    const visor = Math.abs(p[1] - 1.8) < 0.04 && p[2] > 0.15 && Math.abs(p[0]) < 0.17
    const brim = rbox(p, [0, 1.86, 0.2], [0.19, 0.012, 0.03], 0.005)
    const [d, c0] = union(0.04, sh(helm, plate(p, WRD.iron)), sh(crest, p[1] > 2.0 ? WRD.ragHi : WRD.rag))
    let c = visor ? WRD.hollow : c0
    if (Math.abs(p[0]) < 0.014 && p[2] > 0.15 && p[1] < 1.76) c = WRD.ironDk
    c = eyesAt(p, d, c, 1.8, 0.07, 0.17, (ex, ey, side) => eyeSlit(ex, ey + 0.004, side, WRD.glow, WRD.hollow, 1.6))
    return nearest([d, c], sh(brim, WRD.ironHi))
  }
  joints.head = hang(body, sculpt('v4:warden:head', head, [-0.4, 1.45, -0.45], [0.4, 2.2, 0.4], 80), [0, 1.62, 0])
  const armR: Field = (p) => {
    const arm = capsule(p, [0.5, 1.45, 0.0], [0.54, 1.0, 0.26], 0.12, 0.1)[0]
    const bracer = ellipsoid(p, [0.54, 0.98, 0.27], [0.13, 0.1, 0.13])
    const gaunt = ellipsoid(p, [0.55, 0.9, 0.3], [0.1, 0.09, 0.1])
    const shaft = capsule(p, [0.56, 0.1, 0.3], [0.56, 2.2, 0.3], 0.028, 0.026)[0]
    const axe = lo(rbox(p, [0.56, 1.95, 0.42], [0.025, 0.17, 0.14], 0.02), rbox(p, [0.56, 1.99, 0.18], [0.02, 0.1, 0.05], 0.012))
    const point = capsule(p, [0.56, 2.15, 0.3], [0.56, 2.38, 0.3], 0.035, 0.005)[0]
    const wrap = Math.abs(p[1] - 0.9) < 0.1 && Math.sin(p[1] * 60) > 0.4 ? 0.0 : 1
    const [d, c] = union(0.03, sh(arm, plate(p, WRD.iron)), sh(bracer, plate(p, WRD.ironDk)), sh(gaunt, WRD.ironDk), sh(shaft, wrap < 1 ? WRD.rag : WRD.wood))
    return nearest([d, c], sh(axe, WRD.blade), sh(point, WRD.blade))
  }
  joints.armR = hang(body, sculpt('v4:warden:armR', armR, [0.3, 0.0, -0.1], [0.8, 2.5, 0.65], 72), [0.5, 1.45, 0.0])
  const armL: Field = (p) => {
    const arm = capsule(p, [-0.55, 1.4, 0.0], [-0.6, 0.95, 0.12], 0.12, 0.1)[0]
    const bracer = ellipsoid(p, [-0.6, 0.92, 0.13], [0.13, 0.1, 0.13])
    // A strapped round shield: blue field, brass boss, a worn emblem, rust at the rim.
    const disc = Math.max(Math.hypot(p[1] - 0.95, p[2] - 0.35) - 0.3, Math.abs(p[0] + 0.72) - 0.035)
    const boss = Math.max(Math.hypot(p[1] - 0.95, p[2] - 0.35) - 0.07, Math.abs(p[0] + 0.76) - 0.05)
    const rim = Math.abs(Math.hypot(p[1] - 0.95, p[2] - 0.35) - 0.28) < 0.025 && Math.abs(p[0] + 0.72) < 0.045
    const emblem = Math.abs(p[2] - 0.35) < 0.03 && p[1] > 0.99 && p[1] < 1.15 || Math.abs(p[1] - 1.07) < 0.025 && Math.abs(p[2] - 0.35) < 0.1
    const [d, c] = union(0.03, sh(arm, plate(p, WRD.iron)), sh(bracer, WRD.ironDk))
    let col = rim ? WRD.rust : p[0] < -0.74 && emblem ? WRD.emblem : speckle(p, 22) > 0.8 ? WRD.shield : WRD.shieldHi
    if (speckle(p, 14) > 0.88) col = WRD.rust
    return nearest([d, c], sh(disc, col), sh(boss, WRD.boss))
  }
  body.add(sculpt('v4:warden:armL', armL, [-0.95, 0.5, -0.2], [-0.35, 1.6, 0.8], 72))
  return { body, joints, size: [1.5, 0.9, 2.3] }
}

const BUILDERS: Partial<Record<MonsterId, () => Creature>> = { slime, candlewisp, pewcrab, bellmimic, mimic, wisp, smuggler, king, warden }

export function hasSculpt4(id: MonsterId): boolean {
  return id in BUILDERS
}

export function buildCreature4(id: MonsterId): Creature | null {
  return BUILDERS[id]?.() ?? null
}
// Silence unused helpers if a design drops them.
void eyeBead
void shade
