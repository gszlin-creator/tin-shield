// The market: a narrow merchants' warehouse over an open arcade. Three stone arches at street level
// shelter the stalls; a plank loft above with a loading door and a hoist beam; a clay shed roof.
// Level 1: arcade, loft, hoist beam, roof.
// Level 2: striped awnings, stall counters with produce, crates and sacks, a rope on the hoist.
// Level 3: brass scales sign, a string of paper lanterns (visitor accent), a hanging crate on the hoist.
import {
  C, GLOW, MISS, U, ashlar, awning, barrel, beam, capsule, clamp01, crate, ellipsoid, hash, litGlass, mix,
  noise, opening, pick, planks, rbox, ropeCoil, sack, shade, tileRoof, type Hit,
} from './kit'
import { Building, vox } from './building'
import { dress } from './dress'

const FRUIT = [0xc8482a, 0xe09a30, 0x9ab040, 0x7a3a6a, 0xe0c050]

export function market(level: number): Building {
  const g = new Building()
  const Wd = 3.7
  const bays: [number, number][] = [[0.25, 1.2], [1.38, 2.32], [2.5, 3.45]]
  // Arcade: ashlar piers and round arches, a dark shop wall set back behind them.
  g.add(vox((p) => {
    const [x, y, z] = p
    const a = ashlar(x, y, 81)
    let d = Math.max(z - a.rel, -0.35 - z, -x, x - Wd, -y - 0.1, y - 1.9)
    const holes = bays.map(([x0, x1]) => opening(x, y, x0, x1, -0.1, 1.5, true))
    const hole = Math.min(...holes)
    if (hole < 0) return [Math.max(d, -hole), 0]
    if (d > 0) return [d, 0]
    const vs = Math.min(...bays.map(([x0, x1]) => opening(x, y, x0 - 0.1, x1 + 0.1, -0.1, 1.6, true)))
    if (vs < 0 && y > 0.9) {
      const v = Math.floor(x * 9 + y * 5)
      return [d - 0.025, shade(pick(C.stone, hash(v, 2, 81)), v % 2 ? 0.95 : 1.08)]
    }
    return [d, shade(a.c, 0.82 + 0.18 * clamp01(y / 0.8))]
  }, [-0.05, -0.12, -0.4], [Wd + 0.05, 1.95, 0.12]))
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = [Math.max(-x, x - Wd, y - 1.9, -y - 0.1, Math.abs(z + 0.95) - 0.06), 0]
    if (h[0] <= 0) {
      const pl = planks(x, y, 82)
      h = [h[0], shade(pl.c, 0.55)]
    }
    // Shop doors and a lit window in the back wall.
    for (const [i, [x0, x1]] of bays.entries()) {
      const cx = (x0 + x1) / 2
      const w = opening(x, y, cx - 0.22, cx + 0.22, 0.45, 0.95, false)
      if (w < 0 && z > -0.95 && i !== 1) h = [Math.max(h[0], -0.92 - z), litGlass(x, y, 0.7)]
      if (i === 1) {
        const dr = opening(x, y, cx - 0.25, cx + 0.25, -0.1, 1.1, false)
        if (dr < 0 && z > -0.95) h = [Math.max(h[0], -0.92 - z), shade(planks(x, y, 83).c, 0.7)]
      }
    }
    const floor = Math.max(-x, x - Wd, Math.abs(z + 0.5) - 0.5, y, -y - 0.06)
    if (floor < h[0]) h = [floor, shade(pick(C.stone, hash(Math.floor(x * 5), Math.floor(z * 5), 84)), 0.6)]
    return h
  }, [-0.05, -0.12, -1.05], [Wd + 0.05, 1.95, 0.0]))
  // Plank loft on a jetty beam: loading door, a small window, the hoist beam.
  const Y0 = 1.9, Y1 = 3.55, J = 0.18
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const pl = planks(x, y, 85, true)
    let wall = Math.max(z - J - pl.rel, J - 0.35 - z, -0.1 - x, x - Wd - 0.1, Y0 - y, y - Y1)
    const door = opening(x, y, 1.45, 2.25, 2.15, 3.3, false)
    const win = opening(x, y, 2.85, 3.3, 2.6, 3.15, false)
    if (door < 0) wall = Math.max(wall, -(z - J + 0.14))
    if (wall < h[0]) h = [wall, door < 0 ? shade(planks(x, y, 86).c, 0.6) : win < 0 ? litGlass(x, y, 0.6) : mix(pl.c, 0x6a5038, 0.2)]
    h = U(h, beam(p, [-0.2, Y0, J], [Wd + 0.2, Y0 + 0.02, J], 0.08, 87))
    for (const px of [-0.05, 1.35, 2.35, Wd + 0.05]) h = U(h, beam(p, [px, Y0, J + 0.02], [px, Y1, J + 0.02], 0.05, 88 + px))
    h = U(h, beam(p, [1.35, 3.38, J + 0.03], [2.35, 3.38, J + 0.03], 0.05, 92))
    h = U(h, beam(p, [1.85, 3.5, -0.3], [1.85, 3.52, J + 0.85], 0.06, 93))
    const pulley = Math.max(Math.abs(Math.hypot(y - 3.36, z - J - 0.75) - 0.06) - 0.015, Math.abs(x - 1.85) - 0.02)
    if (pulley < h[0]) h = [pulley, C.iron]
    return h
  }, [-0.3, Y0 - 0.1, -0.4], [Wd + 0.3, Y1 + 0.1, J + 0.95]))
  g.add(vox((p) => tileRoof(p, -0.3, Wd + 0.3, -1.0, 4.85, J + 0.4, 0.85, 94, C.clay, 0.07), [-0.35, 3.4, -1.05], [Wd + 0.35, 4.95, J + 0.45]))

  if (level >= 2) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const stripes: [number, number][] = [[0xb8463a, 0xe0d0a8], [0x3e6a5a, 0xe0d0a8], [0xc8902a, 0x6a3a2a]]
    for (const [i, [x0, x1]] of bays.entries()) {
      const cx = (x0 + x1) / 2
      h = U(h, awning([x - cx, y - 1.55, z - 0.06], (x1 - x0) / 2 + 0.05, 0.55, 0.28, stripes[i]))
      if (i === 1) continue
      // Counter with produce baskets.
      const ctr = rbox(p, [cx, 0.42, 0.25], [0.42, 0.04, 0.16], 0.01)
      if (ctr < h[0]) h = [ctr, shade(C.wood[4], 0.95)]
      for (const lx of [cx - 0.36, cx + 0.36]) { const leg = rbox(p, [lx, 0.2, 0.25], [0.03, 0.2, 0.12], 0.005); if (leg < h[0]) h = [leg, C.wood[1]] }
      for (let k = 0; k < 3; k++) {
        const bx = cx - 0.27 + k * 0.27
        const bsk = Math.max(ellipsoid(p, [bx, 0.5, 0.25], [0.11, 0.07, 0.1]), y - 0.53)
        if (bsk < h[0]) h = [bsk, shade(0x8a6a3a, 0.8 + (Math.floor(y * 40) % 2) * 0.15)]
        const pile = ellipsoid(p, [bx, 0.54, 0.25], [0.095, 0.06, 0.085]) + (noise(x * 40, y * 40, z * 40) - 0.5) * 0.02
        if (pile < h[0] && y > 0.52) h = [pile, pick(FRUIT, hash(i, k, 95) * 0.99)]
      }
    }
    // Crates, sacks and a barrel in the middle bay; a rope down from the hoist.
    h = U(h, crate([x - 1.65, y, z - 0.25], 0.16, 0.15, 0.14, 96))
    h = U(h, crate([x - 1.68, y - 0.3, z - 0.24], 0.12, 0.1, 0.11, 97))
    h = U(h, sack([x - 2.05, y, z - 0.35], 98))
    h = U(h, barrel([x - 2.05, y, z - 0.0], 0.13, 0.36, 99))
    const rope = capsule(p, [1.85, 3.36, J + 0.81], [1.86, 2.3, J + 0.81], 0.008, 0.008)[0]
    if (rope < h[0]) h = [rope, 0xb8a070]
    h = U(h, ropeCoil([x - 3.55, y, z - 0.45]))
    return h
  }, [-0.1, -0.05, -0.1], [Wd + 0.1, 3.45, 1.1]))
  if (level >= 3) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Brass scales on a bracket at the corner.
    const arm = capsule(p, [Wd + 0.02, 1.75, 0.1], [Wd + 0.4, 1.75, 0.1], 0.015, 0.015)[0]
    if (arm < h[0]) h = [arm, C.iron]
    const beamS = capsule(p, [Wd + 0.12, 1.6, 0.1], [Wd + 0.48, 1.6, 0.1], 0.012, 0.012)[0]
    if (beamS < h[0]) h = [beamS, C.brassHi]
    for (const px of [Wd + 0.14, Wd + 0.46]) {
      const pan = Math.max(ellipsoid(p, [px, 1.42, 0.1], [0.08, 0.03, 0.08]), y - 1.43)
      if (pan < h[0]) h = [pan, C.brass]
      const chain = capsule(p, [px, 1.6, 0.1], [px, 1.44, 0.1], 0.005, 0.005)[0]
      if (chain < h[0]) h = [chain, C.iron]
    }
    const post = capsule(p, [Wd + 0.3, 1.75, 0.1], [Wd + 0.3, 1.6, 0.1], 0.012, 0.012)[0]
    if (post < h[0]) h = [post, C.brass]
    // Paper lanterns on a line along the jetty.
    const t = clamp01(x / Wd)
    const ly = 1.82 - 0.12 * Math.sin(Math.PI * t)
    const line = Math.max(Math.hypot(y - ly, z - 0.5) - 0.006, -x, x - Wd)
    if (line < h[0]) h = [line, 0x3a2a20]
    for (let i = 0; i < 6; i++) {
      const lx = 0.3 + i * 0.62
      const lt = lx / Wd
      const lc: [number, number, number] = [lx, 1.82 - 0.12 * Math.sin(Math.PI * lt) - 0.1, 0.5]
      const lan = ellipsoid(p, lc, [0.06, 0.08, 0.06])
      if (lan < h[0]) h = [lan, Math.abs(y - lc[1]) > 0.065 ? 0x3a2a20 : (i % 2 ? 0xffb070 : 0xff7050) | GLOW]
    }
    // A crate on the hoist rope.
    h = U(h, crate([x - 1.86, y - 2.08, z - J - 0.81], 0.12, 0.11, 0.11, 100))
    return h
  }, [0.0, 1.3, -0.1], [Wd + 0.6, 2.3, 1.15]))
  g.light(0xffa050, 1.0, 1.8, 0.72, 0.7, -0.6)
  g.light(0xffa050, 1.0, 1.8, 2.97, 0.7, -0.6)
  g.light(0xffa050, 0.9, 1.8, 3.07, 2.9, 0.5)
  dress(g, level, { w: Wd, door: [0.2, Wd - 0.2], bunting: 2.05, seed: 503 })
  if (level >= 3) { g.light(0xff9060, 1.0, 1.8, 1.0, 1.7, 0.6); g.light(0xff9060, 1.0, 1.8, 2.8, 1.7, 0.6) }
  return g
}
