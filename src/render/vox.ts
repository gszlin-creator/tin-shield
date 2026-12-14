import { toonMaterial } from './toon'
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
} from 'three'

/** MagicaVoxel model, axes already converted to Y-up (x right, y up, z toward the camera). */
export interface VoxModel {
  size: [number, number, number]
  /** Color index per cell, 0 = empty. Layout x + y * sx + z * sx * sy. */
  grid: Uint8Array
  /** 256 RGBA bytes, index 0 unused. */
  palette: Uint8Array
  emissive: Set<number>
}

export interface VoxMeta {
  emissive?: number[]
  origin?: [number, number, number]
  rotation?: [number, number, number]
  sockets?: Record<string, [number, number, number]>
  /** Moving parts of a hero, in voxel coordinates (x, y, z-up). `box` is [x0, y0, z0, x1, y1, z1), `pivot` is the joint. */
  parts?: Record<string, VoxPart>
  /** Point lights, in voxel coordinates (x, y, z-up). */
  lamps?: [number, number, number][]
}

export interface VoxPart {
  box: [number, number, number, number, number, number]
  pivot: [number, number, number]
}

function inBox(box: VoxPart['box'], x: number, y: number, z: number): boolean {
  return x >= box[0] && y >= box[1] && z >= box[2] && x < box[3] && y < box[4] && z < box[5]
}

/** A copy of the model that keeps only the voxels inside `keep` and outside every box in `drop`. Same size, so coordinates line up. */
export function cropVox(model: VoxModel, keep: VoxPart['box'] | null, drop: VoxPart['box'][] = []): VoxModel {
  const [sx, sy, sz] = model.size
  const grid = new Uint8Array(model.grid.length)
  // sx, sy, sz here are the stored (y-up) sizes.
  for (let z = 0; z < sz; z++) {
    for (let y = 0; y < sy; y++) {
      for (let x = 0; x < sx; x++) {
        const at = x + y * sx + z * sx * sy
        if (!model.grid[at]) continue
        // The grid is stored y-up; boxes are written in MagicaVoxel's z-up coordinates.
        if (keep && !inBox(keep, x, z, y)) continue
        if (drop.some((box) => inBox(box, x, z, y))) continue
        grid[at] = model.grid[at]
      }
    }
  }
  return { ...model, grid }
}

/** Corner shade. Kept gentle so faces read as flat bands under the toon ramp. */
const AO = [0.72, 0.84, 0.93, 1]

export function parseVox(buffer: ArrayBuffer, meta?: VoxMeta): VoxModel {
  const view = new DataView(buffer)
  const ascii = (at: number) => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3))
  if (ascii(0) !== 'VOX ') throw new Error('Not a MagicaVoxel file')
  let cursor = 8
  const palette = defaultPalette()
  let size: [number, number, number] = [0, 0, 0]
  const chunks: { x: number; y: number; z: number; i: number }[] = []

  const readChunk = (end: number) => {
    while (cursor + 12 <= end) {
      const id = ascii(cursor)
      const content = view.getInt32(cursor + 4, true)
      const children = view.getInt32(cursor + 8, true)
      const start = cursor + 12
      const contentEnd = start + content
      const childEnd = contentEnd + children
      if (id === 'SIZE') {
        size = [view.getInt32(start, true), view.getInt32(start + 4, true), view.getInt32(start + 8, true)]
      } else if (id === 'XYZI') {
        const n = view.getInt32(start, true)
        for (let i = 0; i < n; i++) {
          const at = start + 4 + i * 4
          chunks.push({
            x: view.getUint8(at),
            y: view.getUint8(at + 1),
            z: view.getUint8(at + 2),
            i: view.getUint8(at + 3),
          })
        }
      } else if (id === 'RGBA') {
        for (let i = 0; i < 255; i++) {
          const at = start + i * 4
          const slot = i + 1
          palette[slot * 4] = view.getUint8(at)
          palette[slot * 4 + 1] = view.getUint8(at + 1)
          palette[slot * 4 + 2] = view.getUint8(at + 2)
          palette[slot * 4 + 3] = view.getUint8(at + 3)
        }
      } else if (children > 0) {
        const saved = cursor
        cursor = contentEnd
        readChunk(childEnd)
        cursor = saved
      }
      cursor = childEnd
    }
  }
  readChunk(buffer.byteLength)

  const [sx, sy, sz] = [size[0], size[2], size[1]]
  const grid = new Uint8Array(sx * sy * sz)
  for (const cell of chunks) {
    if (cell.i === 0) continue
    const y = cell.z
    const z = cell.y
    if (cell.x >= sx || y >= sy || z >= sz) continue
    grid[cell.x + y * sx + z * sx * sy] = cell.i
  }
  return {
    size: [sx, sy, sz],
    grid,
    palette,
    emissive: new Set(meta?.emissive ?? []),
  }
}

