import type { ThemeId } from './script'
import { hd, Mason, tiles } from '../kesh/art'
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { put, stampGroup, type Stamp } from '../blocks'
import { DUNGEON_LOOK as L } from './look'
import { tileMeshes } from './sculptEnv'

/** A small hash so a tile looks the same every time it is built. */
function h(a: number, b: number, c = 0): number {
  let v = Math.imul(a * 73856093 ^ b * 19349663 ^ c * 83492791, 0x9e3779b1)
  v ^= v >>> 15
  return ((v >>> 0) % 1000) / 1000
}

function pickTone(tones: number[], r: number): number {
  return tones[Math.floor(r * tones.length) % tones.length]
}

const MOSS = [0x3f5a36, 0x4a6a3c, 0x36502e]

export type { ThemeId }

export interface CorridorTheme {
  id: ThemeId
  floor: number[]
  /** Flagstone size on the walkway. Small reads as street setts. */
  flag: number
  wall: number[]
  /** Wall block size: [width, height]. */
  block: [number, number]
  pillar: number
  trim: number
  mortar: number
  flame: [number, number, number]
  torchLight: number
  water: { deep: [number, number, number]; mid: [number, number, number]; foam: [number, number, number]; glow: [number, number, number] }
  clear: number
  /** Knee-deep water over the walkway. */
  flooded?: boolean
  /** Coloured light falling from the windows, one colour per bay. */
  shafts?: number[]
}

const WATER = { deep: [0.04, 0.12, 0.13], mid: [0.09, 0.24, 0.24], foam: [0.42, 0.62, 0.56], glow: [1.0, 0.55, 0.2] } as CorridorTheme['water']

export const THEMES: Record<ThemeId, CorridorTheme> = {
  cellar: {
    id: 'cellar',
    floor: [0x4a4f4a, 0x555a52, 0x434840, 0x5a5c52, 0x4e5048],
    flag: 0.5,
    wall: [0x575650, 0x4c4b46, 0x605d56, 0x52504a, 0x5a5850, 0x4f5650],
    block: [0.5, 0.25],
    pillar: 0x5c5248,
    trim: 0x7a6c5c,
    mortar: 0x2a2622,
    flame: [0xff8a30, 0xffc060, 0xfff0b0],
    torchLight: 0xff8a3c,
    water: WATER,
    clear: 0x0a1416,
  },
  hall: {
    id: 'hall',
    floor: [0x4a3c36, 0x54443c, 0x3e322c, 0x5a4a40],
    flag: 0.5,
    wall: [0x5a463e, 0x4e3c36, 0x644e44, 0x523e38, 0x5e4a40],
    block: [0.5, 0.25],
    pillar: 0x5e4a40,
    trim: 0xb08a40,
    mortar: 0x24180f,
    flame: [0xff6a28, 0xffa850, 0xffe0a0],
    torchLight: 0xff7030,
    water: { deep: [0.08, 0.1, 0.08], mid: [0.18, 0.2, 0.12], foam: [0.5, 0.52, 0.34], glow: [1.0, 0.5, 0.18] },
    clear: 0x120c0a,
  },
  understreet: {
    id: 'understreet',
    floor: [0x5e5850, 0x6a6258, 0x544e46, 0x625a4e, 0x4e4842],
    flag: 0.25,
    wall: [0x8a7e68, 0x7e725e, 0x948670, 0x847862],
    block: [1, 0.5],
    pillar: 0x4a3424,
    trim: 0x5a4030,
    mortar: 0x2c241c,
    flame: [0xffb040, 0xffd070, 0xfff4c0],
    torchLight: 0xffb050,
    water: WATER,
    clear: 0x0c1214,
  },
  gate: {
    id: 'gate',
    floor: [0x48524e, 0x525c56, 0x3e4844, 0x5a625c],
    flag: 1,
    wall: [0x5a6460, 0x505a56, 0x646e68, 0x4c5652],
    block: [1, 0.5],
    pillar: 0x6a7470,
    trim: 0x8a948e,
    mortar: 0x1e2422,
    flame: [0x40e0b0, 0x80ffd8, 0xe0fff4],
    torchLight: 0x60ffd0,
    water: { deep: [0.03, 0.1, 0.12], mid: [0.06, 0.22, 0.26], foam: [0.4, 0.8, 0.74], glow: [0.3, 1.0, 0.8] },
    clear: 0x081210,
  },
  chapel: {
    id: 'chapel',
    floor: [0x3e4a46, 0x46524c, 0x36423e, 0x4c5852],
    flag: 0.5,
    wall: [0x46504e, 0x3e4846, 0x505a56, 0x424c4a, 0x4a5452],
    block: [0.75, 0.375],
    pillar: 0x56605a,
    trim: 0x76807a,
    mortar: 0x181e1e,
    flame: [0xffb040, 0xffd480, 0xfff4d0],
    torchLight: 0xffb860,
    water: { deep: [0.05, 0.14, 0.1], mid: [0.1, 0.26, 0.18], foam: [0.46, 0.66, 0.5], glow: [1.0, 0.7, 0.35] },
    clear: 0x070d0e,
    flooded: true,
    shafts: [0xffb050, 0xff7090],
  },
  apse: {
    id: 'apse',
    floor: [0x3e4a46, 0x46524c, 0x36423e, 0x4c5852],
    flag: 0.5,
    wall: [0x424a4e, 0x3a4246, 0x4c5458, 0x3e464a],
    block: [0.75, 0.375],
    pillar: 0x5a6266,
    trim: 0xb08a40,
    mortar: 0x161a1e,
    flame: [0xffb040, 0xffd480, 0xfff4d0],
    torchLight: 0xffb860,
    water: { deep: [0.05, 0.14, 0.1], mid: [0.1, 0.26, 0.18], foam: [0.46, 0.66, 0.5], glow: [1.0, 0.7, 0.35] },
    clear: 0x06090c,
    flooded: true,
    shafts: [0xff7090, 0xc090ff],
  },
}

