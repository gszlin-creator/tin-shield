import type { BuildingId } from '../data/buildings'
import { put, U, type Stamp } from './blocks'
import { CANAL } from './buildings'
import { RENDER } from './config'
import { hash } from './hash'
import { cellarStair, pitRect, plotCentre } from './layout'

/**
 * The yards in front of the buildings: the workstations (the tavern's table and benches, the forge's anvil,
 * the alchemist's cauldron), the fishing quay and the barge on the canal, and the cellar stair trench.
 * Every prop is a box in world units, like the canal. The floor is the street's own cobbles, so props sit
 * on `RENDER.hero.groundY`.
 */

export interface YardLamp {
  x: number
  y: number
  z: number
  color: number
  intensity: number
  distance: number
}

interface BoxExtra {
  emissive?: number
  intensity?: number
}

function make(out: Stamp[]) {
  const lift = RENDER.hero.groundY - 0.01
  return (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number, extra: BoxExtra = {}): void => {
    put(out, x0 / U, (y0 + lift) / U, z0 / U, (x1 - x0) / U, (y1 - y0) / U, (z1 - z0) / U, color, { roughness: 0.95, ...extra })
  }
}

/** Props that belong to a building stand only while it does. `built` holds the ids with a level and no works. */
export function yardStamps(built: ReadonlySet<BuildingId>, bakedBarge = false, baked: ReadonlySet<BuildingId> = new Set(), bakedQuay = false): { stamps: Stamp[]; lamps: YardLamp[] } {
  const out: Stamp[] = []
  const lamps: YardLamp[] = []
  const box = make(out)
  // No kerb where the yards meet the street: the cobbles just run on (George, 12-11).
  // A yard whose baked props (scripts/arch/yards.ts) have loaded keeps only its live lamps here.
  const none = make([])
  if (built.has('tavern')) {
    if (!baked.has('tavern')) tavernYard(box)
    for (const dx of RENDER.yard.tables) {
      lamps.push({x:plotCentre('tavern')+dx,y:.82,z:RENDER.yard.tableZ,color:0xffab49,intensity:3.2,distance:2.7})
    }
  }
  if (built.has('forge')) forgeYard(baked.has('forge') ? none : box, lamps)
  if (built.has('alchemist')) alchemistYard(baked.has('alchemist') ? none : box, lamps)
  quay(box, bakedBarge, bakedQuay)
  cellarStairStamps(box, lamps)
  return { stamps: out, lamps }
}

type Box = ReturnType<typeof make>

/** `a` mixed toward `b` by `k` (0 to 1). */
function shade(a: number, b: number, k: number): number {
  const mix = (shift: number): number => Math.round(((a >> shift) & 255) * (1 - k) + ((b >> shift) & 255) * k)
  return (mix(16) << 16) | (mix(8) << 8) | mix(0)
}

function tavernYard(box: Box): void {
  const tx = plotCentre('tavern')
  // A long table with its legs, a bench behind and one in front, a stool, a keg on a rack.
  box(tx - 0.7, 0.4, 1.35, tx + 0.7, 0.46, 2.05, 0x7a5430)
  for (const dx of [-0.6, 0.6]) for (const dz of [1.4, 2.0]) box(tx + dx - 0.04, 0, dz, tx + dx + 0.04, 0.4, dz + 0.08, 0x5a3e28)
  for (const [z0, z1] of [[0.85, 1.2], [2.2, 2.55]] as const) {
    box(tx - 0.75, 0.28, z0, tx + 0.75, 0.32, z1, 0x6a4a2c)
    for (const dx of [-0.65, 0.65]) box(tx + dx - 0.04, 0, z0 + 0.05, tx + dx + 0.04, 0.28, z1 - 0.05, 0x4a3220)
  }
  box(tx - 1.75, 0.26, 1.5, tx - 1.37, 0.3, 1.88, 0x6a4a2c)
  box(tx - 1.67, 0, 1.58, tx - 1.57, 0.26, 1.68, 0x4a3220)
  box(tx + 1.4, 0, 1.3, tx + 1.82, 0.5, 1.72, 0x7a5430)
  box(tx + 1.38, 0.1, 1.28, tx + 1.84, 0.14, 1.74, 0x2a2420)
  box(tx + 1.38, 0.34, 1.28, tx + 1.84, 0.38, 1.74, 0x2a2420)
  box(tx + 1.82, 0.3, 1.48, tx + 1.92, 0.36, 1.54, 0x9a8a60)
  for (const [mx, mz] of [[-0.35, 1.55], [0.1, 1.8], [0.45, 1.5]] as const) box(tx + mx, 0.46, mz, tx + mx + 0.07, 0.56, mz + 0.07, 0xc8b078)
}

