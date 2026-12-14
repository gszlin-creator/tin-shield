// The gate square (George, 12-11): gate, then an open square that can host events, then the guild.
// An old fountain with a lantern-bearer statue (the Last Lantern) in the middle, a timber stage against
// the back for events, a notice board, benches, bunting on poles, a few crates. Coordinates: x from the
// square's left (the town wall's inner face), z in world units (street lane around z 4-6), ground y = 0.
import {
  C, MISS, U, ashlar, barrel, beam, capsule, clamp01, crate, ellipsoid, fbm, hash, mix, noise, pick, planks,
  rbox, rubble, sack, shade, smin, type Hit,
} from './kit'
import { Building, vox } from './building'
import { bunting } from './dress'

/** Fountain centre and the stage, shared with the game (src/render/config.ts `square`). */
export const SQ = { fx: 3.9, fz: 0.9, stage: [2.0, 5.2, -2.85, -1.35] as [number, number, number, number] }

export function square(): Building {
  const g = new Building()
  const { fx, fz } = SQ
  // Fountain: an octagonal basin of worn ashlar, a stepped plinth, a statue holding up a lantern.
  g.add(vox((p) => {
    const [x, y, z] = p
    const dx = x - fx, dz = z - fz
    const r = Math.hypot(dx, dz)
    const ang = Math.atan2(dz, dx)
    const oct = r * Math.cos(((ang % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8)
    let h: Hit = MISS
    // Step ring round the basin.
    const step = Math.max(oct - 1.25, y - 0.1, -y - 0.05)
    if (step < h[0]) h = [step, shade(pick(C.stone, hash(Math.floor(ang * 4), 1, 1)), 0.85 + hash(Math.floor(ang * 6), 2, 2) * 0.15)]
    // Basin wall with a lip, hollow inside.
    const u = (ang + Math.PI) * 1.05
    const a = ashlar(u, y, 61)
    const wall = Math.max(oct - 1.05 - a.rel * 0.4, y - 0.62, 0.05 - y, -(oct - 0.86))
    if (wall < h[0]) h = [wall, y > 0.55 ? shade(C.stone[5], 1.05) : shade(a.c, 0.8 + y * 0.3)]
    // Water: still surface with a faint ripple, the coins glinting.
    const water = Math.max(oct - 0.88, y - 0.5 - 0.01 * Math.sin(r * 18), 0.1 - y)
    if (water < h[0]) h = [water, hash(Math.floor(x * 30), Math.floor(z * 30), 3) > 0.985 ? C.brassHi : shade(mix(0x2e5a6a, 0x4a8a8a, clamp01(r)), 0.8 + noise(x * 9, z * 9, 1) * 0.3)]
    // Plinth: two drums.
    const plinth = Math.min(Math.max(r - 0.32, y - 1.1, -y), Math.max(r - 0.24, y - 1.5, -y))
    if (plinth < h[0]) {
      const rb = rubble(u * 0.5, y, 63)
      h = [plinth - rb.rel * 0.3, y > 1.05 && y < 1.12 ? C.stone[5] : rb.c]
    }
    // Statue: a hooded lantern-bearer in weathered golem stone, mossy at the feet.
    const sx = x - fx, sz = z - fz
    let body = capsule([sx, y, sz], [0, 1.5, 0], [0, 2.45, 0], 0.26, 0.15, [1, 1, 0.85])[0]
    body = smin(body, ellipsoid([sx, y, sz], [0, 2.62, 0.02], [0.14, 0.17, 0.15]), 0.05)
    body = smin(body, capsule([sx, y, sz], [0.1, 2.3, 0.05], [0.28, 2.75, 0.12], 0.06, 0.05)[0], 0.04)
    if (body < h[0]) {
      const hood = y > 2.5 && sz < 0.12
      const moss = y < 1.8 && noise(x * 8, y * 8, z * 8) > 0.58
      h = [body + (noise(x * 25, y * 25, z * 25) - 0.5) * 0.015, moss ? pick(C.leaf, noise(x * 9, y * 9, 2)) : shade(pick(C.golem, fbm(x * 4, y * 4, z * 4)), hood ? 0.7 : 0.85 + (y - 1.5) * 0.1)]
    }
    // The lantern held high: brass cage, rune-teal core (glows at night and by day).
    const lan = rbox([sx, y, sz], [0.3, 2.92, 0.14], [0.07, 0.1, 0.07], 0.02)
    if (lan < h[0]) {
      const frame = Math.abs(Math.abs(sx - 0.3) - 0.06) < 0.02 || Math.abs(y - 2.92) > 0.08
      h = [lan, frame ? C.brass : C.rune]
    }
    // Water spouts from four lion heads on the plinth: thin falling streams.
    for (let k = 0; k < 4; k++) {
      const ca = k * Math.PI / 2 + Math.PI / 4
      const ox = Math.cos(ca), oz = Math.sin(ca)
      const head = ellipsoid(p, [fx + ox * 0.34, 1.0, fz + oz * 0.34], [0.08, 0.08, 0.08])
      if (head < h[0]) h = [head, C.brass]
      const t = clamp01((1.0 - y) / 0.5)
      const stream = Math.max(Math.hypot(x - (fx + ox * (0.42 + t * 0.25)), z - (fz + oz * (0.42 + t * 0.25))) - 0.025, y - 1.0, 0.5 - y)
      if (stream < h[0]) h = [stream, 0xa8d8e0]
    }
    return h
  }, [fx - 1.4, -0.1, fz - 1.4], [fx + 1.4, 3.1, fz + 1.4]))

  // Stage for events: a timber platform on stone piers, steps to the street side, a backdrop frame
  // with a painted canvas, a banner and lanterns on the posts.
  const [s0, s1, z0, z1] = SQ.stage
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const deck = Math.max(s0 - x, x - s1, z0 - z, z - z1, y - 0.5, 0.38 - y)
    if (deck < h[0]) {
      const pl = planks(z * 3, x, 71, true)
      h = [deck, shade(pl.c, 0.95)]
    }
    const skirt = Math.max(s0 + 0.05 - x, x - s1 + 0.05, z0 - z, z - z1 + 0.04, y - 0.4, -y)
    if (skirt < h[0]) {
      const pl = planks(x, y, 72)
      h = [skirt, shade(pl.c, 0.75)]
    }
    for (const px of [s0 + 0.1, (s0 + s1) / 2, s1 - 0.1]) {
      const pier = rbox(p, [px, 0.2, z1 - 0.06], [0.1, 0.2, 0.08], 0.02)
      if (pier < h[0]) h = [pier, pick(C.stone, hash(Math.floor(px * 3), 5, 5))]
    }
    // Steps.
    for (let i = 0; i < 3; i++) {
      const st = rbox(p, [(s0 + s1) / 2, 0.08 + i * 0.13, z1 + 0.36 - i * 0.12], [0.55, 0.07, 0.08], 0.01)
      if (st < h[0]) h = [st, shade(C.wood[2], 0.9 + i * 0.05)]
    }
    // Backdrop posts and beam.
    for (const px of [s0 + 0.12, s1 - 0.12]) h = U(h, beam(p, [px, 0.45, z0 + 0.12], [px, 2.7, z0 + 0.12], 0.06, 73 + px))
    h = U(h, beam(p, [s0 + 0.05, 2.65, z0 + 0.12], [s1 - 0.05, 2.65, z0 + 0.12], 0.06, 75, -0.02))
    // Painted backdrop: a faded harbour sunset with a lantern, and a curtain swag either side.
    const cloth = Math.max(s0 + 0.2 - x, x - s1 + 0.2, Math.abs(z - z0 - 0.1) - 0.015, y - 2.58, 0.55 - y)
    if (cloth < h[0]) {
      const u = (x - s0) / (s1 - s0), v = (y - 0.55) / 2
      const sea = v < 0.35
      const sun = Math.hypot(u - 0.6, v - 0.42) < 0.1
      const curtain = u < 0.14 || u > 0.86
      let c = curtain ? (Math.floor(x * 14) % 2 ? 0x7a2a26 : 0x8e3430) : sun ? 0xe8b060 : sea ? mix(0x3a5a6a, 0x5a7a7a, v * 2) : mix(0xc87a4a, 0x6a5a7a, v)
      if (!curtain && Math.abs(v - 0.35) < 0.012) c = 0x2a3a3a
      h = [cloth, shade(c, 0.85 + noise(x * 6, y * 6, 1) * 0.2)]
    }
    // Banner hung from the beam: the guild's lantern emblem.
    const ban = Math.max(Math.abs(x - (s0 + s1) / 2) - 0.32, Math.abs(z - z0 - 0.25) - 0.012, y - 2.6, 2.0 - y + Math.abs(x - (s0 + s1) / 2) * 0.4)
    if (ban < h[0]) h = [ban, Math.hypot(x - (s0 + s1) / 2, y - 2.3) < 0.1 ? C.brassHi : 0x3e4a6a]
    // Lanterns on the posts.
    for (const px of [s0 + 0.12, s1 - 0.12]) {
      const l = rbox(p, [px, 2.3, z0 + 0.3], [0.06, 0.08, 0.06], 0.015)
      if (l < h[0]) h = [l, Math.abs(y - 2.3) < 0.05 ? C.fire : C.iron]
    }
    // Props on the stage: a stool, a drum and a lute leaning on it.
    const stool = Math.min(rbox(p, [s0 + 0.9, 0.78, z0 + 0.9], [0.14, 0.03, 0.14], 0.01), rbox(p, [s0 + 0.9, 0.62, z0 + 0.9], [0.1, 0.13, 0.1], 0.01))
    if (stool < h[0]) h = [stool, C.wood[4]]
    const drum = Math.max(Math.hypot(x - (s1 - 0.9), z - (z0 + 0.8)) - 0.17, y - 0.85, 0.5 - y)
    if (drum < h[0]) h = [drum, y > 0.82 ? 0xd8c8a0 : Math.abs(((Math.atan2(z - z0 - 0.8, x - s1 + 0.9) * 4) % 1 + 1) % 1 - 0.5) < 0.08 ? C.brass : 0x8a3a2a]
    const lute = ellipsoid(p, [s1 - 0.62, 0.68, z0 + 0.82], [0.1, 0.15, 0.04])
    if (lute < h[0]) h = [lute, C.wood[4]]
    return h
  }, [s0 - 0.2, -0.05, z0 - 0.1], [s1 + 0.2, 2.85, z1 + 0.6]))

  // Notice board for events and quests, benches, bunting poles, crates by the stage.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const nx = 6.55, nz = -1.6
    for (const ox of [-0.45, 0.45]) h = U(h, beam(p, [nx + ox, 0, nz], [nx + ox, 1.9, nz], 0.045, 81 + ox))
    const board = Math.max(Math.abs(x - nx) - 0.5, Math.abs(z - nz) - 0.03, Math.abs(y - 1.35) - 0.42)
    if (board < h[0]) {
      const pl = planks(x, y, 83, true)
      h = [board, pl.c]
    }
    const roof = Math.max(Math.abs(x - nx) - 0.62, Math.abs(z - nz - 0.05 + (y - 1.95) * 0.9) - 0.03, Math.abs(y - 1.95) - 0.14)
    if (roof < h[0]) h = [roof, pick(C.clay, hash(Math.floor(x * 8), 2, 2))]
    for (let i = 0; i < 6; i++) {
      const px = nx - 0.35 + (i % 3) * 0.33 + (hash(i, 1, 84) - 0.5) * 0.08
      const py = 1.15 + Math.floor(i / 3) * 0.36 + (hash(i, 2, 84) - 0.5) * 0.06
      const paper = Math.max(Math.abs(x - px) - 0.11, Math.abs(y - py) - 0.14, Math.abs(z - nz - 0.04) - 0.008)
      if (paper < h[0]) h = [paper, Math.abs(y - py - 0.06) < 0.012 || Math.abs(y - py + 0.02) < 0.01 ? 0x5a4a3a : pick([0xe8dcc0, 0xd8c8a0, 0xe0d0b0, 0xc8b890], hash(i, 3, 84))]
      const pin = ellipsoid(p, [px, py + 0.11, nz + 0.05], [0.015, 0.015, 0.015])
      if (pin < h[0]) h = [pin, 0xb84a3a]
    }
    // Benches facing the fountain.
    for (const [bx, bz] of [[1.75, 2.3], [6.1, 2.1]] as [number, number][]) {
      const seat = rbox(p, [bx, 0.36, bz], [0.5, 0.03, 0.13], 0.008)
      if (seat < h[0]) h = [seat, shade(C.wood[4], 0.95)]
      for (const lx of [-0.4, 0.4]) {
        const leg = rbox(p, [bx + lx, 0.17, bz], [0.04, 0.17, 0.11], 0.005)
        if (leg < h[0]) h = [leg, C.stone[2]]
      }
    }
    // Bunting poles at the square's corners, the lines strung across in front of the stage.
    for (const px of [0.9, 7.1]) {
      h = U(h, beam(p, [px, 0, -0.6], [px, 2.9, -0.6], 0.045, 90 + px))
      const cap = ellipsoid(p, [px, 2.95, -0.6], [0.06, 0.06, 0.06])
      if (cap < h[0]) h = [cap, C.brass]
    }
    h = U(h, bunting(p, [0.9, 2.8, -0.6], [7.1, 2.8, -0.6], 91))
    h = U(h, bunting(p, [0.9, 2.45, -0.6], [7.1, 2.5, -0.6], 92))
    // Crates and barrels stacked beside the stage, a sack.
    h = U(h, crate([x - 1.3, y, z + 2.3], 0.2, 0.18, 0.18, 93))
    h = U(h, crate([x - 1.32, y - 0.36, z + 2.3], 0.15, 0.13, 0.14, 94))
    h = U(h, barrel([x - 1.65, y, z + 1.9], 0.15, 0.42, 95))
    h = U(h, sack([x - 1.05, y, z + 1.85], 96))
    return h
  }, [0.4, -0.05, -2.95], [7.6, 3.1, 2.6]))
  g.light(0xffa050, 1.2, 2.0, SQ.stage[0] + 0.12, 2.3, SQ.stage[2] + 0.4)
  g.light(0xffa050, 1.2, 2.0, SQ.stage[1] - 0.12, 2.3, SQ.stage[2] + 0.4)
  g.light(0x7ae8e0, 1.4, 2.2, SQ.fx + 0.3, 2.9, SQ.fz + 0.2)
  return g
}
