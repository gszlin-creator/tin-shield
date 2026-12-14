// The alchemist as the rickety stack study: rubble base, plank floor on struts, a visitor's eastern
// room with curved eaves and glazed tiles, brass flue, outside stair.
import {
  C, GLOW, MISS, U, ashlar, beam, capsule, clamp01, ellipsoid, fbm, hash, ivy, litGlass, mix, noise, opening, pick,
  planks, rbox, rubble, shade, smin, type Hit, type V3,
} from './kit'
import { Building, vox } from './building'
import { dress } from './dress'

// Rubble-stone base, a wider plank floor cantilevered on struts, a smaller add-on above shifted
// right, an outside stair. Accent: the top room is a visitor's build with an eastern curved eave
// and glazed tiles, paper lanterns on a line, a brass steam flue.
export function alchemist(level: number): Building {
  const g = new Building()
  const Wd = 3.3
  g.add(vox((p) => {
    const [x, y, z] = p
    const r = rubble(x, y, 6)
    let d = Math.max(z - r.rel, -0.45 - z, -x, x - Wd, -y - 0.1, y - 1.5)
    const door = opening(x, y, 1.5, 2.2, -0.1, 1.3, false)
    if (door < 0) d = Math.max(d, -(z + 0.18))
    if (d > 0) return [d, 0]
    if (door < 0) {
      const pl = planks(x, y, 14)
      return [d, Math.abs(y - 0.7) < 0.03 ? C.iron : shade(pl.c, 0.85)]
    }
    if (opening(x, y, 1.42, 2.28, -0.1, 1.38, false) < 0) return [d - 0.03, C.wood[1]]
    return [d, shade(r.c, 0.8 + 0.2 * clamp01(y / 1.0))]
  }, [-0.05, -0.12, -0.5], [Wd + 0.05, 1.6, 0.1]))
  const X0 = -0.35, X1 = Wd + 0.3, Y0 = 1.5, Y1 = 3.05, J = 0.45
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Floor beam and struts from the stone face.
    h = U(h, beam(p, [X0, Y0, J * 0.6], [X1, Y0 + 0.02, J * 0.6], 0.08, 50))
    for (const [i, sx] of [0.1, 1.2, 2.5, 3.2].entries()) {
      h = U(h, beam(p, [sx, Y0 - 0.65, 0.02], [sx + 0.02, Y0 - 0.06, J * 0.8], 0.045, 51 + i))
      h = U(h, beam(p, [sx, Y0 - 0.05, -0.2], [sx, Y0 - 0.05, J + 0.05], 0.05, 55 + i))
    }
    // Plank walls, with a patched section and one window (shutter hangs askew).
    const wall = Math.max(z - J + 0.03, J - 0.3 - z, X0 - x, x - X1, Y0 - y, y - Y1)
    if (wall < h[0]) {
      const pl = planks(x, y, 15)
      h = [wall - pl.rel, pl.c]
    }
    const win = opening(x, y, 0.35, 1.0, 2.0, 2.7, false)
    if (win < 0 && z > J - 0.12) h = [Math.max(win, z - J + 0.06), litGlass(x, y, 0.8)]
    const wf = Math.max(opening(x, y, 0.29, 1.06, 1.94, 2.76, false), -win, Math.abs(z - J) - 0.04)
    if (wf < h[0]) h = [wf, C.wood[3]]
    // Askew shutter: rotate about its top hinge.
    const a = 0.22
    const lx = x - 1.12, ly = y - 2.72
    const rx = lx * Math.cos(a) - ly * Math.sin(a), ry = lx * Math.sin(a) + ly * Math.cos(a)
    const sh = rbox([rx, ry, z], [0.15, -0.33, J + 0.05], [0.15, 0.33, 0.015], 0.004)
    if (sh < h[0]) h = [sh, pick(C.wood, Math.floor(rx * 25) % 2 ? 0.1 : 0.5)]
    for (const px of [X0 + 0.04, 1.3, X1 - 0.04]) h = U(h, beam(p, [px, Y0, J + 0.02], [px, Y1, J + 0.02], 0.05, 60 + px * 3))
    h = U(h, beam(p, [X0 - 0.05, Y1, J + 0.02], [X1 + 0.05, Y1 - 0.02, J + 0.02], 0.06, 64))
    // Shed roof over the left part, wooden shingles.
    const run = J + 0.35 - z
    const surf = Y1 + 0.75 - Math.max(0, run) * 0.0 - (z + 0.4) * 0.55
    const shed = Math.max(y - surf, surf - 0.08 - y, X0 - 0.1 - x, x - 1.45, z - J - 0.35, -0.6 - z) * 0.8
    if (shed < h[0]) {
      const row = Math.floor((z + 1) / 0.09)
      const sx = (x + (row % 2) * 0.045) / 0.09
      const fz = ((z + 1) % 0.09) / 0.09
      const gap = sx % 1 < 0.12
      const lost = hash(row, Math.floor(sx), 4) > 0.96
      const mossy = noise(x * 3, z * 3, 7) > 0.66
      const base = mossy ? mix(pick(C.wood, 0.4), C.leaf[1], 0.5) : mix(pick(C.wood, hash(row, Math.floor(sx), 4)), 0x8a7a64, 0.25)
      h = [shed - fz * 0.012, lost ? 0x1e140e : shade(base, (gap ? 0.6 : 0.85) + fz * 0.35)]
    }
    return h
  }, [X0 - 0.2, Y0 - 0.8, -0.65], [X1 + 0.2, Y1 + 0.9, J + 0.45]))
  // The visitor's room: offset right, horizontal boards painted red-brown, curved eaves.
  const A0 = 1.45, A1 = Wd + 0.55, B0 = Y1, B1 = 4.3, K = 0.55
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const wall = Math.max(z - K + 0.03, K - 0.3 - z, A0 - x, x - A1, B0 - y, y - B1)
    if (wall < h[0]) {
      const pl = planks(x, y, 16, true)
      h = [wall - pl.rel, mix(pl.c, 0x6a2a20, 0.45)]
    }
    const lattice = opening(x, y, 1.9, 3.1, 3.35, 4.0, false)
    if (lattice < 0 && z > K - 0.1) {
      const bar = Math.abs(((x * 8) % 1 + 1) % 1 - 0.5) > 0.4 || Math.abs(((y * 8) % 1 + 1) % 1 - 0.5) > 0.4
      h = [Math.max(lattice, z - K + 0.04), bar ? 0x3a1a14 : 0xffd8a0 | GLOW]
    }
    for (const px of [A0 + 0.04, A1 - 0.04]) h = U(h, beam(p, [px, B0, K + 0.02], [px, B1, K + 0.02], 0.055, 70 + px))
    h = U(h, beam(p, [A0 - 0.1, B0 + 0.02, K + 0.03], [A1 + 0.1, B0, K + 0.03], 0.06, 72))
    // Curved eave roof: ridge along x, the eave line lifts toward the corners; glazed tiles, finials.
    const xc = (A0 + A1) / 2, hx = (A1 - A0) / 2 + 0.35
    const zr = -0.1
    const rz = Math.abs(z - zr)
    const ex = clamp01((Math.abs(x - xc) - (hx - 0.6)) / 0.6)
    const lift = 0.28 * ex * ex + 0.18 * Math.pow(clamp01((rz - 0.4) / 0.5), 2)
    const tileRow = Math.floor(rz / 0.11)
    const ridgeY = B1 + 0.75
    const surf = ridgeY - rz * 0.95 + lift + ((rz % 0.11) / 0.11) * 0.025
    const roof = Math.max(y - surf, surf - 0.1 - y, Math.abs(x - xc) - hx, rz - 0.92) * 0.7
    if (roof < h[0]) {
      const c = rz < 0.06 ? 0x2a3a36 : shade(pick(C.glaze, hash(tileRow, Math.floor(x / 0.1), 5)), 0.9 + ((rz % 0.11) / 0.11) * 0.18)
      h = [roof, c]
    }
    for (const sx of [-1, 1]) {
      const fin = capsule(p, [xc + sx * (hx - 0.05), ridgeY - 0.82 + 0.5, 0.82], [xc + sx * (hx + 0.08), ridgeY - 0.82 + 0.72, 0.9], 0.03, 0.018)[0]
      if (fin < h[0]) h = [fin, C.brass]
    }
    const ridge = Math.max(Math.abs(x - xc) - hx + 0.2, Math.hypot(y - ridgeY - 0.03, z - zr) - 0.07)
    if (ridge < h[0]) h = [ridge, 0x2a3a36]
    // Brass steam flue with a cap.
    const flue = Math.max(Math.hypot(x - 3.35, z + 0.25) - 0.06, ridgeY - 0.4 - y, y - ridgeY - 0.55)
    if (flue < h[0]) h = [flue, Math.abs(((y * 6) % 1 + 1) % 1 - 0.5) > 0.44 ? C.brassHi : C.brass]
    const cap = Math.max(Math.hypot(x - 3.35, z + 0.25) - 0.11, Math.abs(y - ridgeY - 0.58) - 0.025)
    if (cap < h[0]) h = [cap, C.brass]
    return h
  }, [A0 - 0.6, B0 - 0.1, -0.8], [A1 + 0.6, B1 + 1.5, K + 0.75]))
  // Ivy down the right of the plank floor and a creeper up the stone base.
  g.add(vox((p) => U(ivy(p, 2.55, X1, Y1 - 0.02, 1.1, J + 0.03, 21), ivy(p, 2.6, Wd, 1.45, 0.7, 0.04, 22)), [2.4, 0.4, -0.05], [X1 + 0.15, Y1 + 0.15, J + 0.2]))
  // Outside stair up the left side to the plank floor, with a rail.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    for (let i = 0; i < 8; i++) {
      const sx = -1.45 + i * 0.16, sy = 0.19 * (i + 1)
      const d = rbox(p, [sx, sy - 0.03, 0.35], [0.1, 0.03, 0.26], 0.008)
      if (d < h[0]) h = [d, shade(pick(C.wood, hash(i, 8, 8)), 0.9 + hash(i, 9, 9) * 0.2)]
    }
    h = U(h, beam(p, [-1.6, 0.05, 0.62], [X0, Y0 + 0.05, 0.62], 0.04, 80))
    h = U(h, beam(p, [-1.6, 0.85, 0.62], [X0, Y0 + 0.85, 0.62], 0.025, 81))
    for (const px of [-1.55, -0.95]) h = U(h, beam(p, [px, 0, 0.62], [px, 0.9 + (px + 1.6) * 1.07, 0.62], 0.03, 82 + px))
    const post = beam(p, [-1.0, 0, 0.1], [-1.0, 0.9, 0.1], 0.05, 85)
    h = U(h, post)
    return [h[0], h[1]]
  }, [-1.75, -0.05, 0.0], [X0 + 0.1, 2.5, 0.72]))
  dress(g, level, { w: Wd, door: [1.5, 2.2], ledge: 1.52, seed: 504 })
  g.light(0xffa050, 1.2, 2.2, 0.67, 2.35, 0.75)
  g.light(0xffc080, 1.0, 2.0, 2.5, 3.7, 0.85)
  return g
}

// --- The barge ----------------------------------------------------------------------------------
