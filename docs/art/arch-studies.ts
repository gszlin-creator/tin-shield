// Reference only (not compiled): the mock that produced docs/art/arch-*.png (run from mock/ as arch.ts next to goblin-lib.ts and human-species.ts, ?view=street|phone|ruin&res=80; &detail=0 and &bake=0 turn off the clutter and the bake).
import * as THREE from 'three'
import { toonMaterial } from '../src/render/toon'
import { buildGoblin, pose, IDLE, rbox, capsule, ellipsoid, smin, hash, type V3 } from './goblin-lib'
import { build as buildHuman, IDLE as HUMAN_IDLE } from './human-species'

// ---------------------------------------------------------------------------------------------
// Architecture study (George 19:54-20:05): three street-front buildings at character density
// (~80 voxels per world unit, heroes are ~82), with ruin-style rugged unevenness instead of a
// uniform lean, trees and vines out of stonework (no grass), water along a quay, and a few
// urban-fantasy accents on a weathered western-port base. Not game code.
// ?view=street|phone|ruin  &w= &h=  &res= (foreground density)  &fh= &x= &y=
// ---------------------------------------------------------------------------------------------

const q = new URLSearchParams(location.search)
const view = q.get('view') ?? 'street'
const W = Number(q.get('w') ?? 1400)
const H = Number(q.get('h') ?? 800)
const RES = Number(q.get('res') ?? 80)
const DETAIL = q.get('detail') !== '0'
const GLOW = 0x1000000
type Hit = [number, number]
const MISS: Hit = [9, 0]
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const U = (a: Hit, b: Hit): Hit => (b[0] < a[0] ? b : a)
function shade(hex: number, k: number): number {
  const g = hex & GLOW
  const r = Math.min(255, ((hex >> 16) & 255) * k), gg = Math.min(255, ((hex >> 8) & 255) * k), b = Math.min(255, (hex & 255) * k)
  return g | (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(b)
}
function mix(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t)
}
/** Smooth value noise, 0..1. */
function noise(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const h = (a: number, b: number, c: number): number => hash(xi + a, yi + b, zi + c)
  const l = (a: number, b: number, t: number): number => a + (b - a) * t
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w)
}
const fbm = (x: number, y: number, z: number): number => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.1

// --- Palette: wood, stone and iron, flame-lit at dusk; teal rune light and brass are the accents ---
const C = {
  stone: [0x857e72, 0x786f64, 0x8e8576, 0x6e675e, 0x7f776a, 0x958b7a],
  stoneDark: [0x5e5850, 0x544e48, 0x665f56],
  golem: [0x8a7a62, 0x7e6e58, 0x968468],
  mortar: 0x3a342e,
  wood: [0x4a3626, 0x3e2e20, 0x56402c, 0x342618, 0x5e4630],
  plaster: [0x8a7458, 0x7e6a50, 0x947c5e, 0x746248],
  clay: [0x8a4a32, 0x7a4230, 0x9a5638, 0x6e3c2c, 0x84503a],
  glaze: [0x3e5e58, 0x466a62, 0x365450],
  iron: 0x2c2a2c, ironHi: 0x4a4848, rust: 0x5e3a26,
  brass: 0xc0903a, brassHi: 0xe8c068,
  leaf: [0x2e4a26, 0x36562a, 0x40622e, 0x4c6e34, 0x5a7a3a],
  leafWarm: [0x8a4a24, 0x9a5a28, 0x6e3a20],
  bark: [0x6a5a4a, 0x5a4c40, 0x7a6854],
  cob: [0x6e675c, 0x625c54, 0x78706a, 0x5a544e, 0x827a6c],
  dirt: 0x2e2822,
  fire: 0xffc068 | GLOW, fireHi: 0xfff0c8 | GLOW, ember: 0xff8a3a | GLOW,
  rune: 0x7ae8e0 | GLOW, runeLo: 0x3aa8a8 | GLOW,
  lantern: 0xff7a3a | GLOW,
}
const pick = (arr: number[], h: number): number => arr[Math.floor(h * arr.length) % arr.length]

// --- Voxeliser: dense grid, skips 6^3 blocks the distance says are empty or buried ---------------
const solidMat = toonMaterial({ vertexColors: true })
solidMat.shadowSide = THREE.FrontSide
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const hazeMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x6a7090 })
const FACES: [V3, number[][]][] = [
  [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
  [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
  [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
]
type F = (p: V3) => Hit
const SOLID = 1 << 30
const BURIED = 1 << 29
export const stats = { tris: 0, ms: 0 }
function vox(field: F, min: V3, max: V3, res = RES, fade = 0): THREE.Group {
  const t0 = performance.now()
  const s = 1 / res
  const nx = Math.ceil((max[0] - min[0]) * res), ny = Math.ceil((max[1] - min[1]) * res), nz = Math.ceil((max[2] - min[2]) * res)
  const grid = new Uint32Array(nx * ny * nz)
  const at = (x: number, y: number, z: number): number => x + nx * (y + ny * z)
  const B = 6
  const rB = B * s * 0.87
  const p: V3 = [0, 0, 0]
  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const ex = Math.min(bx + B, nx), ey = Math.min(by + B, ny), ez = Math.min(bz + B, nz)
    p[0] = min[0] + ((bx + ex) / 2) * s; p[1] = min[1] + ((by + ey) / 2) * s; p[2] = min[2] + ((bz + ez) / 2) * s
    const d = field(p)[0]
    const margin = rB * 1.35 + 2 * s
    if (d > margin) continue
    if (d < -margin) {
      for (let z = bz; z < ez; z++) for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) grid[at(x, y, z)] = BURIED
      continue
    }
    for (let z = bz; z < ez; z++) for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
      p[0] = min[0] + (x + 0.5) * s; p[1] = min[1] + (y + 0.5) * s; p[2] = min[2] + (z + 0.5) * s
      const [dd, c] = field(p)
      if (dd <= 0) grid[at(x, y, z)] = SOLID | c
    }
  }
  const filled = (x: number, y: number, z: number): boolean => x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz && grid[at(x, y, z)] !== 0
  // The street camera looks down -z from above: faces pointing -y or -z are never seen, so skip
  // them (shadows render the light-facing side instead, see shadowSide below).
  const keep = FACES.map(([n]) => n[1] >= 0 && n[2] >= 0)
  const hazeC = new THREE.Color(0x3e4560)
  const tmp = new THREE.Color()
  const counts = [0, 0]
  const colours = new Uint32Array(nx * ny * nz)
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    let val = grid[at(x, y, z)]
    if (!val) continue
    let faces = 0
    for (let f = 0; f < 6; f++) { const n = FACES[f][0]; if (keep[f] && !filled(x + n[0], y + n[1], z + n[2])) faces++ }
    if (!faces) continue
    if (val === BURIED) {
      p[0] = min[0] + (x + 0.5) * s; p[1] = min[1] + (y + 0.5) * s; p[2] = min[2] + (z + 0.5) * s
      val = SOLID | field(p)[1]
    }
    const c = val & 0x1ffffff
    const glow = (c & GLOW) !== 0
    let k = 0
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) if (filled(x + a, y + b, z + e)) k++
    let cav = glow ? 1 : THREE.MathUtils.clamp(1.16 - (k / 27) * 0.44, 0.8, 1.08)
    if (DETAIL && !glow && !fade) {
      // Wider occlusion (5^3): crevices, under eaves and behind clutter go darker, like the references' GI.
      let k5 = 0
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let e = -2; e <= 2; e++) if (filled(x + a, y + b, z + e)) k5++
      cav *= THREE.MathUtils.clamp(1.3 - (k5 / 125) * 0.75, 0.6, 1.05)
    }
    tmp.setHex(c & 0xffffff).multiplyScalar(cav * (1 + (hash(x, y, z) - 0.5) * 0.05))
    if (fade) tmp.lerp(hazeC, glow ? fade * 0.3 : fade)
    colours[at(x, y, z)] = (glow ? 1 << 24 : 0) | (Math.min(255, Math.round(tmp.r * 255)) << 16) | (Math.min(255, Math.round(tmp.g * 255)) << 8) | Math.min(255, Math.round(tmp.b * 255))
    counts[glow ? 1 : 0] += faces
  }
  const g = new THREE.Group()
  for (const kind of [0, 1]) {
    const nq = counts[kind]
    if (!nq) continue
    const pos = new Float32Array(nq * 12), nor = new Int8Array(nq * 12), col = new Uint8Array(nq * 12), idx = new Uint32Array(nq * 6)
    let qi = 0
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const cc = colours[at(x, y, z)]
      if (!cc || ((cc >> 24) & 1) !== kind) continue
      for (let f = 0; f < 6; f++) {
        const [n, quad] = FACES[f]
        if (!keep[f] || filled(x + n[0], y + n[1], z + n[2])) continue
        for (let v = 0; v < 4; v++) {
          const o = (qi * 4 + v) * 3
          pos[o] = min[0] + (x + quad[v][0]) * s; pos[o + 1] = min[1] + (y + quad[v][1]) * s; pos[o + 2] = min[2] + (z + quad[v][2]) * s
          nor[o] = n[0] * 127; nor[o + 1] = n[1] * 127; nor[o + 2] = n[2] * 127
          col[o] = (cc >> 16) & 255; col[o + 1] = (cc >> 8) & 255; col[o + 2] = cc & 255
        }
        const b = qi * 4, io = qi * 6
        idx[io] = b; idx[io + 1] = b + 1; idx[io + 2] = b + 2; idx[io + 3] = b; idx[io + 4] = b + 2; idx[io + 5] = b + 3
        qi++
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true))
    geo.setIndex(new THREE.BufferAttribute(idx, 1))
    const m = new THREE.Mesh(geo, kind ? glowMat : fade ? hazeMat : solidMat)
    m.castShadow = !kind && !fade
    m.receiveShadow = true
    g.add(m)
    stats.tris += nq * 2
  }
  stats.ms += performance.now() - t0
  if (q.has('log')) console.log(`vox ${min.map((v) => v.toFixed(1))} -> ${max.map((v) => v.toFixed(1))} res ${res}: ${Math.round((counts[0] + counts[1]) / 500)}k tris`)
  return g
}

// --- Scene --------------------------------------------------------------------------------------
const canvas = document.getElementById('c') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.5
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
scene.fog = new THREE.Fog(0x232838, 34, 62)
/** Far layers render into a quarter-size target and are blurred up behind the street (depth blur). */
const bgScene = new THREE.Scene()
bgScene.background = new THREE.Color(0x1e2334)
bgScene.fog = new THREE.Fog(0x232838, 30, 60)
bgScene.add(new THREE.HemisphereLight(0x7a88a8, 0x3a2a1c, 1.1))
function add(o: THREE.Object3D, x: number, y: number, z: number, ry = 0, into: THREE.Scene = scene): THREE.Object3D {
  o.position.set(x, y, z)
  o.rotation.y = ry
  into.add(o)
  return o
}
const BAKE = q.get('bake') !== '0'
const bakeLights: { p: THREE.Vector3; c: THREE.Color; power: number; dist: number }[] = []
function light(color: number, power: number, dist: number, x: number, y: number, z: number, shadow = false): void {
  bakeLights.push({ p: new THREE.Vector3(x, y, z), c: new THREE.Color(color), power, dist })
  const l = new THREE.PointLight(color, power, dist, 1.7)
  l.position.set(x, y, z)
  if (shadow) {
    l.castShadow = true
    l.shadow.mapSize.set(512, 512)
    l.shadow.bias = -0.004
    l.shadow.camera.near = 0.05
  }
  scene.add(l)
}

// --- Shared parts -------------------------------------------------------------------------------

/**
 * Coursed ashlar on a wall face in the x/y plane. Courses have their own heights and a slight tilt
 * each (settled, not leaning), blocks vary in width, stand proud by different amounts, have
 * chipped corners, and a few are missing or replaced. Returns relief (+z) and colour.
 */
function ashlar(x: number, y: number, seed: number, pal: number[] = C.stone): { rel: number; c: number } {
  let y0 = 0
  let row = 0
  let ch = 0.22
  for (; row < 40; row++) {
    ch = 0.17 + hash(row, seed, 1) * 0.14
    const tilt = (hash(row, seed, 2) - 0.5) * 0.035
    if (y < y0 + ch + tilt * x) break
    y0 += ch
  }
  const tilt = (hash(row, seed, 2) - 0.5) * 0.035
  const fy = y - y0 - tilt * x
  const w = 0.3 + hash(row, seed, 3) * 0.36
  const off = hash(row, seed, 4) * w
  const u = x + off + 40
  const col = Math.floor(u / w)
  const bw = w * (0.8 + hash(row, col, seed) * 0.4)
  const fx = u - col * w
  const gap = 0.018
  if (fy < gap || fx < gap || fx > bw) return { rel: -0.035, c: C.mortar }
  const h = hash(row, col, seed + 9)
  if (h > 0.965) return { rel: -0.07, c: C.dirt }
  const edge = Math.min(fx - gap, bw - fx, fy - gap, ch - fy)
  const chip = hash(row, col, seed + 3) * 0.03
  const bevel = edge < chip + 0.02 ? (chip + 0.02 - edge) * 0.9 : 0
  let c = pick(pal, hash(row, col, seed + 5))
  if (h > 0.92) c = pick(C.stoneDark, hash(row, col, 4))
  const pit = hash(Math.floor(x * 40), Math.floor(y * 40), seed) > 0.93 ? 0.012 : 0
  return { rel: 0.004 + hash(row, col, seed + 1) * 0.03 - bevel - pit, c: shade(c, 0.88 + hash(row, col, seed + 6) * 0.2) }
}

/** Rough rubble walling: irregular rounded stones of many sizes (cheaper, older construction). */
function rubble(x: number, y: number, seed: number): { rel: number; c: number } {
  const S = 0.16
  let best = 9, second = 9, id = 0
  const gx = Math.floor(x / S), gy = Math.floor(y / (S * 0.8))
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const cx = (gx + a + 0.15 + hash(gx + a, gy + b, seed) * 0.7) * S
    const cy = (gy + b + 0.15 + hash(gx + a, gy + b, seed + 1) * 0.7) * S * 0.8
    const d = Math.hypot((x - cx) * 0.8, y - cy)
    if (d < best) { second = best; best = d; id = (gx + a) * 131 + (gy + b) } else if (d < second) second = d
  }
  const seam = second - best
  if (seam < 0.016) return { rel: -0.03, c: C.mortar }
  const c = pick(C.stone, hash(id, seed, 2))
  return { rel: Math.min(0.03, seam * 0.4) + hash(id, seed, 3) * 0.015, c: shade(c, 0.82 + hash(id, seed, 4) * 0.24) }
}

/** Opening on a wall face: rectangle with optional round head. Returns signed distance in x/y. */
function opening(x: number, y: number, x0: number, x1: number, y0: number, y1: number, arch: boolean): number {
  const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2
  if (arch && y > y1 - hw) return Math.hypot(x - cx, y - (y1 - hw)) - hw
  return Math.max(Math.abs(x - cx) - hw, y0 - y, y - y1)
}

/** Leaded window glass with warm light behind it. */
function litGlass(x: number, y: number, bright: number): number {
  const lead = Math.abs(((x * 9) % 1 + 1) % 1 - 0.5) > 0.42 || Math.abs(((y * 7) % 1 + 1) % 1 - 0.5) > 0.42
  if (lead) return 0x1a1410
  return bright > 0.5 ? C.fire : 0xd88a3a | GLOW
}

