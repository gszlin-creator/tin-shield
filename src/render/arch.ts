import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Group,
  Mesh,
  NearestFilter,
  RGBAFormat,
  type MeshToonMaterial,
} from 'three'
import { RENDER } from './config'
import { toonMaterial, toonRamp } from './toon'

// Street buildings in the new design language (docs/ART-STYLE.md, "Buildings and environment"),
// baked offline by scripts/arch/build.ts into public/models/arch/<id>-<level>.bin.gz:
// greedy-merged voxel faces plus a colour atlas whose RGB holds albedo with sky occlusion and
// bounce baked in, and whose alpha holds the building's own lamp light (255 = unlit glow).
// Sun, moon and sky stay live through the toon ramp, so day, night and weather still work.

/** Levels baked so far; a higher level uses the highest one available. */
/** Baked levels per model id: street buildings by id, plus props such as `tree` (levels are variants). */
export const ARCH_LEVELS: Partial<Record<string, number[]>> = {
  tree: [1, 2, 3],
  barge: [1],
  'yard-tavern': [1],
  'yard-forge': [1],
  'yard-alchemist': [1],
  mill: [1],
  wheel: [1],
  square: [1],
  quay: [1],
}

/** `?arch=0` turns the baked buildings off for one load (old models instead). */
export function archOn(): boolean {
  if (typeof location === 'undefined') return RENDER.arch.on
  const flag = new URLSearchParams(location.search).get('arch')
  return flag === null ? RENDER.arch.on : flag !== '0'
}

/** Shared by every arch material: how much the baked lamp light shows (0 by day, 1 at night) and its flicker. */
export const archUniforms = {
  archLamp: { value: 0 },
}

interface Loaded {
  geometry: BufferGeometry
  material: MeshToonMaterial
  atlas: DataTexture
  width: number
  /** Shift that puts the model's left edge at the plot's origin. */
  offset: number
}

const cache = new Map<string, Loaded | null>()
const pending = new Set<string>()
let epoch = 0

export function archEpoch(): number {
  return epoch
}

const tinted = new Map<string, MeshToonMaterial>()

/**
 * A fresh group for the building, or null while it loads (or when there is none). `tint` darkens
 * the lit albedo (not glow) for the back rows of the city, so the street in front reads first.
 */
