import type { Mesh } from 'three'
import { capsule, ellipsoid, hash3, rbox, sculpt, type Field, type V3 } from '../sculpt'
import { DUNGEON_LOOK as L } from './look'
import type { CorridorTheme } from './corridor'

/**
 * The dungeon's fight plane in the same sculpted voxels as the characters (docs/ART-STYLE.md,
 * "Voxel density by depth"): floor, pillars and props at character density (64), the back wall
 * coarser (32) and a little darker. One corridor period, from x = 0 to L.period. Geometry is cached
 * per theme by `sculpt`, so rebuilding a tile only makes new meshes.
 */

const HERO_RES = 64
const WALL_RES = 32

function shade(hex: number, f: number): number {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * f))
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * f))
  const b = Math.min(255, Math.round((hex & 255) * f))
  return (r << 16) | (g << 8) | b
}

/** A stable 0..1 hash of two integers and a salt, wrapping the tile so neighbours join up. */
function rnd(a: number, b: number, c = 0): number {
  return hash3(a * 7 + c * 131, b * 13 + c * 17, c)
}

function pick(tones: number[], r: number): number {
  return tones[Math.floor(r * tones.length) % tones.length]
}

const MOSS = [0x3f5a36, 0x4a6a3c, 0x36502e]

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Baked occlusion for the wall: darker at the foot and under the beams, like a lightmap would give. */
function wallAO(y: number): number {
  return 0.62 + 0.38 * smooth(0, 0.9, y) - 0.22 * smooth(2.3, 3.0, y)
}

/** Uneven flagstones: each stone sits at its own height, some chipped or sunk. Running bond. */
function floor(theme: CorridorTheme): Mesh {
  const P = L.period
  const wz = L.wallZ
  const w0 = L.waterZ[0]
  const f = theme.flag
  const cols = Math.round(P / f)
  const field: Field = (p) => {
    const row = Math.floor((p[2] - wz) / f)
    const shift = row % 2 ? f / 2 : 0
    const col = Math.floor((p[0] - shift) / f)
    const cx = shift + (col + 0.5) * f
    const cz = wz + (row + 0.5) * f
    const ci = ((col % cols) + cols) % cols
    const r = rnd(ci, row, 3)
    const drop = r > 0.94 ? -0.06 : r < 0.12 ? 0.012 : (r - 0.5) * 0.04
    const top = Math.min(0.008, drop)
    const stone = rbox(p, [cx, top - 0.1, cz], [f / 2 - 0.012, 0.1, f / 2 - 0.012], Math.min(0.04, f * 0.2))
    const base = p[1] + 0.1
    const tone = pick(theme.floor, rnd(ci, row, 5))
    const wear = rnd(Math.round(p[0] * 40), Math.round(p[2] * 40), 7) > 0.9 ? 0.82 : 1
    const ao = 0.7 + 0.3 * smooth(wz, wz + 0.7, p[2])
    if (stone < base) return [stone, shade(tone, wear * 1.2 * ao)]
    return [base, shade(theme.mortar, 1.2 * ao)]
  }
  return sculpt(`env:floor:${theme.id}`, field, [0, -0.26, wz], [P, 0.04, w0], HERO_RES)
}