/** Hanging foliage curtain on a face at z = zf: ragged bottom edge, holes, warm and cool leaves. */
function ivy(p: V3, x0: number, x1: number, yTop: number, drop: number, zf: number, seed: number): Hit {
  const [x, y, z] = p
  if (x < x0 - 0.1 || x > x1 + 0.1 || y > yTop + 0.12 || y < yTop - drop - 0.4) return MISS
  const edgeX = Math.min(x - x0, x1 - x) / Math.max(0.01, (x1 - x0) / 2)
  const len = drop * (0.35 + 0.65 * fbm(x * 3.2, seed, 0)) * Math.min(1, edgeX * 1.6 + 0.2)
  const strand = Math.abs(((x * 11 + noise(x * 8, y * 2, seed) * 2) % 1 + 1) % 1 - 0.5) < 0.22
  const bottom = yTop - len - (strand ? 0.18 * noise(x * 20, seed, 1) : 0)
  const th = 0.05 + 0.06 * fbm(x * 6, y * 6, seed + 3) * clamp01((y - bottom) / 0.3 + 0.2)
  const dz = z - zf
  const inside = Math.max(bottom - y, y - yTop - 0.06, dz - th, -dz - 0.02, x0 - x, x - x1)
  if (inside > 0) return [inside, 0]
  if (hash(Math.floor(x * 70), Math.floor(y * 70), Math.floor(z * 70) + seed) > 0.8 && dz > th * 0.5) return [0.01, 0]
  const n = fbm(x * 5, y * 5, seed + 7)
  const c = n > 0.66 && hash(Math.floor(x * 14), Math.floor(y * 14), seed) > 0.4 ? pick(C.leafWarm, n) : pick(C.leaf, n * 1.3 - 0.15 + (y - bottom) * 0.08)
  return [inside, shade(c, 0.85 + dz * 2)]
}

/** A clay-tile roof slope: ridge along x at height `ridge`, eave at z = zEave. Tiles in rows with overlap steps. */
function tileRoof(p: V3, x0: number, x1: number, zRidge: number, ridge: number, zEave: number, slope: number, seed: number, pal: number[], sag = 0.05): Hit {
  const [x, y, z] = p
  if (x < x0 - 0.05 || x > x1 + 0.05) return MISS
  const run = Math.abs(z - zRidge)
  const maxRun = Math.abs(zEave - zRidge)
  if (run > maxRun + 0.05) return MISS
  const t = (x - x0) / (x1 - x0)
  const sagY = -sag * Math.sin(Math.PI * Math.pow(t, 0.8)) - sag * 0.4 * noise(x * 1.5, seed, 0)
  const row = Math.floor(run / 0.13)
  const fr = (run % 0.13) / 0.13
  const tileW = 0.12
  const tc = Math.floor((x + (row % 2) * tileW * 0.5) / tileW)
  const ft = ((x + (row % 2) * tileW * 0.5) / tileW) % 1
  const curve = 0.012 * Math.sin(Math.PI * ft)
  const surf = ridge + sagY - run * slope + fr * 0.03 + curve
  const missing = hash(row, tc, seed) > 0.985
  const d = Math.max(y - surf, surf - 0.1 - y, x0 - x, x - x1, run - maxRun) * 0.7
  if (d > 0) return [d, 0]
  if (run < 0.06) return [d, shade(pick(pal, 0.2), 0.7)]
  if (missing) return [d + (y > surf - 0.04 ? 0.05 : 0), 0x2a1e18]
  let c = pick(pal, hash(row, tc, seed + 2))
  if (hash(row, tc, seed + 4) > 0.88) c = mix(c, 0x4a5236, 0.5)
  const gap = ft < 0.08 ? 0.75 : 1
  return [d, shade(c, (0.8 + fr * 0.3) * gap)]
}

/** Square timber from a to b, half-thickness h, with a gentle bow (not a lean) and grain. */
function beam(p: V3, a: V3, b: V3, h: number, seed: number, bow = 0): Hit {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const L = Math.hypot(dx, dy, dz)
  const d: V3 = [dx / L, dy / L, dz / L]
  const ax = p[0] - a[0], ay = p[1] - a[1], az = p[2] - a[2]
  const s = ax * d[0] + ay * d[1] + az * d[2]
  if (s < -h - 0.05 || s > L + h + 0.05) return MISS
  const t = clamp01(s / L)
  const px = ax - d[0] * s, py = ay - d[1] * s + bow * Math.sin(Math.PI * t), pz = az - d[2] * s
  const hh = h * (0.92 + 0.16 * noise(s * 3, seed, 0))
  const r = Math.hypot(px, py, pz)
  const dist = Math.max(r * 0.9 - hh, -s - 0.01, s - L - 0.01)
  if (dist > 0) return [dist, 0]
  const base = pick(C.wood, hash(seed, 1, 7))
  const grain = noise(s * 30, (px + py + pz) * 60, seed)
  const end = Math.min(s, L - s) < 0.02
  return [dist, end ? shade(base, 1.3) : shade(base, 0.82 + grain * 0.3)]
}

/** Vertical planks on a face in x/y: boards of uneven length, patched panels, nails. */
function planks(x: number, y: number, seed: number, horizontal = false): { rel: number; c: number } {
  const [u, v] = horizontal ? [y, x] : [x, y]
  const bw = 0.11
  const board = Math.floor(u / bw)
  const fu = u - board * bw
  const cut = hash(board, seed, 3) * 1.2
  const seg = Math.floor((v + cut) / 0.9)
  if (fu < 0.012) return { rel: -0.02, c: 0x1a120c }
  if (((v + cut) % 0.9) < 0.01) return { rel: -0.01, c: 0x1a120c }
  const patch = noise(x * 1.6, y * 1.6, seed) > 0.68
  let c = pick(C.wood, hash(board, seg, seed))
  if (patch) c = mix(c, 0x6a5a44, 0.35)
  const nail = Math.abs(((v + cut) % 0.9) - 0.05) < 0.012 && Math.abs(fu - bw / 2) < 0.012
  if (nail) return { rel: 0.01, c: C.ironHi }
  const warp = Math.sin((fu / bw) * Math.PI) * 0.008
  return { rel: warp + hash(board, seg, seed + 1) * 0.01, c: shade(c, 0.85 + noise(u * 40, v * 3, seed) * 0.3) }
}

/** Iron fire cage on a bracket: flame and embers. Origin at the cage base. */
function fireCage(p: V3, seed: number): Hit {
  const [x, y, z] = p
  const r = Math.hypot(x, z)
  if (y > 0.02 && y < 0.24 && r < 0.075) {
    const t = (y - 0.02) / 0.22
    const fr = 0.07 * (1 - t * 0.8) * (0.85 + noise(y * 30, seed, x * 20) * 0.3)
    if (r < fr) return [-0.01, t < 0.4 && r < fr * 0.6 ? C.fireHi : t > 0.7 ? C.ember : C.fire]
  }
  if (y > -0.02 && y < 0.16 && Math.abs(r - 0.085) < 0.012) {
    const bar = Math.floor((Math.atan2(z, x) + 4) * 2.4) % 2 === 0
    if (bar || y < 0.01 || Math.abs(y - 0.15) < 0.012) return [-0.005, C.iron]
  }
  if (y < 0.0 && y > -0.06 && r < 0.09) return [Math.max(r - 0.09, -0.06 - y, y), C.iron]
  return MISS
}

/** Wooden crate with a diagonal brace and iron corners. */
function crate(p: V3, hx: number, hy: number, hz: number, seed: number): Hit {
  const d = rbox(p, [0, hy, 0], [hx, hy, hz], 0.012)
  if (d > 0) return [d, 0]
  const [x, y, z] = p
  const edge = Math.min(hx - Math.abs(x), hy - Math.abs(y - hy), hz - Math.abs(z)) < 0.025
  const corner = (hx - Math.abs(x) < 0.03 ? 1 : 0) + (hy - Math.abs(y - hy) < 0.03 ? 1 : 0) + (hz - Math.abs(z) < 0.03 ? 1 : 0) >= 2
  if (corner) return [d, C.iron]
  if (edge) return [d, shade(C.wood[2], 0.9)]
  const diag = Math.abs((x / hx) - ((y - hy) / hy)) < 0.12
  const c = diag ? C.wood[4] : pick(C.wood, hash(Math.floor((y + 1) * 14), seed, 1))
  return [d, shade(c, 0.85 + hash(Math.floor(x * 30), Math.floor(y * 30), seed) * 0.15)]
}

function barrel(p: V3, R: number, Hh: number, seed: number): Hit {
  const [x, y, z] = p
  if (y < -0.01 || y > Hh + 0.01) return [Math.max(-y, y - Hh), 0]
  const t = y / Hh
  const r = R * (0.86 + 0.14 * Math.sin(Math.PI * t))
  const rr = Math.hypot(x, z)
  const hoop = Math.abs(t - 0.14) < 0.035 || Math.abs(t - 0.86) < 0.035
  const d = Math.max(rr - r - (hoop ? 0.01 : 0), -y, y - Hh)
  if (d > 0) return [d, 0]
  if (hoop) return [d, hash(Math.round(Math.atan2(z, x) * 8), seed, 1) > 0.7 ? C.rust : C.iron]
  if (y > Hh - 0.02) return [d, shade(C.wood[2], 0.7)]
  const a = (Math.atan2(z, x) + 4) * 7
  return [d, a % 1 < 0.1 ? 0x24180f : shade(pick(C.wood, hash(Math.floor(a), seed, 2)), 0.95 + hash(Math.floor(a), seed, 3) * 0.3)]
}

// --- Street floor and quay ----------------------------------------------------------------------
const STREET_X0 = -7.2, STREET_X1 = 7.6, QUAY_Z = 2.9, WATER_Y = -0.62

/** Setts of uneven size and height, a gentle hump and dips, missing stones, a puddle; quay coping at the front. */
function street(p: V3): Hit {
  const [x, y, z] = p
  const hump = 0.035 * Math.sin(x * 0.55 + 1) + 0.025 * noise(x * 0.7, z * 0.9, 3) - 0.02 * sstep(QUAY_Z - 0.6, QUAY_Z, z)
  if (z > QUAY_Z - 0.38) {
    // Quay coping: long dressed blocks with a rounded lip, then the quay wall face down to the water.
    const bw = 0.62 + hash(Math.floor(x / 0.7), 2, 2) * 0.2
    const col = Math.floor((x + 20) / bw)
    const fx = (x + 20) % bw
    const top = 0.02 + hash(col, 1, 1) * 0.025 - 0.01
    const lip = rbox(p, [x, top - 0.09, QUAY_Z - 0.17], [1, 0.09, 0.2], 0.04)
    let d = Math.min(lip, Math.max(z - QUAY_Z + 0.02, y - (top - 0.12), WATER_Y - 0.2 - y, QUAY_Z - 0.4 - z))
    d = Math.max(d, x - STREET_X1, STREET_X0 - x)
    if (d > 0) return [d, 0]
    if (fx < 0.02) return [d, C.mortar]
    if (y < top - 0.18) {
      const a = ashlar(x, y + 2, 21, C.stoneDark)
      const wet = y < WATER_Y + 0.16 ? 0.6 : 1
      const algae = y < WATER_Y + 0.24 && noise(x * 5, y * 9, 1) > 0.45
      return [d - a.rel * 0.5, algae ? shade(0x3e4a30, wet) : shade(a.c, wet)]
    }
    return [d, shade(pick(C.stone, hash(col, 3, 3)), 0.9 + hash(col, 4, 4) * 0.15)]
  }
  // Setts: running rows along x, each row its own width, stones jittered.
  const rowW = 0.15
  const row = Math.floor((z + 4) / rowW)
  const fz = (z + 4) - row * rowW
  const sw = 0.16 + hash(row, 7, 7) * 0.1
  const off = hash(row, 5, 5) * sw
  const col = Math.floor((x + off + 30) / sw)
  const fx = (x + off + 30) - col * sw
  const h = hash(row, col, 11)
  const sink = h > 0.975 ? -0.05 : (hash(row, col, 12) - 0.5) * 0.03
  const top = hump + sink
  const gap = 0.02
  const inStone = fx > gap && fx < sw - 0.005 && fz > gap && fz < rowW - 0.004
  const edge = Math.min(fx - gap, sw - 0.005 - fx, fz - gap, rowW - 0.004 - fz)
  const dome = inStone ? top + 0.012 * Math.min(1, edge / 0.03) : hump - 0.03
  const puddle = Math.hypot((x - 1.2) / 1.1, (z - 1.6) / 0.45) < 1 + noise(x * 3, z * 3, 2) * 0.3 - 0.15
  const surf = puddle ? Math.max(dome, hump - 0.005) : dome
  const d = Math.max(y - surf, -0.2 - y, x - STREET_X1, STREET_X0 - x, -0.4 - z) * 0.8
  if (d > 0) return [d, 0]
  if (puddle && y > dome - 0.002) return [d, 0x3a4658]
  if (!inStone) return [d, noise(x * 6, z * 6, 1) > 0.7 ? 0x2a3020 : C.dirt]
  if (h > 0.975) return [d, C.dirt]
  const c = pick(C.cob, hash(row, col, 13))
  const worn = y > surf - 0.008 ? 1.08 : 0.92
  return [d, shade(c, worn * (0.86 + hash(row, col, 14) * 0.22))]
}