function forgeYard(box: Box, lamps: YardLamp[]): void {
  const fx = plotCentre('forge')
  // Anvil on a stump, a quench trough, a grindstone, a coal heap with its glow, a rack of blades.
  box(fx - 0.12, 0, 1.55, fx + 0.12, 0.3, 1.9, 0x5a3e28)
  box(fx - 0.28, 0.3, 1.58, fx + 0.28, 0.38, 1.86, 0x4a4e56)
  box(fx - 0.12, 0.38, 1.62, fx + 0.12, 0.46, 1.82, 0x4a4e56)
  box(fx + 0.2, 0.38, 1.68, fx + 0.42, 0.44, 1.76, 0x4a4e56)
  box(fx + 1.0, 0, 1.0, fx + 1.65, 0.34, 1.35, 0x5a3e28)
  box(fx + 1.06, 0.2, 1.05, fx + 1.6, 0.33, 1.3, 0x3a6a9a, { emissive: 0x20406a, intensity: 0.4 })
  box(fx - 1.3, 0, 1.2, fx - 1.0, 0.26, 1.5, 0x3a3836)
  box(fx - 1.4, 0, 2.2, fx - 0.9, 0.18, 2.6, 0x1a1816)
  box(fx - 1.3, 0.18, 2.3, fx - 1.0, 0.26, 2.5, 0x2a2826)
  box(fx + 0.9, 0, 0.45, fx + 1.3, 0.74, 0.53, 0x5a3e28)
  for (let k = 0; k < 4; k++) box(fx + 0.95 + k * 0.1, 0.3, 0.41, fx + 1.0 + k * 0.1, 0.7, 0.45, 0x8a909a)
  box(fx - 1.35, 0.18, 2.25, fx - 0.95, 0.24, 2.55, 0xff7a20, { emissive: 0xff6a10, intensity: 2.2 })
  lamps.push({ x: fx - 1.15, y: 0.7, z: 2.4, color: 0xff7a30, intensity: 5, distance: 4.5 })
}

function alchemistYard(box: Box, lamps: YardLamp[]): void {
  const ax = plotCentre('alchemist')
  // A cauldron on a tripod over embers, a worktable of bottles behind it, a drying rack.
  for (const [dx, dz] of [[-0.3, -0.12], [0.3, -0.12], [0, 0.3]] as const) box(ax + dx - 0.03, 0, 1.8 + dz, ax + dx + 0.03, 0.5, 1.8 + dz + 0.06, 0x2a2826)
  box(ax - 0.28, 0.16, 1.58, ax + 0.28, 0.4, 2.1, 0x2e3a2a)
  box(ax - 0.34, 0.36, 1.52, ax + 0.34, 0.44, 2.16, 0x1e2a1e)
  box(ax - 0.24, 0.42, 1.62, ax + 0.24, 0.45, 2.06, 0x6aff9a, { emissive: 0x30c060, intensity: 1.8 })
  box(ax - 0.3, 0, 1.64, ax + 0.3, 0.12, 2.06, 0x2a1810, { emissive: 0xff5010, intensity: 1.0 })
  box(ax - 0.5, 0.42, 0.45, ax + 0.5, 0.48, 0.85, 0x6a4a2c)
  for (const dx of [-0.45, 0.45]) for (const dz of [0.48, 0.8]) box(ax + dx - 0.03, 0, dz, ax + dx + 0.03, 0.42, dz + 0.04, 0x4a3220)
  for (const [dx, c] of [[-0.35, 0x60c0ff], [-0.1, 0xff6080], [0.15, 0x80ff90], [0.35, 0xd0a0ff]] as const) box(ax + dx, 0.48, 0.58, ax + dx + 0.09, 0.64, 0.67, c, { emissive: c, intensity: 0.5 })
  box(ax - 1.5, 0, 0.9, ax - 1.44, 0.9, 0.96, 0x4a3220)
  box(ax - 1.5, 0.84, 0.9, ax - 0.9, 0.9, 0.96, 0x4a3220)
  for (let k = 0; k < 4; k++) box(ax - 1.45 + k * 0.14, 0.55, 0.92, ax - 1.4 + k * 0.14, 0.84, 0.94, k % 2 ? 0x4a7a3a : 0x7a8a3a)
  lamps.push({ x: ax, y: 0.9, z: 1.9, color: 0x60ff9a, intensity: 5.4, distance: 3.4 })
}