/** The back wall in running-bond brick, with the two arched doorways cut deep and dark. */
function wall(theme: CorridorTheme): Mesh {
  const P = L.period
  const wz = L.wallZ
  const [bw, bh] = theme.block
  const cols = Math.round(P / bw)
  const bays = [P / 4, P * 0.75]
  const inDoor = (x: number, y: number): boolean => {
    for (const b of bays) {
      const dx = Math.abs(x - b)
      if (y < 1.5) {
        if (dx < 0.8) return true
      } else if (y < 2.1) {
        const i = Math.floor((y - 1.5) / 0.15)
        if (dx < 0.8 - 0.2 * i) return true
      }
    }
    return false
  }
  const field: Field = (p) => {
    const y = p[1]
    if (inDoor(p[0], y)) {
      // A dark recess with a coarse stone back.
      const d = p[2] - (wz - 0.26)
      return [d, shade(theme.mortar, (1.0 + rnd(Math.round(p[0] * 8), Math.round(y * 8), 2) * 0.4) * wallAO(y))]
    }
    const row = Math.floor(y / bh)
    const shift = row % 2 ? bw / 2 : 0
    const col = Math.floor((p[0] + shift) / bw)
    const ci = ((col % cols) + cols) % cols
    const cx = col * bw + bw / 2 - shift
    const cy = row * bh + bh / 2
    const r = rnd(ci, row, 2)
    const relief = r > 0.88 ? 0.03 : r < 0.1 ? -0.025 : 0
    const brick = rbox(p, [cx, cy, wz - 0.16 + relief], [bw / 2 - 0.014, bh / 2 - 0.014, 0.14], 0.03)
    const backing = p[2] - (wz - 0.22)
    const tone = y < 0.5 && r > 0.45 ? pick(MOSS, r) : pick(theme.wall, r)
    if (brick < backing) return [brick, shade(tone, 1.4 * wallAO(y))]
    return [backing, shade(theme.mortar, 1.5 * wallAO(y))]
  }
  return sculpt(`env:wall:${theme.id}`, field, [0, 0, wz - 0.3], [P, 3.05, wz + 0.02], WALL_RES)
}

/** A pillar centred on x = 0, with a footing and a collar. */
function pillar(theme: CorridorTheme): Mesh {
  const wz = L.wallZ
  const zc = wz + 0.17
  const field: Field = (p) => {
    const shaft = rbox(p, [0, 1.5, zc], [0.27, 1.5, 0.2], 0.1)
    const foot = rbox(p, [0, 0.15, zc], [0.38, 0.15, 0.3], 0.05)
    const collar = rbox(p, [0, 2.45, zc], [0.36, 0.1, 0.29], 0.04)
    const cap = rbox(p, [0, 2.92, zc], [0.38, 0.08, 0.3], 0.03)
    const dMain = Math.min(shaft, foot, collar, cap)
    const trim = Math.min(foot, collar, cap)
    const grain = rnd(Math.round(p[0] * 30), Math.round(p[1] * 18), Math.round(p[2] * 30))
    const base = trim <= shaft ? shade(theme.pillar, 1.0) : shade(theme.pillar, 1.25)
    return [dMain, shade(base, (grain > 0.86 ? 0.8 : grain < 0.1 ? 1.1 : 1) * (0.7 + 0.3 * smooth(0, 0.8, p[1])))]
  }
  return sculpt(`env:pillar:${theme.id}`, field, [-0.5, 0, wz - 0.15], [0.5, 3.05, wz + 0.5], HERO_RES)
}

function barrel(): Mesh {
  const wood = [0x6a4628, 0x74502e, 0x603e22, 0x7a5632]
  const field: Field = (p) => {
    const a = Math.atan2(p[2], p[0])
    const stave = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16)
    const t = (p[1] - 0.3) / 0.3
    const bulge = 0.235 + 0.045 * (1 - t * t)
    const groove = Math.cos(a * 16) > 0.82 ? 0.008 : 0
    const hoop = Math.abs(p[1] - 0.1) < 0.03 || Math.abs(p[1] - 0.5) < 0.03
    const r = bulge - groove + (hoop ? 0.012 : 0)
    const d = Math.max(Math.hypot(p[0], p[2]) - r, Math.abs(p[1] - 0.3) - 0.3)
    return [d, hoop ? 0x3c3c40 : wood[stave % 4]]
  }
  return sculpt('env:barrel', field, [-0.35, -0.02, -0.35], [0.35, 0.62, 0.35], 72)
}

function crate(): Mesh {
  const field: Field = (p) => {
    const d = rbox(p, [0, 0.21, 0], [0.25, 0.21, 0.225], 0.03)
    const seam = Math.abs(((p[1] + 0.5) % 0.14) - 0.07) > 0.064
    const rim = Math.abs(p[0]) > 0.22 || Math.abs(p[2]) > 0.195
    return [d, seam ? 0x4a3018 : rim ? 0x6a4828 : 0x8a6038]
  }
  return sculpt('env:crate', field, [-0.3, -0.02, -0.28], [0.3, 0.46, 0.28], 72)
}


// --------------------------------------------------------------------------- clutter and chapel props

