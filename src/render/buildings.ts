import type { BuildingId } from '../data/buildings'
import { STREET_ORDER } from '../data/buildings'
import { U, put, type Lamp, type Stamp } from './blocks'
import { RENDER } from './config'

const dirt = [0x4a3424, 0x3d2a1c, 0x5a4030]

export interface Footprint {
  w: number
  d: number
  h: number
}

export const FOOT: Record<BuildingId, Footprint> = {
  guild: { w: 29, d: 14, h: 26 },
  tavern: { w: 28, d: 14, h: 28 },
  alchemist: { w: 34, d: 12, h: 24 },
  forge: { w: 25, d: 12, h: 24 },
  market: { w: 28, d: 12, h: 16 },
  shrine: { w: 26, d: 12, h: 24 },
  gate: { w: 26, d: 16, h: 20 },
}

export interface PlotSpot {
  id: BuildingId
  x: number
  w: number
}

export const PLOTS: PlotSpot[] = (() => {
  const spots: PlotSpot[] = []
  let x = 0
  for (const id of STREET_ORDER) {
    const w = FOOT[id].w * U + 0.2
    spots.push({ id, x, w })
    x += w + 0.7
    // Room for the three stair flights between level plots.
    if (id === 'tavern' || id === 'forge' || id === 'shrine') x += RENDER.terraces.stairGap
    if (id === 'market') x += RENDER.terraces.crossing
    // Leave room for the canal and the mill beside it (canal.ts).
    if (id === RENDER.canal.after) x += RENDER.canal.gap
  }
  return spots
})()

/** The canal's banks in world x: it runs in the gap after RENDER.canal.after. */
export const CANAL = (() => {
  const plot = PLOTS.find((spot) => spot.id === RENDER.canal.after) ?? PLOTS[0]
  const x0 = plot.x + plot.w + 0.35 + RENDER.canal.bankPad
  return { x0, x1: x0 + RENDER.canal.width, gapEnd: plot.x + plot.w + 0.7 + RENDER.canal.gap }
})()

export const STREET_END = PLOTS[PLOTS.length - 1].x + PLOTS[PLOTS.length - 1].w + 8

export interface Model {
  stamps: Stamp[]
  lamps: Lamp[]
}

function pick(palette: number[], x: number, y: number, z: number): number {
  const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453)
  const f = n - Math.floor(n)
  return palette[Math.floor(f * palette.length) % palette.length]
}

/** Small bricks with a gap and a running bond, so a wall is not one flat box. */
function bricks(
  out: Stamp[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  palette: number[],
  extra: Partial<Stamp> = {},
  step = 1,
): void {
  const size = step * 0.94
  const cols = Math.max(1, Math.round(w / step))
  const rows = Math.max(1, Math.round(h / step))
  const deep = Math.max(1, Math.round(d / step))
  for (let iy = 0; iy < rows; iy++) {
    const shift = iy % 2 === 0 ? 0 : step * 0.45
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < deep; iz++) {
        const px = x + ix * step + shift
        if (px > x + w - size * 0.45) continue
        put(out, px, y + iy * step, z + iz * step, size, size * 0.9, Math.min(size, d - iz * step), pick(palette, px, iy, iz), extra)
      }
    }
  }
}

function beam(out: Stamp[], x: number, y: number, z: number, w: number, h: number, d: number): void {
  put(out, x, y, z, w, h, d, 0x4a2816, { roughness: 0.7 })
}

export function plotModel(id: BuildingId): Model {
  const foot = FOOT[id]
  const stamps: Stamp[] = []
  bricks(stamps, 0, 0, 0, foot.w, 0.6, foot.d, dirt)
  bricks(stamps, 1, 0.4, 1, foot.w - 2, 0.5, 4, [0x2a2418, 0x3a2c20])
  const post = foot.w * 0.5
  beam(stamps, post, 0.6, foot.d - 2, 0.4, 5, 0.4)
  put(stamps, post - 1.6, 4.6, foot.d - 2.1, 3.6, 2.2, 0.25, 0xe7d3a8)
  beam(stamps, post - 1.7, 4.4, foot.d - 2.15, 3.8, 0.2, 0.3)
  beam(stamps, post - 1.7, 6.6, foot.d - 2.15, 3.8, 0.2, 0.3)
  return { stamps, lamps: [] }
}

export function scaffoldModel(id: BuildingId): Model {
  const foot = FOOT[id]
  const stamps: Stamp[] = []
  for (const [x, z] of [[0, 0], [foot.w - 0.4, 0], [0, foot.d - 0.4], [foot.w - 0.4, foot.d - 0.4]] as const) {
    beam(stamps, x, 0, z, 0.35, foot.h * 0.7, 0.35)
  }
  beam(stamps, 0, foot.h * 0.35, foot.d - 0.3, foot.w, 0.3, 0.3)
  beam(stamps, 0, foot.h * 0.6, foot.d - 0.3, foot.w, 0.3, 0.3)
  return { stamps, lamps: [] }
}

/**
 * Where each building's lamps hang (voxel units, on the front wall). The baked models draw their own glass; these
 * give the street's few point lights their positions, so the light lands on the lantern.
 */
export function buildingLamps(id: BuildingId, level: number): Lamp[] {
  if (level <= 0) return []
  const lantern = (x: number, y: number, z: number): Lamp => ({ x: x + 0.2, y: y + 1.9, z: z + 0.2, color: 0xffb060, intensity: 5, distance: 7 })
  if (id === 'guild' || id === 'tavern') return [lantern(8.4, 3.2, 14.2)]
  if (id === 'alchemist') return [lantern(6.4, 3.2, 12.2)]
  if (id === 'forge') return [{ x: 8.5, y: 4, z: 12, color: 0xff6a2a, intensity: 12, distance: 9 }]
  if (id === 'market') return [lantern(1.2, 2.2, 9)]
  if (id === 'shrine') return [{ x: 7.8, y: 4, z: 11.5, color: 0xffc080, intensity: 4, distance: 6 }]
  return [lantern(1.2, 6, 9), lantern(16, 6, 9)]
}

/** Shown while a building's baked model loads (or if it never does): a plain footprint block, no windows or roof. */
export function placeholderModel(id: BuildingId): Model {
  const foot = FOOT[id]
  const stamps: Stamp[] = []
  put(stamps, 0, 0, 0, foot.w, foot.h * 0.7, foot.d, 0x8c857a, { roughness: 1 })
  return { stamps, lamps: [] }
}
