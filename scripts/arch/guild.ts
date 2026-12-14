// The guild hall: the street's civic building. Gable end to the street (unlike its neighbours),
// a pillared stone porch round a double door, a timber gable with a round "ledger" window, a bell
// turret on the ridge.
// Level 1: shell, porch, gable, round window, bell turret.
// Level 2: banners, the bounty board by the door, flanking fire cages, window grilles.
// Level 3: rune-lit golem crest over the door, brass bell and finials, flower boxes, ivy.
import {
  C, FLOWERS, MISS, U, ashlar, beam, capsule, clamp01, ellipsoid, fbm, fireCage, hash, ivy, litGlass, mix, noise,
  opening, pick, planks, rbox, shade, windowBox, type Hit,
} from './kit'
import { Building, vox } from './building'
import { dress } from './dress'

export function guild(level: number): Building {
  const g = new Building()
  const Wd = 4.0, xc = Wd / 2
  const Y0 = 2.1, ridgeY = 6.1, slope = (ridgeY - 3.7) / (xc + 0.35)
  const roofAt = (x: number): number => ridgeY - Math.abs(x - xc) * slope
  // Ground floor: ashlar with a deep porch, round-arched double door, two windows.
  g.add(vox((p) => {
    const [x, y, z] = p
    const a = ashlar(x, y, 61)
    const quoin = x < 0.25 || x > Wd - 0.25
    let d = Math.max(z - (quoin ? 0.04 : a.rel), -0.5 - z, -x, x - Wd, -y - 0.1, y - Y0)
    const door = opening(x, y, xc - 0.5, xc + 0.5, -0.1, 1.75, true)
    const wins = [opening(x, y, 0.45, 1.05, 0.7, 1.55, true), opening(x, y, Wd - 1.05, Wd - 0.45, 0.7, 1.55, true)]
    const hole = Math.min(door, ...wins)
    if (hole < 0) d = Math.max(d, -(z + (door < 0 ? 0.32 : 0.18)))
    if (d > 0) return [d, 0]
    if (door < 0) {
      const pl = planks(x, y, 62)
      const split = Math.abs(x - xc) < 0.015
      const stud = Math.abs(((x - xc) * 6 % 1 + 1) % 1 - 0.5) < 0.06 && Math.abs(((y * 4) % 1 + 1) % 1 - 0.5) < 0.06
      return [d, split ? 0x1a120c : stud ? C.brass : Math.abs(y - 0.5) < 0.03 || Math.abs(y - 1.2) < 0.03 ? C.iron : shade(pl.c, 0.8)]
    }
    for (const w of wins) if (w < 0) return [d, litGlass(x, y, 0.8)]
    const surround = opening(x, y, xc - 0.62, xc + 0.62, -0.1, 1.87, true)
    if (surround < 0) {
      const ang = Math.atan2(y - 1.25, x - xc)
      const v = Math.floor(ang * 6 + 30)
      return [d - 0.04, shade(pick(C.stone, hash(v, 1, 61)), v % 2 ? 1.0 : 1.12)]
    }
    return [d, shade(quoin ? C.stone[5] : a.c, 0.85 + 0.15 * clamp01(y / 0.8))]
  }, [-0.05, -0.12, -0.55], [Wd + 0.05, Y0 + 0.05, 0.12]))
  // Porch: two columns on plinths carrying a stone entablature, steps up to the door.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    for (const cx of [xc - 0.85, xc + 0.85]) {
      const r = 0.12 + 0.01 * Math.sin(y * 3)
      const fl = Math.abs(Math.sin(Math.atan2(z - 0.45, x - cx) * 8)) * 0.008
      const col = Math.max(Math.hypot(x - cx, z - 0.45) - r + fl, y - 1.95, 0.2 - y)
      if (col < h[0]) h = [col, shade(C.stone[5], 0.9 + noise(x * 12, y * 12, 1) * 0.15)]
      const base = rbox(p, [cx, 0.12, 0.45], [0.17, 0.12, 0.17], 0.015)
      if (base < h[0]) h = [base, C.stone[2]]
      const cap = rbox(p, [cx, 1.98, 0.45], [0.17, 0.05, 0.17], 0.015)
      if (cap < h[0]) h = [cap, C.stone[2]]
    }
    const lintel = rbox(p, [xc, 2.12, 0.3], [1.1, 0.1, 0.3], 0.02)
    if (lintel < h[0]) h = [lintel, shade(pick(C.stone, hash(Math.floor(x / 0.3), 1, 63)), Math.abs(y - 2.12) < 0.04 ? 0.85 : 1.05)]
    for (let i = 0; i < 3; i++) {
      const st = rbox(p, [xc, 0.04 + i * 0.08, 0.75 - i * 0.16], [1.0 - i * 0.12, 0.04, 0.2 + i * 0.0], 0.012)
      if (st < h[0]) h = [st, shade(C.stone[i % 2 ? 2 : 5], 0.92 + hash(Math.floor(x * 5), i, 64) * 0.12)]
    }
    return h
  }, [xc - 1.2, -0.05, -0.1], [xc + 1.2, 2.25, 1.0]))
  // Timber gable: plaster and timber up to the roof line, round window with tracery.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const top = roofAt(x) - 0.05
    const wall = Math.max(z - 0.02, -0.4 - z, -x, x - Wd, Y0 - y, y - top)
    if (wall < h[0]) {
      const n = fbm(x * 2.5, y * 2.5, 6)
      h = [wall, shade(mix(pick(C.plaster, n), 0x5e4e3c, 0.15), 0.9 + n * 0.15)]
    }
    const rw = Math.hypot(x - xc, y - 3.75)
    if (rw < 0.55 && z > -0.2) {
      const ang = Math.atan2(y - 3.75, x - xc)
      const spoke = Math.abs(Math.sin(ang * 4)) < 0.12 || Math.abs(rw - 0.25) < 0.03
      h = [Math.max(rw - 0.55, z + 0.08), spoke ? C.wood[3] : litGlass(x, y, 0.9)]
    }
    const ring = Math.max(Math.abs(rw - 0.6) - 0.06, Math.abs(z - 0.03) - 0.04)
    if (ring < h[0]) h = [ring, pick(C.wood, hash(Math.floor(Math.atan2(y - 3.75, x - xc) * 4 + 8), 2, 65))]
    h = U(h, beam(p, [-0.1, Y0 + 0.02, 0.04], [Wd + 0.1, Y0, 0.04], 0.08, 66))
    for (const [i, px] of [0.04, 0.95, Wd - 0.95, Wd - 0.04].entries()) h = U(h, beam(p, [px, Y0, 0.04], [px, roofAt(px) - 0.08, 0.04], 0.06, 67 + i))
    h = U(h, beam(p, [0.1, 3.1, 0.04], [Wd - 0.1, 3.1, 0.04], 0.05, 71))
    h = U(h, beam(p, [0.15, Y0 + 0.1, 0.04], [0.9, 3.05, 0.04], 0.04, 72))
    h = U(h, beam(p, [Wd - 0.15, Y0 + 0.1, 0.04], [Wd - 0.9, 3.05, 0.04], 0.04, 73))
    h = U(h, beam(p, [xc, 4.4, 0.04], [xc, ridgeY - 0.1, 0.04], 0.05, 74))
    return h
  }, [-0.2, Y0 - 0.15, -0.45], [Wd + 0.2, ridgeY, 0.15]))
  // Gable roof (ridge runs into the block), deep bargeboards, bell turret on the front of the ridge.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const run = Math.abs(x - xc)
    if (z > -1.6 && z < 0.4 && run < xc + 0.35) {
      const row = Math.floor(run / 0.13)
      const fr = (run % 0.13) / 0.13
      const tc = Math.floor((z + 2 + (row % 2) * 0.06) / 0.12)
      const sag = -0.05 * Math.sin(Math.PI * clamp01((z + 1.6) / 2.0))
      const surf = roofAt(x) + 0.18 + sag + fr * 0.03
      const d = Math.max(y - surf, surf - 0.12 - y, -1.6 - z, z - 0.4, run - xc - 0.35) * 0.7
      if (d < h[0]) {
        let c = run < 0.07 ? shade(C.clay[3], 0.7) : pick(C.clay, hash(row, tc, 68))
        if (hash(row, tc, 69) > 0.88) c = mix(c, 0x4a5236, 0.5)
        h = [d, shade(c, 0.8 + fr * 0.3)]
      }
    }
    const barge = Math.max(Math.abs(y - (roofAt(x) + 0.08)) - 0.07, Math.abs(z - 0.36) - 0.05, run - xc - 0.38)
    if (barge < h[0]) h = [barge, shade(C.wood[2], 0.9 + noise(x * 20, y * 3, 2) * 0.2)]
    // Bell turret: timber posts, a bell, a little pyramid roof.
    const tz = -0.1
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) {
      const post = rbox(p, [xc + ox * 0.2, ridgeY + 0.4, tz + oz * 0.2], [0.035, 0.42, 0.035], 0.006)
      if (post < h[0]) h = [post, C.wood[3]]
    }
    const floor = rbox(p, [xc, ridgeY + 0.02, tz], [0.27, 0.05, 0.27], 0.01)
    if (floor < h[0]) h = [floor, C.wood[1]]
    const bell = Math.max(ellipsoid(p, [xc, ridgeY + 0.42, tz], [0.12, 0.18, 0.12]), ridgeY + 0.27 - y)
    if (bell < h[0]) h = [bell, level >= 3 ? C.brass : shade(C.ironHi, 1.1)]
    const pr = 0.34 - (y - ridgeY - 0.82) * 0.75
    const pyr = Math.max(Math.abs(x - xc) - pr, Math.abs(z - tz) - pr, ridgeY + 0.82 - y, y - ridgeY - 1.3)
    if (pyr < h[0]) h = [pyr, shade(pick(C.clay, hash(Math.floor(y / 0.08), 1, 70)), 0.8 + ((y * 12) % 1) * 0.25)]
    const fin = capsule(p, [xc, ridgeY + 1.28, tz], [xc, ridgeY + 1.5, tz], 0.025, 0.012)[0]
    if (fin < h[0]) h = [fin, level >= 3 ? C.brassHi : C.iron]
    return h
  }, [-0.4, 3.5, -1.65], [Wd + 0.4, ridgeY + 1.55, 0.5]))

  if (level >= 2) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Banners from iron poles over the windows.
    for (const bx of [0.75, Wd - 0.75]) {
      const pole = capsule(p, [bx, 1.95, 0.05], [bx, 1.95, 0.35], 0.015, 0.015)[0]
      if (pole < h[0]) h = [pole, C.iron]
      const wave = 0.02 * Math.sin(y * 9 + bx)
      // Swallowtail: the bottom edge notches up in the middle.
      const bottom = 1.3 + 0.14 * clamp01(1 - Math.abs(x - bx) / 0.2)
      const ban = Math.max(Math.abs(x - bx) - 0.2, Math.abs(z - 0.3 - wave) - 0.012, y - 1.93, bottom - y)
      if (ban < h[0]) {
        const emblem = Math.hypot(x - bx, y - 1.75) < 0.08
        const trim = Math.abs(x - bx) > 0.16
        h = [ban, emblem ? C.brassHi : trim ? C.brass : shade(0x7a2a24, 0.85 + noise(x * 9, y * 9, 1) * 0.2)]
      }
    }
    // Bounty board on posts beside the steps: pinned papers.
    const bb = rbox(p, [Wd + 0.1, 1.05, 0.7], [0.32, 0.25, 0.03], 0.01)
    if (bb < h[0]) h = [bb, shade(C.wood[2], 0.9)]
    for (let i = 0; i < 5; i++) {
      const px = Wd - 0.1 + (i % 3) * 0.17 + hash(i, 1, 75) * 0.04, py = 1.15 - Math.floor(i / 3) * 0.22
      const paper = rbox(p, [px, py, 0.74], [0.06, 0.08, 0.006], 0.002)
      if (paper < h[0]) h = [paper, shade(0xe0d0a8, 0.85 + hash(i, 2, 75) * 0.2)]
    }
    for (const px of [Wd - 0.18, Wd + 0.38]) {
      const post = rbox(p, [px, 0.6, 0.7], [0.03, 0.6, 0.03], 0.005)
      if (post < h[0]) h = [post, C.wood[3]]
    }
    const hood = rbox(p, [Wd + 0.1, 1.34, 0.72], [0.38, 0.02, 0.08], 0.005)
    if (hood < h[0]) h = [hood, C.wood[1]]
    for (const cx of [xc - 0.85, xc + 0.85]) h = U(h, fireCage([x - cx, y - 2.26, z - 0.45], 76 + cx))
    // Iron grilles in the windows.
    for (const wx of [0.75, Wd - 0.75]) {
      const gr = Math.max(Math.abs(x - wx) - 0.3, y - 1.55, 0.7 - y, Math.abs(z + 0.02) - 0.015)
      const bar = Math.abs(((x - wx) * 8 % 1 + 1) % 1 - 0.5) > 0.42
      if (gr < h[0] && bar) h = [gr, C.iron]
    }
    return h
  }, [0.3, 0.0, -0.1], [Wd + 0.5, 2.6, 0.85]))
  if (level >= 3) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Golem crest: a carved stone face in a roundel over the door, rune eyes.
    const r = Math.hypot(x - xc, y - 2.55)
    const disc = Math.max(r - 0.3, Math.abs(z - 0.08) - 0.06)
    if (disc < h[0]) {
      const fx = x - xc, fy = y - 2.55
      const eye = Math.hypot((Math.abs(fx) - 0.1) / 0.06, (fy - 0.04) / 0.025) < 1
      const brow = Math.abs(fy - 0.1) < 0.025 && Math.abs(fx) < 0.18
      h = [disc - (brow ? 0.02 : 0), eye ? C.rune : r > 0.25 ? C.brass : shade(pick(C.golem, noise(x * 9, y * 9, 2)), brow ? 1.15 : 0.95)]
    }
    h = U(h, windowBox([x - 0.75, y - 0.62, z - 0.18], 0.32, 77))
    h = U(h, windowBox([x - (Wd - 0.75), y - 0.62, z - 0.18], 0.32, 78))
    // Potted bay trees on the top step.
    for (const tx of [xc - 0.6, xc + 0.6]) {
      const tub = Math.max(Math.hypot(x - tx, z - 0.55) - 0.1, y - 0.42, 0.2 - y)
      if (tub < h[0]) h = [tub, C.clay[1]]
      const ball = ellipsoid(p, [tx, 0.72, 0.55], [0.17, 0.22, 0.17]) + (fbm(x * 14, y * 14, z * 14) - 0.5) * 0.06
      if (ball < h[0]) h = [ball, hash(Math.floor(x * 28), Math.floor(y * 28), Math.floor(z * 28)) > 0.9 ? pick(FLOWERS, 0.1) : pick(C.leaf, fbm(x * 6, y * 6, 1))]
      const stem = capsule(p, [tx, 0.4, 0.55], [tx, 0.55, 0.55], 0.015, 0.015)[0]
      if (stem < h[0]) h = [stem, C.bark[1]]
    }
    return h
  }, [0.3, 0.15, -0.1], [Wd - 0.3, 2.9, 0.8]))
  if (level >= 3) g.add(vox((p) => U(ivy(p, -0.05, 0.5, Y0 + 0.9, 1.6, 0.06, 79), ivy(p, Wd - 0.45, Wd + 0.05, 3.05, 1.1, 0.06, 80)), [-0.2, 0.5, -0.1], [Wd + 0.2, 3.2, 0.25]))
  g.light(0xffa050, 1.6, 2.8, xc, 3.75, 0.6)
  g.light(0xffa050, 1.0, 2.0, 0.75, 1.15, 0.45)
  g.light(0xffa050, 1.0, 2.0, Wd - 0.75, 1.15, 0.45)
  g.light(0xffa050, 0.9, 2.0, xc, 1.0, 0.6)
  dress(g, level, { w: Wd, door: [xc - 0.5, xc + 0.5], bunting: 2.1, seed: 501 })
  if (level >= 2) for (const cx of [xc - 0.85, xc + 0.85]) g.light(0xff9040, 1.2, 2.0, cx, 2.45, 0.5)
  if (level >= 3) g.light(0x7ae8e0, 0.6, 1.2, xc, 2.55, 0.35)
  return g
}
