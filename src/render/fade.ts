import { Sprite, Mesh, MeshBasicMaterial, MeshToonMaterial, type Material, type Object3D } from 'three'

/**
 * Darkens a figure without touching the shared hero material: each figure that is fading gets
 * its own copy of the body material (with the same shading hook) and its colour is dimmed.
 * At 0 the shared material goes back on.
 */

interface Tinted {
  original?: Material
  dark?: MeshToonMaterial
}

function copyOf(source: MeshToonMaterial): MeshToonMaterial {
  const copy = source.clone()
  copy.onBeforeCompile = source.onBeforeCompile
  copy.customProgramCacheKey = source.customProgramCacheKey
  return copy
}

export function setDarkness(root: Object3D, dark: number): void {
  const level = Math.min(1, Math.max(0, dark))
  root.traverse((node) => {
    if (node instanceof Sprite) {
      node.material.color.multiplyScalar(1-level)
      return
    }
    if (!(node instanceof Mesh) || node.name === 'outline') return
    const tint = node.userData as Tinted
    if (node.material instanceof MeshBasicMaterial) {
      if (node.userData.kitGlow && level > 0) node.material.color.multiplyScalar(1 - level)
      return
    }
    if (level <= 0.001) {
      if (tint.original) {
        node.material = tint.original
        tint.original = undefined
      }
      return
    }
    if (!tint.original) {
      if (!(node.material instanceof MeshToonMaterial)) return
      tint.original = node.material
      tint.dark ??= copyOf(node.material)
      node.material = tint.dark
    }
    if (node.material instanceof MeshToonMaterial) node.material.color.setScalar(1 - level)
  })
}
