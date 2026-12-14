import { put, type Stamp } from './blocks'
import { CANAL, PLOTS } from './buildings'
import { U } from './blocks'
import { RENDER } from './config'
import type { FlameSpot } from './flames'
import { streetBounds } from './edges'
import { besideCanal } from './canal'
import { pitRect } from './layout'

/** Slab, curb, gutter, and cobbles. Block units, same as the procedural buildings. */
export function groundStamps(): Stamp[] {
  const stamps: Stamp[] = []
  const tone = RENDER.ground
  // The slab, curb and gutter stop at the canal's banks (canal.ts).
  // Everything stops at the town walls, on both sides alike.
  const bounds = streetBounds()
  for (const [a, b] of besideCanal(bounds.left, bounds.right)) {
    // The slab has a hole where the cellar stair goes down.
    const pit = pitRect()
    const rectangle = (x0: number, x1: number, z0: number, z1: number): void => {
      if (x1 > x0 && z1 > z0) put(stamps, x0 / U, -0.9, z0 / U, (x1 - x0) / U, 0.9, (z1 - z0) / U, tone.slab, { roughness: tone.slabRough, metalness: 0 })
    }
    const slab = (x0: number, x1: number, z0: number, z1: number) => {
      const r = RENDER.kesh.basin
      const mid = (CANAL.x0 + CANAL.x1) / 2
      if (x1 <= mid-r.half || x0 >= mid+r.half || z1 <= r.near || z0 >= r.far) {
        return rectangle(x0,x1,z0,z1)
      }
      rectangle(x0,x1,z0,r.near)
      rectangle(x0,mid-r.half,r.near,r.far)
      rectangle(mid+r.half,x1,r.near,r.far)
      rectangle(x0,x1,r.far,z1)
    }
    const inPit = pit.x1 > a && pit.x0 < b
    if (inPit) {
      slab(a, pit.x0, -80 * U, 520 * U)
      slab(pit.x1, b, -80 * U, 520 * U)
      slab(Math.max(a, pit.x0), Math.min(b, pit.x1), -80 * U, pit.z0)
      slab(Math.max(a, pit.x0), Math.min(b, pit.x1), pit.z1, 520 * U)
    } else slab(a, b, -80 * U, 520 * U)
    put(stamps, a / U, 0, 108, (b - a) / U, 2.6, 2.2, tone.curb, { roughness: tone.curbRough })
    put(stamps, a / U, 0.04, 104, (b - a) / U, 0.4, 2.4, tone.gutter, { roughness: tone.gutterRough })
  }
  return stamps
}

export function groundHeight(worldX: number, worldZ: number): number {
  const c = RENDER.canal
  const u = (worldX - (CANAL.x0 + CANAL.x1) / 2) / (c.width / 2 + .3)
  if (Math.abs(u) <= 1 && worldZ >= c.bridgeZ0 && worldZ <= c.bridgeZ1) return c.deckY + .04 + c.hump * (1 - u*u)
  return RENDER.kesh.pavingY
}

export interface StreetLamp {
  x: number
  y: number
  z: number
  color: number
  intensity: number
  distance: number
}

/** Iron lamp posts in the gaps between plots. They are what lights the street at night. */
export function streetLamps(night: boolean): { stamps: Stamp[]; lamps: StreetLamp[]; flames: FlameSpot[] } {
  const spec = RENDER.streetLamp
  const stamps: Stamp[] = []
  const lamps: StreetLamp[] = []
  const flames: FlameSpot[] = []
  const spots = [PLOTS[0].x - spec.edgePad, ...PLOTS.map((plot) => plot.id === RENDER.canal.after ? CANAL.x0 - 1.62 : plot.x + plot.w + spec.gapPad)]
  for (const x of spots) {
    const bx = x / U
    const z = spec.z - .97
    const bz = z / U
    put(stamps, bx - 0.4, 0, bz - 0.4, 0.8, spec.height, 0.8, spec.iron)
    put(stamps, bx - 0.9, 0, bz - 0.9, 1.8, 1, 1.8, spec.iron)
    put(stamps, bx - 0.8, spec.height, bz - 0.8, 1.6, 0.4, 1.6, spec.iron)
    // An open cage round a candle: the flame inside is animated (flames.ts).
    for (const [cx, cz] of [[-0.6, -0.6], [0.4, -0.6], [-0.6, 0.4], [0.4, 0.4]]) put(stamps, bx + cx, spec.height + 0.4, bz + cz, 0.2, 1.4, 0.2, spec.iron)
    put(stamps, bx - 0.25, spec.height + 0.4, bz - 0.25, 0.5, 0.35, 0.5, spec.glass, night ? { emissive: spec.glow, intensity: spec.glowStrength * 0.4 } : {})
    put(stamps, bx - 0.9, spec.height + 1.8, bz - 0.9, 1.8, 0.5, 1.8, spec.iron)
    flames.push({ x, y: (spec.height + 0.75) * U, z, size: RENDER.flames.lampSize })
    lamps.push({ x, y: (spec.height + 1.1) * U, z, color: spec.light, intensity: spec.intensity, distance: spec.distance })
  }
  return { stamps, lamps, flames }
}


