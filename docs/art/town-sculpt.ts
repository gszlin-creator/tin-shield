// Reference only (not compiled): the mock that produced docs/art/env-street.png, env-dungeon.png and env-gate.png (run from mock/ as town.ts next to goblin-lib.ts, ?view=street|dungeon|gate).
import * as THREE from 'three'
import { toonMaterial } from '../src/render/toon'
import { buildGoblin, pose, IDLE, rbox, hash, type Field, type V3 } from './goblin-lib'

// ---------------------------------------------------------------------------
// Environment language study: George's building refs (Behance warm voxel town, jettied
// leaning houses, arches/alleys, lantern strings, massive distant spire in haze) built with
// the same bevelled-SDF voxel kit as the characters, at building density. Not game code.
// ?view=street|dungeon|gate  &w=1200&h=700  (&res= &fh= &x= override density, frame height, pan)
// ---------------------------------------------------------------------------

const q = new URLSearchParams(location.search)
const view = q.get('view') ?? 'street'
const W = Number(q.get('w') ?? 1200)
const H = Number(q.get('h') ?? 700)
const GLOW = 0x1000000

// --- Voxeliser with a glow channel --------------------------------------------------------
const solidMat = toonMaterial({ vertexColors: true })
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const FACES: [V3, number[][]][] = [
  [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
  [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
  [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
]
function vox(field: Field, min: V3, max: V3, res: number, fade = 0): THREE.Group {
  const s = 1 / res
  const nx = Math.ceil((max[0] - min[0]) * res), ny = Math.ceil((max[1] - min[1]) * res), nz = Math.ceil((max[2] - min[2]) * res)
  const cells = new Map<number, number>()
  const id = (x: number, y: number, z: number): number => (x + 2) + (y + 2) * 2048 + (z + 2) * 4194304
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) {
    const [d, c] = field([min[0] + (x + 0.5) * s, min[1] + (y + 0.5) * s, min[2] + (z + 0.5) * s])
    if (d <= 0) cells.set(id(x, y, z), c)
  }
  const out = { solid: [[], [], []] as number[][], glow: [[], [], []] as number[][] }
  const tmp = new THREE.Color()
  const hazeC = new THREE.Color(0x262a38)
  const order = [0, 1, 2, 0, 2, 3]
  for (const [key, val] of cells) {
    const x = (key % 2048) - 2, y = (Math.floor(key / 2048) % 2048) - 2, z = Math.floor(key / 4194304) - 2
    if (FACES.every(([n]) => cells.has(id(x + n[0], y + n[1], z + n[2])))) continue
    const glow = val >= GLOW
    let filled = 0
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (cells.has(id(x + a, y + b, z + c))) filled++
    const cav = glow ? 1 : THREE.MathUtils.clamp(1.14 - (filled / 27) * 0.42, 0.8, 1.06)
    tmp.setHex(val & 0xffffff).multiplyScalar(cav * (1 + (hash(x, y, z) - 0.5) * 0.05))
    if (fade) tmp.lerp(hazeC, glow ? fade * 0.35 : fade)
    const o = glow ? out.glow : out.solid
    for (const [n, quad] of FACES) {
      if (cells.has(id(x + n[0], y + n[1], z + n[2]))) continue
      for (const i of order) {
        const qv = quad[i]
        o[0].push(min[0] + (x + qv[0]) * s, min[1] + (y + qv[1]) * s, min[2] + (z + qv[2]) * s)
        o[1].push(n[0], n[1], n[2])
        o[2].push(tmp.r, tmp.g, tmp.b)
      }
    }
  }
  const g = new THREE.Group()
  for (const [arr, mat] of [[out.solid, solidMat], [out.glow, glowMat]] as [number[][], THREE.Material][]) {
    if (!arr[0].length) continue
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr[0], 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(arr[1], 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(arr[2], 3))
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = mat === solidMat
    m.receiveShadow = true
    g.add(m)
  }
  return g
}

// --- Palette ------------------------------------------------------------------------------
const P = {
  plaster: [0x6e5038, 0x5e4430, 0x7a5c3e, 0x544236, 0x685440], timber: 0x34241a, timberLo: 0x2a1c14, iron: 0x2c2c30, ironHi: 0x4a4a52,
  stone: 0x7e7a72, stone2: 0x6c6862, mortar: 0x3a3632, clay: [0x6a5442, 0x5c4838, 0x7a6048], slate: [0x5a6270, 0x4e5662],
  glow: 0xffc468 | GLOW, glow2: 0xffa040 | GLOW, frame: 0x4a3020, door: 0x7a4a2a, awning: [0x5a4a3a, 0x72604a], brass: 0xe0b44a,
  shutter: [0x4a3a2c, 0x3e3226, 0x56402e, 0x463a30],
  cob: [0x6a645c, 0x5e5852, 0x746c62, 0x58524c], moss: 0x4a5a32,
}

/** Weathered planks: boards of slightly different browns with dark gaps and the odd nail. */
function plank(x: number, y: number, wall: number, seed: number): number {
  const board = Math.floor(y / 0.11)
  const off = hash(board, seed, 1) * 0.6
  const seg = Math.floor((x + off) / 0.6)
  if (y % 0.11 < 0.016) return 0x1e1610
  const base = P.plaster[(wall + Math.floor(hash(board, seg, seed) * 3)) % P.plaster.length]
  if (((x + off) % 0.6) < 0.02) return P.iron
  return shade(base, 0.88 + hash(board, seg, seed + 7) * 0.24)
}

function shade(hex: number, k: number): number {
  return new THREE.Color(hex).multiplyScalar(k).getHex()
}

// --- Building kit ---------------------------------------------------------------------------
interface HouseOpts { w: number; d: number; floors: number; fh: number; jetty: number; wall: number; roof: number[]; seed: number; slate?: boolean; awning?: boolean; arch?: boolean }

/** A jettied townhouse, front face toward +z, footprint x 0..w, back at z = -d, with a front gable roof. */
function house(o: HouseOpts): Field {
  const top = o.floors * o.fh
  const rh = o.w * 0.75
  // Rickety: every house leans and bows a little, each floor sits slightly off the one below, and the roof ridge sags.
  const lean = (hash(o.seed, 1, 2) > 0.5 ? 1 : -1) * (0.06 + hash(o.seed, 7, 2) * 0.06)
  const bow = 0.08 + hash(o.seed, 3, 4) * 0.08
  return (p0) => {
    const y0 = p0[1]
    const fl0 = Math.min(o.floors - 1, Math.max(0, Math.floor(y0 / o.fh)))
    const shift = fl0 ? (hash(fl0, o.seed, 5) - 0.5) * 0.24 : 0
    const sag = y0 > top ? 0.24 * Math.sin(Math.PI * THREE.MathUtils.clamp((p0[2] + o.d) / (o.d + o.floors * o.jetty), 0, 1)) : 0
    const p: V3 = [p0[0] - lean * y0 * y0 * 0.35 - Math.sin(y0 * 1.1 + o.seed) * bow - shift, y0 + sag, p0[2] - Math.max(0, y0 - 1) * 0.05 * ((o.seed % 3) - 1)]
    const [x, y, z] = p
    const fl = Math.min(o.floors - 1, Math.max(0, Math.floor(y / o.fh)))
    const zf = fl * o.jetty
    const fy = y - fl * o.fh
    let d = 1
    let c = plank(x, y, o.wall, o.seed)
    if (y < top) {
      d = rbox(p, [o.w / 2, fl * o.fh + o.fh / 2, (zf - o.d) / 2], [o.w / 2 + (fl ? 0.04 : 0), o.fh / 2, (zf + o.d) / 2], 0.02)
      const front = z > zf - 0.12
      if (fl === 0) {
        // Stone ground floor: coursed blocks with dark mortar.
        const row = Math.floor(y / 0.17)
        const col = Math.floor((x + (row % 2) * 0.17) / 0.34)
        const mort = (y % 0.17) < 0.022 || ((x + (row % 2) * 0.17) % 0.34) < 0.022
        c = mort ? P.mortar : hash(row, col, o.seed) > 0.5 ? P.stone : P.stone2
        if (hash(row, col, o.seed + 3) > 0.92 && y < 0.5) c = P.moss
        // Door: arched recess with planks and a brass handle.
        const cx = o.w * (o.arch ? 0.5 : 0.35)
        const dw = o.arch ? 0.55 : 0.36
        const inDoor = Math.abs(x - cx) < dw && (y < 1.05 || Math.hypot(x - cx, y - 1.05) < dw)
        if (inDoor && front) {
          if (z > zf - 0.1) return [1, 0]
          c = o.arch ? P.glow2 : (Math.floor((x - cx) * 18) % 2 ? P.door : 0x6a3e22)
          if (!o.arch && Math.hypot(x - cx - dw * 0.6, y - 0.55) < 0.035) c = P.brass
        }
        // A shop window beside the door.
        const wx = o.w * 0.75
        if (!o.arch && Math.abs(x - wx) < 0.36 && y > 0.45 && y < 1.05 && front) {
          if (z > zf - 0.06) return [1, 0]
          c = (Math.abs(x - wx) < 0.02 || Math.abs(y - 0.75) < 0.02) ? P.frame : P.glow
        }
      } else {
        // Timber frame on plaster: sill beam, posts, braces; beams stand proud of the plaster.
        const post = (x % 0.7) < 0.07 || x > o.w - 0.07
        const beam = fy < 0.09 || fy > o.fh - 0.05
        const bay = Math.floor(x / 0.7)
        const u = (x % 0.7) / 0.7
        const brace = (bay + fl) % 3 === 0 && Math.abs(u - fy / o.fh) < 0.09
        const wood = post || beam || brace
        if (wood) c = beam ? P.timberLo : P.timber
        else if (front && z > zf - 0.03 && z < zf) return [1, 0] // plaster sits back so wood reads in relief
        // Windows: two per floor, recessed, glowing, mullion cross, sill.
        for (const wx of [o.w * 0.28, o.w * 0.72]) {
          if (Math.abs(x - wx) < 0.2 && fy > 0.35 && fy < 0.95 && front) {
            if (z > zf - 0.08) return [1, 0]
            c = (Math.abs(x - wx) < 0.018 || Math.abs(fy - 0.66) < 0.018) ? P.frame : (hash(fl, Math.round(wx * 10), o.seed) > 0.3 ? P.glow : 0x3a2a22)
          }
          if (Math.abs(x - wx) < 0.25 && fy > 0.3 && fy < 0.35 && z < zf + 0.06) { d = Math.min(d, -0.01); c = P.timber }
          if (Math.abs(Math.abs(x - wx) - 0.27) < 0.065 && fy > 0.33 && fy < 0.97 && z < zf + 0.04) { d = Math.min(d, -0.01); c = Math.floor(fy * 30) % 3 ? P.shutter[o.seed % 4] : shade(P.shutter[o.seed % 4], 0.75) }
          // Flower box under some windows.
          if (hash(fl, Math.round(wx * 10), o.seed + 9) > 0.6 && Math.abs(x - wx) < 0.22 && fy > 0.2 && fy < 0.3 && z < zf + 0.12 && z > zf) {
            d = -0.01
            c = fy > 0.27 ? (hash(Math.round(x * 40), 1, o.seed) > 0.5 ? 0x5a6a3a : 0x6a5a3a) : P.iron
          }
        }
      }
      // Awning over the ground floor.
      if (o.awning && fl === 0 && y > 1.25 && y < 1.4 && z > zf && z < zf + 0.55 && x > 0.1 && x < o.w - 0.1) {
        const slope = 1.4 - (z - zf) * 0.28
        if (Math.abs(y - slope) < 0.03) return [-1, Math.floor(x * 5) % 2 ? P.awning[0] : P.awning[1]]
      }
      return [d, c]
    }
    // Front-gable roof: tiles in raised rows, overhanging eaves, plastered gable with a round window.
    const zt = (o.floors - 1) * o.jetty
    const ry = y - top
    if (ry > rh + 0.05) return [1, 0]
    const half = (o.w / 2 + 0.18) * (1 - ry / rh)
    const ax = Math.abs(x - o.w / 2)
    if (ax > half || z < -o.d - 0.15 || z > zt + 0.2) {
      // Chimney.
      if (Math.abs(x - o.w * 0.25) < 0.1 && Math.abs(z + o.d * 0.6) < 0.1 && ry < rh * 0.9) return [-1, (Math.floor(ry / 0.08) % 2) ? P.stone2 : P.mortar]
      return [1, 0]
    }
    const skin = half - ax < 0.12
    if (skin) {
      const s = ry * 1.3 + ax * 0.6
      const row = Math.floor(s / 0.09)
      if (s % 0.09 < 0.014 && half - ax < 0.04) return [1, 0]
      const tile = Math.floor((z + (row % 2) * 0.06) / 0.12)
      const pal = o.slate ? P.slate : P.clay
      return [-1, pal[Math.floor(hash(row, tile, o.seed) * pal.length)]]
    }
    if (z > zt + 0.05) return [1, 0]
    if (z > zt - 0.06 && Math.hypot(x - o.w / 2, ry - rh * 0.4) < 0.16) return [z > zt - 0.04 ? 1 : -1, Math.hypot(x - o.w / 2, ry - rh * 0.4) < 0.12 ? P.glow : P.frame]
    const wood = Math.abs(x - o.w / 2) < 0.04 || ry < 0.06
    return [-1, wood ? P.timber : plank(z * 0.6 + x, y, o.wall, o.seed + 1)]
  }
}

function tower(r: number, h: number, seed: number): Field {
  return (p) => {
    const [x, y, z] = p
    const rr = Math.hypot(x, z)
    if (y < h) {
      const d = rr - r
      const ang = Math.atan2(z, x)
      const row = Math.floor(y / 0.17)
      const mort = y % 0.17 < 0.022 || ((ang * r + (row % 2) * 0.17 + 10) % 0.34) < 0.022
      let c = mort ? P.mortar : hash(row, Math.floor((ang * r + 10) / 0.34), seed) > 0.5 ? P.stone : P.stone2
      // Arrow slits and a lit window.
      if (z > 0 && Math.abs(x) < 0.05 && ((y > 2.0 && y < 2.5) || (y > 3.6 && y < 4.1))) {
        if (rr > r - 0.08) return [1, 0]
        c = P.glow
      }
      // Corbelled ring under the roof.
      if (y > h - 0.25) return [rr - r - 0.12, P.stone2]
      return [d, c]
    }
    const ry = y - h
    const cr = (r + 0.25) * (1 - ry / (r * 2.6))
    if (cr <= 0) return [1, 0]
    const row = Math.floor(ry / 0.1)
    return [rr - cr, P.slate[Math.floor(hash(row, Math.floor(Math.atan2(z, x) * 6), seed) * 2)]]
  }
}

function gatehouse(): Field {
  return (p) => {
    const [x, y, z] = p
    // Two square towers either side of an arched gate, a wall walk with crenellations over it.
    let d = Math.min(rbox(p, [-1.1, 2.0, -0.6], [0.6, 2.0, 0.8], 0.04), rbox(p, [1.1, 2.0, -0.6], [0.6, 2.0, 0.8], 0.04))
    d = Math.min(d, rbox(p, [0, 1.7, -0.6], [0.8, 1.7, 0.6], 0.03))
    // Crenellations.
    if (y > 3.4 && Math.abs(x) < 0.8 && Math.floor((x + 1) / 0.25) % 2 === 0) d = Math.min(d, rbox(p, [0, 3.55, -0.6], [0.8, 0.15, 0.6], 0.02))
    if (y > 4.0 && Math.abs(Math.abs(x) - 1.1) < 0.6 && Math.floor((x + 2) / 0.25) % 2 === 0) d = Math.min(d, rbox(p, [Math.sign(x) * 1.1, 4.15, -0.6], [0.6, 0.15, 0.8], 0.02))
    // The arch passage.
    const archY = 1.4
    if (Math.abs(x) < 0.6 && (y < archY || Math.hypot(x, y - archY) < 0.6) && z > -1.6) {
      if (Math.abs(x) < 0.55 && (y < archY || Math.hypot(x, y - archY) < 0.55)) {
        // Portcullis half raised: bars in the upper arch.
        if (y > 1.25 && z > -0.1 && z < -0.02 && ((x + 1) % 0.14 < 0.03 || y % 0.14 < 0.03)) return [-1, 0x2a2420]
        return [1, 0]
      }
    }
    if (d > 0) return [d, 0]
    const row = Math.floor(y / 0.17)
    const mort = y % 0.17 < 0.022 || ((x + (row % 2) * 0.17 + 5) % 0.34) < 0.022
    let c = mort ? P.mortar : hash(row, Math.floor((x + 5) / 0.34), 7) > 0.5 ? P.stone : P.stone2
    if (Math.hypot(x, y - 1.4) < 0.72 && Math.hypot(x, y - 1.4) > 0.6 && z > -0.1) c = (Math.floor(Math.atan2(y - 1.4, x) * 5) % 2) ? 0xc8bca6 : P.stone2 // voussoirs
    if (hash(row, Math.floor(x / 0.34), 11) > 0.9 && y < 1.2) c = P.moss
    return [-1, c]
  }
}

function cobbles(x0: number, x1: number, z0: number, z1: number): Field {
  return (p) => {
    const [x, y, z] = p
    if (x < x0 || x > x1 || z < z0 || z > z1) return [1, 0]
    const row = Math.floor(z / 0.16)
    const ox = (row % 2) * 0.11
    const col = Math.floor((x + ox + 50) / 0.22)
    const cx = (col + 0.5) * 0.22 - ox - 50, cz = (row + 0.5) * 0.16
    const lift = hash(row, col, 3) * 0.025
    const stone = rbox(p, [cx, -0.04 + lift, cz], [0.095, 0.04, 0.065], 0.03)
    if (stone < 0) return [stone, P.cob[Math.floor(hash(row, col, 5) * 4)]]
    if (y < -0.035) return [-1, 0x4a3e34]
    return [1, 0]
  }
}

// --- Scene ----------------------------------------------------------------------------------
const canvas = document.getElementById('c') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
const add = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0): THREE.Object3D => {
  o.position.set(x, y, z)
  o.rotation.y = ry
  scene.add(o)
  return o
}
function lamp(x: number, y: number, z: number, power = 5): void {
  add(vox((p) => {
    const d = rbox(p, [0, 0, 0], [0.07, 0.1, 0.07], 0.02)
    const frame = Math.abs(p[0]) > 0.05 || Math.abs(p[2]) > 0.05 ? Math.abs(p[1]) > 0.07 || (Math.abs(p[0]) > 0.055 && Math.abs(p[2]) > 0.055) : true
    return [d, frame ? 0x2a2018 : P.glow]
  }, [-0.1, -0.12, -0.1], [0.1, 0.12, 0.1], 40), x, y, z)
  const l = new THREE.PointLight(0xffa04a, power, 4.5, 1.7)
  l.position.set(x, y, z + 0.15)
  scene.add(l)
}

const pitch = (24 * Math.PI) / 180
let camera: THREE.OrthographicCamera

// --- Shared kit for the close-up views (dungeon, gate) ---------------------------------------
type Hit = [number, number]
const MISS: Hit = [1, 0]
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
const WOOD = [0x3a2e24, 0x30261e, 0x463828, 0x2a2018, 0x4e3e2e]
const STONE_D = [0x66625c, 0x5a5652, 0x6e6a62, 0x605a54, 0x767068, 0x56544e]
const RUST = 0x5a3a28

/** Rounded box from per-axis excess (|p - c| - half). */
function boxD(ax: number, ay: number, az: number, r: number): number {
  const qx = ax + r, qy = ay + r, qz = az + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
}

/**
 * A square-section timber from a to b (half-thickness h). It bows by `bow` mid-span: a positive bow sags a
 * horizontal beam and pushes a post toward +x. Grain runs along the length, ends are lighter, and iron straps
 * with nail heads sit near each end.
 */
function timber(p: V3, a: V3, b: V3, h: number, bow: number, seed: number, straps = true): Hit {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const L = Math.hypot(dx, dy, dz)
  const d: V3 = [dx / L, dy / L, dz / L]
  const nl = Math.hypot(d[1], d[0])
  const n: V3 = nl < 0.1 ? [0, -1, 0] : [d[1] / nl, -d[0] / nl, 0]
  const m: V3 = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]
  const ax = p[0] - a[0], ay = p[1] - a[1], az = p[2] - a[2]
  const s = ax * d[0] + ay * d[1] + az * d[2]
  if (s < -0.05 || s > L + 0.05) return MISS
  const t = clamp01(s / L)
  const u = ax * n[0] + ay * n[1] + az * n[2] - bow * Math.sin(Math.PI * t)
  const v = ax * m[0] + ay * m[1] + az * m[2]
  const edge = Math.min(s, L - s)
  const band = straps && ((edge > 0.1 && edge < 0.17) || (L > 2.2 && Math.abs(s - L / 2) < 0.035))
  const hh = h + (band ? 0.012 : 0) - (edge < 0.03 ? 0.008 : 0)
  const dist = boxD(Math.abs(s - L / 2) - L / 2, Math.abs(u) - hh, Math.abs(v) - hh, Math.min(0.02, h * 0.35))
  if (dist > 0) return [dist, 0]
  if (band) {
    const nail = Math.abs(edge - 0.135) < 0.012 && Math.abs(((u + v) * 9 + 50) % 1 - 0.5) < 0.12
    return [dist, nail ? P.ironHi : hash(Math.round(s * 30), seed, 3) > 0.85 ? RUST : P.iron]
  }
  const base = WOOD[Math.floor(hash(seed, 1, 7) * WOOD.length)]
  if (edge < 0.025) return [dist, shade(base, 1.35)]
  const grain = hash(Math.floor((u + v * 0.5) * 70 + s * 0.6), seed, 2)
  const knot = Math.hypot(s - L * hash(seed, 2, 2), u) < 0.025
  return [dist, knot ? shade(base, 0.6) : shade(base, 0.86 + grain * 0.24)]
}

