// The barge moored at the quay, from the architecture study: planked hull with sheer, painted strake,
// rub rail, tarp-roped cargo, crates and a barrel, stub mast with a furled sail, tiller, stern lantern.
// Origin: the waterline sits at y = -0.24.
import { C, MISS, barrel, capsule, clamp01, crate, ellipsoid, fbm, hash, mix, noise, pick, rbox, shade, type Hit, type V3 } from './kit'
import { Building, vox } from './building'

export function barge(level: number): Building {
  void level
  const g = new Building()
  const L = 1.4, B = 0.55
  // Authored along x as in the study, laid along the canal (z): swap x and z so the camera-facing
  // faces the bake keeps are the right ones.
  g.add(vox((q) => {
    const p: V3 = [q[2], q[1], q[0]]
    const [x, y, z] = p
    const t = x / L
    if (Math.abs(t) > 1.08) return MISS
    const hw = B * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 5)))
    const deck = 0.18 + 0.2 * t * t
    const bottom = -0.32 + 0.22 * t * t
    const k = clamp01((y - bottom) / (deck - bottom))
    const w = hw * (0.72 + 0.28 * Math.sqrt(k))
    let d = Math.max(Math.abs(z) - w, y - deck, bottom - y, Math.abs(t) - 1) * 0.9
    const inner = Math.max(Math.abs(z) - (w - 0.05), deck - 0.33 - y, Math.abs(t) - 0.93)
    if (y > deck - 0.33) d = Math.max(d, -inner)
    let h: Hit = [d, 0]
    if (d <= 0) {
      const strake = Math.floor((y - bottom) / 0.075)
      const seam = ((y - bottom) % 0.075) < 0.01
      const painted = Math.abs(y - (deck - 0.1)) < 0.035
      let c = pick(C.wood, hash(strake, Math.floor(x / 0.6), 2))
      if (painted) c = Math.abs(t) > 0.85 ? C.brass : 0x2e5a5a
      if (y < -0.2) c = mix(c, 0x2a3a2c, 0.5)
      h = [d, seam ? 0x1a120c : shade(c, 0.85 + hash(strake, Math.floor(x * 9), 3) * 0.2)]
      if (Math.abs(z) > w - 0.04 && y > deck - 0.04) h = [d, shade(C.wood[4], 1.1)]
    }
    // Rub rail.
    const rail = Math.max(Math.abs(Math.abs(z) - w - 0.015) - 0.025, Math.abs(y - deck + 0.02) - 0.03, Math.abs(t) - 0.97)
    if (rail < h[0]) h = [rail, C.wood[3]]
    // Deck floor inside.
    const floor = Math.max(Math.abs(z) - w + 0.04, Math.abs(y - (deck - 0.3)) - 0.02, Math.abs(t) - 0.92)
    if (floor < h[0]) h = [floor, shade(C.wood[2], 0.8)]
    // Cargo: tarp pile with ropes, crates, barrels.
    const tarp = ellipsoid(p, [-0.35, deck - 0.12, 0], [0.62, 0.36, 0.38]) + (fbm(x * 6, y * 6, z * 6) - 0.5) * 0.06
    if (tarp < h[0]) {
      const rope = Math.abs(((x * 3.2) % 1 + 1) % 1 - 0.5) > 0.45
      h = [tarp, rope ? 0x8a6a3a : shade(0x5e5a44, 0.85 + noise(x * 5, y * 5, z * 5) * 0.3)]
    }
    const cr = crate([x - 0.55, y - deck + 0.3, z - 0.15], 0.16, 0.15, 0.16, 3)
    if (cr[0] < h[0]) h = cr
    const cr2 = crate([x - 0.6, y - deck + 0.0, z - 0.12], 0.12, 0.11, 0.12, 5)
    if (cr2[0] < h[0]) h = cr2
    const br = barrel([x - 0.85, y - deck + 0.3, z + 0.22], 0.12, 0.34, 4)
    if (br[0] < h[0]) h = br
    // Mast stub with a furled sail on its yard.
    const mast = capsule(p, [0.25, deck - 0.3, 0], [0.25, deck + 1.3, 0], 0.035, 0.028)[0]
    if (mast < h[0]) h = [mast, C.wood[1]]
    const yard = capsule(p, [0.25, deck + 1.15, -0.45], [0.25, deck + 1.15, 0.45], 0.025, 0.02)[0]
    if (yard < h[0]) h = [yard, C.wood[3]]
    const sail = capsule(p, [0.25, deck + 1.08, -0.4], [0.25, deck + 1.08, 0.4], 0.06, 0.05)[0] + (noise(z * 12, x, 1) - 0.5) * 0.02
    if (sail < h[0]) h = [sail, shade(0xb8a27a, 0.85 + noise(z * 9, y * 9, 2) * 0.2)]
    // Tiller and a lantern on a crook at the stern.
    const tiller = capsule(p, [-L + 0.05, deck + 0.05, 0], [-L + 0.55, deck + 0.2, 0], 0.025, 0.02)[0]
    if (tiller < h[0]) h = [tiller, C.wood[4]]
    const crook = Math.min(capsule(p, [-L + 0.2, deck, 0.3], [-L + 0.2, deck + 0.75, 0.3], 0.018, 0.015)[0], capsule(p, [-L + 0.2, deck + 0.75, 0.3], [-L + 0.38, deck + 0.75, 0.3], 0.015, 0.015)[0])
    if (crook < h[0]) h = [crook, C.iron]
    const lant = rbox(p, [-L + 0.38, deck + 0.6, 0.3], [0.05, 0.07, 0.05], 0.015)
    if (lant < h[0]) h = [lant, Math.abs(y - deck - 0.6) > 0.05 ? C.iron : C.fire]
    return h
  }, [-B - 0.1, -0.36, -L - 0.15], [B + 0.1, 1.55, L + 0.15]))
  // The stern lantern (study x = -L + 0.38, z = 0.3) in canal coordinates.
  g.light(0xffa050, 0.9, 1.6, 0.3, 0.78, -L + 0.38)
  return g
}