export interface MeshArrays {
  positions: Float32Array
  normals: Float32Array
  colors: Float32Array
  indices: Uint32Array
}

export function meshVox(model: VoxModel): { solid: MeshArrays; glow: MeshArrays } {
  const solidP: number[] = []
  const solidN: number[] = []
  const solidC: number[] = []
  const solidI: number[] = []
  const glowP: number[] = []
  const glowN: number[] = []
  const glowC: number[] = []
  const glowI: number[] = []
  const [sx, sy, sz] = model.size
  const dims = [sx, sy, sz]

  const at = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= sx || y >= sy || z >= sz) return 0
    return model.grid[x + y * sx + z * sx * sy]
  }

  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3
    const v = (axis + 2) % 3
    const du = dims[u]
    const dv = dims[v]
    for (let d = 0; d <= dims[axis]; d++) {
      const mask = new Int16Array(du * dv)
      for (let j = 0; j < dv; j++) {
        for (let i = 0; i < du; i++) {
          const neg = sample(axis, i, j, d - 1, at)
          const pos = sample(axis, i, j, d, at)
          if (neg !== 0 && pos === 0) mask[i + j * du] = neg
          else if (pos !== 0 && neg === 0) mask[i + j * du] = -pos
        }
      }
      for (let j = 0; j < dv; j++) {
        for (let i = 0; i < du; ) {
          const cell = mask[i + j * du]
          if (cell === 0) {
            i += 1
            continue
          }
          let w = 1
          while (i + w < du && mask[i + w + j * du] === cell) w += 1
          let h = 1
          outer: for (; j + h < dv; h++) {
            for (let k = 0; k < w; k++) {
              if (mask[i + k + (j + h) * du] !== cell) break outer
            }
          }
          for (let hy = 0; hy < h; hy++) {
            for (let k = 0; k < w; k++) mask[i + k + (j + hy) * du] = 0
          }
          emit(axis, u, v, i, j, d, w, h, cell, model, at, solidP, solidN, solidC, solidI, glowP, glowN, glowC, glowI)
          i += w
        }
      }
    }
  }

  return {
    solid: pack(solidP, solidN, solidC, solidI),
    glow: pack(glowP, glowN, glowC, glowI),
  }
}

function sample(axis: number, i: number, j: number, d: number, at: (x: number, y: number, z: number) => number): number {
  const p = [0, 0, 0]
  p[axis] = d
  p[(axis + 1) % 3] = i
  p[(axis + 2) % 3] = j
  return at(p[0], p[1], p[2])
}

function emit(
  axis: number,
  u: number,
  v: number,
  i: number,
  j: number,
  d: number,
  w: number,
  h: number,
  cell: number,
  model: VoxModel,
  at: (x: number, y: number, z: number) => number,
  solidP: number[],
  solidN: number[],
  solidC: number[],
  solidI: number[],
  glowP: number[],
  glowN: number[],
  glowC: number[],
  glowI: number[],
): void {
  const index = Math.abs(cell)
  const glow = model.emissive.has(index)
  const sign = cell > 0 ? 1 : -1
  const normal = [0, 0, 0]
  normal[axis] = sign
  const corners: [number, number][] = sign > 0
    ? [[i, j], [i + w, j], [i + w, j + h], [i, j + h]]
    : [[i, j], [i, j + h], [i + w, j + h], [i + w, j]]
  const positions: number[] = []
  const colors: number[] = []
  for (const [cu, cv] of corners) {
    const p = [0, 0, 0]
    p[axis] = d
    p[u] = cu
    p[v] = cv
    positions.push(p[0], p[1], p[2])
    const ao = glow ? 3 : cornerAO(p[0], p[1], p[2], axis, sign, cu, cv, i, j, at)
    const pr = model.palette[index * 4] / 255
    const pg = model.palette[index * 4 + 1] / 255
    const pb = model.palette[index * 4 + 2] / 255
    const shade = AO[ao]
    colors.push(pr * shade, pg * shade, pb * shade)
  }
  const destP = glow ? glowP : solidP
  const destN = glow ? glowN : solidN
  const destC = glow ? glowC : solidC
  const destI = glow ? glowI : solidI
  const base = destP.length / 3
  destP.push(...positions)
  for (let n = 0; n < 4; n++) destN.push(normal[0], normal[1], normal[2])
  destC.push(...colors)
  destI.push(base, base + 1, base + 2, base, base + 2, base + 3)
}