/** A flame standing at the origin: white-gold core, orange flanks, red licks at the tip. */
function flame(p: V3, h: number, r: number, seed: number): Hit {
  const [x, y, z] = p
  if (y < 0 || y > h) return MISS
  const t = y / h
  const wob = Math.sin(t * 6 + seed) * r * 0.5 * t
  const rr = r * (t < 0.3 ? 0.55 + (t / 0.3) * 0.45 : 1 - (t - 0.3) / 0.7) * (0.9 + hash(Math.round(y * 60), seed, 1) * 0.2)
  const k = Math.hypot(x - wob, z) / Math.max(rr, 1e-3)
  if (k > 1) return MISS
  const c = t > 0.72 ? 0xe8602a : k < 0.5 && t < 0.62 ? 0xfff0c0 : k < 0.8 ? 0xffb850 : 0xff8030
  return [-1, c | GLOW]
}

/** Iron wall sconce: an arm out of the wall, a cage cup, a wrapped torch head and its flame. */
function sconce(): Field {
  return (p) => {
    const [x, y, z] = p
    if (y > 0.2) return flame([x, y - 0.2, z], 0.3, 0.075, 3)
    if (Math.abs(x) < 0.025 && Math.abs(y + 0.08) < 0.025 && z < 0 && z > -0.3) return [-1, P.iron]
    if (Math.abs(x) < 0.02 && z < -0.24 && z > -0.3 && y > -0.22 && y < 0.06) return [-1, P.iron]
    const rr = Math.hypot(x, z)
    if (y > 0.02 && y < 0.2 && rr < 0.065) return [-1, Math.floor(y * 40) % 2 ? 0x5a3a22 : 0x3a2618]
    if (y > -0.12 && y < 0.04 && rr < 0.03) return [-1, WOOD[0]]
    if (y > 0.02 && y < 0.12 && Math.abs(rr - 0.085) < 0.014 && (Math.floor(Math.atan2(z, x) * 2.5 + 10) % 2 === 0 || y > 0.1)) return [-1, P.iron]
    return MISS
  }
}

