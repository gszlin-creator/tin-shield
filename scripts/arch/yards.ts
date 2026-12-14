// Yard workstations at the street's detail, replacing the box props in src/render/yards.ts. Same
// footprints (heroes stand at stations from src/render/layout.ts), so positions match those boxes.
// Origin: x = the plot's centre, z = world z (the yard runs from the building toward the street), y = 0
// on the cobbles. Live yard lamps (embers, cauldron) stay in yards.ts; here only their glowing voxels.
import {
  C, GLOW, MISS, U, ashlar, barrel, beam, capsule, crate, ellipsoid, hash, mix, noise, pick, planks, rbox, ropeCoil, sack, shade,
  type Hit,
} from './kit'
import { Building, vox } from './building'

function plank(p: [number, number, number], c: [number, number, number], r: [number, number, number], seed: number): Hit {
  const d = rbox(p, c, r, 0.012)
  if (d > 0) return [d, 0]
  const along = r[0] > r[2] ? p[0] : p[2]
  const across = r[0] > r[2] ? p[2] - c[2] : p[0] - c[0]
  const board = Math.floor((across + 1) / 0.09)
  const seam = ((across + 1) % 0.09) < 0.01
  return [d, seam ? 0x1a120c : shade(pick(C.wood, hash(board, seed, 1)), 0.85 + noise(along * 30, board, seed) * 0.3)]
}

export function tavernYard(level: number): Building {
  void level
  const g = new Building()
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = plank(p, [0, 0.43, 1.7], [0.72, 0.03, 0.36], 200)
    for (const dx of [-0.6, 0.6]) {
      h = U(h, beam(p, [dx, 0, 1.42], [dx, 0.4, 1.7], 0.035, 201 + dx))
      h = U(h, beam(p, [dx, 0, 1.98], [dx, 0.4, 1.7], 0.035, 203 + dx))
    }
    for (const [z0, z1] of [[0.85, 1.2], [2.2, 2.55]] as const) {
      h = U(h, plank(p, [0, 0.3, (z0 + z1) / 2], [0.75, 0.025, (z1 - z0) / 2], 205))
      for (const dx of [-0.62, 0.62]) { const leg = rbox(p, [dx, 0.14, (z0 + z1) / 2], [0.03, 0.14, (z1 - z0) / 2 - 0.05], 0.006); if (leg < h[0]) h = [leg, C.wood[1]] }
    }
    // Stool, and a keg on its cradle with a brass tap.
    const seat = Math.max(Math.hypot(x + 1.56, z - 1.69) - 0.17, Math.abs(y - 0.28) - 0.025)
    if (seat < h[0]) h = [seat, C.wood[4]]
    for (let i = 0; i < 3; i++) { const a = i * 2.1; const leg = capsule(p, [-1.56 + Math.cos(a) * 0.1, 0.27, 1.69 + Math.sin(a) * 0.1], [-1.56 + Math.cos(a) * 0.15, 0, 1.69 + Math.sin(a) * 0.15], 0.018, 0.018)[0]; if (leg < h[0]) h = [leg, C.wood[1]] }
    const cradle = rbox(p, [1.61, 0.1, 1.51], [0.2, 0.1, 0.18], 0.01)
    if (cradle < h[0]) h = [cradle, C.wood[3]]
    h = U(h, barrel([z - 1.51, x - 1.39, y - 0.38], 0.19, 0.44, 206))
    const tap = capsule(p, [1.84, 0.38, 1.51], [1.92, 0.36, 1.51], 0.018, 0.014)[0]
    if (tap < h[0]) h = [tap, C.brass]
    // Mugs, a jug, a candle in a dish.
    for (const [mx, mz] of [[-0.32, 1.58], [0.14, 1.84], [0.48, 1.54], [-0.05, 1.5]] as const) {
      const r = Math.hypot(x - mx, z - mz)
      const mug = Math.max(r - 0.04, Math.abs(y - 0.51) - 0.05)
      if (mug < h[0]) h = [mug, y > 0.55 && r < 0.03 ? 0xe8dcb8 : Math.abs(y - 0.5) < 0.008 ? C.iron : C.wood[2]]
    }
    const jug = Math.max(ellipsoid(p, [-0.55, 0.53, 1.82], [0.06, 0.08, 0.06]), 0.46 - y)
    if (jug < h[0]) h = [jug, C.clay[2]]
    const dish = Math.max(Math.hypot(x - 0.3, z - 1.72) - 0.05, Math.abs(y - 0.465) - 0.006)
    if (dish < h[0]) h = [dish, C.brass]
    const candle = Math.max(Math.hypot(x - 0.3, z - 1.72) - 0.015, y - 0.54, 0.46 - y)
    if (candle < h[0]) h = [candle, y > 0.52 ? C.fireHi : 0xe8dcb0]
    return h
  }, [-2.0, -0.02, 0.8], [2.0, 0.65, 2.6]))
  g.light(0xffa050, 0.7, 1.2, 0.3, 0.62, 1.72)
  return g
}

