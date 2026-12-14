// Voxelise a building, bake light-independent lighting, greedy-merge faces into a colour atlas.
//
// Output per building (docs/ART-STYLE.md, "Baked lighting"):
// - quads: coplanar voxel faces merged into rectangles (Int16: dir, plane, u0, v0, w, h, au, av)
// - atlas RGBA, one texel per voxel face: RGB = sqrt(albedo x sky occlusion x bounce / 2),
//   A = sqrt(baked lamp light) in 0..254, or 255 for unlit glow voxels.
// Sun, moon and hemisphere light stay live in the game (day/night/weather); only what does not
// depend on them is baked, plus the building's own lamps for night.
import type { Building } from './building'
import { GLOW, hash, type V3 } from './kit'

export interface Baked {
  res: number
  min: V3
  quads: Int16Array
  atlasW: number
  atlasH: number
  atlas: Uint8Array
  stats: { faces: number; quads: number; ms: number }
}

const DIRS: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
// The street camera looks down -z from above: faces pointing -y or -z are never seen.
const KEEP = [true, true, true, false, true, false]
const SOLID = 1 << 30
const BURIED = 1 << 29

export function bakeBuilding(b: Building, res = 80): Baked {
  const t0 = Date.now()
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity]
  for (const p of b.parts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.min[i]); hi[i] = Math.max(hi[i], p.max[i]) }
  const s = 1 / res
  const nx = Math.ceil((hi[0] - lo[0]) * res), ny = Math.ceil((hi[1] - lo[1]) * res), nz = Math.ceil((hi[2] - lo[2]) * res)
  const grid = new Uint32Array(nx * ny * nz)
  const at = (x: number, y: number, z: number): number => x + nx * (y + ny * z)
  const filled = (x: number, y: number, z: number): boolean => x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz && grid[at(x, y, z)] !== 0
  const p: V3 = [0, 0, 0]
  // Fill: each part over its own bounds, skipping 6^3 blocks the distance says are empty or buried.
  const B = 6
  for (const part of b.parts) {
    const x0 = Math.max(0, Math.floor((part.min[0] - lo[0]) * res)), x1 = Math.min(nx, Math.ceil((part.max[0] - lo[0]) * res))
    const y0 = Math.max(0, Math.floor((part.min[1] - lo[1]) * res)), y1 = Math.min(ny, Math.ceil((part.max[1] - lo[1]) * res))
    const z0 = Math.max(0, Math.floor((part.min[2] - lo[2]) * res)), z1 = Math.min(nz, Math.ceil((part.max[2] - lo[2]) * res))
    const margin = B * s * 0.87 * 1.35 + 2 * s
    for (let bz = z0; bz < z1; bz += B) for (let by = y0; by < y1; by += B) for (let bx = x0; bx < x1; bx += B) {
      const ex = Math.min(bx + B, x1), ey = Math.min(by + B, y1), ez = Math.min(bz + B, z1)
      p[0] = lo[0] + ((bx + ex) / 2) * s; p[1] = lo[1] + ((by + ey) / 2) * s; p[2] = lo[2] + ((bz + ez) / 2) * s
      const d = part.field(p)[0]
      if (d > margin) continue
      if (d < -margin) {
        for (let z = bz; z < ez; z++) for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) if (!grid[at(x, y, z)]) grid[at(x, y, z)] = BURIED
        continue
      }
      for (let z = bz; z < ez; z++) for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
        const i = at(x, y, z)
        if (grid[i] & SOLID) continue
        p[0] = lo[0] + (x + 0.5) * s; p[1] = lo[1] + (y + 0.5) * s; p[2] = lo[2] + (z + 0.5) * s
        const [dd, c] = part.field(p)
        if (dd <= 0) grid[i] = SOLID | c
      }
    }
  }
  // Colour of a voxel that was only marked buried: find the part that owns it.
  const colourAt = (x: number, y: number, z: number): number => {
    const v = grid[at(x, y, z)]
    if (v & SOLID) return v & 0x1ffffff
    p[0] = lo[0] + (x + 0.5) * s; p[1] = lo[1] + (y + 0.5) * s; p[2] = lo[2] + (z + 0.5) * s
    let best = Infinity, col = 0x808080
    for (const part of b.parts) {
      if (p[0] < part.min[0] || p[1] < part.min[1] || p[2] < part.min[2] || p[0] > part.max[0] || p[1] > part.max[1] || p[2] > part.max[2]) continue
      const [d, c] = part.field(p)
      if (d < best) { best = d; col = c }
    }
    return col
  }
  // Coarse occupancy for the bake rays (20 per unit), with an albedo per cell for bounce.
  const R = 20, k = Math.max(1, Math.round(res / R))
  const cx = Math.ceil(nx / k), cy = Math.ceil(ny / k), cz = Math.ceil(nz / k)
  const occ = new Uint8Array(cx * cy * cz)
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (grid[at(x, y, z)]) occ[Math.floor(x / k) + cx * (Math.floor(y / k) + cy * Math.floor(z / k))] = 1
  const cs = k * s
  const blocked = (o: V3, d: V3, len: number, step: number): boolean => {
    for (let t = step; t < len; t += step) {
      const i = Math.floor((o[0] + d[0] * t - lo[0]) / cs), j = Math.floor((o[1] + d[1] * t - lo[1]) / cs), l = Math.floor((o[2] + d[2] * t - lo[2]) / cs)
      if (i < 0 || j < 0 || l < 0 || i >= cx || j >= cy || l >= cz) {
        // Outside the building: the street floor occludes anything below it.
        if (b.floor && o[1] + d[1] * t < 0) return true
        continue
      }
      if (occ[i + cx * (j + cy * l)]) return true
    }
    return false
  }
  // Hemisphere directions (Fibonacci), rotated onto each face direction.
  const N_RAYS = 24
  const HEMI: V3[] = []
  for (let i = 0; i < N_RAYS; i++) {
    const u = (i + 0.5) / N_RAYS, phi = i * 2.399963, r = Math.sqrt(u)
    HEMI.push([Math.cos(phi) * r, Math.sqrt(1 - u), Math.sin(phi) * r])
  }
  const onto = (v: V3, n: V3): V3 => {
    // Map +y onto n (axis-aligned normals only).
    if (n[1] === 1) return v
    if (n[1] === -1) return [v[0], -v[1], -v[2]]
    if (n[0] !== 0) return [n[0] * v[1], -n[0] * v[0], v[2]]
    return [v[0], -n[2] * v[2], n[2] * v[1]]
  }
  const lights = b.lights.map((l) => ({ ...l }))
  // Light at a face corner: [occlusion 0..1, lamp light]. Cached per corner and direction.
  const cache = new Map<number, [number, number]>()
  const corner = (gx: number, gy: number, gz: number, f: number): [number, number] => {
    const key = ((gx * 2048 + gy) * 2048 + gz) * 8 + f
    const hit = cache.get(key)
    if (hit) return hit
    const n = DIRS[f]
    const o: V3 = [lo[0] + gx * s + n[0] * 0.05, lo[1] + gy * s + n[1] * 0.05, lo[2] + gz * s + n[2] * 0.05]
    let open = 0
    const jit = hash(gx, gy, gz) * Math.PI * 2
    const cj = Math.cos(jit), sj = Math.sin(jit)
    for (const h of HEMI) {
      const d = onto([h[0] * cj - h[2] * sj, h[1], h[0] * sj + h[2] * cj], n)
      if (!blocked(o, d, 1.8, 0.045)) open += d[1] > -0.1 ? 1 : 0.4
    }
    const vis = open / N_RAYS
    let lamp = 0
    for (const l of lights) {
      const v: V3 = [l.at[0] - o[0], l.at[1] - o[1], l.at[2] - o[2]]
      const dist = Math.hypot(v[0], v[1], v[2])
      if (dist > l.dist * 1.3) continue
      const d: V3 = [v[0] / dist, v[1] / dist, v[2] / dist]
      const ndl = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
      if (ndl <= 0 || blocked(o, d, dist - 0.12, 0.05)) continue
      lamp += Math.pow(Math.max(0, 1 - dist / (l.dist * 1.3)), 1.6) * l.power * ndl
    }
    const out: [number, number] = [vis, lamp]
    cache.set(key, out)
    return out
  }
  // Faces: per direction and plane, map (u, v) -> packed RGBA texel.
  const planes = new Map<number, Map<number, number>>()
  let faces = 0
  const enc = (v: number): number => Math.min(254, Math.round(Math.sqrt(Math.max(0, v)) * 254))
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    if (!grid[at(x, y, z)]) continue
    for (let f = 0; f < 6; f++) {
      if (!KEEP[f] && !b.allFaces) continue
      if (b.drop.includes(f)) continue
      const n = DIRS[f]
      if (filled(x + n[0], y + n[1], z + n[2])) continue
      const c = colourAt(x, y, z)
      const axis = n[0] ? 0 : n[1] ? 1 : 2
      const sign = n[axis] > 0 ? 1 : 0
      const plane = [x, y, z][axis] + sign
      const [ua, va] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1]
      const u = [x, y, z][ua], v = [x, y, z][va]
      let texel: number
      if (c & GLOW) {
        texel = (((c >> 16) & 255) << 24) | (((c >> 8) & 255) << 16) | ((c & 255) << 8) | 255
      } else {
        // Corners of the face in grid coordinates; average their light.
        let vis = 0, lamp = 0
        for (const [a, bb] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const g: V3 = [x, y, z]
          g[axis] = plane
          g[ua] += a
          g[va] += bb
          const [cv, cl] = corner(g[0], g[1], g[2], f)
          vis += cv / 4
          lamp += cl / 4
        }
        // Small-scale cavity from the 3^3 neighbourhood, as on the characters.
        let kk = 0
        for (let a = -1; a <= 1; a++) for (let bb = -1; bb <= 1; bb++) for (let e = -1; e <= 1; e++) if (filled(x + a, y + bb, z + e)) kk++
        const cav = Math.min(1.08, Math.max(0.8, 1.16 - (kk / 27) * 0.44))
        const ao = (0.3 + 0.7 * Math.pow(vis, 0.85)) * cav * (1 + (hash(x, y, z) - 0.5) * 0.05)
        const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, bl = (c & 255) / 255
        // A touch of warm bounce where the face is enclosed.
        const warm = (1 - vis) * 0.12
        texel = (enc((r * ao + warm * r) / 2) << 24) | (enc((g * ao + warm * g * 0.8) / 2) << 16) | (enc((bl * ao + warm * bl * 0.6) / 2) << 8) | enc(lamp / 3)
      }
      const key = (axis * 2 + sign) * 65536 + plane
      let mp = planes.get(key)
      if (!mp) { mp = new Map(); planes.set(key, mp) }
      mp.set(u + v * 65536, texel)
      faces++
    }
  }
  // Greedy rectangles, then shelf-pack them into the atlas (tallest first).
  const rects: { dir: number; plane: number; u0: number; v0: number; w: number; h: number; texels: number[] }[] = []
  for (const [key, mp] of planes) {
    const dir = Math.floor(key / 65536), plane = key % 65536
    const used = new Set<number>()
    for (const k0 of [...mp.keys()].sort((a, bb) => a - bb)) {
      if (used.has(k0)) continue
      const u0 = k0 % 65536, v0 = Math.floor(k0 / 65536)
      let w = 1
      while (mp.has(k0 + w) && !used.has(k0 + w) && u0 + w < 65536) w++
      let h = 1
      grow: for (;;) {
        for (let i = 0; i < w; i++) { const kk = k0 + i + h * 65536; if (!mp.has(kk) || used.has(kk)) break grow }
        h++
      }
      const texels: number[] = []
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const kk = k0 + i + j * 65536; used.add(kk); texels.push(mp.get(kk) ?? 0) }
      rects.push({ dir, plane, u0, v0, w, h, texels })
    }
  }
  rects.sort((a, bb) => bb.h - a.h)
  const atlasW = 2048
  let ax = 0, ay = 0, row = 0
  const placed: [number, number][] = []
  for (const r of rects) {
    if (ax + r.w > atlasW) { ax = 0; ay += row; row = 0 }
    placed.push([ax, ay])
    ax += r.w
    row = Math.max(row, r.h)
  }
  const atlasH = ay + row
  const atlas = new Uint8Array(atlasW * atlasH * 4)
  const quads = new Int16Array(rects.length * 8)
  rects.forEach((r, i) => {
    const [px, py] = placed[i]
    for (let j = 0; j < r.h; j++) for (let ii = 0; ii < r.w; ii++) {
      const t = r.texels[j * r.w + ii]
      const o = ((py + j) * atlasW + px + ii) * 4
      atlas[o] = (t >>> 24) & 255; atlas[o + 1] = (t >>> 16) & 255; atlas[o + 2] = (t >>> 8) & 255; atlas[o + 3] = t & 255
    }
    quads.set([r.dir, r.plane, r.u0, r.v0, r.w, r.h, px, py], i * 8)
  })
  return { res, min: lo, quads, atlasW, atlasH, atlas, stats: { faces, quads: rects.length, ms: Date.now() - t0 } }
}