// --- Building A: the port house -----------------------------------------------------------------
// Stone ground floor (coursed ashlar, settled courses), jettied timber floor with a bay, a dormer
// that steps back, clay roof with an off-centre chimney. Accent: a brass pipe to a rune-lit lamp.
function portHouse(): THREE.Group {
  const g = new THREE.Group()
  const Wd = 3.9
  const doorX0 = 2.55, doorX1 = 3.35, win: [number, number, number, number][] = [[0.5, 1.25, 0.75, 1.5]]
  // Ground floor face.
  g.add(vox((p) => {
    const [x, y, z] = p
    const a = ashlar(x, y, 1)
    const quoin = x < 0.28 || x > Wd - 0.28
    const relief = quoin ? 0.03 + (Math.floor(y / 0.32) % 2 ? 0.0 : 0.02) : a.rel
    let d = Math.max(z - relief, -0.45 - z, -x, x - Wd, -y - 0.1, y - 1.95)
    const door = opening(x, y, doorX0, doorX1, -0.1, 1.55, true)
    const surround = opening(x, y, doorX0 - 0.1, doorX1 + 0.1, -0.1, 1.65, true)
    const wins = win.map(([x0, x1, y0, y1]) => opening(x, y, x0, x1, y0, y1, false))
    const winS = win.map(([x0, x1, y0, y1]) => opening(x, y, x0 - 0.08, x1 + 0.08, y0 - 0.06, y1 + 0.1, false))
    const hole = Math.min(door, ...wins)
    if (hole < 0) d = Math.max(d, -(z + 0.2))
    if (d > 0) return [d, 0]
    if (door < 0) {
      // Plank door with iron straps and a ring.
      const pl = planks(x, y, 4)
      const strap = Math.abs(y - 0.35) < 0.03 || Math.abs(y - 1.15) < 0.03
      const ring = Math.abs(Math.hypot(x - 3.18, y - 0.85) - 0.05) < 0.012
      return [d, strap || ring ? C.iron : shade(pl.c, 0.8)]
    }
    for (let i = 0; i < wins.length; i++) {
      if (wins[i] < 0) return [d, litGlass(x, y, 0.8)]
      if (winS[i] < 0) return [d - 0.02, shade(C.stone[5], 1.05)]
    }
    if (surround < 0) {
      const ang = Math.atan2(y - (1.65 - 0.5), x - 2.95)
      const vous = y > 1.05 && Math.floor(ang * 6 + 20) % 2 === 0
      return [d - 0.025, shade(C.stone[vous ? 5 : 2], 1.0)]
    }
    const soot = 0.82 + 0.18 * clamp01(y / 0.9)
    return [d, shade(quoin ? C.stone[5] : a.c, soot)]
  }, [-0.05, -0.12, -0.5], [Wd + 0.05, 2.0, 0.12]))
  // Jettied timber floor: posts at uneven spacing, braces on some panels only, a bay window.
  const posts = [0, 0.82, 1.98, 2.62, 3.9]
  const Y0 = 1.95, Y1 = 3.75, J = 0.26
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Jetty beam and joist ends.
    h = U(h, beam(p, [-0.15, Y0, J * 0.5], [Wd + 0.15, Y0 + 0.01, J * 0.5], 0.085, 3))
    for (let i = 0; i < 9; i++) {
      const jx = 0.18 + i * 0.45 + hash(i, 2, 2) * 0.06
      h = U(h, beam(p, [jx, Y0 - 0.13, -0.1], [jx, Y0 - 0.13, J + 0.08], 0.05, 10 + i))
    }
    h = U(h, beam(p, [-0.15, Y1, J], [Wd + 0.15, Y1 + 0.03, J], 0.07, 4, 0.02))
    for (const [i, px] of posts.entries()) h = U(h, beam(p, [px, Y0 + 0.05, J], [px + (hash(i, 9, 9) - 0.5) * 0.04, Y1, J], 0.06, 20 + i, (hash(i, 3, 3) - 0.5) * 0.03))
    h = U(h, beam(p, [0, 2.85, J], [1.98, 2.88, J], 0.045, 30))
    h = U(h, beam(p, [2.62, 2.9, J], [Wd, 2.86, J], 0.045, 31))
    h = U(h, beam(p, [0.05, Y0 + 0.1, J], [0.8, 2.82, J], 0.045, 32))
    h = U(h, beam(p, [3.85, 2.92, J], [2.66, Y1 - 0.05, J], 0.045, 33))
    // Plaster infill.
    const pd = Math.max(z - J + 0.02, J - 0.3 - z, -x, x - Wd, Y0 - y, y - Y1)
    if (pd < h[0]) {
      const n = fbm(x * 2.5, y * 2.5, 3)
      let c = mix(pick(C.plaster, n), 0x5e4e3c, clamp01((Y0 + 0.5 - y) * 0.8) * 0.4)
      if (noise(x * 7, y * 7, 1) > 0.72) c = mix(c, C.stone[3], 0.6)
      h = [pd, shade(c, 0.9 + n * 0.15)]
    }
    // Bay window on brackets.
    const bay = rbox(p, [1.4, 2.75, J + 0.2], [0.42, 0.55, 0.2], 0.02)
    if (bay < h[0]) {
      const glass = Math.abs(x - 1.4) < 0.33 && Math.abs(y - 2.8) < 0.38 && z > J + 0.3
      const frame = Math.abs(x - 1.4) < 0.4
      h = [bay, glass ? litGlass(x, y, 0.9) : frame ? shade(C.wood[1], 0.9) : C.wood[3]]
    }
    const bayRoof = tileRoof(p, 0.92, 1.88, J, 3.52, J + 0.48, 0.55, 7, C.clay, 0)
    if (bayRoof[0] < h[0] && z > J - 0.05) h = bayRoof
    for (const bx of [1.05, 1.75]) h = U(h, beam(p, [bx, 2.2, J], [bx, 2.05, J + 0.38], 0.035, 40 + bx * 10))
    // Second small window, shuttered (one shutter hanging open).
    const sw = opening(x, y, 2.98, 3.45, 2.45, 3.1, false)
    if (sw < 0 && z > J - 0.15) h = [Math.max(sw, z - J + 0.05), litGlass(x, y, 0.3)]
    const sh = rbox(p, [3.6, 2.77, J + 0.06], [0.11, 0.32, 0.015], 0.005)
    if (sh < h[0]) h = [sh, pick(C.wood, 0.7)]
    return h
  }, [-0.25, 1.75, -0.4], [Wd + 0.25, 3.85, J + 0.5]))
  // Roof: eaves to the street, the ridge sags toward one end; a dormer gable steps back on the right.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h = tileRoof(p, -0.3, Wd + 0.3, -1.25, 5.35, J + 0.35, 1.0, 2, C.clay, 0.08)
    // Dormer: a front-facing gable with planked cheeks.
    const dx = x - 2.75
    const dTop = 4.95 - Math.abs(dx) * 0.9
    const dorm = Math.max(Math.abs(dx) - 0.6, y - dTop, 3.75 - y, z - (J - 0.1), -1.2 - z)
    if (dorm < h[0]) {
      const glass = Math.abs(dx) < 0.22 && y > 3.95 && y < 4.45
      const pl = planks(x, y, 9, true)
      h = [dorm, glass ? litGlass(x, y, 0.6) : pl.c]
    }
    // Dormer roof (gable to the street).
    const run = Math.abs(dx)
    const dsurf = 5.05 - run * 0.9
    const dr = Math.max(y - dsurf, dsurf - 0.1 - y, run - 0.72, z - (J + 0.02), -1.2 - z) * 0.7
    if (dr < h[0]) h = [dr, shade(pick(C.clay, hash(Math.floor(run / 0.12), Math.floor(z / 0.13), 3)), 0.85 + ((z % 0.13) + 0.13) % 0.13 * 2)]
    // Chimney: rubble stack, off-centre, with clay pots.
    const ch = Math.max(Math.abs(x - 0.75) - 0.26, Math.abs(z + 0.9) - 0.22, y - 6.05, 4.0 - y)
    if (ch < h[0]) {
      const r = rubble(x * 1.3, y, 3)
      h = [ch - r.rel * 0.4, y > 5.92 ? C.stone[5] : r.c]
    }
    for (const [i, px] of [0.64, 0.88].entries()) {
      const pot = Math.max(Math.hypot(x - px, z + 0.9) - 0.065, 6.0 - y, y - 6.22 - i * 0.05)
      if (pot < h[0]) h = [pot, y > 6.15 + i * 0.05 ? 0x2a1e18 : C.clay[2]]
    }
    return h
  }, [-0.35, 3.6, -1.3], [Wd + 0.35, 6.3, J + 0.45]))
  // Ivy curtain from the jetty beam down the left corner; a brass pipe to a rune lamp on the right.
  g.add(vox((p) => {
    let h = ivy(p, -0.1, 0.95, 1.92, 1.25, 0.08, 4)
    const [x, y, z] = p
    const pipe = Math.min(
      capsule(p, [3.72, 3.5, J + 0.12], [3.72, 1.6, 0.12], 0.032, 0.032)[0],
      capsule(p, [3.72, 1.6, 0.12], [3.55, 1.45, 0.12], 0.032, 0.032)[0],
    )
    if (pipe < h[0]) {
      const ring = Math.abs(((y * 3.3) % 1 + 1) % 1 - 0.5) > 0.46
      h = [pipe - (ring ? 0.01 : 0), ring ? C.brassHi : shade(C.brass, 0.75 + noise(y * 9, 0, 1) * 0.35)]
    }
    const valve = Math.max(Math.abs(Math.hypot(x - 3.72, y - 2.4) - 0.06) - 0.012, Math.abs(z - J - 0.18) - 0.012)
    if (valve < h[0]) h = [valve, C.brassHi]
    // Rune lamp: a brass cage holding a teal rune-stone.
    const lamp = rbox(p, [3.45, 1.32, 0.16], [0.08, 0.12, 0.08], 0.02)
    if (lamp < h[0]) {
      const frame = Math.abs(Math.abs(x - 3.45) - 0.07) < 0.02 || Math.abs(Math.abs(y - 1.32) - 0.11) < 0.025
      h = [lamp, frame ? C.brass : Math.abs(y - 1.32) < 0.04 && Math.abs(x - 3.45) < 0.03 ? 0xd8fff8 | GLOW : C.rune]
    }
    return h
  }, [-0.2, 0.5, -0.05], [3.9, 3.6, 0.6]))
  return g
}

// --- Building B: the ruin -----------------------------------------------------------------------
// A broken hall front of golem-cut megaliths and later ashlar, its top fallen away in steps, a
// round arch into a dark court, a gnarled tree rooted in the wall head with roots draping the
// face, hanging vines. Accent: a carved golem face with rune-lit eyes, rune grooves in the blocks.
function ruin(): THREE.Group {
  const g = new THREE.Group()
  const Wd = 3.4
  const topAt = (x: number): number => {
    const col = Math.floor(x / 0.34)
    const prof = 4.3 - Math.pow(Math.abs(x / Wd - 0.3), 1.2) * 3.2 - hash(col, 7, 7) * 0.55
    return Math.max(1.9, Math.round(prof / 0.24) * 0.24)
  }
  const ax0 = 1.1, ax1 = 2.5, ay1 = 2.55
  g.add(vox((p) => {
    const [x, y, z] = p
    const top = topAt(x)
    // Megalith plinth: three huge blocks with rune grooves; ashlar above.
    const mega = y < 1.0
    let rel: number, c: number
    if (mega) {
      const mb = x < 1.05 ? 0 : x < 2.55 ? 1 : 2
      const bx0 = [0, 1.05, 2.55][mb], bx1 = [1.05, 2.55, Wd][mb]
      const edge = Math.min(x - bx0, bx1 - x, y + 0.1, 1.0 - y)
      rel = edge < 0.02 ? -0.03 : 0.05 - Math.max(0, 0.06 - edge) * 0.6
      c = shade(pick(C.golem, hash(mb, 1, 1)), 0.9 + noise(x * 3, y * 3, 2) * 0.2)
      const groove = Math.abs(y - 0.5 - 0.08 * Math.sin(x * 9)) < 0.018 || (Math.abs(((x * 2.5) % 1 + 1) % 1 - 0.5) < 0.02 && Math.abs(y - 0.5) < 0.22)
      if (groove && mb !== 1) { rel -= 0.02; c = hash(Math.floor(x * 12), 2, 2) > 0.35 ? C.runeLo : 0x2a3a3a }
    } else {
      const a = ashlar(x, y - 1.0, 5)
      rel = a.rel; c = a.c
    }
    // Broken top: blocks lower and ragged; the wall thins where it fell.
    const thick = 0.5 - clamp01((4.3 - top) / 2.4) * 0.18
    let d = Math.max(z - rel, -thick - z, -x, x - Wd, -y - 0.1, y - top)
    // Golem face carved in the left megalith: proud brow and nose, deep rune-lit eye slots, a slot mouth.
    if (mega && x < 1.05) {
      const fx = x - 0.52, fy = y - 0.5
      const brow = Math.abs(fy - 0.2 + Math.abs(fx) * 0.25) < 0.05 && Math.abs(fx) < 0.36
      const nose = Math.abs(fx) < 0.05 && fy > -0.12 && fy < 0.18
      if (brow || nose) { d -= 0.05; c = shade(C.golem[2], 1.1) }
      const eye = Math.hypot((Math.abs(fx) - 0.19) / 0.11, (fy - 0.08) / 0.045)
      if (eye < 1) { d = Math.max(d, -(z + 0.08)); c = C.rune }
      else if (eye < 1.5) c = shade(c, 0.7)
      const mouth = Math.abs(fy + 0.22) < 0.03 && Math.abs(fx) < 0.2
      if (mouth) { d = Math.max(d, -(z + 0.05)); c = 0x2e2a26 }
      // Moss on the plinth's top edge.
      if (y > 0.9 && noise(x * 8, z * 8, 3) > 0.5) c = pick(C.leaf, noise(x * 9, y, 1))
    }
    const arch = opening(x, y, ax0, ax1, -0.2, ay1, true)
    if (arch < 0) return [Math.max(d, -arch), 0]
    if (d > 0) return [d, 0]
    // Voussoirs round the arch, keystone proud.
    if (arch < 0.2 && y > ay1 - 0.7) {
      const ang = Math.atan2(y - (ay1 - 0.7), x - 1.8)
      const v = Math.floor(ang * 5.5 + 30)
      const key = Math.abs(ang - Math.PI / 2) < 0.1
      return [d - (key ? 0.05 : 0.025), shade(pick(C.stone, hash(v, 3, 3)), v % 2 ? 0.95 : 1.08)]
    }
    const wet = 0.78 + 0.22 * clamp01(y / 1.2)
    const streak = noise(x * 8, 0, 4) > 0.6 && y > top - 1.4 ? 0.82 : 1
    return [d, shade(c, wet * streak)]
  }, [-0.05, -0.12, -0.6], [Wd + 0.05, 4.4, 0.12]))
  // The dark court through the arch, with a far lantern for depth.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = [Math.max(Math.abs(x - 1.8) - 0.9, y - 2.7, -y - 0.1, Math.abs(z + 1.6) - 0.06), 0]
    if (h[0] <= 0) {
      const a = ashlar(x, y, 8, C.stoneDark)
      h = [h[0], shade(a.c, 0.55)]
    }
    const lant = rbox(p, [2.1, 1.5, -1.45], [0.05, 0.07, 0.05], 0.02)
    if (lant < h[0]) h = [lant, C.lantern]
    const step = Math.max(Math.abs(x - 1.8) - 0.75, y - 0.1 - (z < -0.9 ? 0.12 : 0), -y - 0.12, z + 0.3, -1.6 - z)
    if (step < h[0]) h = [step, shade(C.stone[3], 0.6)]
    return h
  }, [0.8, -0.15, -1.7], [2.8, 2.8, -0.25], RES / 2))
  // Rubble at the foot.
  g.add(vox((p) => {
    let h: Hit = MISS
    for (let i = 0; i < 7; i++) {
      const cx = 2.6 + hash(i, 1, 1) * 1.0 - (i > 4 ? 2.4 : 0), cz = 0.15 + hash(i, 2, 1) * 0.35
      const s = 0.09 + hash(i, 3, 1) * 0.11
      const d = rbox(p, [cx, s * 0.8, cz], [s * 1.3, s * 0.8, s], s * 0.35)
      if (d < h[0]) h = [d, shade(pick(C.stone, hash(i, 4, 1)), 0.85)]
    }
    return h
  }, [-0.3, -0.05, 0], [3.9, 0.45, 0.75]))
  // Tree: gnarled trunk out of the wall head, roots down the face, cloud-shelf canopy.
  const base: V3 = [2.55, topAt(2.55), -0.2]
  const trunk: [V3, V3, number, number][] = [
    [base, [2.35, base[1] + 0.6, -0.15], 0.24, 0.18],
    [[2.35, base[1] + 0.6, -0.15], [2.6, base[1] + 1.25, -0.25], 0.18, 0.13],
    [[2.6, base[1] + 1.25, -0.25], [2.2, base[1] + 1.9, -0.3], 0.11, 0.08],
    [[2.45, base[1] + 0.95, -0.2], [3.25, base[1] + 1.5, -0.1], 0.08, 0.05],
    [[2.4, base[1] + 0.7, -0.2], [1.55, base[1] + 1.35, -0.25], 0.08, 0.05],
  ]
  const roots: [V3, V3, number, number][] = [
    [base, [2.95, base[1] - 0.9, 0.08], 0.11, 0.07],
    [[2.95, base[1] - 0.9, 0.08], [3.05, base[1] - 2.0, 0.07], 0.05, 0.03],
    [base, [2.15, base[1] - 1.1, 0.07], 0.1, 0.06],
    [[2.15, base[1] - 1.1, 0.07], [2.5, ay1 + 0.15, 0.08], 0.04, 0.025],
    [base, [2.7, base[1] - 0.5, 0.06], 0.06, 0.03],
  ]
  const blobs: [V3, V3][] = [
    [[2.2, base[1] + 1.95, -0.3], [0.85, 0.42, 0.7]],
    [[3.1, base[1] + 1.55, -0.15], [0.62, 0.32, 0.55]],
    [[1.5, base[1] + 1.45, -0.3], [0.6, 0.3, 0.5]],
    [[2.65, base[1] + 2.35, -0.35], [0.55, 0.3, 0.5]],
    [[1.85, base[1] + 1.15, -0.1], [0.35, 0.2, 0.35]],
  ]
  g.add(vox((p) => {
    const [x, y, z] = p
    let wood = 9
    for (const [a, b, ra, rb] of trunk) {
      const tw = 0.03 * Math.sin(p[1] * 9 + p[0] * 4)
      wood = smin(wood, capsule([x + tw, y, z], a, b, ra, rb)[0], 0.08)
    }
    for (const [a, b, ra, rb] of roots) wood = smin(wood, capsule(p, a, b, ra, rb, [1, 1, 0.6])[0], 0.05)
    let h: Hit = [wood, 0]
    if (wood < 0.02) {
      const ridge = noise(x * 30, y * 6, z * 30)
      h = [wood - (ridge > 0.6 ? 0.008 : 0), shade(pick(C.bark, ridge), 0.8 + ridge * 0.35)]
    }
    // Canopy: lumpy shelves, flat-ish bottoms, leafy perforated surface, light on top.
    let can = 9
    for (const [c, r] of blobs) can = smin(can, ellipsoid(p, c, r), 0.25)
    can += (fbm(x * 3.5, y * 3.5, z * 3.5) - 0.5) * 0.22
    if (can < h[0]) {
      const perf = can > -0.03 && noise(x * 22, y * 22, z * 22) > 0.68
      if (!perf) {
        const up = clamp01((y - base[1] - 1.2) / 1.3)
        const n = fbm(x * 4, y * 4, z * 4)
        h = [can, shade(pick(C.leaf, up * 0.8 + n * 0.4), 0.82 + up * 0.3)]
      }
    }
    return h
  }, [0.8, base[1] - 2.2, -1.1], [3.8, base[1] + 2.8, 0.25]))
  // Hanging vines from the broken top and the arch head.
  g.add(vox((p) => {
    let h = ivy(p, 0.1, 1.05, topAt(0.6) - 0.05, 1.4, 0.06, 11)
    h = U(h, ivy(p, 1.25, 2.3, ay1 + 0.05, 0.75, 0.07, 12))
    return h
  }, [0, 0.2, -0.05], [2.45, 4.4, 0.25]))
  return g
}