export function forgeYard(level: number): Building {
  void level
  const g = new Building()
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Anvil on its stump.
    const stump = Math.max(Math.hypot(x, z - 1.72) - 0.15 - noise(x * 20, y * 20, z * 20) * 0.015, y - 0.3)
    if (stump < h[0]) h = [stump, y > 0.28 ? shade(0xb8905a, 0.9) : pick(C.bark, noise(x * 30, y * 4, z * 30))]
    const body = rbox(p, [0, 0.36, 1.72], [0.1, 0.06, 0.08], 0.01)
    const face = rbox(p, [0, 0.43, 1.72], [0.22, 0.035, 0.1], 0.012)
    const horn = capsule(p, [0.2, 0.43, 1.72], [0.4, 0.45, 1.72], 0.045, 0.01)[0]
    const anv = Math.min(body, face, horn)
    if (anv < h[0]) h = [anv, y > 0.46 ? C.ironHi : C.iron]
    const tongs = Math.min(capsule(p, [-0.05, 0.47, 1.7], [-0.35, 0.47, 1.62], 0.01, 0.01)[0], capsule(p, [-0.05, 0.47, 1.74], [-0.35, 0.47, 1.68], 0.01, 0.01)[0])
    if (tongs < h[0]) h = [tongs, C.iron]
    // Quench trough: planked, iron-banded, water.
    const trough = rbox(p, [1.32, 0.17, 1.17], [0.32, 0.17, 0.17], 0.015)
    if (trough < h[0]) {
      const inner = rbox(p, [1.32, 0.25, 1.17], [0.27, 0.12, 0.12], 0.01)
      h = inner < 0 ? [Math.max(trough, -inner), 0] : [trough, Math.abs(Math.abs(x - 1.32) - 0.2) < 0.02 ? C.iron : planks(x, y, 210, true).c]
    }
    const water = Math.max(rbox(p, [1.32, 0.25, 1.17], [0.27, 0.06, 0.12], 0.01), y - 0.3)
    if (water < h[0]) h = [water, hash(Math.floor(x * 25), Math.floor(z * 25), 1) > 0.85 ? 0x6a9aba : 0x2a4a5a]
    // Grindstone on a frame.
    const wheel = Math.max(Math.hypot(x + 1.15, y - 0.3) - 0.2, Math.abs(z - 1.35) - 0.04)
    if (wheel < h[0]) h = [wheel, shade(C.stone[2], 0.9 + noise(x * 30, y * 30, 1) * 0.2)]
    for (const dz of [1.27, 1.43]) h = U(h, beam(p, [-1.15, 0, dz], [-1.15, 0.32, dz], 0.025, 211 + dz))
    const crank = capsule(p, [-1.15, 0.3, 1.47], [-1.03, 0.3, 1.52], 0.012, 0.012)[0]
    if (crank < h[0]) h = [crank, C.iron]
    // Coal brazier: iron pan on legs, glowing coals.
    const pan = Math.max(Math.hypot(x + 1.15, z - 2.4) - 0.22, Math.abs(y - 0.2) - 0.05)
    if (pan < h[0]) {
      const top = y > 0.23
      const n = noise(x * 30, z * 30, 3)
      h = [pan, top ? (n > 0.6 ? C.fireHi : n > 0.3 ? C.ember : 0x2a1a14) : C.iron]
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; const leg = capsule(p, [-1.15 + Math.cos(a) * 0.17, 0.16, 2.4 + Math.sin(a) * 0.17], [-1.15 + Math.cos(a) * 0.22, 0, 2.4 + Math.sin(a) * 0.22], 0.015, 0.015)[0]; if (leg < h[0]) h = [leg, C.iron] }
    const heap = ellipsoid(p, [-1.5, 0.0, 2.55], [0.2, 0.14, 0.16]) + (noise(x * 25, y * 25, z * 25) - 0.5) * 0.04
    if (heap < h[0]) h = [heap, 0x1e1c1c]
    // Rack of blades.
    h = U(h, beam(p, [0.9, 0.72, 0.49], [1.3, 0.72, 0.49], 0.03, 212))
    for (const px of [0.92, 1.28]) h = U(h, beam(p, [px, 0, 0.49], [px, 0.74, 0.49], 0.03, 213 + px))
    for (let k = 0; k < 4; k++) {
      const bx = 0.98 + k * 0.1
      const blade = rbox(p, [bx, 0.47, 0.44], [0.018, 0.2, 0.005], 0.003)
      if (blade < h[0]) h = [blade, shade(0x9aa0aa, 0.9 + (y - 0.3) * 0.4)]
      const hilt = rbox(p, [bx, 0.7, 0.44], [0.035, 0.012, 0.01], 0.003)
      if (hilt < h[0]) h = [hilt, k % 2 ? C.brass : C.iron]
    }
    return h
  }, [-1.8, -0.02, 0.3], [1.8, 0.8, 2.8]))
  g.light(0xff7a30, 1.6, 1.8, -1.15, 0.5, 2.4)
  return g
}

