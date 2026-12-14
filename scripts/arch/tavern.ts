// The tavern in the street's new design language (docs/ART-STYLE.md): the "port house" study.
// Level 1: stone ground floor, jettied timber floor with a bay, clay roof and dormer.
// Level 2: sills, window boxes, bench, sign, door lantern, ivy.
// Level 3: brass pipe and rune lamp, dormer balcony, second chimney and weathervane, door hood and
// steps, shutters, hanging basket, herbs, a cat. Higher levels reuse level 3 for now.
import {
  C, FLOWERS, GLOW, MISS, U, ashlar, beam, capsule, cat, clamp01, ellipsoid, fbm, hangSign, hash, ivy, litGlass,
  noise, opening, pick, planks, pot, railing, rbox, rubble, shade, tileRoof, wallLantern, windowBox, mix,
  type Hit,
} from './kit'
import { Building, vox } from './building'
import { dress } from './dress'

// --- Building A: the port house -----------------------------------------------------------------
// Stone ground floor (coursed ashlar, settled courses), jettied timber floor with a bay, a dormer
// that steps back, clay roof with an off-centre chimney. Accent: a brass pipe to a rune-lit lamp.
export function tavern(level: number): Building {
  const g = new Building()
  const Wd = 3.9
  const doorX0 = 2.55, doorX1 = 3.35, win: [number, number, number, number][] = [[0.5, 1.25, 0.75, 1.5]]
  // Ground floor face.
  g.add(vox((p) => {
    const [x, y, z] = p
    const a = ashlar(x, y, 1)
    const quoin = x < 0.28 || x > Wd - 0.28
    const relief = quoin ? 0.03 + (Math.floor(y / 0.32) % 2 ? 0.0 : 0.02) : a.rel
    let d = Math.max(z - relief, -0.45 - z, -x, x - Wd, -y - 0.1, y - 1.95)
    const door = opening(x, y, doorX0, doorX1, -0.1, 1.55, true)
    const surround = opening(x, y, doorX0 - 0.1, doorX1 + 0.1, -0.1, 1.65, true)
    const wins = win.map(([x0, x1, y0, y1]) => opening(x, y, x0, x1, y0, y1, false))
    const winS = win.map(([x0, x1, y0, y1]) => opening(x, y, x0 - 0.08, x1 + 0.08, y0 - 0.06, y1 + 0.1, false))
    const hole = Math.min(door, ...wins)
    if (hole < 0) d = Math.max(d, -(z + 0.2))
    if (d > 0) return [d, 0]
    if (door < 0) {
      // Plank door with iron straps and a ring.
      const pl = planks(x, y, 4)
      const strap = Math.abs(y - 0.35) < 0.03 || Math.abs(y - 1.15) < 0.03
      const ring = Math.abs(Math.hypot(x - 3.18, y - 0.85) - 0.05) < 0.012
      return [d, strap || ring ? C.iron : shade(pl.c, 0.8)]
    }
    for (let i = 0; i < wins.length; i++) {
      if (wins[i] < 0) return [d, litGlass(x, y, 0.8)]
      if (winS[i] < 0) return [d - 0.02, shade(C.stone[5], 1.05)]
    }
    if (surround < 0) {
      const ang = Math.atan2(y - (1.65 - 0.5), x - 2.95)
      const vous = y > 1.05 && Math.floor(ang * 6 + 20) % 2 === 0
      return [d - 0.025, shade(C.stone[vous ? 5 : 2], 1.0)]
    }
    const soot = 0.82 + 0.18 * clamp01(y / 0.9)
    return [d, shade(quoin ? C.stone[5] : a.c, soot)]
  }, [-0.05, -0.12, -0.5], [Wd + 0.05, 2.0, 0.12]))
  // Jettied timber floor: posts at uneven spacing, braces on some panels only, a bay window.
  const posts = [0, 0.82, 1.98, 2.62, 3.9]
  const Y0 = 1.95, Y1 = 3.75, J = 0.26
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Jetty beam and joist ends.
    h = U(h, beam(p, [-0.15, Y0, J * 0.5], [Wd + 0.15, Y0 + 0.01, J * 0.5], 0.085, 3))
    for (let i = 0; i < 9; i++) {
      const jx = 0.18 + i * 0.45 + hash(i, 2, 2) * 0.06
      h = U(h, beam(p, [jx, Y0 - 0.13, -0.1], [jx, Y0 - 0.13, J + 0.08], 0.05, 10 + i))
    }
    h = U(h, beam(p, [-0.15, Y1, J], [Wd + 0.15, Y1 + 0.03, J], 0.07, 4, 0.02))
    for (const [i, px] of posts.entries()) h = U(h, beam(p, [px, Y0 + 0.05, J], [px + (hash(i, 9, 9) - 0.5) * 0.04, Y1, J], 0.06, 20 + i, (hash(i, 3, 3) - 0.5) * 0.03))
    h = U(h, beam(p, [0, 2.85, J], [1.98, 2.88, J], 0.045, 30))
    h = U(h, beam(p, [2.62, 2.9, J], [Wd, 2.86, J], 0.045, 31))
    h = U(h, beam(p, [0.05, Y0 + 0.1, J], [0.8, 2.82, J], 0.045, 32))
    h = U(h, beam(p, [3.85, 2.92, J], [2.66, Y1 - 0.05, J], 0.045, 33))
    // Plaster infill.
    const pd = Math.max(z - J + 0.02, J - 0.3 - z, -x, x - Wd, Y0 - y, y - Y1)
    if (pd < h[0]) {
      const n = fbm(x * 2.5, y * 2.5, 3)
      let c = mix(pick(C.plaster, n), 0x5e4e3c, clamp01((Y0 + 0.5 - y) * 0.8) * 0.4)
      if (noise(x * 7, y * 7, 1) > 0.72) c = mix(c, C.stone[3], 0.6)
      h = [pd, shade(c, 0.9 + n * 0.15)]
    }
    // Bay window on brackets.
    const bay = rbox(p, [1.4, 2.75, J + 0.2], [0.42, 0.55, 0.2], 0.02)
    if (bay < h[0]) {
      const glass = Math.abs(x - 1.4) < 0.33 && Math.abs(y - 2.8) < 0.38 && z > J + 0.3
      const frame = Math.abs(x - 1.4) < 0.4
      h = [bay, glass ? litGlass(x, y, 0.9) : frame ? shade(C.wood[1], 0.9) : C.wood[3]]
    }
    const bayRoof = tileRoof(p, 0.92, 1.88, J, 3.52, J + 0.48, 0.55, 7, C.clay, 0)
    if (bayRoof[0] < h[0] && z > J - 0.05) h = bayRoof
    for (const bx of [1.05, 1.75]) h = U(h, beam(p, [bx, 2.2, J], [bx, 2.05, J + 0.38], 0.035, 40 + bx * 10))
    // Second small window, shuttered (one shutter hanging open).
    const sw = opening(x, y, 2.98, 3.45, 2.45, 3.1, false)
    if (sw < 0 && z > J - 0.15) h = [Math.max(sw, z - J + 0.05), litGlass(x, y, 0.3)]
    const sh = rbox(p, [3.6, 2.77, J + 0.06], [0.11, 0.32, 0.015], 0.005)
    if (sh < h[0]) h = [sh, pick(C.wood, 0.7)]
    return h
  }, [-0.25, 1.75, -0.4], [Wd + 0.25, 3.85, J + 0.5]))
  // Roof: eaves to the street, the ridge sags toward one end; a dormer gable steps back on the right.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h = tileRoof(p, -0.3, Wd + 0.3, -1.25, 5.35, J + 0.35, 1.0, 2, C.clay, 0.08)
    // Dormer: a front-facing gable with planked cheeks.
    const dx = x - 2.75
    const dTop = 4.95 - Math.abs(dx) * 0.9
    const dorm = Math.max(Math.abs(dx) - 0.6, y - dTop, 3.75 - y, z - (J - 0.1), -1.2 - z)
    if (dorm < h[0]) {
      const glass = Math.abs(dx) < 0.22 && y > 3.95 && y < 4.45
      const pl = planks(x, y, 9, true)
      h = [dorm, glass ? litGlass(x, y, 0.6) : pl.c]
    }
    // Dormer roof (gable to the street).
    const run = Math.abs(dx)
    const dsurf = 5.05 - run * 0.9
    const dr = Math.max(y - dsurf, dsurf - 0.1 - y, run - 0.72, z - (J + 0.02), -1.2 - z) * 0.7
    if (dr < h[0]) h = [dr, shade(pick(C.clay, hash(Math.floor(run / 0.12), Math.floor(z / 0.13), 3)), 0.85 + ((z % 0.13) + 0.13) % 0.13 * 2)]
    // Chimney: rubble stack, off-centre, with clay pots.
    const ch = Math.max(Math.abs(x - 0.75) - 0.26, Math.abs(z + 0.9) - 0.22, y - 6.05, 4.0 - y)
    if (ch < h[0]) {
      const r = rubble(x * 1.3, y, 3)
      h = [ch - r.rel * 0.4, y > 5.92 ? C.stone[5] : r.c]
    }
    for (const [i, px] of [0.64, 0.88].entries()) {
      const pot = Math.max(Math.hypot(x - px, z + 0.9) - 0.065, 6.0 - y, y - 6.22 - i * 0.05)
      if (pot < h[0]) h = [pot, y > 6.15 + i * 0.05 ? 0x2a1e18 : C.clay[2]]
    }
    return h
  }, [-0.35, 3.6, -1.3], [Wd + 0.35, 6.3, J + 0.45]))
  // Ivy curtain from the jetty beam down the left corner; a brass pipe to a rune lamp on the right.
  if (level >= 2) g.add(vox((p) => ivy(p, -0.1, 0.95, 1.92, 1.25, 0.08, 4), [-0.2, 0.5, -0.05], [1.1, 2.1, 0.3]))
  if (level >= 3) g.add(vox((p) => {
    let h: Hit = MISS
    const [x, y, z] = p
    const pipe = Math.min(
      capsule(p, [3.72, 3.5, J + 0.12], [3.72, 1.6, 0.12], 0.032, 0.032)[0],
      capsule(p, [3.72, 1.6, 0.12], [3.55, 1.45, 0.12], 0.032, 0.032)[0],
    )
    if (pipe < h[0]) {
      const ring = Math.abs(((y * 3.3) % 1 + 1) % 1 - 0.5) > 0.46
      h = [pipe - (ring ? 0.01 : 0), ring ? C.brassHi : shade(C.brass, 0.75 + noise(y * 9, 0, 1) * 0.35)]
    }
    const valve = Math.max(Math.abs(Math.hypot(x - 3.72, y - 2.4) - 0.06) - 0.012, Math.abs(z - J - 0.18) - 0.012)
    if (valve < h[0]) h = [valve, C.brassHi]
    // Rune lamp: a brass cage holding a teal rune-stone.
    const lamp = rbox(p, [3.45, 1.32, 0.16], [0.08, 0.12, 0.08], 0.02)
    if (lamp < h[0]) {
      const frame = Math.abs(Math.abs(x - 3.45) - 0.07) < 0.02 || Math.abs(Math.abs(y - 1.32) - 0.11) < 0.025
      h = [lamp, frame ? C.brass : Math.abs(y - 1.32) < 0.04 && Math.abs(x - 3.45) < 0.03 ? 0xd8fff8 | GLOW : C.rune]
    }
    return h
  }, [3.2, 1.1, -0.05], [3.9, 3.6, 0.6]))

  if (level >= 2) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const sill = rbox(p, [0.875, 0.68, 0.05], [0.47, 0.035, 0.07], 0.012)
    const lintel = rbox(p, [0.875, 1.6, 0.03], [0.48, 0.06, 0.05], 0.01)
    if (sill < h[0]) h = [sill, shade(C.stone[5], 1.05)]
    if (lintel < h[0]) h = [lintel, shade(C.stone[2], 1.0 + (Math.floor((x - 0.4) / 0.19) % 2) * 0.1)]
    h = U(h, windowBox([x - 0.875, y - 0.7, z - 0.2], 0.4, 1))
    h = U(h, windowBox([x - 3.22, y - 2.32, z - (0.26 + 0.2)], 0.26, 2))
    // Bench under the window.
    const seat = rbox(p, [0.85, 0.36, 0.32], [0.5, 0.025, 0.12], 0.008)
    if (seat < h[0]) h = [seat, shade(C.wood[4], 0.95)]
    for (const lx of [0.45, 1.25]) { const leg = rbox(p, [lx, 0.17, 0.32], [0.03, 0.17, 0.09], 0.005); if (leg < h[0]) h = [leg, C.wood[1]] }
    h = U(h, wallLantern([x - 2.38, y - 1.45, z - 0.25]))
    h = U(h, hangSign([x - 1.95, y - 1.4, z - 0.02], C.brassHi, 0x5a2a24))
    if (level < 3) return h
    // Dormer balcony: plank floor on brackets, railing, pots.
    const floor = rbox(p, [2.75, 3.79, 0.38], [0.66, 0.03, 0.2], 0.008)
    if (floor < h[0]) h = [floor, shade(pick(C.wood, hash(Math.floor(x * 9), 4, 4)), 0.9)]
    for (const bx of [2.2, 3.3]) h = U(h, beam(p, [bx, 3.5, 0.2], [bx, 3.76, 0.55], 0.025, 90 + bx))
    h = U(h, railing([x, y - 3.82, z - 0.56], 2.1, 3.4, 0.3, 5))
    h = U(h, pot([x - 2.3, y - 3.82, z - 0.4], 6))
    h = U(h, pot([x - 3.2, y - 3.82, z - 0.42], 7, true))
    // Second chimney and weathervane.
    const ch2 = Math.max(Math.abs(x - 3.55) - 0.16, Math.abs(z + 0.5) - 0.15, y - 5.35, 4.2 - y)
    if (ch2 < h[0]) h = [ch2, y > 5.25 ? C.stone[5] : pick(C.clay, hash(Math.floor(y / 0.09), Math.floor(x / 0.12), 2))]
    const vane = Math.min(capsule(p, [1.6, 5.3, -1.25], [1.6, 5.9, -1.25], 0.012, 0.01)[0], capsule(p, [1.42, 5.82, -1.25], [1.8, 5.82, -1.25], 0.012, 0.01)[0])
    if (vane < h[0]) h = [vane, C.iron]
    const cock = ellipsoid(p, [1.62, 5.93, -1.25], [0.1, 0.06, 0.012])
    if (cock < h[0]) h = [cock, C.brass]
    return h
  }, [-0.3, 0.0, -1.4], [3.9, 6.1, 0.8]))
  if (level >= 3) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = tileRoof(p, 2.35, 3.55, -0.05, 1.98, 0.45, 0.55, 17, C.clay, 0)
    if (z < 0.0 || y < 1.7) h = MISS
    for (const bx of [2.45, 3.45]) h = U(h, beam(p, [bx, 1.62, 0.0], [bx, 1.86, 0.35], 0.022, 150 + bx))
    for (let i = 0; i < 2; i++) {
      const st = rbox(p, [2.95, 0.04 + i * 0.08, 0.16 - i * 0.12], [0.5 - i * 0.06, 0.04, 0.12], 0.012)
      if (st < h[0]) h = [st, shade(C.stone[i ? 2 : 5], 0.95 + hash(Math.floor(x * 7), i, 1) * 0.1)]
    }
    h = U(h, pot([x - 2.3, y, z - 0.25], 21, true))
    h = U(h, pot([x - 3.62, y, z - 0.22], 22, true))
    h = U(h, pot([x - 3.75, y, z - 0.42], 23))
    // Hanging basket under the jetty, on three chains.
    const bk = Math.max(ellipsoid(p, [2.05, 1.62, 0.35], [0.12, 0.08, 0.12]), y - 1.64)
    if (bk < h[0]) h = [bk, 0x6a4e2a]
    const bl = ellipsoid(p, [2.05, 1.62, 0.35], [0.15, 0.1, 0.15]) + (fbm(x * 16, y * 16, z * 16) - 0.5) * 0.07
    if (bl < h[0] && y > 1.6) h = [bl, hash(Math.floor(x * 30), Math.floor(y * 30), Math.floor(z * 30)) > 0.75 ? pick(FLOWERS, hash(Math.floor(x * 30), 2, 2)) : pick(C.leaf, fbm(x * 7, y * 7, 3))]
    const chn = capsule(p, [2.05, 1.66, 0.35], [2.05, 1.85, 0.3], 0.006, 0.006)[0]
    if (chn < h[0]) h = [chn, C.iron]
    h = U(h, cat([x - 1.15, y - 0.8, z - 0.2]))
    // Shutters folded open beside the ground window.
    for (const [sx, a] of [[0.3, 1], [1.45, -1]] as [number, number][]) {
      const sh = rbox(p, [sx, 1.12, 0.05], [0.13, 0.38, 0.015], 0.005)
      if (sh < h[0]) h = [sh, Math.abs(y - 0.9) < 0.025 || Math.abs(y - 1.35) < 0.025 ? C.iron : shade(0x3e5a52, 0.85 + hash(Math.floor((x - sx * a) * 25), 3, 3) * 0.2)]
    }
    // Herbs drying on a rod under the jetty.
    const rod = capsule(p, [0.15, 1.83, 0.3], [0.75, 1.83, 0.3], 0.01, 0.01)[0]
    if (rod < h[0]) h = [rod, C.wood[3]]
    for (let i = 0; i < 5; i++) {
      const hx = 0.2 + i * 0.13
      const bunch = Math.max(capsule(p, [hx, 1.82, 0.3], [hx + (hash(i, 1, 1) - 0.5) * 0.04, 1.62, 0.3], 0.01, 0.045)[0], 0) + (noise(x * 40, y * 40, i) - 0.5) * 0.015
      if (bunch < h[0]) h = [bunch, i % 2 ? 0x6a7a3a : 0x8a7a4a]
    }
    return h
  }, [0.0, 0, -0.1], [3.95, 2.05, 0.65]))
  // Lights baked into the lamp channel (local coordinates): windows, the door lantern, the rune lamp.
  dress(g, level, { w: Wd, door: [doorX0, doorX1], ledge: 3.79, seed: 506 })
  g.light(0xffa050, 1.4, 2.6, 0.9, 1.15, 0.55)
  g.light(0xffa050, 1.3, 2.6, 1.4, 2.8, 0.85)
  g.light(0xffa050, 0.9, 2.0, 2.75, 4.2, 0.6)
  if (level >= 2) g.light(0xffa050, 1.1, 1.8, 2.4, 1.6, 0.75)
  if (level >= 3) g.light(0x7ae8e0, 0.9, 2.0, 3.45, 1.3, 0.55)
  return g
}
