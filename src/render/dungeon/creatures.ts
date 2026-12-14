import { gardenCreature, hasGardenSculpt } from './gardenCreatures'
import { Group, type Mesh } from 'three'
import type { MonsterId } from '../../data/monsters'
import { hash3, smin, type V3 } from '../sculpt'

/**
 * Cellars and Chapel monsters in the character design language (docs/ART-STYLE.md):
 * sculpted from soft shapes with the shared kit, no outlines, creatures first (no human
 * faces on animals or blobs). Local units match the heroes: a goblin is about 0.9 tall.
 * Each builder returns a body (faces +z) with named joints the panel animates.
 */

export interface Creature {
  /** Static parts and joint groups, centred on the creature's footprint. */
  body: Group
  joints: Record<string, Group>
  /** Full size: width (x), depth along the facing direction (z) and height. */
  size: [number, number, number]
}

export type Shape = [number, number]

/** Smooth union of coloured shapes: the blend distance k, and the colour of whichever shape is nearest. */
export function union(k: number, ...shapes: Shape[]): Shape {
  let d = shapes[0][0]
  let best = shapes[0]
  for (let i = 1; i < shapes.length; i++) {
    d = smin(d, shapes[i][0], k)
    if (shapes[i][0] < best[0]) best = shapes[i]
  }
  return [d, best[1]]
}

export const sh = (d: number, c: number): Shape => [d, c]

/** A mesh hung from a joint at `pivot`: the mesh keeps its own coordinates, the joint turns about the pivot. */
export function hang(parent: Group, mesh: Mesh, pivot: V3): Group {
  const joint = new Group()
  joint.position.set(pivot[0], pivot[1], pivot[2])
  mesh.position.set(-pivot[0], -pivot[1], -pivot[2])
  joint.add(mesh)
  parent.add(joint)
  return joint
}

// --------------------------------------------------------------------------- shared helpers for the chapel set

/** Paint a pair of eyes onto a surface voxel: `fn` is one of the kit's eye functions, centred at (±spread, cy). */
export function eyesAt(p: V3, d: number, c: number, cy: number, spread: number, zMin: number, fn: (ex: number, ey: number, side: number) => number | null): number {
  if (d > 0.014 || p[2] < zMin) return c
  for (const side of [-1, 1]) {
    const e = fn(p[0] - side * spread, p[1] - cy, side)
    if (e !== null) return e
  }
  return c
}

export const speckle = (p: V3, scale = 36): number => hash3(Math.round(p[0] * scale), Math.round(p[1] * scale), Math.round(p[2] * scale))

// --------------------------------------------------------------------------- barnacle acolyte

import { buildCreature3, hasSculpt3 } from './creatures3'
import { buildCreature4, hasSculpt4 } from './creatures4'

export function hasSculpt(id: MonsterId): boolean {
  return hasSculpt3(id) || hasSculpt4(id) || hasGardenSculpt(id)
}

export function buildCreature(id: MonsterId): Creature | null {
  return buildCreature3(id) ?? buildCreature4(id) ?? gardenCreature(id)
}


const warmQueue: MonsterId[] = []
const warmed = new Set<MonsterId>()
let warming = false

/** Build monsters' sculpted geometry ahead of need, one per idle slot, so a boss never stalls a frame. */
export function warmCreatures(ids: MonsterId[]): void {
  for (const id of ids) {
    if (!warmed.has(id) && !warmQueue.includes(id) && hasSculpt(id)) warmQueue.push(id)
  }
  if (warming || warmQueue.length === 0) return
  warming = true
  const step = (): void => {
    const id = warmQueue.shift()
    if (id) {
      buildCreature(id)
      warmed.add(id)
    }
    if (warmQueue.length) schedule(step)
    else warming = false
  }
  schedule(step)
}

function schedule(fn: () => void): void {
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (ric) ric(fn, { timeout: 1500 })
  else setTimeout(fn, 50)
}