function pointLight(color: number, power: number, dist: number, x: number, y: number, z: number, shadow = false): void {
  const l = new THREE.PointLight(color, power, dist, 1.6)
  l.position.set(x, y, z)
  if (shadow) {
    l.castShadow = true
    l.shadow.mapSize.set(1024, 1024)
    l.shadow.bias = -0.004
    l.shadow.camera.near = 0.05
  }
  scene.add(l)
}

/** Staved barrel with bulging belly and iron hoops; it leans a touch. */
function barrel(R: number, H: number, seed: number): Field {
  return (p) => {
    const lean = (hash(seed, 4, 4) - 0.5) * 0.12
    const x = p[0] - lean * p[1], y = p[1], z = p[2]
    if (y < 0 || y > H) return MISS
    const t = y / H
    const r = R * (0.86 + 0.14 * Math.sin(Math.PI * t))
    const rr = Math.hypot(x, z)
    const hoop = Math.abs(t - 0.14) < 0.035 || Math.abs(t - 0.86) < 0.035 || Math.abs(t - 0.4) < 0.02
    if (rr > r + (hoop ? 0.012 : 0)) return [rr - r, 0]
    if (hoop) return [-1, hash(Math.round(Math.atan2(z, x) * 8), seed, 1) > 0.7 ? RUST : P.iron]
    if (y > H - 0.02 && rr < r - 0.03) return [-1, shade(WOOD[2], 0.75)]
    const stave = Math.floor((Math.atan2(z, x) + 4) * 7)
    const gap = ((Math.atan2(z, x) + 4) * 7) % 1 < 0.1
    return [-1, gap ? 0x24180f : shade(WOOD[(stave + seed) % WOOD.length], 0.95 + hash(stave, seed, 2) * 0.3)]
  }
}

/** Hanging chain of alternating links, from (0,0,0) down `len`, swaying out to `sway` at the bottom. */
function chain(len: number, sway: number): Field {
  return (p) => {
    const y = -p[1]
    if (y < -0.04 || y > len + 0.04) return MISS
    const ox = sway * (y / len) * (y / len)
    const i = Math.round(y / 0.07)
    const cy = i * 0.07
    const lx = p[0] - ox, ly = y - cy, lz = p[2]
    const [a, b] = i % 2 ? [lx, lz] : [lz, lx]
    const ring = Math.hypot(Math.hypot(a * 1.5, ly) - 0.032, b) - 0.011
    return ring < 0 ? [ring, hash(i, 2, 3) > 0.8 ? RUST : P.ironHi] : MISS
  }
}