// --- Building C: the rickety stack --------------------------------------------------------------
// Rubble-stone base, a wider plank floor cantilevered on struts, a smaller add-on above shifted
// right, an outside stair. Accent: the top room is a visitor's build with an eastern curved eave
// and glazed tiles, paper lanterns on a line, a brass steam flue.
function stack(): THREE.Group {
  const g = new THREE.Group()
  const Wd = 3.3
  g.add(vox((p) => {
    const [x, y, z] = p
    const r = rubble(x, y, 6)
    let d = Math.max(z - r.rel, -0.45 - z, -x, x - Wd, -y - 0.1, y - 1.5)
    const door = opening(x, y, 1.5, 2.2, -0.1, 1.3, false)
    if (door < 0) d = Math.max(d, -(z + 0.18))
    if (d > 0) return [d, 0]
    if (door < 0) {
      const pl = planks(x, y, 14)
      return [d, Math.abs(y - 0.7) < 0.03 ? C.iron : shade(pl.c, 0.85)]
    }
    if (opening(x, y, 1.42, 2.28, -0.1, 1.38, false) < 0) return [d - 0.03, C.wood[1]]
    return [d, shade(r.c, 0.8 + 0.2 * clamp01(y / 1.0))]
  }, [-0.05, -0.12, -0.5], [Wd + 0.05, 1.6, 0.1]))
  const X0 = -0.35, X1 = Wd + 0.3, Y0 = 1.5, Y1 = 3.05, J = 0.45
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Floor beam and struts from the stone face.
    h = U(h, beam(p, [X0, Y0, J * 0.6], [X1, Y0 + 0.02, J * 0.6], 0.08, 50))
    for (const [i, sx] of [0.1, 1.2, 2.5, 3.2].entries()) {
      h = U(h, beam(p, [sx, Y0 - 0.65, 0.02], [sx + 0.02, Y0 - 0.06, J * 0.8], 0.045, 51 + i))
      h = U(h, beam(p, [sx, Y0 - 0.05, -0.2], [sx, Y0 - 0.05, J + 0.05], 0.05, 55 + i))
    }
    // Plank walls, with a patched section and one window (shutter hangs askew).
    const wall = Math.max(z - J + 0.03, J - 0.3 - z, X0 - x, x - X1, Y0 - y, y - Y1)
    if (wall < h[0]) {
      const pl = planks(x, y, 15)
      h = [wall - pl.rel, pl.c]
    }
    const win = opening(x, y, 0.35, 1.0, 2.0, 2.7, false)
    if (win < 0 && z > J - 0.12) h = [Math.max(win, z - J + 0.06), litGlass(x, y, 0.8)]
    const wf = Math.max(opening(x, y, 0.29, 1.06, 1.94, 2.76, false), -win, Math.abs(z - J) - 0.04)
    if (wf < h[0]) h = [wf, C.wood[3]]
    // Askew shutter: rotate about its top hinge.
    const a = 0.22
    const lx = x - 1.12, ly = y - 2.72
    const rx = lx * Math.cos(a) - ly * Math.sin(a), ry = lx * Math.sin(a) + ly * Math.cos(a)
    const sh = rbox([rx, ry, z], [0.15, -0.33, J + 0.05], [0.15, 0.33, 0.015], 0.004)
    if (sh < h[0]) h = [sh, pick(C.wood, Math.floor(rx * 25) % 2 ? 0.1 : 0.5)]
    for (const px of [X0 + 0.04, 1.3, X1 - 0.04]) h = U(h, beam(p, [px, Y0, J + 0.02], [px, Y1, J + 0.02], 0.05, 60 + px * 3))
    h = U(h, beam(p, [X0 - 0.05, Y1, J + 0.02], [X1 + 0.05, Y1 - 0.02, J + 0.02], 0.06, 64))
    // Shed roof over the left part, wooden shingles.
    const run = J + 0.35 - z
    const surf = Y1 + 0.75 - Math.max(0, run) * 0.0 - (z + 0.4) * 0.55
    const shed = Math.max(y - surf, surf - 0.08 - y, X0 - 0.1 - x, x - 1.45, z - J - 0.35, -0.6 - z) * 0.8
    if (shed < h[0]) {
      const row = Math.floor((z + 1) / 0.09)
      const sx = (x + (row % 2) * 0.045) / 0.09
      const fz = ((z + 1) % 0.09) / 0.09
      const gap = sx % 1 < 0.12
      const lost = hash(row, Math.floor(sx), 4) > 0.96
      const mossy = noise(x * 3, z * 3, 7) > 0.66
      const base = mossy ? mix(pick(C.wood, 0.4), C.leaf[1], 0.5) : mix(pick(C.wood, hash(row, Math.floor(sx), 4)), 0x8a7a64, 0.25)
      h = [shed - fz * 0.012, lost ? 0x1e140e : shade(base, (gap ? 0.6 : 0.85) + fz * 0.35)]
    }
    return h
  }, [X0 - 0.2, Y0 - 0.8, -0.65], [X1 + 0.2, Y1 + 0.9, J + 0.45]))
  // The visitor's room: offset right, horizontal boards painted red-brown, curved eaves.
  const A0 = 1.45, A1 = Wd + 0.55, B0 = Y1, B1 = 4.3, K = 0.55
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const wall = Math.max(z - K + 0.03, K - 0.3 - z, A0 - x, x - A1, B0 - y, y - B1)
    if (wall < h[0]) {
      const pl = planks(x, y, 16, true)
      h = [wall - pl.rel, mix(pl.c, 0x6a2a20, 0.45)]
    }
    const lattice = opening(x, y, 1.9, 3.1, 3.35, 4.0, false)
    if (lattice < 0 && z > K - 0.1) {
      const bar = Math.abs(((x * 8) % 1 + 1) % 1 - 0.5) > 0.4 || Math.abs(((y * 8) % 1 + 1) % 1 - 0.5) > 0.4
      h = [Math.max(lattice, z - K + 0.04), bar ? 0x3a1a14 : 0xffd8a0 | GLOW]
    }
    for (const px of [A0 + 0.04, A1 - 0.04]) h = U(h, beam(p, [px, B0, K + 0.02], [px, B1, K + 0.02], 0.055, 70 + px))
    h = U(h, beam(p, [A0 - 0.1, B0 + 0.02, K + 0.03], [A1 + 0.1, B0, K + 0.03], 0.06, 72))
    // Curved eave roof: ridge along x, the eave line lifts toward the corners; glazed tiles, finials.
    const xc = (A0 + A1) / 2, hx = (A1 - A0) / 2 + 0.35
    const zr = -0.1
    const rz = Math.abs(z - zr)
    const ex = clamp01((Math.abs(x - xc) - (hx - 0.6)) / 0.6)
    const lift = 0.28 * ex * ex + 0.18 * Math.pow(clamp01((rz - 0.4) / 0.5), 2)
    const tileRow = Math.floor(rz / 0.11)
    const ridgeY = B1 + 0.75
    const surf = ridgeY - rz * 0.95 + lift + ((rz % 0.11) / 0.11) * 0.025
    const roof = Math.max(y - surf, surf - 0.1 - y, Math.abs(x - xc) - hx, rz - 0.92) * 0.7
    if (roof < h[0]) {
      const c = rz < 0.06 ? 0x2a3a36 : shade(pick(C.glaze, hash(tileRow, Math.floor(x / 0.1), 5)), 0.9 + ((rz % 0.11) / 0.11) * 0.18)
      h = [roof, c]
    }
    for (const sx of [-1, 1]) {
      const fin = capsule(p, [xc + sx * (hx - 0.05), ridgeY - 0.82 + 0.5, 0.82], [xc + sx * (hx + 0.08), ridgeY - 0.82 + 0.72, 0.9], 0.03, 0.018)[0]
      if (fin < h[0]) h = [fin, C.brass]
    }
    const ridge = Math.max(Math.abs(x - xc) - hx + 0.2, Math.hypot(y - ridgeY - 0.03, z - zr) - 0.07)
    if (ridge < h[0]) h = [ridge, 0x2a3a36]
    // Brass steam flue with a cap.
    const flue = Math.max(Math.hypot(x - 3.35, z + 0.25) - 0.06, ridgeY - 0.4 - y, y - ridgeY - 0.55)
    if (flue < h[0]) h = [flue, Math.abs(((y * 6) % 1 + 1) % 1 - 0.5) > 0.44 ? C.brassHi : C.brass]
    const cap = Math.max(Math.hypot(x - 3.35, z + 0.25) - 0.11, Math.abs(y - ridgeY - 0.58) - 0.025)
    if (cap < h[0]) h = [cap, C.brass]
    return h
  }, [A0 - 0.6, B0 - 0.1, -0.8], [A1 + 0.6, B1 + 1.5, K + 0.75]))
  // Ivy down the right of the plank floor and a creeper up the stone base.
  g.add(vox((p) => U(ivy(p, 2.55, X1, Y1 - 0.02, 1.1, J + 0.03, 21), ivy(p, 2.6, Wd, 1.45, 0.7, 0.04, 22)), [2.4, 0.4, -0.05], [X1 + 0.15, Y1 + 0.15, J + 0.2]))
  // Outside stair up the left side to the plank floor, with a rail.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    for (let i = 0; i < 8; i++) {
      const sx = -1.45 + i * 0.16, sy = 0.19 * (i + 1)
      const d = rbox(p, [sx, sy - 0.03, 0.35], [0.1, 0.03, 0.26], 0.008)
      if (d < h[0]) h = [d, shade(pick(C.wood, hash(i, 8, 8)), 0.9 + hash(i, 9, 9) * 0.2)]
    }
    h = U(h, beam(p, [-1.6, 0.05, 0.62], [X0, Y0 + 0.05, 0.62], 0.04, 80))
    h = U(h, beam(p, [-1.6, 0.85, 0.62], [X0, Y0 + 0.85, 0.62], 0.025, 81))
    for (const px of [-1.55, -0.95]) h = U(h, beam(p, [px, 0, 0.62], [px, 0.9 + (px + 1.6) * 1.07, 0.62], 0.03, 82 + px))
    const post = beam(p, [-1.0, 0, 0.1], [-1.0, 0.9, 0.1], 0.05, 85)
    h = U(h, post)
    return [h[0], h[1]]
  }, [-1.75, -0.05, 0.0], [X0 + 0.1, 2.5, 0.72]))
  return g
}

// --- The barge ----------------------------------------------------------------------------------
// Planked hull with sheer (ends ride high), a painted strake, rub rail, a tarp-roped cargo pile,
// crates and barrels, a stub mast with a furled sail, a tiller and a stern lantern.
function barge(): THREE.Group {
  const L = 1.75, B = 0.55
  return vox((p) => {
    const [x, y, z] = p
    const t = x / L
    if (Math.abs(t) > 1.08) return MISS
    const hw = B * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 5)))
    const deck = 0.18 + 0.2 * t * t
    const bottom = -0.32 + 0.22 * t * t
    const k = clamp01((y - bottom) / (deck - bottom))
    const w = hw * (0.72 + 0.28 * Math.sqrt(k))
    let d = Math.max(Math.abs(z) - w, y - deck, bottom - y, Math.abs(t) - 1) * 0.9
    const inner = Math.max(Math.abs(z) - (w - 0.05), deck - 0.33 - y, Math.abs(t) - 0.93)
    if (y > deck - 0.33) d = Math.max(d, -inner)
    let h: Hit = [d, 0]
    if (d <= 0) {
      const strake = Math.floor((y - bottom) / 0.075)
      const seam = ((y - bottom) % 0.075) < 0.01
      const painted = Math.abs(y - (deck - 0.1)) < 0.035
      let c = pick(C.wood, hash(strake, Math.floor(x / 0.6), 2))
      if (painted) c = Math.abs(t) > 0.85 ? C.brass : 0x2e5a5a
      if (y < WATER_Y + 0.62 - 0.55) c = mix(c, 0x2a3a2c, 0.5)
      h = [d, seam ? 0x1a120c : shade(c, 0.85 + hash(strake, Math.floor(x * 9), 3) * 0.2)]
      if (Math.abs(z) > w - 0.04 && y > deck - 0.04) h = [d, shade(C.wood[4], 1.1)]
    }
    // Rub rail.
    const rail = Math.max(Math.abs(Math.abs(z) - w - 0.015) - 0.025, Math.abs(y - deck + 0.02) - 0.03, Math.abs(t) - 0.97)
    if (rail < h[0]) h = [rail, C.wood[3]]
    // Deck floor inside.
    const floor = Math.max(Math.abs(z) - w + 0.04, Math.abs(y - (deck - 0.3)) - 0.02, Math.abs(t) - 0.92)
    if (floor < h[0]) h = [floor, shade(C.wood[2], 0.8)]
    // Cargo: tarp pile with ropes, crates, barrels.
    const tarp = ellipsoid(p, [-0.35, deck - 0.12, 0], [0.62, 0.36, 0.38]) + (fbm(x * 6, y * 6, z * 6) - 0.5) * 0.06
    if (tarp < h[0]) {
      const rope = Math.abs(((x * 3.2) % 1 + 1) % 1 - 0.5) > 0.45
      h = [tarp, rope ? 0x8a6a3a : shade(0x5e5a44, 0.85 + noise(x * 5, y * 5, z * 5) * 0.3)]
    }
    const cr = crate([x - 0.55, y - deck + 0.3, z - 0.15], 0.16, 0.15, 0.16, 3)
    if (cr[0] < h[0]) h = cr
    const cr2 = crate([x - 0.6, y - deck + 0.0, z - 0.12], 0.12, 0.11, 0.12, 5)
    if (cr2[0] < h[0]) h = cr2
    const br = barrel([x - 0.85, y - deck + 0.3, z + 0.22], 0.12, 0.34, 4)
    if (br[0] < h[0]) h = br
    // Mast stub with a furled sail on its yard.
    const mast = capsule(p, [0.25, deck - 0.3, 0], [0.25, deck + 1.3, 0], 0.035, 0.028)[0]
    if (mast < h[0]) h = [mast, C.wood[1]]
    const yard = capsule(p, [0.25, deck + 1.15, -0.45], [0.25, deck + 1.15, 0.45], 0.025, 0.02)[0]
    if (yard < h[0]) h = [yard, C.wood[3]]
    const sail = capsule(p, [0.25, deck + 1.08, -0.4], [0.25, deck + 1.08, 0.4], 0.06, 0.05)[0] + (noise(z * 12, x, 1) - 0.5) * 0.02
    if (sail < h[0]) h = [sail, shade(0xb8a27a, 0.85 + noise(z * 9, y * 9, 2) * 0.2)]
    // Tiller and a lantern on a crook at the stern.
    const tiller = capsule(p, [-L + 0.05, deck + 0.05, 0], [-L + 0.55, deck + 0.2, 0], 0.025, 0.02)[0]
    if (tiller < h[0]) h = [tiller, C.wood[4]]
    const crook = Math.min(capsule(p, [-L + 0.2, deck, 0.3], [-L + 0.2, deck + 0.75, 0.3], 0.018, 0.015)[0], capsule(p, [-L + 0.2, deck + 0.75, 0.3], [-L + 0.38, deck + 0.75, 0.3], 0.015, 0.015)[0])
    if (crook < h[0]) h = [crook, C.iron]
    const lant = rbox(p, [-L + 0.38, deck + 0.6, 0.3], [0.05, 0.07, 0.05], 0.015)
    if (lant < h[0]) h = [lant, Math.abs(y - deck - 0.6) > 0.05 ? C.iron : C.fire]
    return h
  }, [-L - 0.15, -0.36, -B - 0.1], [L + 0.15, 1.55, B + 0.1])
}

