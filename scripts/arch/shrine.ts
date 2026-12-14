// The shrine as the golem ruin study: megalith plinth with a carved rune-eyed face, broken ashlar
// wall with an arch into a dark court, a gnarled tree growing out of the wall head, vines.
import {
  C, GLOW, MISS, U, ashlar, beam, capsule, clamp01, ellipsoid, fbm, hash, ivy, litGlass, mix, noise, opening, pick,
  planks, rbox, rubble, shade, smin, type Hit, type V3,
} from './kit'
import { Building, vox } from './building'
import { dress } from './dress'

export function shrine(level: number): Building {
  const g = new Building()
  const Wd = 3.4
  const topAt = (x: number): number => {
    const col = Math.floor(x / 0.34)
    const prof = 4.3 - Math.pow(Math.abs(x / Wd - 0.3), 1.2) * 3.2 - hash(col, 7, 7) * 0.55
    return Math.max(1.9, Math.round(prof / 0.24) * 0.24)
  }
  const ax0 = 1.1, ax1 = 2.5, ay1 = 2.55
  g.add(vox((p) => {
    const [x, y, z] = p
    const top = topAt(x)
    // Megalith plinth: three huge blocks with rune grooves; ashlar above.
    const mega = y < 1.0
    let rel: number, c: number
    if (mega) {
      const mb = x < 1.05 ? 0 : x < 2.55 ? 1 : 2
      const bx0 = [0, 1.05, 2.55][mb], bx1 = [1.05, 2.55, Wd][mb]
      const edge = Math.min(x - bx0, bx1 - x, y + 0.1, 1.0 - y)
      rel = edge < 0.02 ? -0.03 : 0.05 - Math.max(0, 0.06 - edge) * 0.6
      c = shade(pick(C.golem, hash(mb, 1, 1)), 0.9 + noise(x * 3, y * 3, 2) * 0.2)
      const groove = Math.abs(y - 0.5 - 0.08 * Math.sin(x * 9)) < 0.018 || (Math.abs(((x * 2.5) % 1 + 1) % 1 - 0.5) < 0.02 && Math.abs(y - 0.5) < 0.22)
      if (groove && mb !== 1) { rel -= 0.02; c = hash(Math.floor(x * 12), 2, 2) > 0.35 ? C.runeLo : 0x2a3a3a }
    } else {
      const a = ashlar(x, y - 1.0, 5)
      rel = a.rel; c = a.c
    }
    // Broken top: blocks lower and ragged; the wall thins where it fell.
    const thick = 0.5 - clamp01((4.3 - top) / 2.4) * 0.18
    let d = Math.max(z - rel, -thick - z, -x, x - Wd, -y - 0.1, y - top)
    // Golem face carved in the left megalith: proud brow and nose, deep rune-lit eye slots, a slot mouth.
    if (mega && x < 1.05) {
      const fx = x - 0.52, fy = y - 0.5
      const brow = Math.abs(fy - 0.2 + Math.abs(fx) * 0.25) < 0.05 && Math.abs(fx) < 0.36
      const nose = Math.abs(fx) < 0.05 && fy > -0.12 && fy < 0.18
      if (brow || nose) { d -= 0.05; c = shade(C.golem[2], 1.1) }
      const eye = Math.hypot((Math.abs(fx) - 0.19) / 0.11, (fy - 0.08) / 0.045)
      if (eye < 1) { d = Math.max(d, -(z + 0.08)); c = C.rune }
      else if (eye < 1.5) c = shade(c, 0.7)
      const mouth = Math.abs(fy + 0.22) < 0.03 && Math.abs(fx) < 0.2
      if (mouth) { d = Math.max(d, -(z + 0.05)); c = 0x2e2a26 }
      // Moss on the plinth's top edge.
      if (y > 0.9 && noise(x * 8, z * 8, 3) > 0.5) c = pick(C.leaf, noise(x * 9, y, 1))
    }
    const arch = opening(x, y, ax0, ax1, -0.2, ay1, true)
    if (arch < 0) return [Math.max(d, -arch), 0]
    if (d > 0) return [d, 0]
    // Voussoirs round the arch, keystone proud.
    if (arch < 0.2 && y > ay1 - 0.7) {
      const ang = Math.atan2(y - (ay1 - 0.7), x - 1.8)
      const v = Math.floor(ang * 5.5 + 30)
      const key = Math.abs(ang - Math.PI / 2) < 0.1
      return [d - (key ? 0.05 : 0.025), shade(pick(C.stone, hash(v, 3, 3)), v % 2 ? 0.95 : 1.08)]
    }
    const wet = 0.78 + 0.22 * clamp01(y / 1.2)
    const streak = noise(x * 8, 0, 4) > 0.6 && y > top - 1.4 ? 0.82 : 1
    return [d, shade(c, wet * streak)]
  }, [-0.05, -0.12, -0.6], [Wd + 0.05, 4.4, 0.12]))
  // The dark court through the arch, with a far lantern for depth.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = [Math.max(Math.abs(x - 1.8) - 0.9, y - 2.7, -y - 0.1, Math.abs(z + 1.6) - 0.06), 0]
    if (h[0] <= 0) {
      const a = ashlar(x, y, 8, C.stoneDark)
      h = [h[0], shade(a.c, 0.55)]
    }
    const lant = rbox(p, [2.1, 1.5, -1.45], [0.05, 0.07, 0.05], 0.02)
    if (lant < h[0]) h = [lant, C.lantern]
    const step = Math.max(Math.abs(x - 1.8) - 0.75, y - 0.1 - (z < -0.9 ? 0.12 : 0), -y - 0.12, z + 0.3, -1.6 - z)
    if (step < h[0]) h = [step, shade(C.stone[3], 0.6)]
    return h
  }, [0.8, -0.15, -1.7], [2.8, 2.8, -0.25]))
  // Rubble at the foot.
  g.add(vox((p) => {
    let h: Hit = MISS
    for (let i = 0; i < 7; i++) {
      const cx = 2.6 + hash(i, 1, 1) * 1.0 - (i > 4 ? 2.4 : 0), cz = 0.15 + hash(i, 2, 1) * 0.35
      const s = 0.09 + hash(i, 3, 1) * 0.11
      const d = rbox(p, [cx, s * 0.8, cz], [s * 1.3, s * 0.8, s], s * 0.35)
      if (d < h[0]) h = [d, shade(pick(C.stone, hash(i, 4, 1)), 0.85)]
    }
    return h
  }, [-0.3, -0.05, 0], [3.9, 0.45, 0.75]))
  // Tree: gnarled trunk out of the wall head, roots down the face, cloud-shelf canopy.
  const base: V3 = [2.55, topAt(2.55), -0.2]
  const trunk: [V3, V3, number, number][] = [
    [base, [2.35, base[1] + 0.6, -0.15], 0.24, 0.18],
    [[2.35, base[1] + 0.6, -0.15], [2.6, base[1] + 1.25, -0.25], 0.18, 0.13],
    [[2.6, base[1] + 1.25, -0.25], [2.2, base[1] + 1.9, -0.3], 0.11, 0.08],
    [[2.45, base[1] + 0.95, -0.2], [3.25, base[1] + 1.5, -0.1], 0.08, 0.05],
    [[2.4, base[1] + 0.7, -0.2], [1.55, base[1] + 1.35, -0.25], 0.08, 0.05],
  ]
  const roots: [V3, V3, number, number][] = [
    [base, [2.95, base[1] - 0.9, 0.08], 0.11, 0.07],
    [[2.95, base[1] - 0.9, 0.08], [3.05, base[1] - 2.0, 0.07], 0.05, 0.03],
    [base, [2.15, base[1] - 1.1, 0.07], 0.1, 0.06],
    [[2.15, base[1] - 1.1, 0.07], [2.5, ay1 + 0.15, 0.08], 0.04, 0.025],
    [base, [2.7, base[1] - 0.5, 0.06], 0.06, 0.03],
  ]
  const blobs: [V3, V3][] = [
    [[2.2, base[1] + 1.95, -0.3], [0.85, 0.42, 0.7]],
    [[3.1, base[1] + 1.55, -0.15], [0.62, 0.32, 0.55]],
    [[1.5, base[1] + 1.45, -0.3], [0.6, 0.3, 0.5]],
    [[2.65, base[1] + 2.35, -0.35], [0.55, 0.3, 0.5]],
    [[1.85, base[1] + 1.15, -0.1], [0.35, 0.2, 0.35]],
  ]
  g.add(vox((p) => {
    const [x, y, z] = p
    let wood = 9
    for (const [a, b, ra, rb] of trunk) {
      const tw = 0.03 * Math.sin(p[1] * 9 + p[0] * 4)
      wood = smin(wood, capsule([x + tw, y, z], a, b, ra, rb)[0], 0.08)
    }
    for (const [a, b, ra, rb] of roots) wood = smin(wood, capsule(p, a, b, ra, rb, [1, 1, 0.6])[0], 0.05)
    let h: Hit = [wood, 0]
    if (wood < 0.02) {
      const ridge = noise(x * 30, y * 6, z * 30)
      h = [wood - (ridge > 0.6 ? 0.008 : 0), shade(pick(C.bark, ridge), 0.8 + ridge * 0.35)]
    }
    // Canopy: lumpy shelves, flat-ish bottoms, leafy perforated surface, light on top.
    let can = 9
    for (const [c, r] of blobs) can = smin(can, ellipsoid(p, c, r), 0.25)
    can += (fbm(x * 3.5, y * 3.5, z * 3.5) - 0.5) * 0.22
    if (can < h[0]) {
      const perf = can > -0.03 && noise(x * 22, y * 22, z * 22) > 0.68
      if (!perf) {
        const up = clamp01((y - base[1] - 1.2) / 1.3)
        const n = fbm(x * 4, y * 4, z * 4)
        h = [can, shade(pick(C.leaf, up * 0.8 + n * 0.4), 0.82 + up * 0.3)]
      }
    }
    return h
  }, [0.8, base[1] - 2.2, -1.1], [3.8, base[1] + 2.8, 0.25]))
  // Hanging vines from the broken top and the arch head.
  g.add(vox((p) => {
    let h = ivy(p, 0.1, 1.05, topAt(0.6) - 0.05, 1.4, 0.06, 11)
    h = U(h, ivy(p, 1.25, 2.3, ay1 + 0.05, 0.75, 0.07, 12))
    return h
  }, [0, 0.2, -0.05], [2.45, 4.4, 0.25]))
  dress(g, level, { w: Wd, door: [1.6, 2.6], bunting: 2.3, seed: 505 })
  g.light(0xffa050, 0.9, 1.8, 2.1, 1.5, -1.2)
  g.light(0x7ae8e0, 0.8, 1.4, 0.52, 0.6, 0.35)
  return g
}

// --- Building C: the rickety stack --------------------------------------------------------------
