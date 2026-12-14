import { BoxGeometry, Color, Group, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import { RENDER } from './config'

/**
 * Small voxel flames in the lamps and torches. They lick and sway on their own, each
 * out of step with the others. Their light is not theirs: the street's point lights
 * flicker only a little (see `flicker`), so the scene around them stays steady.
 */

export interface FlameSpot {
  x: number
  y: number
  z: number
  /** World height of the flame. */
  size: number
}

export interface Flames {
  group: Group
  set(spots: FlameSpot[]): void
  step(seconds: number, night: boolean): void
}

/** A wobble between -1 and 1 made of three out-of-step sines, so it never visibly repeats. */
export function flicker(seconds: number, phase: number): number {
  return 0.5 * Math.sin(seconds * 9.1 + phase) + 0.3 * Math.sin(seconds * 15.7 + phase * 2.3) + 0.2 * Math.sin(seconds * 23.3 + phase * 1.7)
}

const PARTS = 3
const box = new BoxGeometry(1, 1, 1)
const dummy = new Object3D()

export function createFlames(): Flames {
  const spec = RENDER.flames
  const group = new Group()
  let spots: FlameSpot[] = []
  let mesh: InstancedMesh | null = null
  const material = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  return {
    group,
    set(next) {
      spots = next
      if (mesh) {
        group.remove(mesh)
        mesh.dispose()
      }
      mesh = new InstancedMesh(box, material, Math.max(1, spots.length * PARTS))
      mesh.count = spots.length * PARTS
      mesh.frustumCulled = false
      const c = new Color()
      spots.forEach((_, i) => {
        spec.colors.forEach((hex, k) => mesh?.setColorAt(i * PARTS + k, c.setHex(hex).multiplyScalar(spec.glow[k])))
      })
      group.add(mesh)
    },
    step(seconds, night) {
      if (!mesh) return
      const dim = night ? 1 : spec.day
      spots.forEach((spot, i) => {
        const p = i * 2.399
        const a = flicker(seconds, p)
        const b = flicker(seconds * 1.3, p + 4.1)
        const s = spot.size * dim
        // Outer flame, inner core, and a tip that sways and pinches.
        const parts: [number, number, number, number, number][] = [
          [0, 0.34 + a * 0.05, 0.5, 0.68 + a * 0.12, 0.5],
          [b * 0.03, 0.26 + a * 0.03, 0.3, 0.42 + a * 0.08, 0.3],
          [a * 0.09 + b * 0.05, 0.78 + a * 0.1 + b * 0.04, 0.24 + b * 0.05, 0.3 + b * 0.1, 0.24],
        ]
        parts.forEach(([ox, oy, sx, sy, sz], k) => {
          dummy.position.set(spot.x + ox * s, spot.y + oy * s, spot.z)
          dummy.scale.set(Math.max(0.001, sx * s), Math.max(0.001, sy * s), Math.max(0.001, sz * s))
          dummy.rotation.set(0, 0, (k === 2 ? a : b) * 0.12)
          dummy.updateMatrix()
          mesh?.setMatrixAt(i * PARTS + k, dummy.matrix)
        })
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