const STONE = [0x6a6a62, 0x5a5a54, 0x76746a, 0x4e4e4a]

function rubble(): Mesh {
  const stones: [V3, V3][] = [
    [[0, 0.07, 0], [0.14, 0.07, 0.11]],
    [[-0.17, 0.05, 0.06], [0.1, 0.05, 0.09]],
    [[0.16, 0.05, -0.04], [0.09, 0.05, 0.08]],
    [[0.04, 0.16, -0.02], [0.08, 0.06, 0.07]],
    [[-0.08, 0.04, -0.14], [0.07, 0.04, 0.06]],
    [[0.26, 0.03, 0.1], [0.05, 0.03, 0.04]],
  ]
  const field: Field = (p) => {
    let d = 1
    let c = STONE[0]
    stones.forEach((s, i) => {
      const e = rbox(p, s[0], s[1], 0.035)
      if (e < d) {
        d = e
        c = shade(STONE[i % 4], 0.9 + rnd(Math.round(p[0] * 30), Math.round(p[1] * 30), i) * 0.25)
      }
    })
    return [d, c]
  }
  return sculpt('env:rubble', field, [-0.35, -0.02, -0.28], [0.4, 0.3, 0.28], 72)
}

function bones(): Mesh {
  const BONE = 0xe0d4b4
  const field: Field = (p) => {
    const f1 = capsule(p, [-0.25, 0.03, 0.05], [0.05, 0.03, -0.08], 0.022, 0.022)[0]
    const f2 = capsule(p, [-0.1, 0.03, -0.12], [0.2, 0.03, 0.08], 0.02, 0.02)[0]
    const knobs = Math.min(
      ellipsoid(p, [-0.26, 0.04, 0.06], [0.04, 0.035, 0.035]),
      ellipsoid(p, [0.2, 0.04, 0.09], [0.04, 0.035, 0.035]),
      ellipsoid(p, [0.06, 0.04, -0.09], [0.035, 0.03, 0.03]),
    )
    const skull = ellipsoid(p, [0.12, 0.09, -0.02], [0.09, 0.08, 0.09])
    const jaw = ellipsoid(p, [0.12, 0.04, 0.05], [0.06, 0.03, 0.05])
    const d = Math.min(f1, f2, knobs, skull, jaw)
    const socket = Math.min(ellipsoid(p, [0.085, 0.1, 0.05], [0.025, 0.025, 0.02]), ellipsoid(p, [0.155, 0.1, 0.05], [0.025, 0.025, 0.02]))
    return [d, socket < 0.01 ? 0x1c1612 : shade(BONE, 0.85 + rnd(Math.round(p[0] * 40), Math.round(p[2] * 40), 4) * 0.2)]
  }
  return sculpt('env:bones', field, [-0.35, -0.02, -0.2], [0.35, 0.22, 0.2], 72)
}

/** A board and a shorter one leaning on the wall, nails showing. Tilted 0.2 rad toward +x. */
function planks(): Mesh {
  const c = Math.cos(0.2)
  const sn = Math.sin(0.2)
  const field: Field = (p) => {
    const x = p[0] * c + p[1] * sn
    const y = -p[0] * sn + p[1] * c
    const a = rbox([x, y, p[2]], [0, 0.5, 0], [0.07, 0.5, 0.016], 0.01)
    const b = rbox([x, y, p[2]], [0.16, 0.38, 0.03], [0.065, 0.38, 0.016], 0.01)
    const d = Math.min(a, b)
    const nail = Math.abs(y - 0.7) < 0.012 && Math.abs(x) < 0.01 || Math.abs(y - 0.3) < 0.012 && Math.abs(x - 0.16) < 0.01
    const grain = rnd(Math.round(x * 50), 1, Math.round(y * 12)) > 0.7
    return [d, nail ? 0x9a9488 : grain ? 0x5a3a20 : 0x74502e]
  }
  return sculpt('env:planks', field, [-0.35, -0.02, -0.1], [0.5, 1.15, 0.12], 72)
}

