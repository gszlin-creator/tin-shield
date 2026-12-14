// A gnarled old tree that has broken up through the street's cobbles: roots heave the setts around it,
// a twisting trunk forks twice, the canopy sits in lumpy cloud shelves. Origin at the trunk's base.
// "Levels" are variants (different seeds and shapes), not upgrades.
import { C, MISS, capsule, clamp01, ellipsoid, fbm, hash, noise, pick, rbox, shade, smin, type Hit, type V3 } from './kit'
import { Building, vox } from './building'

export function tree(variant: number): Building {
  const g = new Building()
  const s = variant
  const j = (i: number, k: number): number => (hash(i, k, 300 + s) - 0.5)
  const lean = j(1, 1) * 0.5
  const trunk: [V3, V3, number, number][] = [
    [[0, -0.05, 0], [0.1 + lean * 0.4, 0.7, 0.05], 0.26, 0.2],
    [[0.1 + lean * 0.4, 0.7, 0.05], [-0.15 + lean, 1.4, -0.05], 0.2, 0.15],
    [[-0.15 + lean, 1.4, -0.05], [0.2 + lean, 2.1, -0.1], 0.15, 0.11],
    [[0.2 + lean, 2.1, -0.1], [-0.1 + lean, 2.7, -0.15], 0.11, 0.07],
    [[-0.15 + lean, 1.35, -0.05], [-0.9, 2.0 + j(2, 1) * 0.3, 0.05], 0.09, 0.05],
    [[0.15 + lean, 1.95, -0.1], [0.95, 2.45 + j(3, 1) * 0.3, -0.05], 0.08, 0.05],
  ]
  const roots: [V3, V3, number, number][] = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + j(i, 4) * 0.8
    const L = 0.55 + hash(i, 5, s) * 0.45
    roots.push([[0, 0.12, 0], [Math.cos(a) * L, -0.02, Math.sin(a) * L], 0.13, 0.03])
  }
  const blobs: [V3, V3][] = [
    [[lean - 0.05, 2.75, -0.15], [0.95, 0.45, 0.8]],
    [[0.95, 2.45, -0.05], [0.65, 0.34, 0.55]],
    [[-0.9, 2.05, 0.05], [0.6, 0.3, 0.5]],
    [[lean + 0.3, 3.2, -0.2], [0.6, 0.32, 0.5]],
    [[lean - 0.5, 2.5, 0.25], [0.45, 0.25, 0.4]],
  ]
  g.add(vox((p) => {
    const [x, y, z] = p
    let wood = 9
    for (const [a, b, ra, rb] of trunk) {
      const tw = 0.035 * Math.sin(y * 9 + x * 4)
      wood = smin(wood, capsule([x + tw, y, z], a, b, ra, rb)[0], 0.09)
    }
    for (const [a, b, ra, rb] of roots) wood = smin(wood, capsule(p, a, b, ra, rb, [1, 0.55, 1])[0], 0.07)
    let h: Hit = [wood, 0]
    if (wood < 0.02) {
      const ridge = noise(x * 30, y * 6, z * 30)
      const moss = y < 0.6 && noise(x * 7, y * 7, z * 7) > 0.55
      h = [wood - (ridge > 0.6 ? 0.008 : 0), moss ? pick(C.leaf, ridge) : shade(pick(C.bark, ridge), 0.78 + ridge * 0.35)]
    }
    let can = 9
    for (const [c, r] of blobs) can = smin(can, ellipsoid(p, c, r), 0.25)
    can += (fbm(x * 3.5 + s, y * 3.5, z * 3.5) - 0.5) * 0.24
    if (can < h[0]) {
      const perf = can > -0.03 && noise(x * 22, y * 22, z * 22) > 0.68
      if (!perf) {
        const up = clamp01((y - 1.9) / 1.4)
        const n = fbm(x * 4, y * 4, z * 4)
        h = [can, shade(pick(C.leaf, up * 0.8 + n * 0.4), 0.8 + up * 0.32)]
      }
    }
    return h
  }, [-1.7, -0.1, -1.3], [1.8, 3.7, 1.3]))
  // Heaved setts round the roots: tilted, cracked, a few missing.
  g.add(vox((p) => {
    const [x, , z] = p
    const r = Math.hypot(x, z)
    if (r > 1.15 || r < 0.2) return MISS
    const ix = Math.floor(x / 0.16), iz = Math.floor(z / 0.16)
    if (hash(ix, iz, 310 + s) > 0.8) return MISS
    const cx = (ix + 0.5) * 0.16, cz = (iz + 0.5) * 0.16
    const heave = 0.09 * clamp01(1 - r / 1.15) * (0.5 + hash(ix, iz, 311) * 0.8)
    const d = rbox(p, [cx, heave * 0.5 - 0.01, cz], [0.07, 0.03 + heave * 0.5, 0.07], 0.012)
    return d < 0 ? [d, shade(pick(C.cob, hash(ix, iz, 312)), 0.8 + hash(iz, ix, 313) * 0.3)] : [d, 0]
  }, [-1.2, -0.08, -1.2], [1.2, 0.2, 1.2]))
  return g
}