// --- Background: the dense dim row behind, coarse and hazed ---------------------------------------
function backRow(z: number, res: number, fade: number, seed: number): void {
  for (let i = 0; i < 11; i++) {
    const w = 1.2 + hash(i, seed, 1) * 1.6
    const hgt = 2.6 + hash(i, seed, 2) * 2.6 + (seed === 2 ? 1.6 : 0)
    const x0 = -9 + i * 1.75 + hash(i, seed, 3) * 0.5
    const kind = Math.floor(hash(i, seed, 6) * 4)
    add(vox((p) => {
      const [x, y] = p
      const cx = w / 2
      // Roof: gable, steep spire, hip, or a broken top with a tree.
      const pitchK = kind === 1 ? 2.6 : 0.9
      const ridge = hgt + (kind === 2 ? 0.4 : w * 0.45 * pitchK / 0.9) - Math.abs(x - cx) * pitchK
      const jetty = Math.floor(y / 1.2) * 0.04
      let d = Math.max(-x - jetty, x - w - jetty, -y, y - (kind === 3 ? hgt - hash(Math.floor(x * 3), i, seed) * 0.8 : ridge), Math.abs(p[2]) - 0.12)
      let c = y > hgt ? pick(C.clay, hash(i, seed, 4)) : pick(C.plaster, hash(i, seed, 5))
      if (kind === 3) {
        const tree = ellipsoid(p, [cx, hgt + 0.5, 0], [w * 0.55, 0.7, 0.3]) + (noise(x * 3, y * 3, i) - 0.5) * 0.3
        if (tree < d) { d = tree; c = pick(C.leaf, noise(x * 2, y * 2, i)) }
        else if (y < hgt) c = pick(C.stone, hash(i, seed, 7))
      }
      if (d > 0) return [d, 0]
      const wx = ((x * 2.2) % 1 + 1) % 1, wy = ((y * 1.1) % 1 + 1) % 1
      const window = y < hgt && wx > 0.38 && wx < 0.62 && wy > 0.4 && wy < 0.68 && y > 0.8 && hash(Math.floor(x * 2.2), Math.floor(y * 1.1), seed + i + 50) > 0.45
      if (window) return [d, hash(Math.floor(x * 2.2), Math.floor(y * 1.1), seed + i) > 0.7 ? 0xc07a38 | GLOW : 0x1e1a18]
      return [d, c]
    }, [-0.4, 0, -0.15], [w + 0.4, hgt + 3.2, 0.15], res, fade), x0, -0.2, z, 0, bgScene)
  }
}


// --- Detail pass: clutter and trim (George 21:09: the references pack far more into each building) ---
const FLOWERS = [0xc84a3a, 0xe0a040, 0x9a5ab0, 0xe8d8b0, 0xd86a6a]
/** Planter box (timber, iron corners) spilling leaves and flowers. Origin at the box's front-bottom centre. */
function windowBox(p: V3, hw: number, seed: number): Hit {
  const [x, y, z] = p
  let h: Hit = MISS
  const box = rbox(p, [0, 0.06, -0.08], [hw, 0.06, 0.08], 0.01)
  if (box < h[0]) h = [box, Math.abs(Math.abs(x) - hw) < 0.02 ? C.iron : shade(C.wood[2], 0.8 + hash(Math.floor(y * 40), seed, 1) * 0.2)]
  const leafy = ellipsoid(p, [0, 0.16, -0.06], [hw * 1.05, 0.12, 0.13]) + (fbm(x * 14, y * 14, z * 14 + seed) - 0.5) * 0.08
  const trail = Math.max(Math.abs(z + 0.0) - 0.04, Math.abs(((x * 9 + seed) % 1 + 1) % 1 - 0.5) - 0.18, y - 0.1, -0.18 - y + noise(x * 9, seed, 0) * 0.12, Math.abs(x) - hw)
  const lf = Math.min(leafy, trail)
  if (lf < h[0] && hash(Math.floor(x * 70), Math.floor(y * 70), Math.floor(z * 70)) < 0.86) {
    const flower = hash(Math.floor(x * 22), Math.floor(y * 22), Math.floor(z * 22) + seed) > 0.72 && y > 0.12
    h = [lf, flower ? pick(FLOWERS, hash(Math.floor(x * 22), seed, 3)) : pick(C.leaf, fbm(x * 6, y * 6, seed) + 0.1)]
  }
  return h
}
/** Railing from x0 to x1 at height hgt, top rail and square balusters every 0.11. Base at y = 0. */
function railing(p: V3, x0: number, x1: number, hgt: number, seed: number): Hit {
  const [x, y, z] = p
  if (x < x0 - 0.05 || x > x1 + 0.05 || y < -0.02 || y > hgt + 0.05 || Math.abs(z) > 0.06) return MISS
  const top = rbox(p, [(x0 + x1) / 2, hgt, 0], [(x1 - x0) / 2 + 0.03, 0.025, 0.035], 0.008)
  const bot = rbox(p, [(x0 + x1) / 2, 0.05, 0], [(x1 - x0) / 2, 0.02, 0.025], 0.005)
  const bx = x0 + Math.round((x - x0) / 0.11) * 0.11
  const bal = rbox(p, [bx, hgt / 2, 0], [0.014, hgt / 2, 0.014], 0.004)
  const d = Math.min(top, bot, bal)
  return [d, d === top ? shade(C.wood[4], 1.05) : shade(pick(C.wood, hash(Math.round(bx * 9), seed, 1)), 0.9)]
}
/** Clothes line between a and b, sagging, with shirts and cloths pegged on it. */
function laundry(p: V3, a: V3, b: V3, seed: number): Hit {
  const [x, y, z] = p
  const t = (x - a[0]) / (b[0] - a[0])
  if (t < -0.02 || t > 1.02) return MISS
  const ly = a[1] + (b[1] - a[1]) * t - 0.28 * Math.sin(Math.PI * clamp01(t))
  const lz = a[2] + (b[2] - a[2]) * t
  let h: Hit = [Math.hypot(y - ly, z - lz) - 0.01, 0xb8a88a]
  const n = 6
  const i = Math.floor(t * n)
  const ct = (i + 0.5) / n
  const cw = 0.07 + hash(i, seed, 1) * 0.06, chh = 0.14 + hash(i, seed, 2) * 0.14
  const cx = a[0] + (b[0] - a[0]) * ct
  const cly = a[1] + (b[1] - a[1]) * ct - 0.28 * Math.sin(Math.PI * ct)
  const sway = 0.02 * Math.sin((y - cly) * 8 + i)
  const cloth = rbox([x, y, z - sway], [cx, cly - chh / 2, lz], [cw, chh / 2, 0.012], 0.006)
  if (cloth < h[0] && hash(i, seed, 4) > 0.15) h = [cloth, shade(pick([0xb8ae98, 0x8a5a4a, 0x5a6a7a, 0xa89068, 0x6a4a5a], hash(i, seed, 3)), 0.85 + (cly - y) * 0.5)]
  return h
}
function sack(p: V3, seed: number): Hit {
  const d = ellipsoid(p, [0, 0.13, 0], [0.13, 0.14, 0.11]) + (noise(p[0] * 20, p[1] * 20, seed) - 0.5) * 0.02
  const tie = capsule(p, [0, 0.24, 0], [0, 0.32, 0], 0.03, 0.04)[0]
  const dd = Math.min(d, tie)
  return [dd, dd === tie ? 0x8a6a3a : shade(0xa08a64, 0.8 + noise(p[0] * 30, p[1] * 30, seed) * 0.3)]
}
function ropeCoil(p: V3): Hit {
  const [x, y, z] = p
  const r = Math.hypot(x, z)
  const layer = Math.floor(y / 0.035)
  if (layer < 0 || layer > 3) return [Math.max(-y, y - 0.14), 0]
  const rr = 0.13 - layer * 0.015
  const d = Math.hypot(r - rr, ((y % 0.035) - 0.0175)) - 0.018
  return [Math.max(d, -y), Math.abs(((Math.atan2(z, x) * 6 + y * 80) % 1 + 1) % 1 - 0.5) > 0.35 ? 0x6a4e2a : 0x9a7a4a]
}
function pot(p: V3, seed: number, big = false): Hit {
  const s = big ? 1.5 : 1
  const [x, y, z] = p
  const r = Math.hypot(x, z)
  const pd = Math.max(r - (0.06 + y * 0.12) * s, -y, y - 0.12 * s)
  let h: Hit = pd < 0 ? [pd, shade(C.clay[2], 0.85 + (y / 0.12) * 0.2)] : [pd, 0]
  const pl = ellipsoid(p, [0, 0.17 * s, 0], [0.09 * s, 0.1 * s, 0.09 * s]) + (fbm(x * 18, y * 18, z * 18 + seed) - 0.5) * 0.05
  if (pl < h[0]) h = [pl, hash(Math.floor(x * 40), Math.floor(y * 40), seed) > 0.85 ? pick(FLOWERS, hash(seed, 1, 1)) : pick(C.leaf, fbm(x * 8, y * 8, seed))]
  return h
}
/** Iron bracket lantern: arm from the wall (-z) and a glowing cage. Origin at the lantern centre. */
function wallLantern(p: V3): Hit {
  const arm = Math.min(capsule(p, [0, 0.14, -0.22], [0, 0.14, 0], 0.012, 0.012)[0], capsule(p, [0, 0.14, 0], [0, 0.08, 0], 0.01, 0.01)[0])
  const cage = rbox(p, [0, 0, 0], [0.05, 0.075, 0.05], 0.012)
  const cap = rbox(p, [0, 0.085, 0], [0.065, 0.015, 0.065], 0.008)
  let h: Hit = [arm, C.iron]
  if (cap < h[0]) h = [cap, C.iron]
  if (cage < h[0]) {
    const frame = Math.abs(Math.abs(p[0]) - 0.045) < 0.012 || Math.abs(Math.abs(p[2]) - 0.045) < 0.012 && Math.abs(p[0]) > 0.035
    h = [cage, frame ? C.iron : C.fire]
  }
  return h
}
/** Hanging shop sign: brass bracket from the wall, two chains, a board with a painted emblem. */
function hangSign(p: V3, emblem: number, board: number): Hit {
  const [x, y, z] = p
  let h: Hit = [capsule(p, [0, 0.42, -0.02], [0, 0.42, 0.5], 0.018, 0.018)[0], C.brass]
  for (const cz of [0.12, 0.42]) {
    const ch = capsule(p, [0, 0.42, cz], [0, 0.28, cz], 0.007, 0.007)[0]
    if (ch < h[0]) h = [ch, C.iron]
  }
  const b = rbox(p, [0, 0.14, 0.27], [0.02, 0.15, 0.2], 0.015)
  if (b < h[0]) {
    const em = Math.hypot((y - 0.14) / 0.08, (z - 0.27) / 0.1) < 1
    const rim = Math.abs(Math.abs(z - 0.27) - 0.18) < 0.02 || Math.abs(Math.abs(y - 0.14) - 0.13) < 0.02
    h = [b, rim ? C.wood[3] : em ? emblem : board]
  }
  void x
  return h
}

