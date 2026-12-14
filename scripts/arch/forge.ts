// The forge in the street's design language: a smoke-blackened stone smithy with a wide open arch
// onto the hearth and anvil, a brick upper floor, a slate roof and one massive chimney.
// Level 1: the shell, hearth, anvil, lean-to over the arch, side door.
// Level 2: tool rack, quench barrel, coal sacks, firewood, horseshoe sign, door lantern.
// Level 3: brass bellows pipe and a rune-lit quench trough (golem accent), ivy, weathervane.
import {
  C, MISS, U, ashlar, barrel, beam, capsule, clamp01, ellipsoid, hangSign, hash, ivy, litGlass, mix,
  noise, opening, pick, planks, rbox, rubble, sack, shade, tileRoof, wallLantern, type Hit,
} from './kit'
import { Building, vox } from './building'
import { dress } from './dress'

const SLATE = [0x4a4e56, 0x42464e, 0x52565c, 0x3c4048, 0x585a5e]
const BRICK = [0x7a4634, 0x6e3e2e, 0x84503a, 0x643828, 0x8a5640]

/** Running-bond brick on an x/y face with recessed mortar and soot near the top. */
function brick(x: number, y: number, seed: number): { rel: number; c: number } {
  const bh = 0.075, bw = 0.17
  const row = Math.floor(y / bh)
  const off = (row % 2) * bw * 0.5
  const col = Math.floor((x + off) / bw)
  const fu = (x + off) - col * bw, fv = y - row * bh
  if (fu < 0.014 || fv < 0.012) return { rel: -0.012, c: C.mortar }
  let c = pick(BRICK, hash(row, col, seed))
  if (hash(row, col, seed + 3) > 0.9) c = mix(c, C.stone[2], 0.6)
  return { rel: hash(row, col, seed + 1) * 0.008, c: shade(c, 0.85 + noise(x * 9, y * 9, seed) * 0.25) }
}

