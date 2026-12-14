// The watermill beyond the canal bridge, and its wheel (a separate model that turns).
// Mill: rubble-stone ground floor with a sluice arch where the race runs along its front, a jettied
// plank upper floor, a tall crooked clay roof with a hoist dormer, a brass gear housing on the wheel's
// axle (the steam accent), flour sacks by the door, ivy. Origin: front-left at street level, front
// face at z = 0, the wheel's axle at x = 0.55, y = 0.66.
// Wheel: centred on its axle, disc in x/y, turning about z.
import {
  C, MISS, U, beam, capsule, clamp01, hash, ivy, litGlass, mix, noise, opening, pick, planks, rbox, rubble, sack,
  shade, tileRoof, type Hit,
} from './kit'
import { Building, vox } from './building'

export function mill(level: number): Building {
  void level
  const g = new Building()
  const Wd = 2.8
  g.add(vox((p) => {
    const [x, y, z] = p
    const r = rubble(x, y, 120)
    let d = Math.max(z - r.rel, -1.9 - z, -x, x - Wd, -0.6 - y, y - 1.55)
    const door = opening(x, y, 1.75, 2.35, 0, 1.25, true)
    const sluice = opening(x, y, 0.1, 1.0, -0.6, 0.2, true)
    if (door < 0 || sluice < 0) d = Math.max(d, -(z + 0.2))
    if (d > 0) return [d, 0]
    if (door < 0) return [d, Math.abs(y - 0.6) < 0.03 ? C.iron : shade(planks(x, y, 121).c, 0.75)]
    if (sluice < 0) return [d, 0x101418]
    const wet = y < 0.35 ? mix(r.c, 0x2a3a2c, 0.45 * clamp01((0.35 - y) / 0.5)) : r.c
    return [d, shade(wet, 0.82 + 0.18 * clamp01(y / 1.0))]
  }, [-0.05, -0.65, -1.95], [Wd + 0.05, 1.6, 0.1]))
  const Y0 = 1.55, Y1 = 2.9, J = 0.22
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const pl = planks(x, y, 122)
    const wall = Math.max(z - J - pl.rel, -1.9 - z, -0.1 - x, x - Wd - 0.1, Y0 - y, y - Y1)
    const win = opening(x, y, 0.5, 1.0, 2.0, 2.55, false)
    const win2 = opening(x, y, 1.85, 2.3, 2.05, 2.5, false)
    if (wall < h[0]) h = [wall, win < 0 || win2 < 0 ? litGlass(x, y, 0.6) : mix(pl.c, 0x7a6448, 0.15)]
    h = U(h, beam(p, [-0.2, Y0, J], [Wd + 0.2, Y0 + 0.02, J], 0.075, 123))
    for (const [i, px] of [-0.05, 1.4, Wd + 0.05].entries()) h = U(h, beam(p, [px, Y0, J + 0.02], [px, Y1, J + 0.02], 0.05, 124 + i))
    h = U(h, beam(p, [-0.15, Y1, J + 0.02], [Wd + 0.15, Y1 - 0.03, J + 0.02], 0.055, 127))
    for (let i = 0; i < 6; i++) h = U(h, beam(p, [0.1 + i * 0.52, Y0 - 0.1, -0.1], [0.1 + i * 0.52, Y0 - 0.1, J + 0.06], 0.04, 128 + i))
    return h
  }, [-0.3, Y0 - 0.2, -1.95], [Wd + 0.3, Y1 + 0.1, J + 0.15]))
  // Tall crooked roof: steep, sagging, ridge off-centre into the block; a hoist dormer.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h = tileRoof(p, -0.25, Wd + 0.25, -0.95, Y1 + 1.6, J + 0.32, 1.25, 134, C.clay, 0.12)
    const dx = x - 1.6
    const dorm = Math.max(Math.abs(dx) - 0.35, y - (Y1 + 1.15 - Math.abs(dx) * 0.9), Y1 - y, z - J, -0.9 - z)
    if (dorm < h[0]) h = [dorm, Math.abs(dx) < 0.18 && y < Y1 + 0.7 ? shade(planks(x, y, 135).c, 0.55) : planks(x, y, 136, true).c]
    const dr = Math.max(Math.abs(y - (Y1 + 1.22 - Math.abs(dx) * 0.9)) - 0.04, Math.abs(dx) - 0.45, z - J - 0.06, -0.9 - z)
    if (dr < h[0]) h = [dr, shade(pick(C.clay, hash(Math.floor(z / 0.12), Math.floor(dx / 0.1), 137)), 0.85)]
    h = U(h, beam(p, [1.6, Y1 + 0.95, -0.4], [1.6, Y1 + 0.97, J + 0.55], 0.045, 138))
    const rope = capsule(p, [1.6, Y1 + 0.9, J + 0.5], [1.6, Y1 + 0.15, J + 0.5], 0.008, 0.008)[0]
    if (rope < h[0]) h = [rope, 0xb8a070]
    const ch = Math.max(Math.abs(x - 2.45) - 0.14, Math.abs(z + 1.0) - 0.14, y - (Y1 + 1.9), Y1 - y)
    if (ch < h[0]) h = [ch, y > Y1 + 1.8 ? C.stone[5] : rubble(x * 1.4, y, 139).c]
    return h
  }, [-0.3, Y1 - 0.1, -1.0], [Wd + 0.3, Y1 + 2.0, J + 0.6]))
  // Brass gear housing round the axle, flour sacks, a lantern over the door, ivy on the stone.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const r = Math.hypot(x - 0.55, y - 0.66)
    const housing = Math.max(r - 0.22, Math.abs(z - 0.08) - 0.08)
    if (housing < h[0]) {
      const tooth = r > 0.17 && Math.cos(Math.atan2(y - 0.66, x - 0.55) * 12) > 0.3
      h = [housing - (tooth ? 0.015 : 0), r < 0.06 ? C.iron : tooth ? C.brassHi : shade(C.brass, 0.8 + noise(x * 20, y * 20, 1) * 0.3)]
    }
    h = U(h, sack([x - 2.55, y, z - 0.3], 140))
    h = U(h, sack([x - 2.7, y, z - 0.55], 141))
    h = U(h, sack([x - 2.6, y - 0.26, z - 0.42], 142))
    const lant = rbox(p, [2.05, 1.42, 0.12], [0.05, 0.07, 0.05], 0.015)
    if (lant < h[0]) h = [lant, Math.abs(y - 1.42) > 0.05 ? C.iron : C.fire]
    return h
  }, [0.25, 0.0, -0.05], [2.95, 1.55, 0.75]))
  g.add(vox((p) => ivy(p, Wd - 0.6, Wd + 0.05, Y0 - 0.02, 1.0, 0.05, 143), [Wd - 0.75, 0.4, -0.05], [Wd + 0.15, Y0 + 0.1, 0.2]))
  g.light(0xffa050, 1.0, 1.8, 0.75, 2.3, 0.5)
  g.light(0xffa050, 0.9, 1.6, 2.05, 1.35, 0.35)
  return g
}

