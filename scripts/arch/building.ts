// A street building as a list of sculpted parts (fields with tight bounds) and its own lights.
import type { F, V3 } from './kit'

export interface Part {
  field: F
  min: V3
  max: V3
}

export interface BakeLight {
  color: number
  power: number
  dist: number
  at: V3
}

export class Building {
  parts: Part[] = []
  lights: BakeLight[] = []
  /** The street floor at y = 0 shades what is below it. Off for models that move (the mill wheel). */
  floor = true
  /** Keep faces the street camera never sees (-y, -z): for models that turn. */
  allFaces = false
  /** Face directions the street never sees for this model (0 +x, 1 -x, 2 +y, 4 +z), e.g. a town wall's outer face. */
  drop: number[] = []
  add(part: Part): void {
    this.parts.push(part)
  }
  light(color: number, power: number, dist: number, x: number, y: number, z: number): void {
    this.lights.push({ color, power, dist, at: [x, y, z] })
  }
}

export function vox(field: F, min: V3, max: V3): Part {
  return { field, min, max }
}