function detailPass(): void {
  // Port house (origin -6.6, 0, -0.35): sills and lintels, window boxes, bench, door lantern, sign,
  // gutter and downpipe, dormer balcony with pots, a second chimney and a weathervane.
  add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const sill = rbox(p, [0.875, 0.68, 0.05], [0.47, 0.035, 0.07], 0.012)
    const lintel = rbox(p, [0.875, 1.6, 0.03], [0.48, 0.06, 0.05], 0.01)
    if (sill < h[0]) h = [sill, shade(C.stone[5], 1.05)]
    if (lintel < h[0]) h = [lintel, shade(C.stone[2], 1.0 + (Math.floor((x - 0.4) / 0.19) % 2) * 0.1)]
    h = U(h, windowBox([x - 0.875, y - 0.7, z - 0.2], 0.4, 1))
    h = U(h, windowBox([x - 3.22, y - 2.32, z - (0.26 + 0.2)], 0.26, 2))
    // Bench under the window.
    const seat = rbox(p, [0.85, 0.36, 0.32], [0.5, 0.025, 0.12], 0.008)
    if (seat < h[0]) h = [seat, shade(C.wood[4], 0.95)]
    for (const lx of [0.45, 1.25]) { const leg = rbox(p, [lx, 0.17, 0.32], [0.03, 0.17, 0.09], 0.005); if (leg < h[0]) h = [leg, C.wood[1]] }
    h = U(h, wallLantern([x - 2.38, y - 1.45, z - 0.25]))
    h = U(h, hangSign([x - 1.95, y - 1.4, z - 0.02], C.brassHi, 0x5a2a24))
    // Dormer balcony: plank floor on brackets, railing, pots.
    const floor = rbox(p, [2.75, 3.79, 0.38], [0.66, 0.03, 0.2], 0.008)
    if (floor < h[0]) h = [floor, shade(pick(C.wood, hash(Math.floor(x * 9), 4, 4)), 0.9)]
    for (const bx of [2.2, 3.3]) h = U(h, beam(p, [bx, 3.5, 0.2], [bx, 3.76, 0.55], 0.025, 90 + bx))
    h = U(h, railing([x, y - 3.82, z - 0.56], 2.1, 3.4, 0.3, 5))
    h = U(h, pot([x - 2.3, y - 3.82, z - 0.4], 6))
    h = U(h, pot([x - 3.2, y - 3.82, z - 0.42], 7, true))
    // Second chimney and weathervane.
    const ch2 = Math.max(Math.abs(x - 3.55) - 0.16, Math.abs(z + 0.5) - 0.15, y - 5.35, 4.2 - y)
    if (ch2 < h[0]) h = [ch2, y > 5.25 ? C.stone[5] : pick(C.clay, hash(Math.floor(y / 0.09), Math.floor(x / 0.12), 2))]
    const vane = Math.min(capsule(p, [1.6, 5.3, -1.25], [1.6, 5.9, -1.25], 0.012, 0.01)[0], capsule(p, [1.42, 5.82, -1.25], [1.8, 5.82, -1.25], 0.012, 0.01)[0])
    if (vane < h[0]) h = [vane, C.iron]
    const cock = ellipsoid(p, [1.62, 5.93, -1.25], [0.1, 0.06, 0.012])
    if (cock < h[0]) h = [cock, C.brass]
    return h
  }, [-0.3, 0.0, -1.4], [3.9, 6.1, 0.8]), -6.6, 0, -0.35)
  add(vox((p) => laundry(p, [0, 0.0, 0], [1.25, -0.15, 0.0], 3), [-0.05, -0.7, -0.08], [1.3, 0.05, 0.08]), -3.2, 4.15, 0.12)
  light(0xffa050, 1.1, 1.8, -4.2, 1.6, 0.4)

  // Ruin (origin -2.4, 0, -0.45): rooftop terrace with posts, railing, pergola beams and vines; a grille
  // in the arch; a wall lantern; a notice board on the plinth; corbels; a broken column drum.
  add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const deck = rbox(p, [0.55, 3.62, -0.12], [0.62, 0.03, 0.42], 0.006)
    if (deck < h[0]) h = [deck, shade(pick(C.wood, hash(Math.floor(z * 9), 6, 6)), 0.9)]
    for (const px of [0.0, 1.12]) h = U(h, beam(p, [px, 3.6, 0.26], [px, 4.55, 0.26], 0.035, 100 + px))
    h = U(h, beam(p, [-0.08, 4.52, 0.26], [1.2, 4.55, 0.26], 0.035, 103))
    for (let i = 0; i < 5; i++) h = U(h, beam(p, [0.05 + i * 0.26, 4.6, 0.32], [0.05 + i * 0.26, 4.58, -0.5], 0.022, 110 + i))
    h = U(h, railing([x, y - 3.65, z - 0.28], 0.0, 1.12, 0.32, 7))
    h = U(h, ivy(p, -0.05, 1.2, 4.66, 0.55, 0.3, 31))
    h = U(h, pot([x - 0.3, y - 3.65, z + 0.05], 8, true))
    const lamp = wallLantern([x - 0.85, y - 4.1, z - 0.34])
    if (lamp[0] < h[0]) h = lamp
    // Arch grille (top half), iron bars with a scroll band.
    const ar = opening(x, y, 1.1, 2.5, 1.75, 2.55, true)
    if (ar < 0 && Math.abs(z + 0.3) < 0.015) {
      const bar = Math.abs(((x * 7) % 1 + 1) % 1 - 0.5) > 0.42 || Math.abs(y - 1.8) < 0.02 || Math.abs(Math.hypot(x - 1.8, y - 1.85) - 0.45) < 0.015
      if (bar) h = [-0.005, C.iron]
    }
    h = U(h, wallLantern([x - 0.88, y - 1.9, z - 0.22]))
    // Notice board on the right megalith, papers pinned.
    const nb = rbox(p, [2.98, 0.62, 0.07], [0.3, 0.26, 0.02], 0.008)
    if (nb < h[0]) h = [nb, C.wood[1]]
    for (let i = 0; i < 6; i++) {
      const px = 2.78 + hash(i, 1, 2) * 0.4, py = 0.48 + hash(i, 2, 2) * 0.28
      const pa = rbox(p, [px, py, 0.095], [0.05 + hash(i, 3, 2) * 0.03, 0.065, 0.006], 0.002)
      if (pa < h[0]) h = [pa, shade(0xd8c8a0, 0.85 + hash(i, 4, 2) * 0.2)]
    }
    // Corbels under the broken top, left section.
    for (let i = 0; i < 4; i++) {
      const cb = rbox(p, [0.12 + i * 0.26, 3.12, 0.06], [0.06, 0.08 - Math.max(0, z - 0.04) * 0.5, 0.07], 0.015)
      if (cb < h[0]) h = [cb, shade(C.stone[5], 0.95)]
    }
    // Broken column drum lying at the foot.
    const drum = Math.max(Math.hypot(y - 0.17, z - 0.45) - 0.17, Math.abs(x + 0.15) - 0.22)
    if (drum < h[0]) h = [drum, Math.abs(((Math.atan2(y - 0.17, z - 0.45) * 4) % 1 + 1) % 1 - 0.5) > 0.42 ? C.stone[3] : C.stone[5]]
    return h
  }, [-0.45, 0, -0.65], [3.4, 4.75, 0.7]), -2.4, 0, -0.45)
  light(0xffa050, 0.9, 1.8, -3.25, 1.9, 0.1)
  light(0xffa050, 0.9, 2.2, -3.25, 4.1, 0.2)

  // Stack (origin 2.6, 0, -0.5): terrace on the plank floor with railing, pots, bird cage and lanterns;
  // a pulley beam with a hanging crate; window box; water butt; gutter.
  add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const deck = rbox(p, [2.65, 3.08, 0.72], [1.2, 0.03, 0.2], 0.006)
    if (deck < h[0]) h = [deck, shade(pick(C.wood, hash(Math.floor(x * 9), 7, 7)), 0.92)]
    for (const bx of [1.6, 2.6, 3.7]) h = U(h, beam(p, [bx, 2.7, 0.47], [bx, 3.05, 0.88], 0.025, 120 + bx))
    h = U(h, railing([x, y - 3.1, z - 0.9], 1.5, 3.85, 0.3, 9))
    h = U(h, pot([x - 1.75, y - 3.11, z - 0.72], 11, true))
    h = U(h, pot([x - 3.55, y - 3.11, z - 0.7], 12))
    // Bird cage hanging under the eave.
    const cy = 3.62
    const cr = Math.hypot(x - 2.0, z - 0.95)
    const cage = Math.max(Math.abs(cr - 0.08) - 0.008, Math.abs(y - cy) - 0.1)
    const ribs = Math.floor((Math.atan2(z - 0.95, x - 2.0) + 4) * 3.2) % 2 === 0 || Math.abs(y - cy - 0.09) < 0.012 || Math.abs(y - cy + 0.09) < 0.012
    if (cage < h[0] && ribs) h = [cage, C.brass]
    const dome = Math.max(ellipsoid(p, [2.0, cy + 0.1, 0.95], [0.085, 0.06, 0.085]), cy + 0.1 - y)
    if (dome < h[0]) h = [dome, C.brass]
    const bird = ellipsoid(p, [2.0, cy - 0.02, 0.95], [0.035, 0.03, 0.025])
    if (bird < h[0]) h = [bird, 0xe0c040]
    const hook = capsule(p, [2.0, cy + 0.16, 0.95], [2.0, 4.1, 0.95], 0.006, 0.006)[0]
    if (hook < h[0]) h = [hook, C.iron]
    // Pulley beam out of the top room, rope down to a hanging crate.
    h = U(h, beam(p, [3.6, 4.25, 0.1], [4.25, 4.25, 0.1], 0.045, 130))
    const wheel = Math.max(Math.abs(Math.hypot(x - 4.15, y - 4.13) - 0.05) - 0.015, Math.abs(z - 0.1) - 0.015)
    if (wheel < h[0]) h = [wheel, C.iron]
    const rope = capsule(p, [4.2, 4.1, 0.1], [4.2, 2.55, 0.1], 0.01, 0.01)[0]
    if (rope < h[0]) h = [rope, 0x9a7a4a]
    h = U(h, crate([x - 4.2, y - 2.25, z - 0.1], 0.16, 0.14, 0.14, 13))
    // Window box under the floor-2 window, a gutter and a water butt.
    h = U(h, windowBox([x - 0.68, y - 1.88, z - 0.62], 0.36, 14))
    h = U(h, barrel([x - 3.55, y, z - 0.25], 0.2, 0.55, 15))
    return h
  }, [-0.5, 0, -0.1], [4.45, 4.35, 1.1]), 2.6, 0, -0.5)
  light(0xffa050, 0.8, 1.8, 4.6, 3.4, 0.6)

  // Street clutter: sacks by the port house, rope coils and fish baskets on the quay, a handcart.
  add(vox((p) => {
    let h: Hit = MISS
    const sacks: [number, number, number][] = [[-3.05, 0, 0.45], [-2.85, 0, 0.62], [-2.95, 0.22, 0.52]]
    for (const [i, [sx, sy, sz]] of sacks.entries()) h = U(h, sack([p[0] - sx, p[1] - sy, p[2] - sz], i))
    h = U(h, ropeCoil([p[0] + 1.6, p[1], p[2] - 2.42]))
    h = U(h, ropeCoil([p[0] - 4.7, p[1], p[2] - 2.38]))
    for (const [i, bx] of [0.35, 0.62].entries()) {
      const r = Math.hypot(p[0] - bx, p[2] - 2.35)
      const bk = Math.max(r - 0.13 - p[1] * 0.1, -p[1], p[1] - 0.16, -(r - 0.11 - p[1] * 0.1) + (p[1] < 0.02 ? 9 : 0))
      if (bk < h[0]) h = [bk, Math.abs(((Math.atan2(p[2] - 2.35, p[0] - bx) * 5 + p[1] * 30) % 1 + 1) % 1 - 0.5) > 0.3 ? 0x8a6a3a : 0x6a4e2a]
      const fish = ellipsoid(p, [bx, 0.13, 2.35], [0.1, 0.03, 0.04 + i * 0.02])
      if (fish < h[0]) h = [fish, i ? 0x8a9aa0 : 0xa0a8a8]
    }
    // Handcart: plank bed, two spoked wheels, handles.
    const bed = rbox(p, [-6.05, 0.42, 1.35], [0.4, 0.04, 0.26], 0.01)
    if (bed < h[0]) h = [bed, shade(C.wood[2], 0.9)]
    const sides = Math.max(rbox(p, [-6.05, 0.53, 1.35], [0.4, 0.09, 0.26], 0.01), -rbox(p, [-6.05, 0.56, 1.35], [0.37, 0.1, 0.23], 0.01))
    if (sides < h[0]) h = [sides, shade(C.wood[0], 0.95)]
    for (const wz of [1.06, 1.64]) {
      const wr = Math.hypot(p[0] + 6.05, p[1] - 0.26)
      const wheel = Math.max(Math.abs(wr - 0.24) - 0.025, Math.abs(p[2] - wz) - 0.025)
      const spoke = Math.max(wr - 0.24, Math.abs(p[2] - wz) - 0.015, Math.abs(((Math.atan2(p[1] - 0.26, p[0] + 6.05) * 6 / Math.PI) % 1 + 1) % 1 - 0.5) * wr - 0.015)
      const dw = Math.min(wheel, spoke)
      if (dw < h[0]) h = [dw, dw === wheel ? C.iron : C.wood[3]]
    }
    h = U(h, beam(p, [-5.65, 0.45, 1.2], [-5.05, 0.3, 1.2], 0.025, 140))
    h = U(h, beam(p, [-5.65, 0.45, 1.5], [-5.05, 0.3, 1.5], 0.025, 141))
    h = U(h, sack([p[0] + 6.1, p[1] - 0.46, p[2] - 1.35], 9))
    return h
  }, [-6.5, 0, 0.3], [0.8, 0.7, 2.6]), 0, 0, 0)
}

/** Striped cloth awning on two iron arms, scalloped edge. Origin: wall top-centre, sloping out along +z. */
function awning(p: V3, hw: number, out: number, drop: number, stripes: [number, number]): Hit {
  const [x, y, z] = p
  if (z < -0.02 || z > out + 0.05 || Math.abs(x) > hw + 0.04) return MISS
  const t = clamp01(z / out)
  const sy = -drop * t - 0.02 * Math.sin(Math.PI * t)
  const scallop = z > out - 0.06 ? 0.03 * Math.abs(Math.sin(x * 22)) : 0
  const d = Math.max(Math.abs(y - sy) - 0.012, Math.abs(x) - hw, z - out - scallop, -z) * 0.8
  let h: Hit = d < 0 ? [d, shade(Math.floor((x + hw) / 0.12) % 2 ? stripes[0] : stripes[1], 0.85 + (1 - t) * 0.2)] : [d, 0]
  for (const sx of [-hw + 0.03, hw - 0.03]) {
    const arm = capsule(p, [sx, -0.02, 0], [sx, -drop, out], 0.01, 0.01)[0]
    if (arm < h[0]) h = [arm, C.iron]
  }
  return h
}
function cat(p: V3): Hit {
  let d = ellipsoid(p, [0, 0.07, 0], [0.1, 0.06, 0.06])
  d = smin(d, ellipsoid(p, [0.09, 0.13, 0.0], [0.045, 0.045, 0.045]), 0.03)
  const ears = Math.min(capsule(p, [0.08, 0.16, 0.025], [0.085, 0.2, 0.025], 0.015, 0.004)[0], capsule(p, [0.08, 0.16, -0.025], [0.085, 0.2, -0.025], 0.015, 0.004)[0])
  const tail = capsule(p, [-0.09, 0.06, 0], [-0.16, 0.0, 0.08], 0.015, 0.012)[0]
  const dd = Math.min(d, ears, tail)
  const eye = Math.hypot(p[0] - 0.125, p[1] - 0.14, Math.abs(p[2]) - 0.02) < 0.012
  return [dd, eye ? 0xe8d040 | GLOW : 0x3a3230]
}
/** Iron ladder down the quay wall into the water. Origin at its top. */
function ladder(p: V3, len: number): Hit {
  const [x, y, z] = p
  if (y > 0.05 || y < -len) return MISS
  const rails = Math.min(Math.hypot(Math.abs(x) - 0.16, z) - 0.015, 9)
  const rungY = Math.round(y / 0.2) * 0.2
  const rung = Math.max(Math.hypot(y - rungY, z) - 0.012, Math.abs(x) - 0.16)
  const d = Math.min(rails, rung)
  return [d, y < -len + 0.3 ? C.rust : C.ironHi]
}
function bucket(p: V3): Hit {
  const r = Math.hypot(p[0], p[2])
  const d = Math.max(r - 0.075 - p[1] * 0.12, -p[1], p[1] - 0.16)
  const handle = Math.abs(Math.hypot(p[0], p[1] - 0.16) - 0.08) - 0.008
  if (Math.max(handle, Math.abs(p[2]) - 0.008, 0.16 - p[1]) < Math.min(d, 0)) return [Math.max(handle, Math.abs(p[2]) - 0.008), C.iron]
  const band = Math.abs(p[1] - 0.03) < 0.012 || Math.abs(p[1] - 0.13) < 0.012
  return [d, band ? C.iron : shade(C.wood[2], 0.9)]
}