/** The quay on the near bank: flagstones, bollards, crates, a net, a barrel, and a barge moored in the canal. */
function quay(box: Box, bakedBarge: boolean, bakedQuay: boolean): void {
  const q = RENDER.quay
  const x1 = CANAL.x0 - 0.3
  const x0 = x1 - q.width
  // The baked quay (scripts/arch/yards.ts quayYard) replaces these boxes once loaded; the barge boxes follow it.
  if (!bakedQuay) {
    box(x0, 0, q.z0, x1, q.height, q.z1, q.stone)
    for (let k = 0; k < 8; k++) box(x0 + hash(k, 1) * 0.1, q.height, q.z0 + k * 0.4 - 0.01, x1 - hash(k, 2) * 0.08, q.height + 0.012, q.z0 + k * 0.4 + 0.18, k % 2 ? 0x8a8276 : 0x6e675e)
    for (const z of [q.z0 + 0.3, q.z1 - 0.2]) box(x1 - 0.2, q.height, z, x1 - 0.08, q.height + 0.2, z + 0.12, 0x3a3430)
    // Crates stacked at the back of the quay, a barrel, a coiled net.
    box(x0 + 0.05, q.height, q.z0 + 0.05, x0 + 0.45, q.height + 0.36, q.z0 + 0.45, 0x8a6a40)
    box(x0 + 0.1, q.height + 0.36, q.z0 + 0.1, x0 + 0.4, q.height + 0.56, q.z0 + 0.4, 0x9a7a4c)
    box(x0 + 0.5, q.height, q.z0 + 0.1, x0 + 0.8, q.height + 0.26, q.z0 + 0.4, 0x8a6a40)
    box(x0 + 0.1, q.height, q.z1 - 0.7, x0 + 0.4, q.height + 0.34, q.z1 - 0.4, 0x6a4a30)
    for (let k = 0; k < 5; k++) box(x0 + 0.1 + k * 0.03, q.height, q.z1 - 1.3 + k * 0.04, x0 + 0.5 + k * 0.03, q.height + 0.03, q.z1 - 0.95 + k * 0.04, k % 2 ? 0x8a7a5a : 0x7a6a4a)
  }
  // The barge, low in the water (the baked one from scripts/arch/barge.ts replaces these boxes).
  if (bakedBarge) return
  const b = q.barge
  const bx0 = CANAL.x0 + 0.1
  const bx1 = CANAL.x1 - 0.1
  const wy = RENDER.canal.waterY
  box(bx0, wy - 0.18, b.z0, bx1, wy + 0.22, b.z1, 0x5a3e28)
  box(bx0 + 0.1, wy + 0.22, b.z0 + 0.1, bx1 - 0.1, wy + 0.4, b.z1 - 0.1, 0x6a4a30)
  box(bx0 + 0.25, wy + 0.4, b.z0 + 0.5, bx1 - 0.25, wy + 0.76, b.z1 - 0.7, 0x9a7a4c)
  box(bx0 + 0.4, wy + 0.76, b.z0 + 0.6, bx1 - 0.4, wy + 0.94, b.z1 - 0.8, 0x7a5a38)
}

/** Yards that have baked props, by building. */
export const BAKED_YARDS: readonly BuildingId[] = ['tavern', 'forge', 'alchemist']

