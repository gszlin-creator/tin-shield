import type { Object3D } from 'three'
import { RENDER } from './config'
import { groundHeight } from './ground'

/**
 * Walkers on the street give each other room. Heroes and villagers follow fixed routes, so left alone two of them
 * walk straight through each other (and through anyone standing in the lane). After the routes have placed every
 * figure, each free walker is nudged sideways, mostly in z, away from anyone closer than `radius`. The nudge is
 * smoothed, so it reads as a sidestep, and fades to nothing when the way is clear. Standing figures (workers at a
 * station, anyone on the stair or quay) are never moved, but walkers still go round them.
 */
export interface Walker {
  id: string
  root: Object3D
  /** False for a figure that must stay on its mark: at a workstation, on the stair, on the quay, hidden. */
  free: boolean
  /** Half the body's width in world units (see `RENDER.avoid.radii`): two walkers keep the sum of their radii apart. */
  radius: number
  /** True while the soles are on the setts (street or yard): the figure then stands on the stone under it. */
  ground: boolean
}

export class Avoidance {
  private readonly offset = new Map<string, { z: number }>()
  private readonly height = new Map<string, number>()

  /** Call after every figure has been placed this frame. Adds each walker's sidestep to its root position. */
  step(walkers: readonly Walker[], dt: number): void {
    const spec = RENDER.avoid
    // Bases first: where the routes put everyone, before any sidestep is added.
    const live = walkers.filter((w) => w.root.visible)
    const baseX = live.map((w) => w.root.position.x)
    const baseZ = live.map((w) => w.root.position.z)
    // Solve for the spots they would like to stand on: start from the bases and push overlapping pairs apart in z, a few
    // sweeps, so a crowd settles on one answer instead of every pair pulling separately. The answer depends only on the
    // bases, so it cannot feed back on itself; the easing below makes it a walk, not a jump.
    const z = [...baseZ]
    for (let sweep = 0; sweep < spec.sweeps; sweep++) {
      for (let i = 0; i < live.length; i++) {
        for (let j = i + 1; j < live.length; j++) {
          const a = live[i]
          const b = live[j]
          if (!a.free && !b.free) continue
          const reach = (a.radius + b.radius) * spec.room
          // Start early: the sidestep eases in, so it begins `look` before the bodies would touch.
          const ahead = Math.max(0, Math.abs(baseX[i] - baseX[j]) - spec.look)
          if (ahead >= reach) continue
          const need = Math.sqrt(reach * reach - ahead * ahead)
          const dz = z[i] - z[j]
          if (Math.abs(dz) >= need) continue
          const shortfall = (need - Math.abs(dz)) * spec.give
          const side = Math.abs(dz) < spec.tie ? (a.id < b.id ? 1 : -1) : Math.sign(dz)
          if (a.free && b.free) {
            z[i] += (side * shortfall) / 2
            z[j] -= (side * shortfall) / 2
          } else if (a.free) z[i] += side * shortfall
          else z[j] -= side * shortfall
        }
      }
      for (let i = 0; i < live.length; i++) {
        const lim = spec.maxZ + live[i].radius
        z[i] = clamp(z[i], baseZ[i] - lim, baseZ[i] + lim)
      }
    }
    const want = new Map<string, number>()
    live.forEach((w, i) => want.set(w.id, w.free ? z[i] - baseZ[i] : 0))
    const keep = 1 - Math.exp((-spec.rate * dt) / 1000)
    for (const w of walkers) {
      const off = this.offset.get(w.id) ?? { z: 0 }
      const tz = want.get(w.id) ?? 0
      off.z += (tz - off.z) * keep
      if (Math.abs(off.z) < 1e-4 && Math.abs(tz) < 1e-4) this.offset.delete(w.id)
      else this.offset.set(w.id, off)
      w.root.position.z += off.z
      if (w.ground) {
        // Stand on the stone under the feet, eased so a step from one sett to the next is not a pop.
        const want = groundHeight(w.root.position.x, w.root.position.z) + spec.footLift
        const had = this.height.get(w.id)
        const y = had === undefined ? want : had + (want - had) * (1 - Math.exp((-spec.heightRate * dt) / 1000))
        this.height.set(w.id, y)
        w.root.position.y = y
      } else this.height.delete(w.id)
    }
    if (this.offset.size > walkers.length * 2) {
      const ids = new Set(walkers.map((w) => w.id))
      for (const id of this.offset.keys()) if (!ids.has(id)) this.offset.delete(id)
      for (const id of this.height.keys()) if (!ids.has(id)) this.height.delete(id)
    }
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}