function detailPass2(): void {
  // Port house: door hood, stone steps, potted plants either side, a hanging basket, a cat on the sill,
  // shutters for the ground window, herbs drying under the jetty.
  add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = tileRoof(p, 2.35, 3.55, -0.05, 1.98, 0.45, 0.55, 17, C.clay, 0)
    if (z < 0.0 || y < 1.7) h = MISS
    for (const bx of [2.45, 3.45]) h = U(h, beam(p, [bx, 1.62, 0.0], [bx, 1.86, 0.35], 0.022, 150 + bx))
    for (let i = 0; i < 2; i++) {
      const st = rbox(p, [2.95, 0.04 + i * 0.08, 0.16 - i * 0.12], [0.5 - i * 0.06, 0.04, 0.12], 0.012)
      if (st < h[0]) h = [st, shade(C.stone[i ? 2 : 5], 0.95 + hash(Math.floor(x * 7), i, 1) * 0.1)]
    }
    h = U(h, pot([x - 2.3, y, z - 0.25], 21, true))
    h = U(h, pot([x - 3.62, y, z - 0.22], 22, true))
    h = U(h, pot([x - 3.75, y, z - 0.42], 23))
    // Hanging basket under the jetty, on three chains.
    const bk = Math.max(ellipsoid(p, [2.05, 1.62, 0.35], [0.12, 0.08, 0.12]), y - 1.64)
    if (bk < h[0]) h = [bk, 0x6a4e2a]
    const bl = ellipsoid(p, [2.05, 1.62, 0.35], [0.15, 0.1, 0.15]) + (fbm(x * 16, y * 16, z * 16) - 0.5) * 0.07
    if (bl < h[0] && y > 1.6) h = [bl, hash(Math.floor(x * 30), Math.floor(y * 30), Math.floor(z * 30)) > 0.75 ? pick(FLOWERS, hash(Math.floor(x * 30), 2, 2)) : pick(C.leaf, fbm(x * 7, y * 7, 3))]
    const chn = capsule(p, [2.05, 1.66, 0.35], [2.05, 1.85, 0.3], 0.006, 0.006)[0]
    if (chn < h[0]) h = [chn, C.iron]
    h = U(h, cat([x - 1.15, y - 0.8, z - 0.2]))
    // Shutters folded open beside the ground window.
    for (const [sx, a] of [[0.3, 1], [1.45, -1]] as [number, number][]) {
      const sh = rbox(p, [sx, 1.12, 0.05], [0.13, 0.38, 0.015], 0.005)
      if (sh < h[0]) h = [sh, Math.abs(y - 0.9) < 0.025 || Math.abs(y - 1.35) < 0.025 ? C.iron : shade(0x3e5a52, 0.85 + hash(Math.floor((x - sx * a) * 25), 3, 3) * 0.2)]
    }
    // Herbs drying on a rod under the jetty.
    const rod = capsule(p, [0.15, 1.83, 0.3], [0.75, 1.83, 0.3], 0.01, 0.01)[0]
    if (rod < h[0]) h = [rod, C.wood[3]]
    for (let i = 0; i < 5; i++) {
      const hx = 0.2 + i * 0.13
      const bunch = Math.max(capsule(p, [hx, 1.82, 0.3], [hx + (hash(i, 1, 1) - 0.5) * 0.04, 1.62, 0.3], 0.01, 0.045)[0], 0) + (noise(x * 40, y * 40, i) - 0.5) * 0.015
      if (bunch < h[0]) h = [bunch, i % 2 ? 0x6a7a3a : 0x8a7a4a]
    }
    return h
  }, [0.0, 0, -0.1], [3.95, 2.05, 0.65]), -6.6, 0, -0.35)

  // Ruin: a candle shrine in a niche, a banner from the terrace, birds on the wall head, moss rubble.
  add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const niche = Math.max(opening(x, y, 2.75, 3.15, 1.25, 1.75, true), -z - 0.02, z - 0.12)
    const sill = rbox(p, [2.95, 1.22, 0.05], [0.24, 0.03, 0.08], 0.01)
    if (sill < h[0]) h = [sill, shade(C.stone[5], 1.05)]
    if (niche < 0 && z > -0.04 && z < 0.0) h = [Math.max(niche, z), 0x3a3028]
    for (let i = 0; i < 4; i++) {
      const cx = 2.82 + i * 0.09, ch = 0.06 + hash(i, 5, 5) * 0.08
      const cnd = Math.max(Math.hypot(x - cx, z - 0.04) - 0.018, 1.25 - y, y - 1.25 - ch)
      if (cnd < h[0]) h = [cnd, 0xe8dcc0]
      const fl = ellipsoid(p, [cx, 1.27 + ch, 0.04], [0.012, 0.025, 0.012])
      if (fl < h[0]) h = [fl, C.fireHi]
    }
    const icon = rbox(p, [2.95, 1.5, -0.01], [0.07, 0.11, 0.01], 0.01)
    if (icon < h[0]) h = [icon, C.brass]
    // Banner hanging from the terrace railing.
    const bn = Math.max(Math.abs(x - 0.55) - 0.2 + (y < 3.0 ? Math.abs(x - 0.55) * 0 : 0), Math.abs(z - 0.32 - 0.02 * Math.sin(y * 9)) - 0.012, y - 3.6, 2.7 + Math.abs(x - 0.55) * 0.6 - y)
    if (bn < h[0]) h = [bn, Math.abs(x - 0.55) > 0.15 ? 0x6a2a20 : Math.abs(y - 3.2) < 0.07 && Math.abs(x - 0.55) < 0.07 ? C.brassHi : 0x8a3a2a]
    // Birds on the broken wall head.
    for (const [bx, by] of [[1.6, 3.35], [1.78, 3.38]] as [number, number][]) {
      const bd = Math.min(ellipsoid(p, [bx, by + 0.04, -0.1], [0.05, 0.035, 0.03]), ellipsoid(p, [bx + 0.045, by + 0.075, -0.1], [0.022, 0.022, 0.022]))
      if (bd < h[0]) h = [bd, 0xd8d4c8]
    }
    // Moss-capped rubble at the right foot.
    const rb = rbox(p, [3.25, 0.1, 0.3], [0.14, 0.1, 0.12], 0.04)
    if (rb < h[0]) h = [rb, y > 0.16 && noise(x * 20, z * 20, 2) > 0.45 ? C.leaf[2] : C.stone[3]]
    return h
  }, [0.3, 0, -0.1], [3.45, 3.65, 0.4]), -2.4, 0, -0.45)

  // Stack: striped awning over the door with a stall of jars, drying fish on a rack, wind chimes,
  // a steam puff from the brass flue.
  add(vox((p) => {
    const [x, y, z] = p
    let h = awning([x - 1.85, y - 1.42, z - 0.02], 0.55, 0.55, 0.25, [0x8a3a2a, 0xc8b08a])
    const tb = rbox(p, [1.1, 0.5, 0.32], [0.28, 0.03, 0.16], 0.008)
    if (tb < h[0]) h = [tb, C.wood[4]]
    for (const lx of [0.86, 1.34]) { const lg = rbox(p, [lx, 0.24, 0.32], [0.025, 0.24, 0.12], 0.004); if (lg < h[0]) h = [lg, C.wood[1]] }
    for (let i = 0; i < 6; i++) {
      const jx = 0.9 + (i % 3) * 0.17, jz = 0.24 + Math.floor(i / 3) * 0.14
      const jr = Math.hypot(x - jx, z - jz)
      const jh = 0.1 + hash(i, 7, 7) * 0.06
      const jar = Math.max(jr - 0.045, 0.53 - y, y - 0.53 - jh)
      if (jar < h[0]) h = [jar, y > 0.53 + jh - 0.02 ? 0x8a6a3a : pick([0x4a7a6a, 0x9a6a3a, 0x6a4a7a, 0xb89a5a], hash(i, 8, 8))]
    }
    // Fish drying rack against the base.
    h = U(h, beam(p, [2.5, 1.25, 0.12], [3.2, 1.25, 0.12], 0.018, 160))
    for (let i = 0; i < 5; i++) {
      const fx = 2.58 + i * 0.14
      const fish = Math.min(ellipsoid(p, [fx, 1.06, 0.12], [0.03, 0.12, 0.018]), capsule(p, [fx, 0.92, 0.12], [fx + 0.03, 0.86, 0.12], 0.025, 0.002)[0])
      if (fish < h[0]) h = [fish, shade(0x9aa0a0, 0.8 + hash(i, 9, 9) * 0.3)]
    }
    // Wind chimes on the terrace eave.
    for (let i = 0; i < 4; i++) {
      const cx = 3.15 + i * 0.05
      const ch = capsule(p, [cx, 3.95, 0.86], [cx, 3.75 - i * 0.03, 0.86], 0.008, 0.008)[0]
      if (ch < h[0]) h = [ch, C.brassHi]
    }
    // Steam from the flue.
    const steam = Math.min(ellipsoid(p, [3.35, 5.95, -0.25], [0.12, 0.1, 0.1]), ellipsoid(p, [3.5, 6.12, -0.25], [0.16, 0.12, 0.12]), ellipsoid(p, [3.7, 6.3, -0.25], [0.2, 0.13, 0.14])) + (noise(x * 10, y * 10, z * 10) - 0.5) * 0.06
    if (steam < h[0]) h = [steam, shade(0xb8bcc8, 0.75 + (y - 5.9) * 0.6)]
    return h
  }, [0.7, 0, -0.45], [4.0, 6.5, 0.95]), 2.6, 0, -0.5)

  // Quay: ladder into the water, buckets, an oar, a lobster pot, mooring ring, leaves under the tree.
  add(vox((p) => {
    const [x, y, z] = p
    let h = ladder([x + 2.0, y - 0.02, z - QUAY_Z - 0.02], 0.8)
    h = U(h, bucket([x - 2.3, y, z - 2.3]))
    h = U(h, bucket([x - 2.48, y, z - 2.42]))
    h = U(h, beam(p, [-0.8, 0.02, 2.0], [0.3, 0.35, 1.7], 0.02, 170))
    const blade = rbox(p, [0.36, 0.37, 1.69], [0.12, 0.012, 0.05], 0.008)
    if (blade < h[0]) h = [blade, C.wood[4]]
    const lp = Math.max(Math.hypot(y - 0.15, z - 2.35) - 0.15, Math.abs(x - 5.0) - 0.25, -y)
    if (lp < h[0] && (Math.abs(((x * 12) % 1 + 1) % 1 - 0.5) > 0.38 || Math.abs(Math.hypot(y - 0.15, z - 2.35) - 0.14) < 0.012)) h = [lp, 0x7a5a3a]
    const ring = Math.max(Math.abs(Math.hypot(x - 3.0, y + 0.18) - 0.07) - 0.012, Math.abs(z - QUAY_Z - 0.02) - 0.012)
    if (ring < h[0]) h = [ring, C.rust]
    // Fallen leaves on the setts under the tree.
    if (x > -1.6 && x < 1.0 && z > 0.0 && z < 1.4 && y < 0.07) {
      const lf = hash(Math.floor(x * 30), Math.floor(z * 30), 9)
      if (lf > 0.93 && noise(x * 2, z * 2, 4) > 0.45) h = U(h, [Math.max(y - 0.055 - hash(Math.floor(x * 30), 1, 1) * 0.02, 0.02 - y), pick([...C.leafWarm, C.leaf[3]], lf * 7 % 1)])
    }
    return h
  }, [-2.3, -0.85, 0.0], [5.4, 0.45, QUAY_Z + 0.12]), 0, 0, 0)
}

// --- Assemble -----------------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0x7a88a8, 0x5a4028, 1.25))
const moon = new THREE.DirectionalLight(0x8a9cc8, 0.8)
moon.position.set(-6, 8, 7)
moon.castShadow = true
moon.shadow.mapSize.set(4096, 4096)
moon.shadow.bias = -0.0006
Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 9, bottom: -6, far: 40 })
scene.add(moon)
const warm = new THREE.DirectionalLight(0xff9a50, 0.32)
warm.position.set(5, 3, -4)
scene.add(warm)

add(vox(street, [STREET_X0, WATER_Y - 0.25, -0.6], [STREET_X1, 0.1, QUAY_Z + 0.05]), 0, 0, 0)
const water = new THREE.Mesh(new THREE.PlaneGeometry(18, 4), new THREE.MeshStandardMaterial({ color: 0x1a3440, roughness: 0.18, metalness: 0.3 }))
water.rotation.x = -Math.PI / 2
add(water, 0, WATER_Y, QUAY_Z + 2)
// Lamp reflections and ripples on the water as glow slivers.
add(vox((p) => {
  const [x, y, z] = p
  if (Math.abs(y) > 0.006) return [Math.abs(y) - 0.006, 0]
  for (const lx of [-3.1, 0.25, 3.9]) {
    const zz = z - QUAY_Z
    const r = Math.abs(x - lx + (noise(zz * 8, lx, 1) - 0.5) * 0.1) < 0.1 * (1 - zz / 1.8) && zz > 0.05 && zz < 1.7 && Math.abs(((zz * 9) % 1 + 1) % 1 - 0.5) < 0.2
    if (r) return [-0.001, 0xffb060 | GLOW]
  }
  const rip = noise(x * 2, z * 6, 1) > 0.7 && Math.abs(((z * 11 + noise(x, z, 2)) % 1 + 1) % 1 - 0.5) < 0.05
  return rip ? [-0.001, 0x3e6670] : [0.01, 0]
}, [-7, -0.01, QUAY_Z], [7.6, 0.01, QUAY_Z + 1.8]), 0, WATER_Y + 0.005, 0)

const A = add(portHouse(), -6.6, 0, -0.35)
const Bv = add(ruin(), -2.4, 0, -0.45)
const Cv = add(stack(), 2.6, 0, -0.5)
void A; void Bv; void Cv
add(barge(), 1.0, WATER_Y + 0.24, QUAY_Z + 0.85)
light(0xffa050, 1.6, 2.6, -0.45, WATER_Y + 1.2, QUAY_Z + 1.2)
light(0x8a9cc8, 0.8, 4, 1.5, 1.5, QUAY_Z + 2.5)
backRow(-3.4, 24, 0.42, 1)
backRow(-6.5, 14, 0.62, 2)
// Distant mass: a massive old basilica dome and towers, very coarse, deep in haze.
add(vox((p) => {
  const [x, y, z] = p
  let d = rbox(p, [0, 3.5, 0], [3.4, 3.5, 2], 0.1)
  d = Math.min(d, ellipsoid(p, [0, 7, 0], [2.4, 2.4, 2.4]))
  for (const sx of [-2.9, 2.9]) d = Math.min(d, rbox(p, [sx, 6, 0], [0.7, 6, 0.7], 0.1), Math.hypot(x - sx, z) - 0.8 * Math.max(0, 1 - (y - 12) / 3) + (y < 12 ? 99 : 0))
  return [d, 0xc8a080]
}, [-4, 0, -2.5], [4, 15.2, 2.5], 4, 0.72), 1.0, -1, -30, 0, bgScene).scale.setScalar(1.6)