export function forge(level: number): Building {
  const g = new Building()
  const Wd = 3.7
  const ax0 = 0.3, ax1 = 2.3, ay1 = 1.75
  const dx0 = 2.75, dx1 = 3.35
  // Ground floor: big ashlar, smoke-darkened above the arch.
  g.add(vox((p) => {
    const [x, y, z] = p
    const a = ashlar(x, y, 31)
    const quoin = x < 0.22 || x > Wd - 0.22
    let d = Math.max(z - (quoin ? 0.04 : a.rel), -0.5 - z, -x, x - Wd, -y - 0.1, y - 2.0)
    const arch = opening(x, y, ax0, ax1, -0.1, ay1, true)
    const door = opening(x, y, dx0, dx1, -0.1, 1.5, false)
    if (arch < 0) return [Math.max(d, -arch), 0]
    if (door < 0) d = Math.max(d, -(z + 0.16))
    if (d > 0) return [d, 0]
    if (door < 0) {
      const pl = planks(x, y, 32)
      return [d, Math.abs(y - 0.4) < 0.03 || Math.abs(y - 1.1) < 0.03 ? C.iron : shade(pl.c, 0.75)]
    }
    // Voussoirs round the arch.
    if (arch < 0.18 && y > ay1 - 1.0) {
      const ang = Math.atan2(y - (ay1 - 1.0), x - (ax0 + ax1) / 2)
      const v = Math.floor(ang * 6 + 30)
      return [d - 0.03, shade(pick(C.stone, hash(v, 3, 31)), v % 2 ? 0.8 : 0.92)]
    }
    const soot = 1 - 0.45 * clamp01(1 - Math.hypot((x - 1.3) / 1.4, (y - 1.9) / 0.5)) * (0.7 + 0.3 * noise(x * 5, y * 5, 2))
    return [d, shade(quoin ? C.stone[5] : a.c, soot * (0.85 + 0.15 * clamp01(y / 0.8)))]
  }, [-0.05, -0.12, -0.55], [Wd + 0.05, 2.05, 0.12]))
  // Inside the arch: back wall, brick hearth with coals and a hood, the anvil on its stump.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = [Math.max(x - ax1 - 0.05, ax0 - 0.05 - x, y - 2.0, -y - 0.1, Math.abs(z + 1.15) - 0.08), 0]
    if (h[0] <= 0) h = [h[0], shade(rubble(x, y, 33).c, 0.45)]
    const side = Math.max(Math.abs(z + 0.75) - 0.42, y - 2.0, -y - 0.1, Math.min(Math.abs(x - ax0 + 0.05), Math.abs(x - ax1 - 0.05)) - 0.06)
    if (side < h[0]) h = [side, shade(C.stoneDark[1], 0.6)]
    const floor = Math.max(Math.abs(x - 1.3) - 1.05, Math.abs(z + 0.6) - 0.6, y + 0.0, -y - 0.08)
    if (floor < h[0]) h = [floor, shade(pick(C.stoneDark, hash(Math.floor(x * 6), Math.floor(z * 6), 3)), 0.55)]
    const hearth = rbox(p, [0.95, 0.35, -0.85], [0.45, 0.35, 0.25], 0.02)
    if (hearth < h[0]) {
      const top = y > 0.66
      const coal = top && Math.abs(x - 0.95) < 0.36 && Math.abs(z + 0.85) < 0.18
      const n = noise(x * 30, z * 30, 4)
      h = [hearth, coal ? (n > 0.62 ? C.fireHi : n > 0.35 ? C.ember : 0x2a1a14) : brick(x, y, 34).c]
    }
    const flame = ellipsoid(p, [0.95, 0.78, -0.85], [0.22, 0.14 + 0.05 * noise(x * 20, 0, 1), 0.1])
    if (flame < h[0] && noise(x * 25, y * 25, z * 25) > 0.35) h = [flame, y > 0.82 ? C.ember : C.fire]
    // Hood: tapering brick up into the chimney.
    const ht = clamp01((y - 1.2) / 0.8)
    const hood = Math.max(Math.abs(x - 0.95) - (0.55 - ht * 0.25), Math.abs(z + 0.85) - (0.3 - ht * 0.1), 1.2 - y, y - 2.0)
    if (hood < h[0]) h = [hood, shade(brick(x, y, 35).c, 0.55)]
    // Anvil on a stump.
    const stump = Math.max(Math.hypot(x - 1.75, z + 0.35) - 0.14, y - 0.3, -y)
    if (stump < h[0]) h = [stump, shade(pick(C.bark, noise(x * 20, y * 20, 1)), 0.8)]
    const body = rbox(p, [1.75, 0.4, -0.35], [0.1, 0.1, 0.07], 0.01)
    const face = rbox(p, [1.75, 0.52, -0.35], [0.2, 0.04, 0.08], 0.01)
    const horn = capsule(p, [1.92, 0.52, -0.35], [2.08, 0.54, -0.35], 0.04, 0.01)[0]
    const anv = Math.min(body, face, horn)
    if (anv < h[0]) h = [anv, y > 0.54 ? C.ironHi : C.iron]
    // A glowing bar left on the anvil.
    const bar = capsule(p, [1.62, 0.57, -0.3], [1.86, 0.57, -0.36], 0.015, 0.015)[0]
    if (bar < h[0]) h = [bar, C.ember]
    return h
  }, [ax0 - 0.15, -0.12, -1.3], [ax1 + 0.15, 2.05, 0.05]))
  // Brick upper floor, a little set back, two windows; heavy lintel beam.
  const Y0 = 2.0, Y1 = 3.55
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const b = brick(x, y, 36)
    const wall = Math.max(z - b.rel + 0.04, -0.5 - z, -x, x - Wd, Y0 - y, y - Y1)
    const wins: [number, number][] = [[0.55, 1.15], [2.35, 2.95]]
    const holes = wins.map(([x0, x1]) => opening(x, y, x0, x1, 2.4, 3.15, true))
    if (wall < h[0]) {
      let d = wall
      const hole = Math.min(...holes)
      if (hole < 0) d = Math.max(d, -(z + 0.18))
      if (d <= 0) {
        if (hole < 0) h = [d, litGlass(x, y, 0.7)]
        else {
          const surround = Math.min(...wins.map(([x0, x1]) => opening(x, y, x0 - 0.08, x1 + 0.08, 2.32, 3.25, true)))
          const soot = 1 - 0.3 * clamp01(1 - Math.abs(x - 1.1) / 0.8)
          h = surround < 0 ? [d - 0.02, shade(C.stone[5], 0.95)] : [d, shade(b.c, soot)]
        }
      } else h = [d, 0]
    }
    h = U(h, beam(p, [-0.1, Y0 + 0.02, 0.04], [Wd + 0.1, Y0, 0.04], 0.08, 37, -0.02))
    for (const [x0, x1] of wins) {
      const sill = rbox(p, [(x0 + x1) / 2, 2.36, 0.02], [(x1 - x0) / 2 + 0.08, 0.03, 0.06], 0.01)
      if (sill < h[0]) h = [sill, shade(C.stone[5], 1.05)]
    }
    return h
  }, [-0.2, 1.85, -0.55], [Wd + 0.2, 3.6, 0.15]))
  // Slate roof, the great chimney over the hearth, a small vent stack.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h = tileRoof(p, -0.3, Wd + 0.3, -1.1, 4.95, 0.35, 0.95, 38, SLATE, 0.06)
    const ch = Math.max(Math.abs(x - 0.95) - 0.34, Math.abs(z + 0.85) - 0.3, y - 6.35, 2.0 - y)
    if (ch < h[0]) {
      const r = rubble(x * 1.2, y, 39)
      const soot = 1 - 0.55 * clamp01((y - 5.2) / 1.1)
      h = [ch - r.rel * 0.5, y > 6.22 ? C.stone[5] : shade(r.c, soot)]
    }
    const lip = Math.max(Math.abs(x - 0.95) - 0.4, Math.abs(z + 0.85) - 0.36, Math.abs(y - 6.25) - 0.06)
    if (lip < h[0]) h = [lip, C.stone[5]]
    const hole = Math.max(Math.abs(x - 0.95) - 0.22, Math.abs(z + 0.85) - 0.18, 6.2 - y)
    if (hole < 0 && h[0] < 0) h = [Math.max(h[0], -hole), 0]
    const vent = Math.max(Math.hypot(x - 3.0, z + 0.5) - 0.08, y - 5.0, 4.0 - y)
    if (vent < h[0]) h = [vent, C.iron]
    return h
  }, [-0.35, 3.4, -1.2], [Wd + 0.35, 6.4, 0.45]))
  // Lean-to over the arch: shingled, on two posts with knee braces.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const surf = 2.05 - z * 0.45
    const roof = Math.max(y - surf, surf - 0.07 - y, -0.1 - x, x - 2.75, -z - 0.05, z - 0.85) * 0.85
    if (roof < h[0]) {
      const row = Math.floor(z / 0.09)
      const sx = (x + (row % 2) * 0.05) / 0.1
      const gap = sx % 1 < 0.1
      const mossy = noise(x * 3, z * 3, 9) > 0.68
      const c = mossy ? mix(pick(C.wood, 0.4), C.leaf[1], 0.5) : pick(C.wood, hash(row, Math.floor(sx), 40))
      h = [roof - ((z % 0.09) / 0.09) * 0.01, shade(c, gap ? 0.6 : 0.85 + ((z % 0.09) / 0.09) * 0.3)]
    }
    for (const px of [0.0, 2.65]) {
      h = U(h, beam(p, [px, 0, 0.78], [px, 1.68, 0.78], 0.05, 41 + px))
      h = U(h, beam(p, [px, 1.3, 0.78], [px + (px < 1 ? 0.35 : -0.35), 1.68, 0.78], 0.03, 43 + px))
    }
    h = U(h, beam(p, [-0.1, 1.7, 0.8], [2.75, 1.7, 0.8], 0.045, 45, -0.015))
    return h
  }, [-0.2, -0.05, -0.1], [2.9, 2.1, 0.95]))

  if (level >= 2) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Tool rack between arch and door: tongs, hammers, a horseshoe row.
    const rack = rbox(p, [2.52, 1.2, 0.06], [0.14, 0.03, 0.04], 0.008)
    if (rack < h[0]) h = [rack, C.wood[3]]
    for (let i = 0; i < 3; i++) {
      const tx = 2.43 + i * 0.09
      const handle = capsule(p, [tx, 1.18, 0.1], [tx + 0.01, 0.82, 0.1], 0.01, 0.01)[0]
      if (handle < h[0]) h = [handle, i === 1 ? C.wood[2] : C.iron]
      const head = rbox(p, [tx, 0.82, 0.1], [i === 1 ? 0.04 : 0.015, 0.025, 0.02], 0.004)
      if (head < h[0]) h = [head, C.ironHi]
    }
    // Quench barrel and coal sacks by the post; split firewood stacked against the door wall.
    h = U(h, barrel([x - 2.25, y, z - 0.55], 0.16, 0.4, 46))
    const water = Math.max(Math.hypot(x - 2.25, z - 0.55) - 0.13, Math.abs(y - 0.37) - 0.01)
    if (water < h[0]) h = [water, 0x2a3a40]
    h = U(h, sack([x - 0.25, y, z - 0.45], 47))
    h = U(h, sack([x - 0.45, y, z - 0.6], 48))
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r >> 1); i++) {
      const lx = 3.3 + i * 0.1 + (r % 2) * 0.05, ly = 0.05 + r * 0.09
      const log = capsule(p, [lx, ly, 0.08], [lx, ly, 0.38], 0.045, 0.045)[0]
      if (log < h[0]) h = [log, z > 0.37 ? shade(0xc8a070, 0.8 + hash(r, i, 1) * 0.3) : pick(C.bark, hash(r, i, 2))]
    }
    h = U(h, wallLantern([x - 2.65, y - 1.25, z - 0.12]))
    h = U(h, hangSign([x - 3.45, y - 1.75, z - 0.03], C.ironHi, 0x3a2a20))
    return h
  }, [-0.1, -0.05, -0.1], [3.8, 2.0, 0.85]))
  if (level >= 3) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Brass bellows pipe out of the wall, along the lean-to beam and down into the hearth.
    const pipe = Math.min(
      capsule(p, [-0.05, 1.45, 0.2], [0.45, 1.45, 0.2], 0.04, 0.04)[0],
      capsule(p, [0.45, 1.45, 0.2], [0.75, 1.0, -0.55], 0.04, 0.04)[0],
    )
    if (pipe < h[0]) {
      const ring = Math.abs(((x * 4) % 1 + 1) % 1 - 0.5) > 0.45
      h = [pipe, ring ? C.brassHi : shade(C.brass, 0.75 + noise(x * 9, y * 9, 1) * 0.35)]
    }
    const bellows = ellipsoid(p, [-0.15, 1.45, 0.3], [0.08, 0.16, 0.12])
    if (bellows < h[0]) h = [bellows, y > 1.55 || y < 1.35 ? C.wood[1] : 0x5a3a2a]
    // Golem-stone quench trough with a rune channel glowing in the water.
    const trough = rbox(p, [1.3, 0.2, 0.45], [0.42, 0.2, 0.14], 0.03)
    if (trough < h[0]) {
      const inner = rbox(p, [1.3, 0.3, 0.45], [0.36, 0.12, 0.09], 0.01)
      if (inner < 0) h = [Math.max(trough, -inner), 0]
      else {
        const groove = Math.abs(y - 0.18 - 0.03 * Math.sin(x * 12)) < 0.018 && z > 0.55
        h = [trough, groove ? C.runeLo : shade(pick(C.golem, noise(x * 6, y * 6, 2)), 0.9)]
      }
    }
    const wat = Math.max(rbox(p, [1.3, 0.3, 0.45], [0.36, 0.1, 0.09], 0.01), y - 0.34)
    if (wat < h[0]) h = [wat, hash(Math.floor(x * 20), Math.floor(z * 20), 5) > 0.8 ? C.rune : 0x2a4a4c]
    // Weathervane: an iron hammer on the ridge.
    const vane = Math.min(capsule(p, [2.6, 4.9, -1.1], [2.6, 5.55, -1.1], 0.012, 0.01)[0], capsule(p, [2.4, 5.5, -1.1], [2.8, 5.5, -1.1], 0.012, 0.01)[0])
    if (vane < h[0]) h = [vane, C.iron]
    const hm = rbox(p, [2.62, 5.6, -1.1], [0.09, 0.04, 0.015], 0.005)
    if (hm < h[0]) h = [hm, C.ironHi]
    return h
  }, [-0.3, 0.0, -1.2], [2.9, 5.7, 0.7]))
  if (level >= 3) g.add(vox((p) => U(ivy(p, Wd - 0.9, Wd + 0.05, Y1 - 0.02, 1.3, 0.06, 49), ivy(p, -0.05, 0.35, 2.0, 0.6, 0.08, 50)), [-0.2, 1.2, -0.1], [Wd + 0.2, 3.6, 0.25]))
  // Baked light: the hearth (strong, low), the windows, the door lantern.
  g.light(0xff7a30, 2.2, 3.0, 1.0, 0.8, -0.4)
  g.light(0xffa050, 1.0, 2.0, 0.85, 2.75, 0.4)
  g.light(0xffa050, 1.0, 2.0, 2.65, 2.75, 0.4)
  dress(g, level, { w: Wd, door: [dx0, dx1], ledge: 2.05, seed: 502 })
  if (level >= 2) g.light(0xffa050, 0.9, 1.6, 2.65, 1.35, 0.3)
  if (level >= 3) g.light(0x7ae8e0, 0.6, 1.4, 1.3, 0.4, 0.7)
  return g
}