// --- The Drowned Cellars: a vaulted hall under the street -----------------------------------
function buildDungeon(): THREE.OrthographicCamera {
  const RES = Number(q.get('res') ?? 38)
  renderer.toneMappingExposure = 1.15
  scene.background = new THREE.Color(0x0c0a0e)
  scene.fog = new THREE.Fog(0x0c0a0e, 14.4, 20)
  scene.add(new THREE.HemisphereLight(0x5a70a8, 0x2a1e1a, 0.95))
  const moon = new THREE.DirectionalLight(0x6a7aa8, 0.22)
  moon.position.set(-3, 6, 5)
  scene.add(moon)

  const ALC = [-3, 0, 3]
  const PIERS = [-4.5, -1.5, 1.5, 4.5]
  const FACE = -0.3, BACK = -1.9
  // Each alcove's arch is a little off: spring heights differ left and right, the crown droops.
  const arch = (i: number): { cx: number; sl: number; sr: number; r: number; droop: number } =>
    ({ cx: ALC[i] + (hash(i, 1, 9) - 0.5) * 0.08, sl: 1.5 + hash(i, 2, 9) * 0.14, sr: 1.5 + hash(i, 3, 9) * 0.14, r: 0.64, droop: 0.05 + hash(i, 4, 9) * 0.05 })
  const ARCH = ALC.map((_, i) => arch(i))
  /** Inside the arch opening (x, y)? margin grows the shape (for voussoirs). */
  const inArch = (x: number, y: number, m = 0): number => {
    for (let i = 0; i < ARCH.length; i++) {
      const a = ARCH[i]
      const u = (x - a.cx) / (a.r + m)
      if (Math.abs(u) > 1) continue
      const spring = a.sl + (a.sr - a.sl) * (u * 0.5 + 0.5)
      const crown = spring + Math.sqrt(1 - u * u) * (a.r + m) * 0.96 - a.droop * (1 - Math.abs(u))
      if (y < crown) return i
    }
    return -1
  }
  // Low-frequency bulge of the wall face: courses push out mid-height between the piers.
  const bulge = (x: number, y: number): number => 0.07 * Math.exp(-((y - 2.5) ** 2) / 0.9) * (0.6 + 0.4 * Math.sin(x * 1.7 + 1)) + 0.03 * Math.sin(x * 0.9 + y * 1.3)
  // Courses sag mid-span; higher courses sag more.
  const sagY = (x: number, y: number): number => {
    const u = ((x + 1.5 + 30) % 3) / 3
    return y + 0.26 * Math.sin(Math.PI * u) * clamp01(y / 3.0) ** 1.5
  }

  // Floor: irregular flagstones, each tilted and sunk differently, cracked, moss in the joints, a puddle.
  add(vox((p) => {
    const [x, y, z] = p
    const rd = 0.3 + 0.0 * x
    const row = Math.floor((z + 4) / rd)
    const w = 0.3 + hash(row, 0, 1) * 0.22
    const off = hash(row, 1, 1) * w
    const col = Math.floor((x + off + 20) / w)
    // Stones vary in width inside a row: every other one is stretched into its neighbour.
    const cx = (col + 0.5) * w - off - 20, cz = (row + 0.5) * rd - 4
    const sx = (hash(row, col, 2) - 0.5) * 0.12, sz = (hash(row, col, 3) - 0.5) * 0.12
    const sink = hash(row, col, 4) * 0.04
    const py = y - sx * (x - cx) - sz * (z - cz) + sink
    const d = rbox([x, py, z], [cx, -0.05, cz], [w / 2 - 0.022 - hash(row, col, 9) * 0.02, 0.05, rd / 2 - 0.022 - hash(row, col, 10) * 0.02], 0.035)
    const puddle = Math.hypot((x - 0.95) * 0.8, (z - 1.75) * 1.7) < 0.5 + Math.sin(x * 9) * 0.04
    if (puddle && y > -0.03) return MISS
    if (puddle) return [-1, Math.hypot((x - 0.62) * 3.2, z - 1.7) < 0.32 ? 0x8a6038 : 0x22303e]
    if (d < 0) {
      const crack = hash(row, col, 6) > 0.7 && Math.abs((x - cx) * 0.8 + (z - cz) * 1.3 + Math.sin(x * 25) * 0.015) < 0.009
      if (crack) return MISS
      const tone = STONE_D[Math.floor(hash(row, col, 5) * STONE_D.length)]
      const damp = z < 0.1 ? 0.8 : 1
      return [d, shade(hash(row, col, 7) > 0.9 ? P.moss : tone, damp * (0.92 + hash(Math.round(x * 30), Math.round(z * 30), 1) * 0.1))]
    }
    if (y < -0.06) return [-1, hash(Math.round(x * 20), Math.round(z * 20), 3) > 0.55 ? 0x3a4426 : 0x1c1816]
    return MISS
  }, [-4.4, -0.14, -2.0], [4.4, 0.04, 3.7], RES), 0, 0, 0)

  // Back wall, piers and three deep alcoves.
  add(vox((p) => {
    const [x, y, z] = p
    const ai = inArch(x, y)
    const zf = FACE + bulge(x, y)
    // Piers: lean and bulge, big two-per-course blocks.
    for (const px of PIERS) {
      const lean = (hash(px, 1, 3) > 0.5 ? 1 : -1) * (0.03 + hash(px, 2, 3) * 0.04)
      const lx = x - px - lean * y - Math.sin(y * 1.2 + px) * 0.03
      const half = 0.3 + 0.06 * Math.sin(Math.PI * y / 3.6)
      if (Math.abs(lx) < half && z < zf + 0.5 && y < 3.6) {
        const row = Math.floor(y / 0.34)
        const blk = Math.floor((lx + 0.6 + (row % 2) * 0.15) / 0.3)
        const fy = y % 0.34, fx = (lx + 0.6 + (row % 2) * 0.15) % 0.3
        const mort = fy < 0.03 || fx < 0.03
        const rel = mort ? -0.03 : hash(row, blk, px) * 0.03
        if (z > zf + 0.47 + rel) continue
        const c = mort ? P.mortar : STONE_D[Math.floor(hash(row, blk + 7, px) * STONE_D.length)]
        const moss = y < 0.25 + hash(Math.round(lx * 9), px, 2) * 0.5 && hash(Math.round(lx * 14), Math.round(y * 14), px) > 0.5
        return [-1, moss ? P.moss : shade(c, 0.9 + hash(row, blk, 5) * 0.15)]
      }
    }
    if (z < BACK - 0.12) return MISS
    if (ai >= 0) {
      if (z > BACK) return MISS
    } else if (z > zf + 0.08) {
      return MISS
    }
    // Coursed blocks of uneven width, sagging courses, mortar recessed so every block reads.
    const ys = sagY(x, y)
    const row = Math.floor(ys / 0.29)
    const w = 0.42 + hash(row, 3, 3) * 0.36
    const off = hash(row, 4, 3) * w
    const col = Math.floor((x + off + 20) / w)
    const fx = (x + off + 20) % w, fy = ys % 0.29
    const mort = fy < 0.028 || fx < 0.028
    const inside = z < FACE - 0.08
    let c = mort ? P.mortar : STONE_D[Math.floor(hash(row, col, 2) * STONE_D.length)]
    if (ai < 0) {
      let rel = mort ? -0.035 : hash(row, col, 8) * 0.035
      // Voussoirs round each arch, the keystone sitting proud and a little low.
      const vi = inArch(x, y, 0.24)
      if (vi >= 0 && y > Math.min(ARCH[vi].sl, ARCH[vi].sr) - 0.05) {
        const a = ARCH[vi]
        const ang = Math.atan2(y - (a.sl + a.sr) / 2 + 0.06, x - a.cx)
        const seg = Math.floor(ang / (Math.PI / 9))
        const key = Math.abs(ang - Math.PI / 2) < 0.15
        const joint = ((ang / (Math.PI / 9)) % 1) < 0.12 || Math.abs(Math.hypot(x - a.cx, y - (a.sl + a.sr) / 2) - a.r - 0.24) < 0.025
        rel = joint ? -0.04 : key ? 0.08 : 0.04
        c = joint ? P.mortar : key ? 0x9a9082 : hash(seg, vi, 3) > 0.5 ? 0x8a8276 : 0x7c746a
      }
      if (z > zf + rel) return MISS
    }
    // Damp streaks run down from the crowns; moss creeps up from the floor.
    if (hash(Math.floor(x * 11), 3, 3) > 0.82 && y < 3.4 - hash(Math.floor(x * 11), 4, 4) * 1.8 && y > 0.2) c = shade(c, 0.72)
    if (y < 0.2 + hash(Math.round(x * 6), 0, 1) * 0.45 && hash(Math.round(x * 13), Math.round(y * 13), 2) > 0.45) c = P.moss
    if (inside) {
      // Depth: the alcove darkens and cools toward the back.
      const k = clamp01((FACE - z) / 1.6)
      c = new THREE.Color(c).lerp(new THREE.Color(0x14121a), k * 0.62).getHex()
    }
    return [-1, shade(c, 0.9 + hash(row, col, 6) * 0.16)]
  }, [-4.4, 0, BACK - 0.12], [4.4, 3.7, 0.5], RES), 0, 0, 0)

  // Rickety timber shoring: leaning, bowing posts, a lintel that sags between them, knee braces and shims.
  const posts = PIERS.map((px, i) => ({ x: px + 0.5 + (hash(i, 1, 1) - 0.5) * 0.08, lean: (hash(i, 2, 1) > 0.5 ? 1 : -1) * (0.12 + hash(i, 2, 1) * 0.12), top: 3.0 - hash(i, 3, 1) * 0.12 }))
  add(vox((p) => {
    let best: Hit = MISS
    const take = (h: Hit): void => { if (h[0] < best[0]) best = h }
    posts.forEach((s, i) => {
      if (Math.abs(p[0] - s.x) > 1.6) return
      take(timber(p, [s.x, 0, 0.55], [s.x + s.lean, s.top, 0.55], 0.085, 0.09 * (i % 2 ? 1 : -1), 10 + i))
      // Knee braces from the post up to the lintel.
      for (const sgn of [-1, 1]) take(timber(p, [s.x + s.lean * 0.75, s.top - 0.65, 0.55], [s.x + s.lean + sgn * 0.6, s.top - 0.08, 0.55], 0.05, 0.02, 20 + i * 2 + sgn, false))
      // A wedge shim under the post foot.
      if (Math.abs(p[0] - s.x - 0.1) < 0.09 && p[1] < 0.06 - (p[0] - s.x) * 0.2 && Math.abs(p[2] - 0.55) < 0.07) take([-1, WOOD[4]])
      if (i < posts.length - 1) {
        const n = posts[i + 1]
        take(timber(p, [s.x + s.lean - 0.15, s.top + 0.05, 0.55], [n.x + n.lean + 0.15, n.top + 0.05, 0.55], 0.1, 0.16 + hash(i, 5, 5) * 0.1, 30 + i))
      }
    })
    return best
  }, [-4.4, 0, 0.35], [4.4, 3.4, 0.75], RES), 0, 0, 0)

  // Left alcove: a cell behind a bent iron grate, shackles on the back wall, straw.
  {
    const a = ARCH[0]
    add(vox((p) => {
      const [x, y, z] = p
      const lx = x - a.cx
      if (inArch(x + 0, y, 0.02) !== 0) return MISS
      const bar = Math.round(lx / 0.15)
      const bend = bar === 1 ? 0.2 * Math.sin(Math.PI * clamp01((y - 0.4) / 1.0)) : 0
      const bx = lx - bar * 0.15 - (bar === 1 ? 0.05 * Math.sin(Math.PI * clamp01((y - 0.4) / 1.0)) : 0)
      if (Math.hypot(bx, z - bend) < 0.022) return [-1, hash(bar, Math.round(y * 12), 1) > 0.95 ? RUST : P.iron]
      for (const cyy of [0.35, 1.25, 2.0]) if (Math.abs(y - cyy) < 0.03 && Math.abs(z) < 0.03) return [-1, Math.abs(lx % 0.15) < 0.03 ? P.ironHi : P.iron]
      return MISS
    }, [a.cx - 0.7, 0, -0.1], [a.cx + 0.7, 2.4, 0.2], 48), 0, 0, FACE - 0.18)
    for (const [cx, len, sway] of [[-0.25, 0.9, 0.04], [0.22, 0.75, -0.05]] as [number, number, number][]) {
      add(vox(chain(len, sway), [-0.2, -len - 0.1, -0.06], [0.2, 0.06, 0.06], 64), a.cx + cx, 1.75, BACK + 0.08)
      add(vox((p) => [Math.hypot(Math.hypot(p[0], p[1]) - 0.05, p[2]) - 0.016, P.iron], [-0.08, -0.08, -0.03], [0.08, 0.08, 0.03], 64), a.cx + cx + sway, 1.75 - len - 0.05, BACK + 0.1)
    }
    add(vox((p) => {
      const [x, y, z] = p
      const h = 0.1 * Math.exp(-(x * x) / 0.25 - ((z + 0.3) ** 2) / 0.2) + hash(Math.round(x * 50), Math.round(z * 50), 1) * 0.04
      if (y > h) return MISS
      return [-1, [0x8a7444, 0x6e5a34, 0x9a8250][Math.floor(hash(Math.round(x * 50), Math.round(z * 40), 2) * 3)]]
    }, [-0.6, 0, -1.4], [0.6, 0.2, 0.1], 48), a.cx, 0, FACE - 0.1)
    add(vox((p) => [Math.min(rbox(p, [0, 0.06, 0], [0.065, 0.06, 0.07], 0.04), rbox(p, [0.25, 0.02, 0.1], [0.14, 0.02, 0.022], 0.02)), Math.abs(p[0] + 0.03) < 0.015 && Math.abs(p[1] - 0.07) < 0.015 && p[2] > 0.05 ? 0x2a2018 : 0xd8ccb0], [-0.1, 0, -0.1], [0.42, 0.14, 0.15], 60), a.cx - 0.2, 0, -1.2, 0.5)
  }

  // Middle alcove: a warped, iron-banded door left ajar at the back, light spilling through the gap,
  // and a lantern hung on a chain from the crown.
  {
    const a = ARCH[1]
    add(vox((p) => {
      const [x, y, z] = p
      const lx = x - a.cx
      if (inArch(x, y, -0.04) !== 1) return MISS
      if (lx > 0.42) return [-1, (lx > 0.47 && lx < 0.56 ? 0xffd890 : lx > 0.44 ? 0xffb050 : 0xe07a30) | GLOW] // the gap: lit room beyond
      const plank = Math.floor((lx + 1) / 0.16)
      const warp = Math.sin(Math.PI * clamp01(y / 2.2)) * (hash(plank, 1, 2) - 0.3) * 0.06
      if (Math.abs(z - warp - (lx + 0.6) * 0.12) > 0.04) return MISS
      if (((lx + 1) % 0.16) < 0.015) return [-1, 0x1a120c]
      const band = Math.abs(y - 0.45) < 0.05 || Math.abs(y - 1.55) < 0.05
      if (band) return [-1, Math.abs(((lx + 1) % 0.16) - 0.08) < 0.02 ? P.ironHi : P.iron]
      if (Math.hypot(lx - 0.28, y - 1.0) < 0.07 && Math.hypot(lx - 0.28, y - 1.0) > 0.045) return [-1, P.iron]
      return [-1, shade(WOOD[(plank + 2) % WOOD.length], 0.9 + hash(plank, Math.floor(y * 9), 3) * 0.25)]
    }, [a.cx - 0.7, 0, -0.12], [a.cx + 0.7, 2.4, 0.18], RES), 0, 0, BACK + 0.08)
    pointLight(0xff9a40, 3.0, 3.2, a.cx + 0.45, 0.9, BACK + 0.3)
    const crown = (a.sl + a.sr) / 2 + a.r * 0.96 - a.droop
    add(vox(chain(0.55, 0.02), [-0.1, -0.65, -0.06], [0.1, 0.06, 0.06], 64), a.cx, crown, FACE - 0.35)
    add(vox((p) => {
      const [x, y, z] = p
      const cage = rbox(p, [0, 0, 0], [0.08, 0.12, 0.08], 0.02)
      if (cage > 0) return y > 0.12 && y < 0.17 && Math.hypot(x, z) < 0.06 ? [-1, P.iron] : MISS
      const frame = Math.abs(y) > 0.09 || (Math.abs(x) > 0.055 && Math.abs(z) > 0.055)
      return [-1, frame ? P.iron : P.glow]
    }, [-0.1, -0.14, -0.1], [0.1, 0.18, 0.1], 64), a.cx + 0.02, crown - 0.72, FACE - 0.35)
    pointLight(0xffb060, 1.6, 2.4, a.cx, crown - 0.72, FACE - 0.1)
  }

  // Right alcove: stores. Barrels, a sagging plank shelf on iron brackets, candles guttering on it.
  {
    const a = ARCH[2]
    add(vox(barrel(0.26, 0.62, 1), [-0.35, 0, -0.35], [0.35, 0.64, 0.35], RES), a.cx - 0.3, 0, -1.45)
    add(vox(barrel(0.22, 0.52, 2), [-0.3, 0, -0.3], [0.3, 0.54, 0.3], RES), a.cx + 0.25, 0, -1.25)
    const barrel3 = add(vox(barrel(0.2, 0.5, 3), [-0.3, 0, -0.3], [0.3, 0.52, 0.3], RES), a.cx + 0.05, 0.21, -0.6)
    barrel3.rotation.z = Math.PI / 2
    add(vox((p) => {
      const [x, y, z] = p
      const sag = 0.05 * Math.sin(Math.PI * clamp01((x + 0.6) / 1.2))
      if (Math.abs(y + sag) < 0.025 && Math.abs(z) < 0.16 && Math.abs(x) < 0.6) return [-1, ((x + 1) % 0.3) < 0.015 ? 0x1a120c : shade(WOOD[4], 0.95)]
      for (const bx of [-0.4, 0.4]) if (Math.abs(x - bx) < 0.02 && y < -0.02 && y > -0.2 + (z + 0.16) * 0.9 && z < 0.14 && z > -0.16) return [-1, P.iron]
      // Candles: tallow stubs with wax runs.
      for (const [cx, ch] of [[-0.3, 0.16], [-0.18, 0.1], [0.15, 0.2], [0.32, 0.12]] as [number, number][]) {
        const rr = Math.hypot(x - cx, z)
        if (y > 0.02 - sag && y < ch - sag && rr < 0.03 + (y < 0.06 - sag ? 0.012 : 0)) return [-1, rr > 0.026 ? 0xc8b48a : 0xe8dcb8]
        const f = flame([x - cx, y - ch + sag, z], 0.09, 0.022, cx * 10)
        if (f[0] < 0) return f
      }
      return MISS
    }, [-0.62, -0.22, -0.18], [0.62, 0.32, 0.18], 60), a.cx, 1.0, BACK + 0.2)
    pointLight(0xffa850, 2.6, 2.8, a.cx, 1.25, BACK + 0.7)
  }

  // Torches in iron sconces on every pier; the two in shot cast shadows.
  for (const px of PIERS) {
    add(vox(sconce(), [-0.12, -0.26, -0.32], [0.12, 0.52, 0.12], 60), px - 0.02, 1.9, 0.5)
    pointLight(0xff8a3a, 2.2, 4.0, px, 2.3, 0.9)
  }

  // Brazier on an iron tripod, coals and a tall flame; it lights the goblin from the left.
  add(vox((p) => {
    const [x, y, z] = p
    const rr = Math.hypot(x, z)
    if (y > 0.5) return flame([x, y - 0.5, z], 0.42, 0.15, 1)
    if (y > 0.4 && y <= 0.5 && rr < 0.17) return [-1, (hash(Math.round(x * 40), Math.round(z * 40), 1) > 0.4 ? 0xff7a2a : 0x3a1a10) | (hash(Math.round(x * 40), Math.round(z * 40), 2) > 0.5 ? GLOW : 0)]
    if (y > 0.34 && y < 0.5 && rr < 0.2 && rr > 0.155 - (0.5 - y) * 0.3) return [-1, Math.floor(Math.atan2(z, x) * 4) % 3 ? P.iron : RUST]
    for (let k = 0; k < 3; k++) {
      const ang = k * 2.094 + 0.4
      const lx = Math.cos(ang) * (0.05 + (0.38 - y) * 0.5), lz = Math.sin(ang) * (0.05 + (0.38 - y) * 0.5)
      if (y < 0.38 && Math.hypot(x - lx, z - lz) < 0.022) return [-1, P.iron]
    }
    return MISS
  }, [-0.26, 0, -0.26], [0.26, 0.95, 0.26], 60), -1.7, 0, 1.7)
  pointLight(0xffa050, 3.2, 4.5, -1.7, 1.05, 1.75, true)

  // Clutter: bones, rubble fallen from the vault, a bucket, a coil of rope.
  add(vox((p) => [Math.min(rbox(p, [0, 0.03, 0], [0.18, 0.02, 0.025], 0.02), rbox(p, [0.12, 0.03, 0.08], [0.02, 0.02, 0.12], 0.02), rbox(p, [-0.1, 0.06, 0.06], [0.06, 0.06, 0.06], 0.04)), 0xd8ccb0], [-0.3, 0, -0.2], [0.3, 0.15, 0.3], 60), -0.8, 0, 2.3, 0.4)
  add(vox((p) => {
    let d = 1, c = 0
    for (let k = 0; k < 9; k++) {
      const cx = (hash(k, 1, 1) - 0.5) * 0.7, cz = (hash(k, 2, 1) - 0.5) * 0.4, s = 0.05 + hash(k, 3, 1) * 0.08
      const dd = rbox(p, [cx, s * 0.7, cz], [s, s * 0.8, s * 0.9], 0.02)
      if (dd < d) { d = dd; c = STONE_D[k % STONE_D.length] }
    }
    return [d, c]
  }, [-0.5, 0, -0.3], [0.5, 0.3, 0.3], RES), 1.9, 0, 0.35)
  add(vox((p) => {
    const [x, y, z] = p
    const rr = Math.hypot(x, z)
    if (y < 0.26 && rr < 0.11 + y * 0.12 && (rr > 0.09 + y * 0.12 || y < 0.02)) return [-1, Math.abs(y - 0.05) < 0.02 || Math.abs(y - 0.2) < 0.02 ? P.iron : WOOD[Math.floor((Math.atan2(z, x) + 4) * 5) % 5]]
    if (y < 0.22 && rr < 0.1) return [-1, 0x1e2a34]
    if (Math.hypot(Math.hypot(x, y - 0.26) - 0.14, z) < 0.01 && y > 0.26) return [-1, P.iron]
    return MISS
  }, [-0.2, 0, -0.2], [0.2, 0.44, 0.2], 60), 2.6, 0, 1.0, 0.3)
  add(vox((p) => {
    const ang = Math.atan2(p[2], p[0])
    const rr = Math.hypot(p[0], p[2])
    const lay = Math.floor(p[1] / 0.03)
    const ringR = 0.12 + (lay % 2) * 0.02
    return Math.hypot(rr - ringR, (p[1] % 0.03) - 0.015) < 0.018 && p[1] < 0.09 ? [-1, Math.floor(ang * 6 + lay) % 2 ? 0x8a7656 : 0x7a6646] : MISS
  }, [-0.2, 0, -0.2], [0.2, 0.1, 0.2], 60), -2.9, 0, 0.6)

  const g = buildGoblin()
  pose(g, IDLE, -0.01)
  add(g.root, 0.2, 0, 1.4, 0.3)
  const fh = Number(q.get('fh') ?? 4.4)
  const cam = new THREE.OrthographicCamera(-fh * (W / H) / 2, fh * (W / H) / 2, fh / 2, -fh / 2, 0.1, 60)
  const t = new THREE.Vector3(Number(q.get('x') ?? 0), 1.4, 0.6)
  cam.position.copy(t).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(14))
  cam.lookAt(t)
  return cam
}