/** Which look each floor gets, from the street down. */
export { themeForFloor } from './script'
const TIMBER = 0x3a281a
const IRON = 0x2c2e30

export interface CorridorTile {
  stamps: Stamp[]
  /** Torch flames within one period, local x. */
  torches: { x: number; y: number; z: number }[]
}

/** One period of the corridor, from x = 0 to x = period. */
export function corridorPeriod(theme: CorridorTheme = THEMES.cellar): CorridorTile {
  const out: Stamp[] = []
  const P = L.period
  const wz = L.wallZ
  const [w0] = L.waterZ
  // Floor, back wall and pillars are sculpted meshes (sculptEnv.ts); the rest of the tile is stamps.
  // Curb along the water, then the near lip.
  put(out, 0, -0.12, w0, P, 0.14, 0.16, 0x3c3e38)
  put(out, 0, -0.45, w0 + 0.16, P, 0.12, L.waterZ[1] - w0 - 0.16, 0x1c2a2a)
  put(out, 0, -0.32, L.waterZ[1], P, 0.16, 0.3, 0x34362f)

  // Pillars, each with an arch recess in the bay beside it.
  for (const px of [0, P / 2]) {
    const bay = px + P / 4
    // Recess: a dark doorway with a stepped arch.
    for (let i = 0; i < 4; i++) {
      const w = 1.6 - i * 0.4
      put(out, bay - w / 2 - 0.12, 1.5 + i * 0.15, wz - 0.02, 0.14, 0.17, 0.12, theme.trim)
      put(out, bay + w / 2 - 0.02, 1.5 + i * 0.15, wz - 0.02, 0.14, 0.17, 0.12, theme.trim)
    }
    if (theme.id !== 'cellar') {
      bayDecor(out, theme, bay, px === 0)
    } else if (px === 0) {
      // A rusted grate.
      for (let i = 0; i < 6; i++) put(out, bay - 0.65 + i * 0.26, 0, wz - 0.06, 0.06, 1.5, 0.06, IRON)
      put(out, bay - 0.75, 0.7, wz - 0.06, 1.5, 0.06, 0.06, IRON)
    } else {
      // Barrels and a crate in the recess are sculpted props (sculptEnv.ts).
    }
  }
  // Ceiling beams with hanging chains.
  put(out, 0, 2.95, wz - 0.25, P, 0.25, 2.2, TIMBER)
  for (const bx of [0.2, P / 2 + 0.2]) put(out, bx - 0.15, 2.55, wz - 0.2, 0.3, 0.42, 2.3, 0x2e2014)
  for (let i = 0; i < 6; i++) put(out, P * 0.72, 2.05 + i * 0.15, -0.6, 0.05, 0.11, 0.05, IRON)

  // Puddles and weed on the walkway.
  put(out, P * 0.35, 0.001, -0.4, 0.7, 0.01, 0.4, 0x2a4c4e)
  put(out, P * 0.82, 0.001, 0.3, 0.5, 0.01, 0.35, 0x2a4c4e)
  for (let i = 0; i < 5; i++) put(out, 0.4 + i * 1.3, -0.05, w0 - 0.1, 0.12, 0.16 + h(i, 9) * 0.2, 0.1, pickTone(MOSS, h(i, 4)))

  // Torch brackets on the first pillar.
  const torches = [{ x: 0, y: 1.78, z: wz + 0.55 }]
  for (const t of torches) {
    put(out, t.x - 0.05, 1.45, wz + 0.38, 0.1, 0.1, 0.2, IRON)
    put(out, t.x - 0.08, 1.52, t.z - 0.08, 0.16, 0.18, 0.16, 0x3a2a1a)
    const [f0, f1, f2] = theme.flame
    put(out, t.x - 0.11, 1.68, t.z - 0.11, 0.22, 0.22, 0.22, f0, { emissive: f0, intensity: 2.2 })
    put(out, t.x - 0.07, 1.86, t.z - 0.07, 0.14, 0.18, 0.14, f1, { emissive: f1, intensity: 2.4 })
    put(out, t.x - 0.035, 2.02, t.z - 0.035, 0.07, 0.1, 0.07, f2, { emissive: f2, intensity: 2.6 })
  }
  return { stamps: out, torches }
}