export function archModel(id: string, level: number, tint = 1): { group: Group; width: number; offset: number } | null {
  const levels = ARCH_LEVELS[id]
  if (!levels || level <= 0) return null
  const use = [...levels].reverse().find((l) => l <= level) ?? levels[0]
  const key = `${id}-${use}`
  const hit = cache.get(key)
  if (hit === undefined) {
    request(key)
    return null
  }
  if (hit === null) return null
  let material = hit.material
  if (tint !== 1) {
    const tkey = `${key}@${tint.toFixed(3)}`
    material = tinted.get(tkey) ?? archMaterial(hit.atlas)
    material.color.setScalar(tint)
    tinted.set(tkey, material)
  }
  const mesh = new Mesh(hit.geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  const group = new Group()
  group.add(mesh)
  return { group, width: hit.width, offset: hit.offset }
}

let inflight = 0
let loadedCount = 0
let slowest = 0

function request(key: string): void {
  if (pending.has(key)) return
  pending.add(key)
  inflight += 1
  const t0 = performance.now()
  void load(key).then((loaded) => {
    cache.set(key, loaded)
    inflight -= 1
    // For playtests and bug reports: how many baked files have arrived, and the slowest load.
    loadedCount += 1
    slowest = Math.max(slowest, performance.now() - t0)
    document.documentElement.dataset.arch = `${loadedCount}/${pending.size} ${loaded ? 'ok' : 'miss:' + key} slowest ${Math.round(slowest)}ms`
    // The street rebuilds when the epoch changes: bump it once per batch of loads, not once per
    // model, or a first visit rebuilds the whole street a dozen times while the files arrive.
    if (inflight > 0) return
    epoch += 1
    window.dispatchEvent(new Event('guild-models'))
  })
}

async function load(key: string): Promise<Loaded | null> {
  const base = import.meta.env.BASE_URL || './'
  try {
    const res = await fetch(`${base}models/arch/${key}.bin.gz`)
    if (!res.ok) return null
    let buffer = await res.arrayBuffer()
    // Some servers already undo the gzip (Content-Encoding); otherwise inflate it here.
    const head = new Uint8Array(buffer, 0, 2)
    if (head[0] === 0x1f && head[1] === 0x8b) {
      const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
      buffer = await new Response(stream).arrayBuffer()
    }
    return parseArch(buffer)
  } catch {
    return null
  }
}

interface Header {
  res: number
  min: [number, number, number]
  quads: number
  atlasW: number
  atlasH: number
}

/** Decode a baked building: quads (Int16 x8: dir, plane, u0, v0, w, h, atlas x, atlas y) and the atlas. */
export function parseArch(buffer: ArrayBuffer): Loaded {
  const view = new DataView(buffer)
  const headLen = view.getUint32(4, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, headLen))) as Header
  const quads = new Int16Array(buffer, 8 + headLen, head.quads * 8)
  const atlas = new Uint8Array(buffer, 8 + headLen + head.quads * 16, head.atlasW * head.atlasH * 4)
  const s = 1 / head.res
  const pos = new Float32Array(head.quads * 12)
  const nor = new Int8Array(head.quads * 12)
  const uv = new Float32Array(head.quads * 8)
  const idx = new Uint32Array(head.quads * 6)
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]]
  let maxX = -Infinity
  let minX = Infinity
  for (let q = 0; q < head.quads; q++) {
    const [dir, plane, u0, v0, w, h, ax, ay] = quads.subarray(q * 8, q * 8 + 8)
    const axis = dir >> 1
    const sign = dir & 1
    const [ua, va] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1]
    for (let c = 0; c < 4; c++) {
      const [cu, cv] = corners[c]
      const o = (q * 4 + c) * 3
      const p = [0, 0, 0]
      p[axis] = head.min[axis] + plane * s
      p[ua] = head.min[ua] + (u0 + cu * w) * s
      p[va] = head.min[va] + (v0 + cv * h) * s
      pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2]
      maxX = Math.max(maxX, p[0])
      minX = Math.min(minX, p[0])
      nor[o + axis] = sign ? 127 : -127
      const t = (q * 4 + c) * 2
      uv[t] = (ax + cu * w + (cu ? -0.02 : 0.02)) / head.atlasW
      uv[t + 1] = (ay + cv * h + (cv ? -0.02 : 0.02)) / head.atlasH
    }
    const b = q * 4, i = q * 6
    if ((axis === 1) !== (sign === 1)) idx.set([b, b + 1, b + 2, b, b + 2, b + 3], i)
    else idx.set([b, b + 2, b + 1, b, b + 3, b + 2], i)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(pos, 3))
  geometry.setAttribute('normal', new BufferAttribute(nor, 3, true))
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setIndex(new BufferAttribute(idx, 1))
  geometry.computeBoundingSphere()
  const tex = new DataTexture(new Uint8Array(atlas), head.atlasW, head.atlasH, RGBAFormat)
  tex.magFilter = NearestFilter
  tex.minFilter = NearestFilter
  tex.generateMipmaps = false
  tex.flipY = false
  tex.needsUpdate = true
  return { geometry, material: archMaterial(tex), atlas: tex, width: maxX - minX, offset: -minX }
}

function archMaterial(atlas: DataTexture): MeshToonMaterial {
  const material = toonMaterial({ map: atlas, gradientMap: toonRamp() })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.archLamp = archUniforms.archLamp
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform float archLamp;\nvoid main() {`)
      .replace(
        '#include <map_fragment>',
        `vec4 archTexel = texture2D( map, vMapUv );
        if ( archTexel.a > 0.998 ) {
          // Unlit glow voxel: raw sRGB colour.
          diffuseColor.rgb = vec3( 0.0 );
          totalEmissiveRadiance += pow( archTexel.rgb, vec3( 2.2 ) ) * ${RENDER.arch.glow.toFixed(2)};
        } else {
          // The bake multiplies sRGB albedo by occlusion; a gentler curve than 2.2 keeps the occlusion
          // from being squared into mud while the palette stays close to its sRGB values.
          vec3 albedo = pow( archTexel.rgb * archTexel.rgb * 2.0, vec3( ${RENDER.arch.decodeGamma.toFixed(2)} ) ) * ${RENDER.arch.gain.toFixed(2)};
          diffuseColor.rgb *= albedo;
          float lamp = archTexel.a * archTexel.a * 3.0 * ${RENDER.arch.lampGain.toFixed(2)};
          totalEmissiveRadiance += albedo * vec3( ${RENDER.arch.lampColor.map((v) => v.toFixed(3)).join(', ')} ) * lamp * archLamp;
        }
        diffuseColor.a = 1.0;`,
      )
  }
  return material
}