// Street props: fire lamps on posts, quay bollards with rope, barrels and crates.
function lampPost(x: number, z: number, seed: number): void {
  add(vox((p) => {
    let h = beam(p, [0, 0, 0], [0, 1.6, 0], 0.045, seed)
    h = U(h, beam(p, [0, 1.55, 0], [0.32, 1.6, 0], 0.03, seed + 1))
    h = U(h, beam(p, [0, 1.3, 0], [0.22, 1.56, 0], 0.02, seed + 2))
    const hook = capsule(p, [0.3, 1.6, 0], [0.3, 1.45, 0], 0.012, 0.012)[0]
    if (hook < h[0]) h = [hook, C.iron]
    const f = fireCage([p[0] - 0.3, p[1] - 1.3, p[2]], seed)
    if (f[0] < h[0]) h = f
    const foot = rbox(p, [0, 0.06, 0], [0.09, 0.06, 0.09], 0.02)
    if (foot < h[0]) h = [foot, C.stone[3]]
    return h
  }, [-0.15, 0, -0.15], [0.45, 1.7, 0.15]), x, 0, z)
  light(0xff9a48, 3.2, 4.2, x + 0.3, 1.5, z + 0.1, true)
}
lampPost(-3.4, 2.45, 1)
lampPost(-0.05, 2.45, 2)
lampPost(3.6, 2.45, 3)
add(vox((p) => {
  let h: Hit = MISS
  for (const [i, bx] of [-5.3, 1.5, 5.9].entries()) {
    const d = Math.max(Math.hypot(p[0] - bx, p[2]) - 0.1 + (p[1] > 0.28 ? 0.02 : 0), p[1] - 0.34, -p[1])
    if (d < h[0]) h = [d, p[1] > 0.32 ? C.ironHi : C.iron]
    const rope = Math.abs(Math.hypot(p[0] - bx, p[2]) - 0.11) - 0.02
    if (Math.max(rope, Math.abs(p[1] - 0.2) - 0.03) < h[0] && i === 1) h = [Math.max(rope, Math.abs(p[1] - 0.2) - 0.03), 0x8a6a3a]
  }
  return h
}, [-5.5, 0, -0.15], [6.1, 0.36, 0.15]), 0, 0, QUAY_Z - 0.25)
add(vox((p) => {
  let h = barrel(p, 0.17, 0.48, 1)
  h = U(h, barrel([p[0] - 0.36, p[1], p[2] + 0.05], 0.16, 0.45, 2))
  h = U(h, crate([p[0] + 0.45, p[1], p[2] - 0.05], 0.2, 0.18, 0.18, 3))
  h = U(h, crate([p[0] + 0.42, p[1] - 0.36, p[2] - 0.05], 0.14, 0.12, 0.14, 4))
  return h
}, [-0.7, 0, -0.3], [0.7, 0.62, 0.3]), -4.0, 0, 0.35)
add(vox((p) => {
  let h = crate(p, 0.22, 0.2, 0.2, 7)
  h = U(h, barrel([p[0] + 0.45, p[1], p[2]], 0.16, 0.44, 8))
  return h
}, [-0.3, 0, -0.3], [0.7, 0.45, 0.3]), 5.4, 0, 0.45)
// Paper lanterns on a line from the ruin's broken wall to the stack's top room.
add(vox((p) => {
  const [x, y, z] = p
  const sag = (t: number): number => 3.7 - 1.0 * Math.sin(Math.PI * t)
  const t = clamp01((x + 0.4) / 5.0)
  let h: Hit = [Math.hypot(y - sag(t), z) - 0.012, 0x2a2018]
  for (let i = 1; i < 6; i++) {
    const lt = i / 6
    const lx = -0.4 + lt * 5.0, ly = sag(lt) - 0.2
    const d = ellipsoid(p, [lx, ly, 0], [0.09, 0.12, 0.09])
    if (d < h[0]) {
      const rib = Math.abs(((y - ly) * 30 % 1 + 1) % 1 - 0.5) > 0.4
      h = [d, rib ? 0x8a2a1a | GLOW : i % 2 ? C.lantern : 0xffc060 | GLOW]
    }
  }
  return h
}, [-0.45, 2.4, -0.05], [4.65, 3.8, 0.05]), 0, 0, 0.35)
light(0xff7a3a, 1.6, 3.0, 2.1, 2.6, 0.6)
// Hanging sign on the stack: brass bracket, board with a painted kettle.
add(vox((p) => {
  const [x, y, z] = p
  let h = capsule(p, [0, 0.4, 0], [0.55, 0.4, 0], 0.02, 0.02)
  let hit: Hit = [h[0], C.brass]
  const board = rbox(p, [0.32, 0.12, 0], [0.22, 0.17, 0.02], 0.02)
  if (board < hit[0]) {
    const kettle = Math.hypot((x - 0.32) / 0.1, (y - 0.1) / 0.07) < 1 || (Math.abs(x - 0.45) < 0.04 && Math.abs(y - 0.13) < 0.015)
    hit = [board, kettle ? C.brassHi : Math.abs(Math.abs(x - 0.32) - 0.19) < 0.02 || Math.abs(Math.abs(y - 0.12) - 0.14) < 0.02 ? C.wood[3] : 0x3a5a52]
  }
  for (const cx of [0.15, 0.49]) {
    const ch = capsule(p, [cx, 0.4, 0], [cx, 0.28, 0], 0.008, 0.008)[0]
    if (ch < hit[0]) hit = [ch, C.iron]
  }
  void z
  return hit
}, [-0.05, -0.1, -0.05], [0.6, 0.45, 0.05]), 2.25, 1.0, 0.35).rotation.y = -Math.PI / 2 + 0.0

// Window and door glow onto the street.
light(0xffa050, 1.4, 2.6, -5.5, 1.2, 0.5)
light(0xffa050, 1.3, 2.6, -5.2, 2.8, 0.8)
light(0x7ae8e0, 0.9, 2.0, -3.2, 1.3, 0.4)
light(0x7ae8e0, 0.5, 1.6, -1.9, 0.6, 0.4)
light(0xffa050, 1.2, 2.4, 3.3, 2.3, 0.9)
light(0xffc070, 1.0, 2.4, 4.6, 3.8, 0.9)
light(0xff8a40, 2.2, 2.4, -0.4, 1.5, -1.0)
light(0xffa050, 1.6, 3.2, -1.2, 2.0, 1.2)
light(0xffb060, 1.2, 3.5, 0.2, 5.6, 1.0)

if (DETAIL) { detailPass(); detailPass2() }

// Heroes for scale: the goblin by the port house, a human by the stack.
const gob = buildGoblin()
pose(gob, IDLE, -0.01)
add(gob.root, -2.95, 0.02, 1.25, 0.35)
const hum = buildHuman()
for (const [k, r] of Object.entries(HUMAN_IDLE)) if (r && hum.j[k]) hum.j[k].rotation.set(r[0], r[1], r[2])
add(hum.root, 1.5, 0.02, 1.45, -0.3)


// --- Baked lighting ---------------------------------------------------------------------------------
// The buildings never move, so light them once: sky visibility (soft occlusion), one bounce of
// coloured light off nearby surfaces, the moon with ray-traced shadow, and every lamp and window light
// with its own shadow ray, all stored in vertex colours (HDR) on an unlit material. Characters stay
// live-lit; a shadow catcher on the street keeps their moon shadows. In the game this would run per
// building look at build time (or in a worker) and be cached.
function bake(): void {
  const t0 = performance.now()
  scene.updateMatrixWorld(true)
  const R = 20
  const X0 = -9, Y0 = -1.2, Z0 = -2.5, NX = 18 * R, NY = 9 * R, NZ = 7.5 * R
  const occ = new Uint8Array(NX * NY * NZ)
  const alb = new Float32Array(NX * NY * NZ * 3)
  const cell = (x: number, y: number, z: number): number => {
    const i = Math.floor((x - X0) * R), j = Math.floor((y - Y0) * R), k = Math.floor((z - Z0) * R)
    if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return -1
    return i + NX * (j + NY * k)
  }
  const meshes: THREE.Mesh[] = []
  scene.traverse((o) => { if (o instanceof THREE.Mesh && (o.material === solidMat) && o.geometry.getAttribute('color')) meshes.push(o) })
  const v = new THREE.Vector3()
  // Occupancy from quad centres (shells are enough: steps are shorter than a cell).
  for (const m of meshes) {
    const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute
    const col = m.geometry.getAttribute('color') as THREE.BufferAttribute
    for (let q4 = 0; q4 < pos.count; q4 += 4) {
      v.set((pos.getX(q4) + pos.getX(q4 + 2)) / 2, (pos.getY(q4) + pos.getY(q4 + 2)) / 2, (pos.getZ(q4) + pos.getZ(q4 + 2)) / 2).applyMatrix4(m.matrixWorld)
      const c = cell(v.x, v.y, v.z)
      if (c < 0) continue
      occ[c] = 1
      alb[c * 3] = col.getX(q4); alb[c * 3 + 1] = col.getY(q4); alb[c * 3 + 2] = col.getZ(q4)
    }
  }
  const blocked = (o: THREE.Vector3, d: THREE.Vector3, len: number, step = 0.045): number => {
    for (let t = step; t < len; t += step) {
      const c = cell(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)
      if (c >= 0 && occ[c]) return c
    }
    return -1
  }
  // Fixed cosine-ish hemisphere directions around +y; rotated onto each face normal.
  const DIRS: THREE.Vector3[] = []
  const N_RAYS = 20
  for (let i = 0; i < N_RAYS; i++) {
    const u = (i + 0.5) / N_RAYS, phi = i * 2.399963
    const r = Math.sqrt(u)
    DIRS.push(new THREE.Vector3(Math.cos(phi) * r, Math.sqrt(1 - u), Math.sin(phi) * r))
  }
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const sky = new THREE.Color(0x5c6c96).multiplyScalar(0.4)
  const groundBounce = new THREE.Color(0x3a2a1c).multiplyScalar(0.35)
  const moonDir = new THREE.Vector3(-6, 8, 7).normalize()
  const moonC = new THREE.Color(0x8a9cc8).multiplyScalar(0.48)
  const cache = new Map<number, [number, number, number]>()
  const o = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3(), l = new THREE.Vector3()
  const rot = new THREE.Quaternion()
  function lightAt(o: THREE.Vector3, n: THREE.Vector3, jitter: number): [number, number, number] {
    let lr = 0, lg = 0, lb = 0
    q.setFromUnitVectors(up, n)
    rot.setFromAxisAngle(n, jitter * Math.PI * 2)
    let open = 0
    let br = 0, bg = 0, bb = 0
    const o2 = new THREE.Vector3()
    for (const dir of DIRS) {
      d.copy(dir).applyQuaternion(q).applyQuaternion(rot)
      o2.copy(o).addScaledVector(d, jitter * 0.03)
      const hit = blocked(o2, d, 1.8)
      if (hit < 0) open += d.y > -0.1 ? 1 : 0.4
      else { br += alb[hit * 3]; bg += alb[hit * 3 + 1]; bb += alb[hit * 3 + 2] }
    }
    const vis = open / N_RAYS
    const skyK = vis * (0.55 + 0.45 * Math.max(0, n.y))
    const gk = vis * Math.max(0, -n.y + 0.3)
    lr += sky.r * skyK + groundBounce.r * gk
    lg += sky.g * skyK + groundBounce.g * gk
    lb += sky.b * skyK + groundBounce.b * gk
    let direct = 0
    const ndm = n.dot(moonDir)
    if (ndm > 0 && blocked(o, moonDir, 9, 0.06) < 0) { lr += moonC.r * ndm; lg += moonC.g * ndm; lb += moonC.b * ndm; direct += ndm * 0.6 }
    for (const lt of bakeLights) {
      l.subVectors(lt.p, o)
      const dist = l.length()
      if (dist > lt.dist * 1.3) continue
      l.divideScalar(dist)
      const ndl = n.dot(l)
      if (ndl <= 0) continue
      if (blocked(o, l, dist - 0.12, 0.05) >= 0) continue
      const fall = Math.pow(Math.max(0, 1 - dist / (lt.dist * 1.3)), 1.6) * lt.power * 1.05
      lr += lt.c.r * fall * ndl; lg += lt.c.g * fall * ndl; lb += lt.c.b * fall * ndl
      direct += fall * ndl * 0.5
    }
    if (open < N_RAYS) {
      const k = Math.min(1.2, 0.25 + direct) * 0.3 / N_RAYS
      lr += br * k * 1.1; lg += bg * k; lb += bb * k * 0.85
    }
    return [lr, lg, lb]
  }
  let quads = 0
  for (const m of meshes) {
    const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute
    const nor = m.geometry.getAttribute('normal') as THREE.BufferAttribute
    const col = m.geometry.getAttribute('color') as THREE.BufferAttribute
    const out = new Float32Array(pos.count * 3)
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld)
    for (let q4 = 0; q4 < pos.count; q4 += 4) {
      n.set(nor.getX(q4), nor.getY(q4), nor.getZ(q4)).applyMatrix3(nm).normalize()
      const face = n.x > 0.5 ? 1 : n.x < -0.5 ? 2 : n.y > 0.5 ? 3 : n.y < -0.5 ? 4 : n.z > 0.5 ? 5 : 6
      for (let vi = 0; vi < 4; vi++) {
        // Light at each corner (shared by neighbouring quads), so it interpolates smoothly.
        o.set(pos.getX(q4 + vi), pos.getY(q4 + vi), pos.getZ(q4 + vi)).applyMatrix4(m.matrixWorld)
        const gx = Math.round((o.x - X0) * R * 2), gy = Math.round((o.y - Y0) * R * 2), gz = Math.round((o.z - Z0) * R * 2)
        const key = (gx + 1000 * (gy + 1000 * gz)) * 8 + face
        let L = cache.get(key)
        if (!L) {
          o.set(gx / (R * 2) + X0, gy / (R * 2) + Y0, gz / (R * 2) + Z0).addScaledVector(n, 0.06)
          L = lightAt(o, n, hash(gx, gy, gz))
          cache.set(key, L)
        }
        const i = (q4 + vi) * 3
        out[i] = col.getX(q4 + vi) * L[0] * 2.4
        out[i + 1] = col.getY(q4 + vi) * L[1] * 2.4
        out[i + 2] = col.getZ(q4 + vi) * L[2] * 2.4
      }
      quads++
    }
    m.geometry.setAttribute('color', new THREE.BufferAttribute(out, 3))
    m.material = bakedMat
    m.castShadow = false
    m.receiveShadow = false
  }
  // Characters keep their moon shadows on a catcher over the street.
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.4), new THREE.ShadowMaterial({ opacity: 0.45 }))
  catcher.rotation.x = -Math.PI / 2
  catcher.position.set(0.2, 0.035, 1.1)
  catcher.receiveShadow = true
  scene.add(catcher)
  console.log(`bake: ${quads} quads, ${cache.size} light samples, ${((performance.now() - t0) / 1000).toFixed(1)} s`)
}
const bakedMat = new THREE.MeshBasicMaterial({ vertexColors: true })

if (BAKE) bake()

// --- Camera --------------------------------------------------------------------------------------
const pitch = (24 * Math.PI) / 180
const presets: Record<string, [number, number, number]> = { street: [9.8, 0.2, 2.45], phone: [8.2, -0.9, 2.5], ruin: [5.2, -0.9, 2.3] }
const [fh0, x0, y0] = presets[view] ?? presets.street
const fh = Number(q.get('fh') ?? fh0)
const camera = new THREE.OrthographicCamera(-fh * (W / H) / 2, fh * (W / H) / 2, fh / 2, -fh / 2, 0.1, 90)
const target = new THREE.Vector3(Number(q.get('x') ?? x0), Number(q.get('y') ?? y0), 0.4)
camera.position.copy(target).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(30))
camera.lookAt(target)
const rt = new THREE.WebGLRenderTarget(Math.round(W / 4), Math.round(H / 4), { colorSpace: THREE.SRGBColorSpace })
renderer.setRenderTarget(rt)
renderer.render(bgScene, camera)
renderer.setRenderTarget(null)
const blur = new THREE.ShaderMaterial({
  uniforms: { map: { value: rt.texture }, px: { value: new THREE.Vector2(1 / rt.width, 1 / rt.height) } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D map; uniform vec2 px; varying vec2 v; void main(){ vec4 c = vec4(0.0); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) c += texture2D(map, v + vec2(float(i), float(j)) * px * 0.8); gl_FragColor = linearToOutputTexel(c / 25.0); }',
  depthTest: false, depthWrite: false,
})
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur)
const flat = new THREE.Scene()
flat.add(quad)
renderer.autoClear = false
renderer.clear()
renderer.render(flat, new THREE.Camera())
renderer.clearDepth()
renderer.render(scene, camera)
console.log(`arch: ${Math.round(stats.tris / 1000)}k triangles, voxelised in ${(stats.ms / 1000).toFixed(1)} s at res ${RES}`)
;(window as unknown as { ready: boolean; stats: typeof stats }).ready = true
;(window as unknown as { stats: typeof stats }).stats = stats