/** What fills the arch recesses on the deeper floors. */
function bayDecor(out: Stamp[], theme: CorridorTheme, bay: number, first: boolean): void {
  const wz = L.wallZ
  if (theme.id === 'hall') {
    // Red banners with a gold stripe, and gnawed bones.
    const x = bay - 0.35
    put(out, x, 0.6, wz - 0.04, 0.7, 2.2, 0.04, 0x8a2230)
    put(out, x + 0.08, 0.6, wz - 0.01, 0.54, 2.2, 0.02, 0xa02a38)
    put(out, x, 2.35, wz - 0.06, 0.7, 0.08, 0.08, 0xc49a40)
    // A crown sewn on: a band and three points.
    put(out, x + 0.17, 1.45, wz, 0.36, 0.1, 0.02, 0xd4aa50)
    for (const dx of [0.17, 0.3, 0.43]) put(out, x + dx, 1.55, wz, 0.1, dx === 0.3 ? 0.18 : 0.12, 0.02, 0xd4aa50)
    if (first) {
      for (let i = 0; i < 6; i++) put(out, bay - 0.6 + i * 0.22, 0, wz + 0.2 + (i % 2) * 0.15, 0.3, 0.06, 0.07, 0xe8dcc0)
      put(out, bay - 0.2, 0.05, wz + 0.25, 0.18, 0.16, 0.16, 0xe8dcc0)
    }
  } else if (theme.id === 'chapel' || theme.id === 'apse') {
    chapelBay(out, theme, bay, first)
  } else if (theme.id === 'understreet') {
    // An old shopfront: door, shuttered window, a sign that still swings.
    put(out, bay - 0.35, 0, wz - 0.12, 0.7, 1.2, 0.06, first ? 0x4a2c1a : 0x2c3e4a)
    put(out, bay - 0.4, 1.2, wz - 0.12, 0.8, 0.08, 0.1, 0x5a4030)
    put(out, bay + 0.18, 0.55, wz - 0.06, 0.08, 0.08, 0.06, 0xc49a40)
    put(out, bay - 0.12, 1.45, wz - 0.1, 0.24, 0.18, 0.05, 0x6ac0b0, { emissive: 0x3aa090, intensity: 0.8 })
    put(out, bay + 0.42, 1.25, wz + 0.05, 0.04, 0.04, 0.5, 0x2c2e30)
    put(out, bay + 0.28, 0.9, wz + 0.5, 0.32, 0.34, 0.04, first ? 0x8a5a30 : 0x6a7a4a)
    put(out, bay + 0.33, 1.0, wz + 0.53, 0.22, 0.12, 0.02, 0xe0c890)
  } else {
    // The gate: a portcullis in each arch and green runes in the stone.
    for (let i = 0; i < 7; i++) put(out, bay - 0.72 + i * 0.24, 0.25, wz - 0.06, 0.07, 1.6, 0.07, 0x3a4240)
    for (let i = 0; i < 3; i++) put(out, bay - 0.78, 0.5 + i * 0.5, wz - 0.06, 1.56, 0.07, 0.07, 0x3a4240)
    for (let i = 0; i < 7; i++) put(out, bay - 0.7 + i * 0.24, 0.15, wz - 0.04, 0.04, 0.1, 0.04, 0x8a948e)
    const glow = { emissive: 0x40e0b0, intensity: 1.4 }
    put(out, bay - 0.9, 2.2, wz - 0.01, 0.12, 0.3, 0.02, 0x60f0c0, glow)
    put(out, bay + 0.78, 2.2, wz - 0.01, 0.12, 0.3, 0.02, 0x60f0c0, glow)
    put(out, bay - 0.05, 2.1, wz - 0.01, 0.1, 0.1, 0.02, 0x60f0c0, glow)
  }
}