function chain(): Mesh {
  const field: Field = (p) => {
    let d = 1
    for (let i = 0; i < 14; i++) {
      const yi = -i * 0.075
      const [u, v] = i % 2 ? [p[2], p[0]] : [p[0], p[2]]
      const q = Math.hypot(u, (p[1] - yi) / 1.7) - 0.032
      d = Math.min(d, Math.hypot(q, v) - 0.013)
    }
    return [d, rnd(Math.round(p[1] * 30), 1, 9) > 0.8 ? 0x6a4a30 : 0x3a3c42]
  }
  return sculpt('env:chain', field, [-0.06, -1.1, -0.06], [0.06, 0.04, 0.06], 96)
}

function vines(): Mesh {
  const field: Field = (p) => {
    let d = 1
    let c = 0x3a6a3a
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(p[1] * 4 + i * 2) * 0.03
      const x0 = (i - 1) * 0.09
      const len = 1.0 + i * 0.15 - (i === 1 ? 0.3 : 0)
      const e = Math.max(Math.hypot(p[0] - x0 - sway, p[2]) - 0.014, p[1] - 0.02, -len - p[1])
      if (e < d) {
        d = e
        c = 0x2e5a30
      }
      // Leaves along the strand.
      for (let k = 0; k < 6; k++) {
        const ly = -0.12 - k * (len / 6.5)
        const side = (k + i) % 2 ? 1 : -1
        const l = Math.max(ellipsoid(p, [x0 + side * 0.045 + Math.sin(ly * 4 + i * 2) * 0.03, ly, 0.0], [0.05, 0.028, 0.012]), 0)
        if (l < d) {
          d = l
          c = k % 3 === 0 ? 0x6a9a46 : 0x4a7e3c
        }
      }
    }
    return [d, c]
  }
  return sculpt('env:vines', field, [-0.25, -1.4, -0.06], [0.25, 0.04, 0.06], 64)
}

/** A broken pew: seat, backrest with a snapped plank, two end posts, one end sunk. */
function pew(): Mesh {
  const field: Field = (p) => {
    const sink = 0.14 * Math.max(0, (p[0] + 0.2) / 0.85)
    const q: V3 = [p[0], p[1] + sink, p[2]]
    const seat = rbox(q, [0, 0.27, 0], [0.65, 0.035, 0.16], 0.015)
    let back = rbox(q, [0, 0.56, -0.15], [0.65, 0.2, 0.025], 0.015)
    back = Math.max(back, -rbox(q, [0.18, 0.56, -0.15], [0.07, 0.3, 0.1], 0.01))
    const posts = Math.min(rbox(q, [-0.62, 0.3, 0], [0.04, 0.3, 0.17], 0.02), rbox(q, [0.62, 0.3, 0], [0.04, 0.3, 0.17], 0.02))
    const d = Math.min(seat, back, posts)
    const grain = rnd(Math.round(q[0] * 14), Math.round(q[1] * 40), Math.round(q[2] * 14)) > 0.75
    return [d, posts <= Math.min(seat, back) ? 0x50301c : grain ? 0x5a3a22 : 0x74502e]
  }
  return sculpt('env:pew', field, [-0.75, -0.1, -0.25], [0.75, 0.85, 0.25], 72)
}

/** The great bell, cracked and fallen: tilted, half sunk, verdigris on the bronze. */
function greatBell(): Mesh {
  const ca = Math.cos(0.32)
  const sa = Math.sin(0.32)
  const field: Field = (p) => {
    const x = p[0] * ca - p[1] * sa
    const y = p[0] * sa + p[1] * ca
    const q = Math.hypot(x, p[2])
    const r = 0.26 + 0.52 * Math.pow(Math.max(0, 1 - y / 1.25), 2)
    let d = Math.max(q - r, y - 1.25)
    const inner = Math.max(q - (r - 0.07), y - 1.12)
    d = Math.max(d, -inner, -y)
    const crown = Math.hypot(Math.hypot(x, p[2]) - 0.09, y - 1.33) - 0.06
    d = Math.min(d, crown)
    const crack = Math.abs(x - 0.18 - 0.06 * Math.sin(y * 9)) < 0.014 && p[2] > 0 && y < 0.95
    const verd = rnd(Math.round(x * 20), Math.round(y * 14), Math.round(p[2] * 20)) > 0.6 || y > 0.9
    const lip = y < 0.1
    const base = crack ? 0x1c140c : lip ? 0xc8a050 : verd ? 0x5a8a78 : 0xa07a38
    return [d, base]
  }
  return sculpt('env:bell', field, [-0.95, -0.2, -0.95], [0.95, 1.7, 0.95], 56)
}