export function alchemistYard(level: number): Building {
  void level
  const g = new Building()
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Cauldron on a tripod over embers, green brew.
    for (const a of [0, 2.1, 4.2]) h = U(h, beam(p, [Math.cos(a) * 0.38, 0, 1.85 + Math.sin(a) * 0.38], [0, 0.85, 1.85], 0.02, 220 + a))
    const chain = capsule(p, [0, 0.85, 1.85], [0, 0.46, 1.85], 0.008, 0.008)[0]
    if (chain < h[0]) h = [chain, C.iron]
    const pot = Math.max(ellipsoid(p, [0, 0.28, 1.85], [0.28, 0.22, 0.28]), y - 0.42)
    if (pot < h[0]) {
      const brew = y > 0.38 && Math.hypot(x, z - 1.85) < 0.23
      const bub = noise(x * 40, z * 40, 1) > 0.7
      h = [pot, brew ? (bub ? 0xc8ffd8 | GLOW : 0x6aff9a | GLOW) : Math.abs(y - 0.4) < 0.02 ? C.ironHi : C.iron]
    }
    const embers = ellipsoid(p, [0, 0.02, 1.85], [0.3, 0.06, 0.3]) + (noise(x * 30, y * 30, z * 30) - 0.5) * 0.03
    if (embers < h[0]) h = [embers, noise(x * 22, z * 22, 2) > 0.55 ? C.ember : 0x2a1810]
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      const st = ellipsoid(p, [Math.cos(a) * 0.34, 0.04, 1.85 + Math.sin(a) * 0.34], [0.07, 0.05, 0.06])
      if (st < h[0]) h = [st, pick(C.stone, hash(i, 1, 221))]
    }
    // Worktable of bottles, a mortar, a book.
    h = U(h, plank(p, [0, 0.45, 0.65], [0.5, 0.03, 0.2], 222))
    for (const dx of [-0.45, 0.45]) for (const dz of [0.5, 0.8]) { const leg = rbox(p, [dx, 0.21, dz], [0.025, 0.21, 0.025], 0.005); if (leg < h[0]) h = [leg, C.wood[1]] }
    const colours = [0x60c0ff, 0xff6080, 0x80ff90, 0xd0a0ff, 0xffc060]
    for (let k = 0; k < 5; k++) {
      const bx = -0.38 + k * 0.13, bz = 0.6 + (k % 2) * 0.08
      const hgt = 0.08 + hash(k, 2, 223) * 0.06
      const body = Math.max(ellipsoid(p, [bx, 0.48 + hgt * 0.5, bz], [0.04, hgt * 0.6, 0.04]), 0.48 - y)
      const neck = Math.max(Math.hypot(x - bx, z - bz) - 0.013, y - 0.48 - hgt - 0.06, 0.48 - y)
      const b = Math.min(body, neck)
      if (b < h[0]) h = [b, y > 0.48 + hgt ? (y > 0.48 + hgt + 0.045 ? 0x8a6a40 : 0xc8e0e0) : colours[k] | (k % 2 ? GLOW : 0)]
    }
    const book = rbox(p, [0.32, 0.5, 0.72], [0.09, 0.02, 0.06], 0.005)
    if (book < h[0]) h = [book, y > 0.51 ? 0xe8dcb8 : 0x6a2a24]
    const mortar = Math.max(ellipsoid(p, [0.38, 0.5, 0.55], [0.05, 0.04, 0.05]), y - 0.52)
    if (mortar < h[0]) h = [mortar, C.stone[5]]
    // Drying rack: herbs hanging from a pole.
    h = U(h, beam(p, [-1.47, 0, 0.93], [-1.47, 0.9, 0.93], 0.03, 224))
    h = U(h, beam(p, [-0.93, 0, 0.93], [-0.93, 0.9, 0.93], 0.03, 225))
    h = U(h, beam(p, [-1.5, 0.87, 0.93], [-0.9, 0.87, 0.93], 0.025, 226))
    for (let k = 0; k < 5; k++) {
      const hx = -1.4 + k * 0.11
      const bunch = capsule(p, [hx, 0.86, 0.93], [hx + (hash(k, 1, 227) - 0.5) * 0.04, 0.58, 0.93], 0.01, 0.05)[0] + (noise(x * 40, y * 40, k) - 0.5) * 0.015
      if (bunch < h[0]) h = [bunch, k % 2 ? 0x6a7a3a : 0x8a7a4a]
    }
    h = U(h, sack([x - 0.75, y, z - 2.3], 228))
    h = U(h, crate([x + 0.8, y, z - 1.2], 0.13, 0.12, 0.12, 229))
    return h
  }, [-1.7, -0.02, 0.3], [1.1, 1.0, 2.6]))
  return g
}