export function wheel(level: number): Building {
  void level
  const g = new Building()
  g.floor = false
  g.allFaces = true
  const R = 0.96, W = 0.24
  g.add(vox((p) => {
    const [x, y, z] = p
    const r = Math.hypot(x, y)
    const a = Math.atan2(y, x)
    let h: Hit = MISS
    // Two rims of segmented felloes.
    for (const sz of [-W, W]) {
      const rim = Math.max(Math.abs(r - R + 0.06) - 0.05, Math.abs(z - sz) - 0.035)
      if (rim < h[0]) h = [rim, pick(C.wood, hash(Math.floor((a + 4) * 1.6), sz > 0 ? 1 : 2, 150))]
      // Eight spokes per side.
      const sa = Math.round(a / (Math.PI / 4)) * (Math.PI / 4)
      const along = x * Math.cos(sa) + y * Math.sin(sa)
      const across = -x * Math.sin(sa) + y * Math.cos(sa)
      const spoke = Math.max(Math.abs(across) - 0.03, Math.abs(z - sz) - 0.03, along - R + 0.08, 0.1 - along)
      if (spoke < h[0]) h = [spoke, shade(C.wood[2], 0.9)]
    }
    // Sixteen paddles across the rims, dark and wet.
    const pa = Math.round(a / (Math.PI / 8)) * (Math.PI / 8)
    const pr = x * Math.cos(pa) + y * Math.sin(pa)
    const pt = -x * Math.sin(pa) + y * Math.cos(pa)
    const paddle = Math.max(Math.abs(pt) - 0.018, Math.abs(z) - W - 0.02, Math.abs(pr - R + 0.02) - 0.12)
    if (paddle < h[0]) h = [paddle, mix(pick(C.wood, hash(Math.round(pa * 3), 1, 151)), 0x2a3a2c, 0.35)]
    // Hub and axle, iron-banded.
    const hub = Math.max(r - 0.11, Math.abs(z) - W - 0.05)
    if (hub < h[0]) h = [hub, Math.abs(Math.abs(z) - 0.15) < 0.03 ? C.iron : C.wood[1]]
    return h
  }, [-R - 0.15, -R - 0.15, -W - 0.12], [R + 0.15, R + 0.15, W + 0.12]))
  return g
}
