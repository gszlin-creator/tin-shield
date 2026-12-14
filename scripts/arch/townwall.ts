// The town walls across each end of the street (George, 12-11: "update town walls too"), in the street's
// design language: big settled ashlar with a battered foot, a string course, a round-headed gate with a
// voussoir ring and a golem keystone, a half-raised portcullis, crenellations, a round tower with a slate
// cap behind the street, ivy curtains and a tree rooted on the wall walk. Torch flames and the light
// beyond the left gate stay live (src/render/edges.ts, flames.ts).
// Variant 1 = left wall, 2 = right wall. Origin: x = 0 on the wall's inner face (the street side), the wall
// runs outward (-x on the left, +x on the right); z and y are world units.
import { C, MISS, U, ashlar, capsule, clamp01, ellipsoid, fbm, hash, ivy, mix, noise, pick, rbox, rubble, shade, smin, type Hit, type V3 } from './kit'
import { Building, vox } from './building'

// Mirrors src/render/config.ts RENDER.edges (blocks x 0.16).
const B = 0.16
const T = 9 * B, H = 50 * B, Z0 = -70 * B, Z1 = 112 * B
const G0 = 13 * B, G1 = 47 * B, GH = 30 * B
const TZ = -18 * B, TR = 11 * B
const SLATE = [0x4a4e56, 0x42464e, 0x52565c, 0x3c4048, 0x585a5e]