// --- The town gate at character scale -------------------------------------------------------
const STONE_G = [0x7e7a72, 0x6c6862, 0x76716a, 0x86807a, 0x66625c, 0x5e5a54]

/** Ashlar courses for street stone: uneven block widths per course, sag mid-span, proud blocks, recessed mortar. */
function ashlar(x: number, y: number, seed: number, sag: number): { c: number; rel: number } {
  const ys = y + sag
  const row = Math.floor(ys / 0.26)
  const w = 0.36 + hash(row, seed, 3) * 0.32
  const off = hash(row, seed, 4) * w
  const col = Math.floor((x + off + 30) / w)
  const fx = (x + off + 30) % w, fy = ((ys % 0.26) + 0.26) % 0.26
  if (fy < 0.024 || fx < 0.024) return { c: P.mortar, rel: -0.03 }
  let c = STONE_G[Math.floor(hash(row, col, seed) * STONE_G.length)]
  if (hash(row, col, seed + 3) > 0.93 && y < 1.2) c = P.moss
  return { c: shade(c, 0.9 + hash(row, col, seed + 5) * 0.16), rel: hash(row, col, seed + 1) * 0.03 }
}

/** Weathering: soot darkens the foot of a wall, rain streaks run down from the top. */
function grime(c: number, x: number, y: number): number {
  let k = 0.78 + 0.22 * clamp01(y / 1.2)
  if (hash(Math.floor(x * 9), 7, 7) > 0.78 && y > 1.5 + hash(Math.floor(x * 9), 8, 7) * 1.5) k *= 0.8
  return shade(c, k)
}