const GLASS = [0xffb040, 0xff6a80, 0x60c0b0, 0xffd070, 0xc070e0]

/** A stained-glass window in the arch, candles on the sill, and a broken pew or the great bell in front. */
function chapelBay(out: Stamp[], theme: CorridorTheme, bay: number, first: boolean): void {
  const wz = L.wallZ
  // Glass panes in lead, glowing: a finer grid with an arched head.
  const cols = 10
  const rows = 13
  const paneW = 1.24 / cols
  const paneH = 1.44 / rows
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      const x = bay - 0.62 + gx * paneW
      const y = 0.53 + gy * paneH
      // Round the top of the window.
      const cx = (gx + 0.5) / cols - 0.5
      if (gy > rows - 5 && Math.abs(cx) > 0.5 - (gy - (rows - 5)) * 0.07 - 0.02) continue
      const r = h(Math.floor(gx / 2) + (first ? 0 : 11), Math.floor(gy / 2), 7)
      const color = pickTone(GLASS, r)
      put(out, x + 0.012, y + 0.012, wz - 0.12, paneW - 0.024, paneH - 0.024, 0.03, color, { emissive: color, intensity: 0.9 })
    }
  }
  put(out, bay - 0.62, 0.53, wz - 0.13, 1.24, 1.44, 0.02, 0x14100c)
  // Candle cluster on the sill.
  for (const [dx, hgt] of [[-0.5, 0.18], [-0.38, 0.12], [0.36, 0.16], [0.5, 0.1]] as const) {
    put(out, bay + dx, 0.45, wz + 0.02, 0.06, hgt, 0.06, 0xe8dcc4)
    put(out, bay + dx + 0.005, 0.45 + hgt, wz + 0.025, 0.05, 0.06, 0.05, 0xffc060, { emissive: 0xffb040, intensity: 2.2 })
  }
  put(out, bay - 0.7, 0.4, wz - 0.06, 1.4, 0.06, 0.2, theme.trim)
  // The broken pew or the great bell in front are sculpted props (sculptEnv.ts).
  // Barnacles and kelp on the next pillar.
  const px = bay + L.period / 4
  for (let i = 0; i < 4; i++) {
    put(out, px - 0.32, 0.1 + i * 0.35 + h(i, 3) * 0.1, wz + 0.3, 0.06, 0.06, 0.06, 0xd2c8aa)
    put(out, px + 0.22, 0.05, wz + 0.42, 0.06, 0.4 + h(i, 5) * 0.5, 0.05, 0x3a6a4a)
  }
}

const WATER_VERT = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

