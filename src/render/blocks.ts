import { toonMaterial } from './toon'
import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  MeshToonMaterial,
  Object3D,
} from 'three'

/** World size of one building block. */
export const U = 0.16

export interface Stamp {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  color: number
  emissive?: number
  intensity?: number
  roughness?: number
  metalness?: number
  /** Small rotations (radians) about y, then x and z, for setts that have settled unevenly. */
  yaw?: number
  tiltX?: number
  tiltZ?: number
}

export interface Lamp {
  x: number
  y: number
  z: number
  color: number
  intensity: number
  distance: number
}

const geo = new BoxGeometry(1, 1, 1)
const mats = new Map<string, MeshToonMaterial>()
const dummy = new Object3D()
const tint = new Color()

export function put(
  out: Stamp[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  extra: Partial<Stamp> = {},
): void {
  if (w <= 0 || h <= 0 || d <= 0) return
  out.push({ x, y, z, w, h, d, color, roughness: 0.82, metalness: 0.02, ...extra })
}

export function material(sample: Pick<Stamp, 'color' | 'emissive' | 'intensity' | 'roughness' | 'metalness'>): MeshToonMaterial {
  const key = `${sample.color}|${sample.emissive ?? 0}|${sample.intensity ?? 1}|${sample.roughness ?? 0.82}|${sample.metalness ?? 0.02}`
  const hit = mats.get(key)
  if (hit) return hit
  // Roughness and metalness stay in the stamp for the key, but the toon look ignores them.
  const mat = toonMaterial({
    color: sample.color,
    emissive: sample.emissive ?? 0x000000,
    emissiveIntensity: sample.emissive ? (sample.intensity ?? 1) : 0,
  })
  mats.set(key, mat)
  return mat
}

export function stampGroup(stamps: Stamp[], unit = U): Group {
  const buckets = new Map<string, Stamp[]>()
  for (const stamp of stamps) {
    const key = `${stamp.emissive ?? 0}|${stamp.intensity ?? 1}|${stamp.roughness ?? 0.82}|${stamp.metalness ?? 0.02}`
    const list = buckets.get(key)
    if (list) list.push(stamp)
    else buckets.set(key, [stamp])
  }
  const group = new Group()
  for (const list of buckets.values()) {
    const sample = list[0]
    const mat = material({ ...sample, color: 0xffffff })
    const mesh = new InstancedMesh(geo, mat, list.length)
    list.forEach((stamp, index) => {
      dummy.position.set((stamp.x + stamp.w / 2) * unit, (stamp.y + stamp.h / 2) * unit, (stamp.z + stamp.d / 2) * unit)
      dummy.scale.set(stamp.w * unit, stamp.h * unit, stamp.d * unit)
      dummy.rotation.set(stamp.tiltX ?? 0, stamp.yaw ?? 0, stamp.tiltZ ?? 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      tint.setHex(stamp.color)
      mesh.setColorAt(index, tint)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.frustumCulled = false
    mesh.castShadow = !sample.emissive
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