function gateTower(side: number): Field {
  const H = 4.0
  return (p) => {
    const [x0, y, z] = p
    // Lean outward, bulge at mid-height, a twist of the parapet.
    const lean = side * 0.26 * y * y / (H * H)
    const x = x0 - lean - Math.sin(y * 1.4 + side) * 0.03
    const hw = 0.62 + 0.05 * Math.sin((Math.PI * Math.min(y, H)) / H)
    const zf = 0.4 + 0.04 * Math.sin((Math.PI * Math.min(y, H)) / H)
    if (y < H) {
      // Corbels (machicolations) under the parapet.
      if (y > H - 0.35) {
        const cor = ((x + 3) % 0.3) < 0.13
        const out = (y - (H - 0.35)) / 0.35 * 0.14
        if (cor && Math.abs(x) < hw + out && z < zf + out && z > -1.4) return [-1, shade(STONE_G[1], 0.9)]
      }
      const batter = y < 0.32 ? 0.06 : 0
      const string = Math.abs(y - 1.25) < 0.06 ? 0.05 : 0
      if (Math.abs(x) > hw + batter + string || z > zf + batter + string || z < -1.4) return MISS
      if (batter || string) return [-1, shade(STONE_G[3], 0.85 + hash(Math.round(x * 6), Math.round(y * 6), side) * 0.15)]
      // Arrow slits, some lit.
      for (const [sy0, sy1] of [[1.7, 2.25], [2.75, 3.25]] as [number, number][]) {
        if (Math.abs(x) < 0.045 && y > sy0 && y < sy1 && z > zf - 0.12) return z > zf - 0.1 ? MISS : [-1, hash(side, sy0, 2) > 0.4 ? P.glow : 0x1a1410]
        if (Math.abs(x) < 0.1 && y > sy0 - 0.06 && y < sy1 + 0.06 && z > zf - 0.03) return [-1, 0x8a8276]
      }
      // Quoins: big pale corner stones, alternating long and short.
      const qrow = Math.floor(y / 0.3)
      const qw = qrow % 2 ? 0.34 : 0.2
      if (Math.abs(x) > hw - qw) {
        const joint = (y % 0.3) < 0.025
        if (joint && z > zf - 0.03) return MISS
        return [-1, joint ? P.mortar : shade(0x9a9284, 0.9 + hash(qrow, side, 4) * 0.15)]
      }
      const st = ashlar(x + side * 3, y, 7 + side, 0.05 * Math.sin(Math.PI * clamp01((x + hw) / (2 * hw))) * (y / H))
      if (z > zf - 0.03 + st.rel && Math.abs(x) < hw - 0.03) return MISS
      return [-1, grime(st.c, x, y)]
    }
    // Parapet with merlons.
    const ph = 0.42
    const py = y - H
    if (py < ph) {
      const out = 0.14
      if (Math.abs(x) > hw + out || z > zf + out || z < -1.4 - out) return MISS
      const edge = Math.abs(x) > hw + out - 0.16 || z > zf + out - 0.16 || z < -1.4 - out + 0.16
      if (!edge && py > 0.05) return MISS
      if (py > 0.22 && Math.floor((x + z + 3) / 0.26) % 2 === 0) return MISS
      if (py > 0.3 - hash(Math.floor((x + z + 3) / 0.26), side, 6) * 0.2) return MISS // chipped merlons
      return [-1, ashlar(x + z, y, 12 + side, 0).c]
    }
    // Warped slate pyramid roof: the faces sag in, the apex drifts.
    const ry = y - H - 0.05
    const RH = 2.3
    if (ry > RH + 0.35) return MISS
    const ax = side * (0.26 + 0.16 * ry / RH)
    const t = ry / RH
    const cr = (hw + 0.2) * (1 - t) - 0.1 * Math.sin(Math.PI * t)
    const cz = -0.5
    const dx = Math.abs(x - ax), dz = Math.abs(z - cz) * 0.62 / 0.9
    if (t >= 1 || Math.max(dx, dz) > cr) {
      // Iron finial and a pennant.
      if (Math.hypot(x - ax, z - cz) < 0.025 && ry < RH + 0.35) return [-1, P.iron]
      if (ry > RH + 0.18 && ry < RH + 0.32 && (x - ax) * side > 0 && (x - ax) * side < 0.3 - (Math.abs(ry - RH - 0.25) * 2) && Math.abs(z - cz) < 0.02) return [-1, 0xa83a32]
      return MISS
    }
    if (Math.max(dx, dz) < cr - 0.1) return [-1, P.timberLo]
    const row = Math.floor(ry / 0.09)
    const tile = Math.floor((x + z + (row % 2) * 0.06 + 5) / 0.12)
    if (hash(row, tile, side) > 0.96) return MISS
    return [-1, shade(P.slate[Math.floor(hash(row, tile, side + 3) * 2)], 1.1 + hash(row, tile, 9) * 0.25)]
  }
}