/** Where the baked barge sits: mid-canal, along the barge span, its waterline on the water. */
/** Where the baked quay sits: its canal edge and world z (the model is authored in world z). */
export function quaySpot(): { x: number; y: number } {
  return { x: CANAL.x0 - 0.3, y: RENDER.hero.groundY - 0.01 }
}

export function bargeSpot(): { x: number; y: number; z: number } {
  const b = RENDER.quay.barge
  return { x: (CANAL.x0 + CANAL.x1) / 2, y: RENDER.canal.waterY + 0.24, z: (b.z0 + b.z1) / 2 }
}

/** The stair trench: walls, treads running down toward the gate house, a dark doorway at the foot, a lantern at the head. */
function cellarStairStamps(box: Box, lamps: YardLamp[]): void {
  const stair = cellarStair()
  const pit = pitRect()
  const spec = RENDER.stair
  const depth = stair.steps * stair.riser
  const run = (stair.headZ - stair.footZ) / stair.steps
  const half = stair.width / 2
  // Treads: tread k spans a run of z and sits (k + 1) risers below the street.
  for (let k = 0; k < stair.steps; k++) {
    const top = -stair.riser * (k + 1)
    const zFront = stair.headZ - (k + 1) * run
    const shadow = k / stair.steps
    const slab = stair.width / 3
    for (let i=0;i<3;i++) {
      const x=stair.x-half+i*slab
      box(x,top-stair.riser,zFront,x+slab,top,zFront+run,
        shade(spec.tread[(k+i)%2],spec.dark,shadow*.85))
      // The far edge remains visible above the nearer tread in the low camera.
      box(x+.008,top-.024,zFront,x+slab-.008,top+.012,zFront+.095,
        shade(0xc5a07d,spec.dark,shadow),{emissive:0xf8a45c,intensity:.16*(1-shadow)})
    }
  }
  // The shallow street view sees the back wall almost straight on.
  // Recess the dark throat between damp courses of stone.
  for (let row=0;row<6;row++) {
    const y=-.16-row*.17
    for (const side of [-1,1]) {
      const edge=stair.x+side*half
      const inner=stair.x+side*(.55+.06*(row%2))
      box(Math.min(edge,inner),y,stair.footZ,Math.max(edge,inner),y+.16,stair.footZ+.04,
        shade(spec.wall,spec.dark,.18+row*.13))
    }
  }
  // Continue the approach to the first tread and catch the light along each edge.
  box(stair.x-half,-.12,stair.headZ,stair.x+half,0,pit.z1,spec.tread[0])
  // Walls with a coping, from the trench floor to just above the street.
  for (const [a, b] of [[pit.x0, stair.x - half], [stair.x + half, pit.x1]] as const) {
    box(a, -depth - 0.15, pit.z0, b, 0.1, pit.z1, spec.wall)
    for (let z = pit.z0; z < pit.z1 - 0.1; z += 0.45) box(a - 0.02, 0.1, z, b + 0.02, 0.17, Math.min(z + .43,pit.z1), 0x7a746a)
  }
  // Under the gate house: dark all the way down, and a doorway panel at its foot.
  box(stair.x - half, -depth - 0.15, pit.z0 - 0.9, stair.x + half, 0.1, stair.footZ - 0.05, spec.dark)
  box(stair.x - half - 0.1, -depth - 0.15, pit.z0 - 0.9, stair.x + half + 0.1, 0.09, pit.z0, spec.dark)
  box(stair.x - half, -depth - 0.15, stair.footZ - 0.05, stair.x + half, -0.1, stair.footZ, spec.dark)
  // The two lanterns are part of the terrace coping. Leave the stair mouth clear.
  for (const x of [pit.x0,pit.x1]) {
    lamps.push({x,y:1.12,z:pit.z1-.15,color:0xffab49,intensity:1.35,distance:2.6})
  }
}

/** Where fishers' bobbers float: the water just out from each quay spot. */
export function bobberSpots(): { x: number; z: number }[] {
  return RENDER.quay.spots.map((z) => ({ x: CANAL.x0 + 0.6, z }))
}