type Prop = { mesh: () => Mesh; x: number; y?: number; z: number; ry?: number; s?: number }

function props(theme: CorridorTheme): Prop[] {
  const P = L.period
  const wz = L.wallZ
  const out: Prop[] = []
  const hang = (x: number, z: number, s = 1): void => {
    out.push({ mesh: chain, x, y: 2.85, z, s })
  }
  const vine = (x: number, s = 1): void => {
    out.push({ mesh: vines, x, y: 2.95, z: wz + 0.04, s })
  }
  switch (theme.id) {
    case 'cellar':
      out.push({ mesh: rubble, x: 2.5, z: wz + 0.35 }, { mesh: planks, x: 5.3, z: wz + 0.1 }, { mesh: bones, x: 0.9, z: wz + 0.55 })
      hang(1.9, wz + 0.5)
      hang(4.1, wz + 0.4, 0.8)
      vine(3.2)
      break
    case 'hall':
      out.push({ mesh: bones, x: 2.2, z: wz + 0.6, ry: 0.4 }, { mesh: bones, x: 4.0, z: wz + 0.35, ry: -0.7, s: 0.9 }, { mesh: rubble, x: 5.4, z: wz + 0.3 })
      hang(1.0, wz + 0.6)
      hang(3.7, wz + 0.5)
      break
    case 'understreet':
      out.push({ mesh: crate, x: 2.9, z: wz + 0.4 }, { mesh: barrel, x: 3.5, z: wz + 0.35 }, { mesh: rubble, x: 5.2, z: wz + 0.4 }, { mesh: planks, x: 0.6, z: wz + 0.1, s: 0.9 })
      vine(1.0)
      vine(4.2, 0.8)
      break
    case 'gate':
      out.push({ mesh: rubble, x: 2.8, z: wz + 0.45 }, { mesh: rubble, x: 5.6, z: wz + 0.3, ry: 1.2, s: 0.8 })
      hang(1.4, wz + 0.5)
      hang(4.5, wz + 0.5)
      break
    case 'chapel':
    case 'apse':
      for (const bay of [P / 4, P * 0.75]) {
        const first = bay < P / 2
        if (theme.id === 'apse' && !first) out.push({ mesh: greatBell, x: bay, y: -0.1, z: wz + 0.85 })
        else out.push({ mesh: pew, x: bay, z: wz + 0.62 })
      }
      out.push({ mesh: rubble, x: 3.0, z: wz + 0.4 }, { mesh: rubble, x: 0.3, z: wz + 0.5, s: 0.8, ry: 2 })
      vine(1.0)
      vine(3.6, 0.9)
      vine(5.1, 1.1)
      break
  }
  return out
}

/** Meshes for one corridor period, local to the tile. */
export function tileMeshes(theme: CorridorTheme, propsOnly = false): Mesh[] {
  const P = L.period
  const wz = L.wallZ
  const out: Mesh[] = propsOnly ? [] : [floor(theme), wall(theme)]
  for (const px of [0, P / 2]) {
    const m = pillar(theme)
    m.position.x = px
    out.push(m)
  }
  if (theme.id === 'cellar') {
    const bay = P / 2 + P / 4
    const b1 = barrel()
    b1.position.set(bay - 0.45 + 0.25, 0, wz + 0.1 + 0.225)
    const b2 = barrel()
    b2.position.set(bay + 0.25 + 0.25, 0, wz + 0.05 + 0.225)
    const c = crate()
    c.position.set(bay - 0.15 + 0.25, 0.62, wz + 0.05 + 0.225)
    out.push(b1, b2, c)
  }
  for (const pr of props(theme)) {
    const m = pr.mesh()
    m.position.set(pr.x, pr.y ?? 0, pr.z)
    if (pr.ry) m.rotation.y = pr.ry
    if (pr.s) m.scale.setScalar(pr.s)
    out.push(m)
  }
  return out
}