function buildGate(): THREE.OrthographicCamera {
  const RES = Number(q.get('res') ?? 38)
  renderer.toneMappingExposure = 1.05
  scene.background = new THREE.Color(0x1e2230)
  scene.fog = new THREE.Fog(0x262a38, 34, 60)
  scene.add(new THREE.HemisphereLight(0x6a7898, 0x2a1c14, 0.75))
  const sun = new THREE.DirectionalLight(0x8a9cc8, 0.6)
  sun.position.set(-6, 7, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 })
  scene.add(sun)
  const fill = new THREE.DirectionalLight(0xff9a50, 0.3)
  fill.position.set(4, 3, -5)
  scene.add(fill)

  const SPRING = 1.4, AR = 0.66
  const inArch = (x: number, y: number, m = 0): boolean => {
    const r = AR + m
    const u = x / r
    if (Math.abs(u) > 1) return false
    return y < SPRING + (x > 0 ? 0.05 : 0) + Math.sqrt(1 - u * u) * r - 0.04 * (1 - Math.abs(u))
  }

  add(vox(cobbles(-6, 6, -3.6, 3.2), [-6.1, -0.12, -3.6], [6.1, 0.02, 3.2], 44), 0, 0, 0)

  // Curtain over the gate: arched passage, voussoirs, a portcullis half up.
  add(vox((p) => {
    const [x, y, z] = p
    const bul = 0.04 * Math.sin(Math.PI * clamp01(y / 3.3)) * Math.cos(x * 1.4)
    const zf = bul
    if (Math.abs(x) > 1.0 || z > zf + 0.1 || z < -1.3) return MISS
    if (y > 3.3) {
      if (y > 3.62) return MISS
      if (y > 3.42 && Math.floor((x + 3) / 0.26) % 2 === 0) return MISS
      if (z < zf - 0.2 && z > -1.1 && y > 3.35) return MISS
      return [-1, ashlar(x, y, 21, 0).c]
    }
    if (inArch(x, y)) {
      // Portcullis: iron grid with spiked feet, hanging half raised.
      if (z < -0.24 && z > -0.32 && y > 1.12) {
        const bx = ((x + 3) % 0.15) < 0.03, by = ((y + 3) % 0.15) < 0.03
        const spike = y < 1.28 && Math.abs(((x + 3) % 0.15) - 0.015) < 0.03 - (1.28 - y) * 0.2
        if (bx || (by && y > 1.28) || spike) return [-1, hash(Math.round(x * 20), Math.round(y * 20), 1) > 0.94 ? RUST : P.iron]
      }
      if (z < -0.32 && z > -0.42 && y > 1.12 && !inArch(x, y, -0.08)) return [-1, P.stone2] // the slot
      return MISS
    }
    let st = ashlar(x, y, 20, 0.06 * Math.cos(x * 1.5) * (y / 3.3))
    if (inArch(x, y, 0.26)) {
      const ang = Math.atan2(y - SPRING, x)
      const seg = Math.floor(ang / (Math.PI / 11))
      const joint = ((ang / (Math.PI / 11)) % 1) < 0.12 || y < SPRING - 0.02
      const key = Math.abs(ang - Math.PI / 2) < 0.12
      if (y >= SPRING - 0.02) st = { c: joint ? P.mortar : key ? 0xc8bca6 : hash(seg, 1, 3) > 0.5 ? 0xb0a490 : 0x9a8e7c, rel: joint ? -0.03 : key ? 0.08 : 0.04 }
    }
    if (z > zf + st.rel) return MISS
    return [-1, grime(st.c, x, y)]
  }, [-1.05, 0, -1.35], [1.05, 3.7, 0.25], RES), 0, 0, 0)

  // Through the passage: the lane beyond, lantern-lit.
  add(vox(house({ w: 2.4, d: 1.0, floors: 2, fh: 1.3, jetty: 0.14, wall: 2, roof: [], seed: 5 }), [-0.9, 0, -1.4], [3.3, 4.6, 1.0], RES), -1.15, 0, -1.9)
  pointLight(0xffb060, 3.0, 3.2, 0.1, 1.4, -1.3)

  // The flanking towers.
  for (const side of [-1, 1]) {
    add(vox(gateTower(side), [-1.2, 0, -1.7], [1.2, 6.9, 0.7], RES), side * 1.62, 0, -0.1)
    // A banner on an iron rod: cloth falls in folds, notched hem, brass device.
    add(vox((p) => {
      const [x, y, z] = p
      if (Math.abs(y - 1.55) < 0.02 && Math.abs(x) < 0.32 && Math.abs(z) < 0.02) return [-1, P.iron]
      const notch = y < 0.25 && Math.abs(x) < 0.25 - y
      if (y > 1.55 || notch || Math.abs(x) > 0.25) return MISS
      const fold = 0.03 * Math.sin(x * 26 + side) * (1 - y / 1.6)
      if (Math.abs(z - fold) > 0.022) return MISS
      const dev = Math.abs(x) < 0.08 && Math.abs(y - 0.95) < 0.2 && !(Math.abs(x) < 0.03 && Math.abs(y - 0.95) < 0.1)
      return [-1, dev ? P.brass : y > 1.42 || Math.abs(Math.abs(x) - 0.21) < 0.02 ? 0x7a2424 : shade(0xa83a32, 0.9 + Math.sin(x * 26) * 0.1)]
    }, [-0.34, 0, -0.06], [0.34, 1.6, 0.06], 50), side * 1.62 + side * 0.03, 1.9, 0.46)
  }

  // A rickety timber hoarding cantilevered over the gate: joists out of the wall, struts below,
  // a planked parapet with gaps and a lean-to shingle roof, the whole thing drooping to one side.
  add(vox((p) => {
    const [x, y0, z] = p
    const droop = 0.07 * (x + 1.1) / 2.2 + 0.08 * Math.sin(Math.PI * clamp01((x + 1.1) / 2.2))
    const y = y0 + droop
    let best: Hit = MISS
    const take = (h: Hit): void => { if (h[0] < best[0]) best = h }
    for (let i = 0; i < 5; i++) {
      const jx = -0.9 + i * 0.45 + (hash(i, 1, 4) - 0.5) * 0.06
      if (Math.abs(x - jx) > 0.15) continue
      take(timber([x, y, z], [jx, 3.28, -0.1], [jx, 3.28 + (hash(i, 2, 4) - 0.5) * 0.05, 0.72], 0.045, 0.01, 40 + i, false))
      take(timber([x, y, z], [jx, 2.7, 0.04], [jx, 3.24, 0.62], 0.035, -0.02, 50 + i, false))
    }
    // Floor boards.
    if (Math.abs(y - 3.36) < 0.03 && z > -0.02 && z < 0.66 && Math.abs(x) < 1.08) take([-1, shade(WOOD[Math.floor(hash(Math.floor((x + 2) / 0.11), 1, 1) * 5)], 1.1)])
    // Parapet planks: uneven tops, some missing, a loophole.
    const pl = Math.floor((x + 2) / 0.12)
    const ptop = 3.95 + (hash(pl, 3, 3) - 0.5) * 0.12
    const tilt = (hash(pl, 4, 3) - 0.5) * 0.06
    if (Math.abs(x) < 1.08 && y > 3.36 && y < ptop && Math.abs(z - 0.62 - tilt * (y - 3.36)) < 0.025 && ((x + 2) % 0.12) > 0.014 && hash(pl, 5, 3) > 0.06) {
      const loop = Math.abs(x - 0.32) < 0.04 && Math.abs(y - 3.68) < 0.1
      if (!loop) take([-1, Math.abs(y - 3.5) < 0.025 ? P.iron : shade(WOOD[pl % 5], 1.05 + hash(pl, 6, 3) * 0.3)])
    }
    // Lean-to roof of shingles.
    const ry = 4.28 - z * 0.5
    if (Math.abs(x) < 1.14 && z > -0.05 && z < 0.82 && Math.abs(y - ry) < 0.035) {
      const row = Math.floor(z / 0.09)
      const sh = Math.floor((x + 2 + (row % 2) * 0.05) / 0.1)
      if (hash(row, sh, 8) > 0.05) take([-1, shade([0x4a3a2e, 0x3e3228, 0x56463a][Math.floor(hash(row, sh, 9) * 3)], 0.9 + hash(row, sh, 10) * 0.2)])
    }
    // Corner posts holding the roof.
    for (const cx of [-1.04, 1.04]) take(timber([x, y, z], [cx, 3.36, 0.62], [cx, 3.98, 0.62], 0.035, 0.0, 60 + cx, false))
    return best
  }, [-1.2, 2.6, -0.15], [1.2, 4.4, 0.9], RES), 0, 0, 0)

  // A lantern hung under the hoarding.
  add(vox(chain(0.3, 0), [-0.1, -0.4, -0.06], [0.1, 0.06, 0.06], 64), -0.45, 3.2, 0.55)
  lamp(-0.45, 2.78, 0.55, 3)

  // Curtain walls running off either side, crenellated, with a wall walk.
  for (const side of [-1, 1]) {
    add(vox((p) => {
      const [x, y, z] = p
      const zf = -0.25 + 0.05 * Math.sin(x * 1.3 + y)
      if (z > zf || z < -1.1) return MISS
      if (y > 3.0) {
        if (y > 3.32 || (y > 3.14 && Math.floor((x + 9) / 0.26) % 2 === 0) || (z < zf - 0.18 && z > -0.95)) return MISS
      }
      const st = ashlar(x, y, 30 + side, 0.08 * Math.sin(x * 1.1) * (y / 3))
      if (z > zf - 0.03 + st.rel) return MISS
      return [-1, grime(shade(st.c, 0.8), x, y)]
    }, [0, 0, -1.15], [3.6, 3.35, 0.0], RES), side > 0 ? 2.2 : -5.8, 0, 0)
  }

  // Lamps either side of the arch and on the towers.
  lamp(-0.82, 1.95, 0.32, 4)
  lamp(0.82, 1.95, 0.32, 4)
  lamp(-3.0, 2.2, -0.1, 4)
  lamp(3.4, 2.2, -0.1, 4)

  // A long timber prop shoring the right tower.
  const prop = vox((p) => timber(p, [0, 0, 0], [0, 3.0, 0], 0.065, 0.06, 77), [-0.2, -0.05, -0.12], [0.2, 3.05, 0.12], RES)
  prop.rotation.z = 0.36
  add(prop, 3.1, 0, 0.75)
  // Clutter: a crate stack and a barrel by the left tower, a notice board on the right wall.
  add(vox((p) => {
    let best: Hit = MISS
    for (const [cx, cy, cz, s, r] of [[0, 0.2, 0, 0.2, 0.05], [0.42, 0.17, 0.05, 0.17, -0.1], [0.08, 0.57, 0.02, 0.17, 0.15]] as [number, number, number, number, number][]) {
      const c = Math.cos(r), sn = Math.sin(r)
      const lx = (p[0] - cx) * c - (p[2] - cz) * sn, lz = (p[0] - cx) * sn + (p[2] - cz) * c, ly = p[1] - cy
      const d = rbox([lx, ly, lz], [0, 0, 0], [s, s, s], 0.015)
      if (d < best[0]) {
        const rim = Math.abs(lx) > s - 0.035 || Math.abs(ly) > s - 0.035 || Math.abs(lz) > s - 0.035
        const diag = Math.abs(lx - ly) < 0.025
        const gap = (ly + 1) % (s / 2) < 0.012
        best = [d, rim || diag ? WOOD[0] : gap ? 0x1a120c : shade(WOOD[4], 1.25)]
      }
    }
    return best
  }, [-0.3, 0, -0.3], [0.7, 0.8, 0.3], RES), -3.2, 0, 0.55)
  add(vox(barrel(0.24, 0.6, 5), [-0.32, 0, -0.32], [0.32, 0.62, 0.32], RES), -2.55, 0, 0.75)
  add(vox((p) => {
    const [x, y, z] = p
    if (Math.abs(z) > 0.03) return MISS
    if (Math.abs(x) < 0.4 && Math.abs(y) < 0.28) {
      const paper = [[-0.22, 0.05, 0.12, 0.16], [0.08, 0.1, 0.1, 0.12], [0.2, -0.12, 0.13, 0.1], [-0.12, -0.15, 0.09, 0.08]]
      for (const [px, py, hw, hh] of paper) if (Math.abs(x - px) < hw && Math.abs(y - py) < hh && z > 0.0) return [-1, Math.abs(y - py) % 0.04 < 0.008 && Math.abs(x - px) < hw - 0.02 ? 0x6a5a48 : 0xd8c8a0]
      return [-1, Math.abs(x) > 0.36 || Math.abs(y) > 0.24 ? WOOD[0] : shade(WOOD[4], 1.2)]
    }
    return MISS
  }, [-0.42, -0.3, -0.04], [0.42, 0.3, 0.04], 50), 4.2, 1.45, -0.2)

  // Behind the wall: rooftops of the town, coarser and hazed, and the massive distant cathedral.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 6; i++) {
      const o: HouseOpts = { w: 1.6 + hash(i, row, 7) * 1.2, d: 1.6, floors: 2 + Math.floor(hash(i, row, 8) * 2) + row, fh: 1.2, jetty: 0.12, wall: i % 5, roof: [], seed: 60 + i + row * 10, slate: hash(i, row, 9) > 0.6 }
      const top = o.floors * o.fh + o.w * 0.8
      add(vox(house(o), [-0.9, 0, -o.d - 0.4], [o.w + 0.9, top + 0.3, o.floors * o.jetty + 0.6], row ? 16 : 24, row ? 0.68 : 0.5), -6.5 + i * 2.3 + row * 1.1, 0, -3.4 - row * 4)
    }
  }
  add(vox((p) => {
    const [x, y, z] = p
    let d = rbox(p, [0, 4, 0], [3, 4, 2], 0.1)
    for (const sx of [-2.4, 2.4]) d = Math.min(d, rbox(p, [sx, 7, 0], [0.8, 7, 0.8], 0.1), Math.hypot(x - sx, z) - 0.9 * Math.max(0, 1 - (y - 14) / 4) + (y < 14 ? 99 : 0))
    d = Math.min(d, rbox(p, [0, 10, 0], [1.2, 10, 1.2], 0.1), Math.hypot(x, z) - 1.4 * Math.max(0, 1 - (y - 20) / 6) + (y < 20 ? 99 : 0))
    return [d, 0xd8a888]
  }, [-4, 0, -2.5], [4, 26.5, 2.5], 3, 0.72), 1.5, -4, -30).scale.setScalar(1.5)

  const g = buildGoblin()
  pose(g, IDLE, -0.01)
  add(g.root, 0.55, 0, 1.15, 0.2)
  const fh = Number(q.get('fh') ?? 5.8)
  const cam = new THREE.OrthographicCamera(-fh * (W / H) / 2, fh * (W / H) / 2, fh / 2, -fh / 2, 0.1, 80)
  const t = new THREE.Vector3(Number(q.get('x') ?? 0), 2.55, 0)
  cam.position.copy(t).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(30))
  cam.lookAt(t)
  return cam
}