function cornerAO(
  x: number,
  y: number,
  z: number,
  axis: number,
  sign: number,
  cu: number,
  cv: number,
  i: number,
  j: number,
  at: (x: number, y: number, z: number) => number,
): number {
  const u = (axis + 1) % 3
  const v = (axis + 2) % 3
  const su = cu === i ? -1 : 1
  const sv = cv === j ? -1 : 1
  const side1p = [x, y, z]
  const side2p = [x, y, z]
  const cornerp = [x, y, z]
  side1p[axis] += sign > 0 ? 0 : -1
  side2p[axis] += sign > 0 ? 0 : -1
  cornerp[axis] += sign > 0 ? 0 : -1
  // Step back onto the air side of the face, then sideways.
  side1p[axis] = sign > 0 ? x : x - 1
  side2p[axis] = side1p[axis]
  cornerp[axis] = side1p[axis]
  side1p[u] += su
  side2p[v] += sv
  cornerp[u] += su
  cornerp[v] += sv
  const s1 = at(side1p[0], side1p[1], side1p[2]) !== 0
  const s2 = at(side2p[0], side2p[1], side2p[2]) !== 0
  const c = at(cornerp[0], cornerp[1], cornerp[2]) !== 0
  if (s1 && s2) return 0
  return 3 - (Number(s1) + Number(s2) + Number(c))
}

function pack(positions: number[], normals: number[], colors: number[], indices: number[]): MeshArrays {
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    colors: Float32Array.from(colors),
    indices: Uint32Array.from(indices),
  }
}

export function voxObject(model: VoxModel, voxelSize: number): Group {
  const { solid, glow } = meshVox(model)
  const group = new Group()
  group.scale.setScalar(voxelSize)
  if (solid.positions.length) {
    const mesh = new Mesh(geometry(solid), toonMaterial({ vertexColors: true }))
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
  }
  if (glow.positions.length) {
    const mesh = new Mesh(geometry(glow), new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
    }))
    group.add(mesh)
  }
  return group
}

function geometry(arrays: MeshArrays): BufferGeometry {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(arrays.positions, 3))
  geo.setAttribute('normal', new BufferAttribute(arrays.normals, 3))
  geo.setAttribute('color', new BufferAttribute(arrays.colors, 3))
  geo.setIndex(new BufferAttribute(arrays.indices, 1))
  return geo
}

function defaultPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 4)
  for (let i = 1; i < 256; i++) {
    const r = (i * 37) & 255
    const g = (i * 67) & 255
    const b = (i * 97) & 255
    palette[i * 4] = r
    palette[i * 4 + 1] = g
    palette[i * 4 + 2] = b
    palette[i * 4 + 3] = 255
  }
  return palette
}

/** Encode a model the same way MagicaVoxel does, for tests and the art script's twin. */
export function encodeVox(sizeX: number, sizeY: number, sizeZ: number, voxels: [number, number, number, number][], palette: Uint8Array): ArrayBuffer {
  const chunk = (tag: string, content: Uint8Array<ArrayBufferLike>, children: Uint8Array<ArrayBufferLike> = new Uint8Array()) => {
    const out = new Uint8Array(12 + content.length + children.length)
    out.set([tag.charCodeAt(0), tag.charCodeAt(1), tag.charCodeAt(2), tag.charCodeAt(3)])
    const view = new DataView(out.buffer)
    view.setInt32(4, content.length, true)
    view.setInt32(8, children.length, true)
    out.set(content, 12)
    out.set(children, 12 + content.length)
    return out
  }
  const size = new Uint8Array(12)
  const sizeView = new DataView(size.buffer)
  sizeView.setInt32(0, sizeX, true)
  sizeView.setInt32(4, sizeY, true)
  sizeView.setInt32(8, sizeZ, true)
  const xyzi = new Uint8Array(4 + voxels.length * 4)
  new DataView(xyzi.buffer).setInt32(0, voxels.length, true)
  voxels.forEach((voxel, index) => {
    const at = 4 + index * 4
    xyzi[at] = voxel[0]
    xyzi[at + 1] = voxel[1]
    xyzi[at + 2] = voxel[2]
    xyzi[at + 3] = voxel[3]
  })
  const rgba = new Uint8Array(256 * 4)
  for (let i = 0; i < 255; i++) rgba.set(palette.subarray((i + 1) * 4, (i + 2) * 4), i * 4)
  rgba.set(palette.subarray(0, 4), 255 * 4)
  const children = concat(chunk('SIZE', size), chunk('XYZI', xyzi), chunk('RGBA', rgba))
  const main = chunk('MAIN', new Uint8Array(), children)
  const file = new Uint8Array(8 + main.length)
  file.set([86, 79, 88, 32])
  new DataView(file.buffer).setInt32(4, 150, true)
  file.set(main, 8)
  return file.buffer
}

function concat(...parts: Uint8Array<ArrayBufferLike>[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const out = new Uint8Array(total)
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}