/**
 * The fishing quay beside the canal (src/render/yards.ts `quay`): worn ashlar slabs with a coping edge
 * over the water, iron mooring rings and bollards with ropes down to the barge, a hoist post with a
 * hook, crates, barrels, a net and a fish basket, a lantern. Fishers stand at RENDER.quay.spots (z),
 * near the edge, so those stay clear. Origin: x = the quay's canal edge (props at -x), z world, y = 0.
 */
export function quayYard(): Building {
  const g = new Building()
  const W = 1.8, Z0 = 0.2, Z1 = 3.3, H = 0.14, WATER = -0.42
  g.add(vox((p) => {
    const [x, y, z] = p
    if (z < Z0 - 0.05 || z > Z1 + 0.05) return MISS
    // Deck slabs in courses across the quay, each its own height and tone.
    const row = Math.floor((z - Z0) / 0.38)
    const col = Math.floor((x + W + (row % 2) * 0.22) / 0.46)
    const fz = (z - Z0) - row * 0.38, fx = ((x + W + (row % 2) * 0.22) % 0.46 + 0.46) % 0.46
    const seam = fz < 0.018 || fx < 0.018
    const top = H + (hash(row, col, 401) - 0.5) * 0.02 - (seam ? 0.02 : 0)
    let h: Hit = [Math.max(y - top, -x - W, x, z - Z1, Z0 - z, WATER - 0.1 - y), 0]
    if (h[0] <= 0) {
      const edge = x > -0.22
      const face = x > -0.03
      let c = seam ? C.mortar : shade(pick(C.stone, hash(row, col, 402)), 0.85 + hash(col, row, 403) * 0.2)
      if (edge && !seam) c = shade(C.stone[5], 0.95 + hash(row, 7, 404) * 0.1)
      if (face) {
        const a = ashlar(z * 1.0, y + 1, 405)
        c = y < WATER + 0.12 ? mix(a.c, 0x3a4a3a, 0.6) : y < WATER + 0.25 ? shade(a.c, 0.7) : a.c
        h = [h[0] - a.rel * 0.5, c]
      } else h = [h[0], c]
    }
    // Mooring rings on the face, a bollard pair with rope running down to the barge.
    for (const rz of [0.75, 2.6]) {
      const ring = Math.max(Math.abs(Math.hypot(y - (H - 0.12), z - rz) - 0.05) - 0.012, Math.abs(x - 0.03) - 0.012)
      if (ring < h[0]) h = [ring, C.iron]
    }
    for (const bz of [0.45, 3.05]) {
      const r = Math.hypot(x + 0.18, z - bz)
      const bol = Math.max(r - (0.07 + 0.03 * Math.max(0, 1 - Math.abs(y - H - 0.24) / 0.05)), H - y, y - H - 0.28)
      if (bol < h[0]) h = [bol, y > H + 0.22 ? C.ironHi : C.iron]
    }
    const rope = Math.min(
      capsule(p, [-0.18, H + 0.18, 0.45], [0.35, H + 0.05, 0.25], 0.015, 0.015)[0],
      capsule(p, [-0.18, H + 0.18, 3.05], [0.2, H - 0.25, 3.25], 0.015, 0.015)[0],
    )
    if (rope < h[0]) h = [rope, 0xa08a5a]
    // Crates and a sack at the back corner, barrels, a coiled rope, a fish basket, a net over a trestle.
    h = U(h, crate([x + W - 0.3, y - H, z - 0.45], 0.2, 0.18, 0.2, 410))
    h = U(h, crate([x + W - 0.32, y - H - 0.36, z - 0.47], 0.15, 0.13, 0.15, 411))
    h = U(h, crate([x + W - 0.72, y - H, z - 0.38], 0.15, 0.13, 0.14, 412))
    h = U(h, sack([x + W - 0.62, y - H, z - 0.78], 413))
    h = U(h, barrel([x + W - 0.25, y - H, z - 2.95], 0.15, 0.42, 414))
    h = U(h, barrel([x + W - 0.55, y - H, z - 3.08], 0.14, 0.4, 415))
    h = U(h, ropeCoil([x + 0.55, y - H, z - 1.6]))
    const basket = Math.max(Math.hypot(x + 0.62, z - 2.55) - 0.15, y - H - 0.2, H - y, -(Math.hypot(x + 0.62, z - 2.55) - 0.12) + (y > H + 0.03 ? 0 : 1))
    if (basket < h[0]) h = [basket, Math.floor((y - H) * 40) % 2 ? 0xa0844e : 0x7a5e34]
    const fish = ellipsoid(p, [-0.62, H + 0.15, 2.55], [0.1, 0.04, 0.05])
    if (fish < h[0]) h = [fish, noise(x * 40, z * 40, 1) > 0.5 ? 0xb8c4c8 : 0x7a8a94]
    for (const tz of [1.75, 2.25]) h = U(h, beam(p, [-1.45, H, tz], [-1.45, H + 0.5, tz], 0.03, 420 + tz))
    h = U(h, beam(p, [-1.45, H + 0.5, 1.7], [-1.45, H + 0.5, 2.3], 0.03, 422))
    const net = Math.max(Math.abs(x + 1.45 + (H + 0.5 - y) * 0.15 * Math.sign(x + 1.45 + 0.001)) - 0.02 - (H + 0.5 - y) * 0.25, y - H - 0.53, H + 0.12 - y, Math.abs(z - 2.0) - 0.32)
    if (net < h[0] && (Math.floor(y * 30) + Math.floor(z * 30)) % 2 === 0) h = [net, 0x6a6a4a]
    // Hoist post with a jib, a block and a hook over the water.
    h = U(h, beam(p, [-0.25, H, 3.2], [-0.25, H + 1.6, 3.2], 0.05, 430))
    h = U(h, beam(p, [-0.25, H + 1.55, 3.2], [0.45, H + 1.55, 3.2], 0.04, 431))
    h = U(h, beam(p, [-0.25, H + 1.1, 3.2], [0.1, H + 1.52, 3.2], 0.03, 432))
    const line = capsule(p, [0.4, H + 1.5, 3.2], [0.4, H + 0.7, 3.2], 0.008, 0.008)[0]
    if (line < h[0]) h = [line, 0xa08a5a]
    const hook = Math.max(Math.abs(Math.hypot(x - 0.43, y - H - 0.66) - 0.04) - 0.01, Math.abs(z - 3.2) - 0.01)
    if (hook < h[0]) h = [hook, C.iron]
    // Lantern on a post at the back of the quay.
    h = U(h, beam(p, [-1.65, H, 1.05], [-1.65, H + 1.35, 1.05], 0.035, 440))
    h = U(h, wallLanternUp([x + 1.65, y - H - 1.25, z - 1.05]))
    return h
  }, [-W - 0.1, WATER - 0.12, Z0 - 0.1], [0.5, 1.9, Z1 + 0.1]))
  g.light(0xffa050, 1.2, 2.0, -1.55, 1.4, 1.05)
  return g
}

function wallLanternUp(p: [number, number, number]): Hit {
  const cage = rbox(p, [0.08, 0, 0], [0.05, 0.075, 0.05], 0.012)
  const arm = capsule(p, [0, 0.1, 0], [0.08, 0.1, 0], 0.012, 0.012)[0]
  let h: Hit = [arm, C.iron]
  if (cage < h[0]) h = [cage, Math.abs(p[1]) < 0.05 && Math.abs(p[0] - 0.08) < 0.035 ? C.fire : C.iron]
  return h
}