if (view === 'dungeon') {
  camera = buildDungeon()
} else if (view === 'gate') {
  camera = buildGate()
} else {
  renderer.toneMappingExposure = 1.05
  scene.background = new THREE.Color(0x1e2230)
  scene.fog = new THREE.Fog(0x262a38, 33, 70)
  scene.add(new THREE.HemisphereLight(0x6a7898, 0x2a1c14, 0.75))
  const sun = new THREE.DirectionalLight(0x8a9cc8, 0.7)
  sun.position.set(-6, 7, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8 })
  scene.add(sun)
  const fill = new THREE.DirectionalLight(0xff9a50, 0.35)
  fill.position.set(4, 3, -5)
  scene.add(fill)

  // Street floor and curb.
  add(vox(cobbles(-7.5, 8, 0, 3.4), [-7.6, -0.12, 0], [8.1, 0.02, 3.4], 44), 0, 0, 0)
  // Front row: gatehouse, jettied houses, a tavern with an awning, a round tower, an alley arch.
  add(vox(gatehouse(), [-1.8, 0, -1.6], [1.8, 4.4, 0.3], 34), -6, 0, -0.2)
  add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), new THREE.MeshBasicMaterial({ color: 0x0e0c10 })), -6, 1.0, -1.7)
  const front: [number, HouseOpts][] = [
    [-4.4, { w: 2.2, d: 2.2, floors: 3, fh: 1.25, jetty: 0.16, wall: 0, roof: [], seed: 1 }],
    [-2.1, { w: 2.8, d: 2.4, floors: 2, fh: 1.4, jetty: 0.2, wall: 1, roof: [], seed: 2, awning: true, arch: true }],
    [1.6, { w: 2.0, d: 2.2, floors: 4, fh: 1.15, jetty: 0.12, wall: 3, roof: [], seed: 3, slate: true }],
    [5.0, { w: 2.4, d: 2.2, floors: 3, fh: 1.25, jetty: 0.16, wall: 4, roof: [], seed: 4 }],
  ]
  for (const [x, o] of front) {
    const top = o.floors * o.fh + o.w * 0.8
    add(vox(house(o), [-0.9, 0, -o.d - 0.4], [o.w + 0.9, top + 0.3, o.floors * o.jetty + 0.8], Number(q.get('res') ?? 38)), x, 0, -0.2)
  }
  // Alley arch between the tavern and the tall house, with a lane receding into haze.
  add(vox((p) => {
    const [x, y] = p
    const d = rbox(p, [0, 2.0, 0], [0.55, 0.35, 0.25], 0.03)
    if (Math.abs(x) < 0.5 && Math.hypot(x, y - 1.65) < 0.5) return [1, 0]
    return [d, (Math.floor(y / 0.12) + Math.floor((x + 2) / 0.2)) % 2 ? P.stone : P.stone2]
  }, [-0.6, 1.5, -0.3], [0.6, 2.4, 0.3], 24), 1.15, 0, -0.6)
  add(vox(tower(0.75, 4.6, 9), [-1.1, 0, -1.1], [1.1, 6.8, 1.1], 22), 8.6, 0, -1.4)
  // Lantern string across the front, and wall lamps.
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const x = -4.2 + t * 8.8, y = 3.7 - Math.sin(t * Math.PI) * 0.5
    add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.13), new THREE.MeshBasicMaterial({ color: [0xffc468, 0xff8a50, 0xfff0a0][i % 3], toneMapped: false })), x, y, 0.6)
  }
  lamp(-2.3, 1.6, 0.25)
  lamp(0.5, 1.6, 0.25)
  lamp(4.9, 1.55, 0.2)
  lamp(-6.85, 1.8, 0.2, 7)
  lamp(-5.15, 1.8, 0.2, 7)
  lamp(2.6, 3.0, 0.5, 3)
  lamp(6.2, 2.9, 0.55, 3)
  // A sagging plank bridge between upper floors, with rope rails and iron straps.
  add(vox((p) => {
    const [x, y, z] = p
    const sagY = -Math.sin(Math.PI * THREE.MathUtils.clamp(x / 1.6, 0, 1)) * 0.14
    const yy = y - sagY
    const board = Math.floor(x / 0.12)
    const tilt = (hash(board, 2, 3) - 0.5) * 0.03
    if (Math.abs(yy - tilt) < 0.03 && Math.abs(z) < 0.28 && x % 0.12 > 0.015) return [-1, shade(P.plaster[board % 5], 0.9 + hash(board, 1, 1) * 0.3)]
    if (Math.abs(Math.abs(z) - 0.27) < 0.015 && Math.abs(yy - 0.3) < 0.015) return [-1, 0x8a7656]
    if (Math.abs(Math.abs(z) - 0.27) < 0.02 && yy > 0 && yy < 0.32 && x % 0.4 < 0.04) return [-1, P.timber]
    if (Math.abs(yy + 0.04) < 0.01 && x % 0.4 < 0.03) return [-1, P.iron]
    return [1, 0]
  }, [0, -0.3, -0.32], [1.6, 0.45, 0.32], 30), 3.55, 3.45, 0.05)
  // Timber props shoring up the leaning house, and an iron sign bracket.
  for (const [px, tilt] of [[-4.55, 0.42], [-2.05, -0.38]] as [number, number][]) {
    const prop = vox((p) => [rbox(p, [0, 1.25, 0], [0.06, 1.25, 0.06], 0.02), Math.floor(p[1] * 6) % 4 ? P.timber : P.iron], [-0.08, 0, -0.08], [0.08, 2.5, 0.08], 30)
    prop.rotation.z = tilt
    add(prop, px, 0, 0.45)
  }
  add(vox((p) => {
    const [x, y] = p
    if (Math.abs(y - 0.3) < 0.015 && x > -0.05 && x < 0.55) return [-1, P.iron]
    if (Math.abs(x - 0.05) < 0.015 && y > 0.1 && y < 0.3) return [-1, P.iron]
    if (x > 0.12 && x < 0.5 && y > -0.12 && y < 0.24 && Math.abs(p[2]) < 0.02) return [-1, Math.abs(y - 0.06) < 0.03 && x > 0.2 && x < 0.42 ? P.brass : P.timber]
    return [1, 0]
  }, [-0.06, -0.14, -0.03], [0.56, 0.33, 0.03], 50), 0.7, 2.6, 0.35, -Math.PI / 2)
  // Back rows: denser, coarser, hazed; then a massive cathedral far away.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 9; i++) {
      const o: HouseOpts = { w: 1.6 + hash(i, row, 1) * 1.2, d: 1.6, floors: 2 + Math.floor(hash(i, row, 2) * 3) + row, fh: 1.2, jetty: 0.12, wall: i % 5, roof: [], seed: 20 + i + row * 10, slate: hash(i, row, 3) > 0.6 }
      const top = o.floors * o.fh + o.w * 0.8
      add(vox(house(o), [-0.9, 0, -o.d - 0.4], [o.w + 0.9, top + 0.3, o.floors * o.jetty + 0.6], row ? 12 : 18, row ? 0.62 : 0.4), -8 + i * 2.05 + row * 0.9, 0, -4.4 - row * 4)
    }
  }
  add(vox((p) => {
    const [x, y, z] = p
    let d = rbox(p, [0, 4, 0], [3, 4, 2], 0.1)
    for (const sx of [-2.4, 2.4]) d = Math.min(d, rbox(p, [sx, 7, 0], [0.8, 7, 0.8], 0.1), Math.hypot(x - sx, z) - 0.9 * Math.max(0, 1 - (y - 14) / 4) + (y < 14 ? 99 : 0))
    d = Math.min(d, rbox(p, [0, 10, 0], [1.2, 10, 1.2], 0.1), Math.hypot(x, z) - 1.4 * Math.max(0, 1 - (y - 20) / 6) + (y < 20 ? 99 : 0))
    return [d, 0xd8a888]
  }, [-4, 0, -2.5], [4, 26.5, 2.5], 3, 0.72), -2.5, -4, -30).scale.setScalar(1.5)
  const rope = new THREE.CatmullRomCurve3([new THREE.Vector3(-4.2, 3.75, 0.6), new THREE.Vector3(0.2, 3.25, 0.6), new THREE.Vector3(4.6, 3.75, 0.6)])
  add(new THREE.Mesh(new THREE.TubeGeometry(rope, 30, 0.015, 4), new THREE.MeshBasicMaterial({ color: 0x2a1e16 })), 0, 0, 0)
  // Gate towers get pointed slate roofs and hanging banners; two houses get corner oriel turrets.
  for (const gx of [-7.1, -4.9]) {
    add(vox((p) => {
      const ry = p[1]
      const cr = 0.72 * (1 - ry / 2.2)
      if (cr <= 0) return [1, 0]
      return [Math.max(Math.abs(p[0]), Math.abs(p[2])) - cr, P.slate[Math.floor(hash(Math.floor(ry / 0.1), Math.round(p[0] * 5), 1) * 2)]]
    }, [-0.8, 0, -0.8], [0.8, 2.3, 0.8], 22), gx, 4.25, -0.8)
    add(vox((p) => {
      const [x, y] = p
      const notch = y < 0.25 && Math.abs(x) < 0.25 - y
      if (notch || Math.abs(x) > 0.22) return [1, 0]
      return [Math.abs(p[2]) - 0.02, Math.abs(x) < 0.07 && Math.abs(y - 0.8) < 0.25 ? P.brass : y > 1.3 ? 0x8a2a2a : 0xa83a32]
    }, [-0.25, 0, -0.05], [0.25, 1.4, 0.05], 30), gx, 1.9, 0.27)
  }
  for (const [tx, ty] of [[-2.25, 2.6], [7.35, 2.6]] as [number, number][]) {
    add(vox((p) => {
      const [x, y, z] = p
      const rr = Math.hypot(x, z)
      if (y < 1.2) {
        if (y < 0.3 && rr > 0.4 * (y / 0.3)) return [1, 0]
        const win = z > 0.1 && Math.abs(x) < 0.09 && y > 0.5 && y < 0.95
        return [rr - 0.4, win ? P.glow : Math.floor(y / 0.25) % 2 ? P.plaster[2] : P.timber]
      }
      const cr = 0.48 * (1 - (y - 1.2) / 1.3)
      return [rr - cr, P.clay[Math.floor(hash(Math.floor(y / 0.09), Math.round(Math.atan2(z, x) * 5), 2) * 3)]]
    }, [-0.5, 0, -0.5], [0.5, 2.55, 0.5], 24), tx, ty, 0.35)
  }
  // Heroes for scale.
  const g = buildGoblin()
  pose(g, IDLE, -0.01)
  add(g.root, -0.7, 0, 1.3, 0.3)
  const fh = Number(q.get('fh') ?? 9.5)
  camera = new THREE.OrthographicCamera(-fh * (W / H) / 2, fh * (W / H) / 2, fh / 2, -fh / 2, 0.1, 80)
  const t = new THREE.Vector3(Number(q.get('x') ?? 0), 3.6, 0)
  camera.position.copy(t).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(30))
  camera.lookAt(t)
}

renderer.render(scene, camera)
;(window as unknown as { ready: boolean }).ready = true