/** Flat bands that drift, plus a warm smear under each torch. Kept in steps so it matches the toon ramp. */
const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform float uPeriod;
uniform float uOffset;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uFoam;
uniform vec3 uGlow;
uniform float uAlpha;
varying vec3 vPos;
void main() {
  float x = vPos.x + uOffset;
  float z = -vPos.y;
  float w = sin(x * 2.3 + uTime * 0.9 + sin(z * 3.1 + uTime * 0.6) * 1.4) * 0.5 + 0.5;
  w += sin(x * 5.1 - uTime * 1.3 + z * 2.0) * 0.25;
  vec3 col = mix(uDeep, uMid, step(0.55, w));
  col = mix(col, uFoam, step(1.02, w));
  float torch = cos(6.2831853 * x / uPeriod) * 0.5 + 0.5;
  float near = smoothstep(0.75, 1.0, torch) * step(0.6, w + 0.25 * sin(uTime * 3.0 + x * 9.0));
  col += uGlow * near * 0.55;
  gl_FragColor = vec4(col, uAlpha);
}
`

export interface Corridor {
  theme: CorridorTheme
  group: Group
  water: ShaderMaterial
  torchX: number[]
  torchY: number
  torchZ: number
}

export function buildCorridor(theme: CorridorTheme = THEMES.cellar): Corridor {
  const tile = corridorPeriod(theme)
  const room = new Mason()
  if (hd) {
    const chapel = theme.id === 'chapel' || theme.id === 'apse'
    const z = L.wallZ, waterEdge = L.waterZ[0], w = L.period / 2
    for (const start of [0, w]) {
      room.front(chapel ? tiles.shrine : tiles.gate, start, 0, z-.1, w, 3.4, chapel ? .72 : .48)
      room.quad(tiles.stone,[start,0,waterEdge],[start+w,0,waterEdge],[start+w,0,z-.11],[start,0,z-.11],.67)
      room.front(tiles.masonry,start,-.3,waterEdge,w,.3)
    }
  }
  const painted = hd ? room.finish(false) : null
  const group = new Group()
  const torchX: number[] = []
  for (let i = -L.reach; i <= L.reach; i++) {
    const piece = stampGroup(tile.stamps, 1)
    if (painted) piece.add(painted.clone())
    for (const m of tileMeshes(theme, hd)) piece.add(m)
    piece.position.x = i * L.period
    group.add(piece)
    for (const t of tile.torches) torchX.push(i * L.period + t.x)
  }
  const water = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPeriod: { value: L.period },
      uOffset: { value: L.period / 2 },
      uDeep: { value: new Vector3(...theme.water.deep) },
      uMid: { value: new Vector3(...theme.water.mid) },
      uFoam: { value: new Vector3(...theme.water.foam) },
      uGlow: { value: new Vector3(...theme.water.glow) },
      uAlpha: { value: 1 },
    },
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
  })
  const [z0, z1] = L.waterZ
  const span = L.period * (L.reach * 2 + 1)
  const plane = new Mesh(new PlaneGeometry(span, z1 - z0 - 0.16, 1, 1), water)
  plane.rotation.x = -Math.PI / 2
  plane.position.set(L.period / 2, L.waterY, (z0 + 0.16 + z1) / 2)
  group.add(plane)
  if (theme.flooded) {
    // Same ripples, see-through, over the walkway: heroes wade.
    const flood = new ShaderMaterial({
      uniforms: { ...water.uniforms, uAlpha: { value: L.flood.alpha } },
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      transparent: true,
      depthWrite: false,
    })
    const depth = z0 - L.wallZ + 0.1
    const sheet = new Mesh(new PlaneGeometry(span, depth + (z1 - z0), 1, 1), flood)
    sheet.rotation.x = -Math.PI / 2
    sheet.position.set(L.period / 2, L.flood.y, L.wallZ - 0.1 + (depth + z1 - z0) / 2)
    sheet.renderOrder = 2
    group.add(sheet)
  }
  if (theme.shafts) {
    for (let i = -L.reach; i <= L.reach; i++) {
      theme.shafts.forEach((color, b) => {
        const mat = new MeshBasicMaterial({ color, transparent: true, opacity: L.shaft.opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false })
        const shaft = new Mesh(new PlaneGeometry(L.shaft.width, L.shaft.length), mat)
        const bay = i * L.period + L.period / 4 + b * (L.period / 2)
        // Kept against the back wall so it lights the floor behind the cast, not the cast itself.
        shaft.position.set(bay + L.shaft.lean * 0.5, L.shaft.length * 0.42, L.wallZ + 0.35)
        shaft.rotation.set(-0.35, 0, -0.32)
        shaft.renderOrder = 3
        group.add(shaft)
      })
    }
  }
  const t = tile.torches[0]
  return { theme, group, water, torchX, torchY: t.y, torchZ: t.z }
}