export function townWall(variant: number): Building {
  const g = new Building()
  const side = variant === 1 ? -1 : 1
  // The outer face looks away from the street: never seen.
  g.drop = [side < 0 ? 1 : 0]
  // s: distance outward from the inner face; the street sees the face at s = 0.
  const S = (p: V3): V3 => [side < 0 ? -p[0] : p[0], p[1], p[2]]
  const gm = (G0 + G1) / 2, gh = (G1 - G0) / 2
  const seed = 500 + variant * 10
  const xlo = side < 0 ? -T - 0.3 : -0.5, xhi = side < 0 ? 0.5 : T + 0.3
  g.add(vox((p) => {
    const [s, y, z] = S(p)
    if (z < Z0 || z > Z1) return MISS
    const a = ashlar(z * 0.8, y * 0.8, seed)
    const batter = 0.18 * clamp01(1 - y / 1.2)
    let d = Math.max(-s - batter - a.rel * 0.7, s - T, -y - 0.1, y - H)
    // The gate: round-headed opening through the whole thickness.
    const gate = (() => {
      const u = z - gm
      if (y > GH - gh) return Math.hypot(u, y - (GH - gh)) - gh
      return Math.max(Math.abs(u) - gh, -y - 0.2)
    })()
    if (gate < 0) d = Math.max(d, -gate)
    if (d > 0) return [d, 0]
    const inPassage = gate < 0.02 && s > 0.03
    let c = shade(a.c, 0.78 + 0.22 * clamp01(y / 2.5))
    if (inPassage) c = shade(a.c, 0.5)
    // Voussoir ring and keystone round the arch on the street face.
    const ring = gate > 0 && gate < 0.32 && s < 0.12 && y > GH - gh - 0.2
    if (ring) {
      const ang = Math.atan2(y - (GH - gh), z - gm)
      const v = Math.floor(ang * 7 + 30)
      const key = Math.abs(ang - Math.PI / 2) < 0.12
      return [d - 0.06, key ? shade(pick(C.golem, noise(z * 9, y * 9, 2)), 1.05) : shade(pick(C.stone, hash(v, 3, seed)), v % 2 ? 0.95 : 1.1)]
    }
    // String course and damp, moss low down and in the joints.
    if (Math.abs(y - 4.2) < 0.07 && s < 0.08) return [d - 0.05, shade(C.stone[5], 1.02)]
    if (y < 0.7 && noise(z * 3, y * 3, seed) > 0.55) c = mix(c, 0x3e4a2e, 0.45)
    if (noise(z * 1.3, y * 1.3, seed + 1) > 0.7) c = mix(c, pick(C.leaf, noise(z * 9, y * 9, 3)), 0.5)
    return [d, c]
  }, [xlo, -0.15, Z0], [xhi, H + 0.1, Z1]))
  // Battlements, the walkway lip, the portcullis, the golem face over the gate.
  g.add(vox((p) => {
    const [s, y, z] = S(p)
    let h: Hit = MISS
    const mz = ((z - Z0) % 0.96 + 0.96) % 0.96
    const broken = hash(Math.floor((z - Z0) / 0.96), seed, 4) > 0.85
    const mer = Math.max(Math.abs(mz - 0.48) - 0.28, y - H - (broken ? 0.25 : 0.62), H - 0.02 - y, -s - 0.02, s - T * 0.4, Z0 - z, z - Z1)
    if (mer < h[0]) {
      const r = rubble(z, y, seed + 2)
      h = [mer - r.rel * 0.4, r.c]
    }
    const lip = Math.max(-s - 0.16, s - 0.02, Math.abs(y - H + 0.18) - 0.07, Z0 - z, z - Z1)
    if (lip < h[0]) h = [lip, shade(C.stone[5], 0.92)]
    // Half-raised portcullis inside the passage.
    const ps = Math.abs(s - T * 0.5)
    if (ps < 0.08 && y > GH * 0.55 - 0.3 && y < GH && Math.abs(z - gm) < gh) {
      const bar = Math.abs(((z - G0) / 0.45 % 1 + 1) % 1 - 0.5) > 0.4 || Math.abs((((y - GH * 0.55) / 0.6) % 1 + 1) % 1 - 0.5) > 0.42
      const tooth = y < GH * 0.55 && Math.abs(((z - G0) / 0.45 % 1 + 1) % 1 - 0.5) > 0.4
      if (bar || tooth) h = [ps - 0.06, Math.abs(((y * 7) % 1 + 1) % 1 - 0.5) > 0.4 ? C.rust : C.iron]
    }
    // Golem face over the keystone, rune eyes.
    const fy = y - (GH + 0.55), fz = z - gm
    const face = Math.max(Math.abs(fz) - 0.38, Math.abs(fy) - 0.34, -s - 0.12, s)
    if (face < h[0]) {
      const eye = Math.hypot((Math.abs(fz) - 0.14) / 0.08, (fy - 0.06) / 0.035) < 1
      const brow = Math.abs(fy - 0.15) < 0.035 && Math.abs(fz) < 0.28
      h = [face - (brow ? 0.04 : 0), eye ? C.rune : shade(pick(C.golem, noise(z * 9, y * 9, 2)), brow ? 1.15 : 0.92)]
    }
    // Iron torch brackets (the flames are live), banners either side of the gate.
    for (const bz of [G0 - 3 * B + 0.1, G1 + 2 * B + 0.1]) {
      const br = Math.min(rbox([s, y, z], [-0.12, GH * 0.62 - 2 * B + 0.08, bz], [0.12, 0.08, 0.08], 0.01), capsule([s, y, z], [-0.16, GH * 0.62 - 0.2, bz], [-0.16, GH * 0.62 + 0.15, bz], 0.06, 0.05)[0])
      if (br < h[0]) h = [br, y > GH * 0.62 - 0.1 ? C.wood[2] : C.iron]
    }
    for (const bz of [G0 - 0.75, G1 + 0.75]) {
      const wave = 0.02 * Math.sin(y * 7 + bz)
      const bottom = 3.4 + 0.18 * clamp01(1 - Math.abs(z - bz) / 0.28)
      const ban = Math.max(Math.abs(z - bz) - 0.28, Math.abs(s + 0.05 + wave) - 0.014, y - 5.6, bottom - y)
      if (ban < h[0]) {
        const emblem = Math.hypot(z - bz, y - 4.9) < 0.12
        h = [ban, emblem ? C.brassHi : Math.abs(z - bz) > 0.24 ? C.brass : shade(variant === 1 ? 0x6a2a24 : 0x2a3a5a, 0.85 + noise(z * 9, y * 9, 1) * 0.2)]
      }
      const pole = capsule([s, y, z], [-0.02, 5.62, bz - 0.34], [-0.02, 5.62, bz + 0.34], 0.018, 0.018)[0]
      if (pole < h[0]) h = [pole, C.iron]
    }
    return h
  }, [xlo, 0, Z0], [xhi, H + 0.7, Z1]))
  // Round tower behind the street with arrow slits and a steep slate cap.
  const TH = H + 22 * B
  g.add(vox((p) => {
    const [s, y, z] = S(p)
    const cs = T / 2
    const r = Math.hypot(s - cs, z - TZ)
    const ang = Math.atan2(z - TZ, s - cs)
    const a = ashlar((ang + Math.PI) * TR, y, seed + 5)
    const batter = 0.12 * clamp01(1 - y / 1.2)
    let h: Hit = [Math.max(r - TR - batter - a.rel * 0.6, -y - 0.1, y - TH), shade(a.c, 0.8 + 0.2 * clamp01(y / 3))]
    const facing = Math.abs(z - (TZ + TR * 0.7)) < 0.1 && -s > -0.2
    if (facing && h[0] > -0.15 && ((y > 2.4 && y < 3.0) || (y > 5.0 && y < 5.6) || (y > 7.6 && y < 8.2))) h = [Math.max(h[0], -(r - TR + 0.12)), 0x15161a]
    const ring = Math.max(r - TR - 0.12, Math.abs(y - TH + 0.12) - 0.12)
    if (ring < h[0]) h = [ring, shade(C.stone[5], 0.95)]
    const capH = 4.3
    const t = (y - TH) / capH
    const rc = (TR + 0.25) * (1 - t) + 0.03
    const cd = Math.max(r - rc, TH - 0.02 - y, y - TH - capH) * 0.6
    if (cd < h[0]) {
      const row = Math.floor((y - TH) / 0.14)
      const col = Math.floor(((ang + Math.PI) * rc) / 0.13 + (row % 2) * 0.5)
      h = [cd, shade(pick(SLATE, hash(row, col, seed)), 0.8 + (((y - TH) % 0.14) / 0.14) * 0.3)]
    }
    const fin = capsule([s, y, z], [cs, TH + capH - 0.05, TZ], [cs, TH + capH + 0.8, TZ], 0.04, 0.02)[0]
    if (fin < h[0]) h = [fin, C.iron]
    const vane = ellipsoid([s, y, z], [cs, TH + capH + 0.6, TZ + 0.12], [0.03, 0.1, 0.2])
    if (vane < h[0]) h = [vane, C.brass]
    return h
  }, [xlo - 1.5, -0.15, TZ - TR - 0.4], [xhi + 1.5, TH + 4.3 + 0.9, TZ + TR + 0.4]))
  // Ivy curtains on the street face, and a gnarled tree rooted on the wall walk.
  g.add(vox((p) => {
    const [s, y, z] = S(p)
    let h: Hit = MISS
    const q: V3 = [z, y, -s]
    h = U(h, ivy(q, -8.5, -6.8, H - 0.1, 2.6, 0.05, seed + 6))
    h = U(h, ivy(q, G1 + 1.6, G1 + 2.6, H - 0.1, 3.4, 0.05, seed + 7))
    h = U(h, ivy(q, -2.0, -1.0, 4.15, 1.4, 0.06, seed + 8))
    // Tree on the walk.
    const tz = -5.2, ts = T * 0.5
    const tw = 0.04 * Math.sin(y * 6 + z * 3)
    let wood = capsule([s + tw, y, z], [ts, H - 0.1, tz], [ts - 0.2, H + 1.4, tz + 0.2], 0.2, 0.12)[0]
    wood = smin(wood, capsule([s, y, z], [ts - 0.15, H + 1.0, tz + 0.1], [ts - 0.6, H + 1.9, tz + 0.9], 0.09, 0.05)[0], 0.07)
    // Roots over the parapet edge.
    wood = smin(wood, capsule([s, y, z], [ts, H + 0.05, tz], [-0.12, H - 0.9, tz + 0.3], 0.1, 0.04)[0], 0.06)
    if (wood < h[0]) h = [wood, shade(pick(C.bark, noise(s * 20, y * 5, z * 20)), 0.8 + noise(z * 30, y * 6, 1) * 0.3)]
    let can = 9
    for (const [c, r] of [[[ts - 0.3, H + 1.9, tz + 0.3], [0.95, 0.55, 1.0]], [[ts - 0.7, H + 1.8, tz + 1.0], [0.6, 0.38, 0.6]]] as [V3, V3][]) can = smin(can, ellipsoid([s, y, z], c, r), 0.25)
    can += (fbm(s * 3, y * 3, z * 3) - 0.5) * 0.3
    if (can < h[0]) {
      const up = clamp01((y - H - 1.3) / 1.1)
      h = [can, shade(pick(C.leaf, up * 0.7 + fbm(s * 4, y * 4, z * 4) * 0.4), 0.8 + up * 0.3)]
    }
    return h
  }, [xlo - 0.6, 0.8, -9.0], [xhi + 0.6, H + 2.8, G1 + 2.8]))
  // Glow on the keystone runes reads at night; a warm wash from the torches is baked in.
  for (const bz of [G0 - 3 * B + 0.1, G1 + 2 * B + 0.1]) g.light(0xffa050, 1.4, 2.4, side * -0.3, GH * 0.62, bz)
  g.light(0x7ae8e0, 0.6, 1.2, side * -0.2, GH + 0.6, gm)
  return g
}
