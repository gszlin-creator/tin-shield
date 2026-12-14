// The cellar gate: where parties go down into the Drowned Cellars. Two squat rubble towers with slate
// caps flank a crenellated gate block; a vaulted barbican runs forward over the cellar stair, and its
// tall arch mouth stands over the foot of the stair trench (the trench itself is drawn by yards.ts).
// Origin: x = 0 at the left tower, the gate block's face at z = 0, the barbican mouth at z = MOUTH.
// Level 1: towers, gate block, barbican, raised portcullis, rune door far inside.
// Level 2: banners on the towers, fire cages on the mouth, chains.
// Level 3: two golem guardians on plinths either side of the mouth (rune eyes), brass finials, ivy.
import {
  C, MISS, U, ashlar, beam, capsule, clamp01, ellipsoid, fireCage, hash, ivy, noise, opening, pick, rbox, rubble,
  shade, type Hit,
} from './kit'
import { Building, vox } from './building'

/** Where the barbican's mouth stands, relative to the gate block's face (src/render/config.ts stair.modelFront). */
export const MOUTH = 3.68
const SLATE = [0x4a4e56, 0x42464e, 0x52565c, 0x3c4048, 0x585a5e]
const DARK = 0x07060a

export function gate(level: number): Building {
  const g = new Building()
  // The plot is 26 blocks (4.36): the barbican centres on the plot, as the cellar stair does.
  const Wd = 4.36, xc = Wd / 2
  const towers = [0.6, Wd - 0.6]
  const TR = 0.6, TH = 4.3
  // The barbican is big enough for stonebound and corvi to walk down under it (George, 12-11).
  const IN = 1.3, OUT = 1.55, CROWN = 2.55, VAULT = 2.15, TOP = 2.7
  const vx0 = xc - OUT, vx1 = xc + OUT
  // Towers: rubble drums with arrow slits, a string course, conical slate caps.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    for (const [i, tx] of towers.entries()) {
      const r = Math.hypot(x - tx, z + 0.45)
      const batter = 0.06 * clamp01((0.8 - y) / 0.8)
      const rb = rubble(Math.atan2(z + 0.45, x - tx) * TR, y, 160 + i)
      const d = Math.max(r - TR - batter - rb.rel, -y - 0.1, y - TH)
      if (d < h[0]) {
        const slit = Math.abs(x - tx) < 0.035 && (Math.abs(y - 1.4) < 0.22 || Math.abs(y - 2.6) < 0.2) && z > -0.2
        const course = Math.abs(y - 2.1) < 0.05
        h = [d - (course ? 0.03 : 0), slit ? DARK : course ? C.stone[5] : shade(rb.c, 0.8 + 0.2 * clamp01(y / 1.2))]
      }
      const ct = (y - TH) / 1.5
      const cap = Math.max(r - (TR + 0.12) * (1 - ct), -ct, ct - 1) * 0.7
      if (cap < h[0]) {
        const row = Math.floor(y / 0.1)
        const col = Math.floor((Math.atan2(z + 0.45, x - tx) + 4) * 7 + (row % 2) * 0.5)
        h = [cap, shade(pick(SLATE, hash(row, col, 162 + i)), 0.8 + ((y * 10) % 1) * 0.3)]
      }
      const fin = capsule(p, [tx, TH + 1.45, -0.45], [tx, TH + 1.8, -0.45], 0.03, 0.012)[0]
      if (fin < h[0]) h = [fin, level >= 3 ? C.brassHi : C.iron]
    }
    return h
  }, [-0.1, -0.12, -1.2], [Wd + 0.1, TH + 1.85, 0.3]))
  // Gate block between the towers, crenellated, with a carved golem keystone over the barbican.
  g.add(vox((p) => {
    const [x, y, z] = p
    const a = ashlar(x, y, 165)
    let d = Math.max(z - a.rel, -1.2 - z, towers[0] - x, x - towers[1], -y - 0.1, y - 3.7)
    const merlon = Math.max(Math.abs(((x - towers[0]) / 0.42 % 1 + 1) % 1 - 0.5) - 0.25, y - 4.05, 3.65 - y, z, -0.3 - z)
    d = Math.min(d, merlon)
    const mouth = opening(x, y, vx0 + 0.2, vx1 - 0.2, -1.3, CROWN + 0.25, true)
    if (mouth < 0) d = Math.max(d, -mouth)
    if (d > 0) return [d, 0]
    const fx = x - xc, fy = y - 3.2
    if (Math.abs(fx) < 0.32 && Math.abs(fy) < 0.32) {
      const eye = Math.hypot((Math.abs(fx) - 0.12) / 0.07, (fy - 0.06) / 0.03) < 1
      const brow = Math.abs(fy - 0.13) < 0.03 && Math.abs(fx) < 0.24
      return [d - (brow ? 0.04 : 0.02), eye ? C.rune : shade(pick(C.golem, noise(x * 9, y * 9, 2)), brow ? 1.15 : 0.95)]
    }
    return [d, shade(a.c, 0.82 + 0.18 * clamp01(y / 1.0))]
  }, [towers[0], -0.12, -1.25], [towers[1], 4.1, 0.12]))
  // Barbican: side walls from the cellar floor up, a vault, a walkway with a parapet, the arch mouth.
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    const inside = Math.abs(x - xc) < IN
    const vaultY = VAULT + Math.sqrt(Math.max(0, IN * IN - (x - xc) * (x - xc))) * 0.35
    const shell = Math.max(Math.abs(x - xc) - OUT, -1.3 - y, y - TOP, -z - 0.1, z - MOUTH)
    let d = shell
    if (inside && y < vaultY) d = Math.max(d, -(vaultY - y), -(IN - Math.abs(x - xc)))
    if (d <= 0) {
      const face = z > MOUTH - 0.12
      const a = face ? ashlar(x, y, 166) : ashlar(z, y, 167)
      const arch = opening(x, y, xc - IN, xc + IN, -1.3, CROWN, true)
      if (face && arch < 0.18 && arch > -0.01 && y > CROWN - IN - 0.1) {
        const ang = Math.atan2(y - (CROWN - IN), x - xc)
        const v = Math.floor(ang * 6 + 30)
        const key = Math.abs(ang - Math.PI / 2) < 0.1
        h = [d - (key ? 0.06 : 0.03), key ? C.rune : shade(pick(C.stone, hash(v, 2, 168)), v % 2 ? 0.95 : 1.08)]
      } else {
        const wet = y < 0 ? 0.6 + 0.4 * clamp01((y + 1.3) / 1.3) : 1
        const inner = inside && y < vaultY + 0.02
        h = [d, shade(a.c, (inner ? 0.45 : 0.85) * wet)]
      }
    } else h = [d, 0]
    // Walkway parapet on top, with crenels.
    const par = Math.max(Math.abs(Math.abs(x - xc) - (OUT - 0.07)) - 0.07, TOP - 0.05 - y, y - TOP - 0.3 + (((z / 0.4) % 1 + 1) % 1 < 0.45 ? 0.15 : 0), -z, z - MOUTH)
    if (par < h[0]) h = [par, shade(pick(C.stone, hash(Math.floor(z / 0.4), x > xc ? 1 : 2, 169)), 0.95)]
    // Raised portcullis: its teeth hang just under the arch crown.
    const pc = Math.max(Math.abs(x - xc) - (IN - 0.03), Math.abs(z - (MOUTH - 0.25)) - 0.025, y - CROWN, CROWN - 0.3 - y + (Math.abs(((x - xc) / 0.17 % 1 + 1) % 1 - 0.5) < 0.12 ? 0.12 : 0))
    if (pc < h[0]) h = [pc, Math.abs(((y * 7) % 1 + 1) % 1 - 0.5) > 0.4 ? C.rust : C.iron]
    // Far inside: a dark door with a faint rune ring.
    const door = Math.max(Math.abs(x - xc) - 0.9, Math.abs(z - 0.05) - 0.05, -1.3 - y, y - 0.2)
    if (door < h[0]) {
      const ring = Math.abs(Math.hypot(x - xc, y + 0.4) - 0.4) < 0.03
      h = [door, ring ? C.runeLo : DARK]
    }
    return h
  }, [xc - OUT - 0.1, -1.35, -0.15], [xc + OUT + 0.1, TOP + 0.4, MOUTH + 0.1]))

  if (level >= 2) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    for (const tx of towers) {
      const wave = 0.02 * Math.sin(y * 8 + tx)
      const bottom = 2.2 + 0.16 * clamp01(1 - Math.abs(x - tx) / 0.22)
      const ban = Math.max(Math.abs(x - tx) - 0.22, Math.abs(z - 0.2 - wave) - 0.012, y - 3.5, bottom - y)
      if (ban < h[0]) {
        const emblem = Math.hypot(x - tx, y - 3.05) < 0.09
        h = [ban, emblem ? C.rune : Math.abs(x - tx) > 0.18 ? C.brass : shade(0x2a3a5a, 0.85 + noise(x * 9, y * 9, 1) * 0.2)]
      }
      const pole = capsule(p, [tx, 3.53, 0.05], [tx, 3.53, 0.3], 0.015, 0.015)[0]
      if (pole < h[0]) h = [pole, C.iron]
    }
    for (const sx of [-1, 1]) {
      const cx = xc + sx * (OUT + 0.15)
      h = U(h, beam(p, [xc + sx * OUT, 1.55, MOUTH - 0.1], [cx, 1.55, MOUTH - 0.1], 0.025, 170 + sx))
      h = U(h, fireCage([x - cx, y - 1.6, z - (MOUTH - 0.1)], 172 + sx))
      // Portcullis chains up into the walkway.
      const ch = capsule(p, [xc + sx * 0.9, CROWN, MOUTH - 0.25], [xc + sx * 0.9, TOP, MOUTH - 0.25], 0.012, 0.012)[0]
      if (ch < h[0]) h = [ch, C.iron]
    }
    return h
  }, [-0.3, 0.9, -0.1], [Wd + 0.3, 3.6, MOUTH + 0.2]))
  if (level >= 3) g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    // Golem guardians: squat stone figures on plinths beside the mouth, hands on a stone maul.
    for (const sx of [-1, 1]) {
      const gx = xc + sx * (OUT + 0.45), gz = MOUTH - 0.35
      const plinth = rbox(p, [gx, 0.18, gz], [0.3, 0.18, 0.3], 0.03)
      if (plinth < h[0]) h = [plinth, shade(C.stone[2], 0.95)]
      const body = ellipsoid(p, [gx, 0.75, gz], [0.24, 0.32, 0.2])
      const head = rbox(p, [gx, 1.18, gz + 0.02], [0.13, 0.11, 0.12], 0.04)
      const arms = Math.min(
        capsule(p, [gx - 0.2, 0.95, gz], [gx - 0.1, 0.55, gz + 0.18], 0.08, 0.07)[0],
        capsule(p, [gx + 0.2, 0.95, gz], [gx + 0.1, 0.55, gz + 0.18], 0.08, 0.07)[0],
      )
      const maul = Math.min(rbox(p, [gx, 0.45, gz + 0.24], [0.04, 0.12, 0.04], 0.01), rbox(p, [gx, 0.4, gz + 0.24], [0.14, 0.06, 0.07], 0.02))
      const fig = Math.min(body, head, arms, maul)
      if (fig < h[0]) {
        const eye = y > 1.17 && y < 1.21 && Math.abs(Math.abs(x - gx) - 0.06) < 0.03 && z > gz + 0.1
        const crack = noise(x * 18, y * 18, z * 18) > 0.78
        const moss = y > 0.95 && noise(x * 8, y * 8, z * 8 + sx) > 0.62
        h = [fig, eye ? C.rune : moss ? pick(C.leaf, noise(x * 9, y, 1)) : crack ? shade(C.golem[1], 0.6) : shade(pick(C.golem, noise(x * 5, y * 5, z * 5)), 0.9)]
      }
    }
    return h
  }, [-0.5, 0, MOUTH - 0.75], [Wd + 0.5, 1.35, MOUTH + 0.05]))
  if (level >= 3) g.add(vox((p) => U(ivy(p, 0.0, 0.9, 3.0, 1.6, 0.18, 175), ivy(p, xc + OUT - 0.1, xc + OUT, TOP - 0.03, 1.2, MOUTH + 0.02, 176)), [-0.1, 0.0, -0.1], [Wd, 3.8, MOUTH + 0.2]))
  g.light(0x7ae8e0, 0.9, 2.2, xc, 0.6, 1.0)
  g.light(0x7ae8e0, 0.7, 1.6, xc, -0.5, 0.4)
  if (level >= 2) for (const sx of [-1, 1]) g.light(0xff9040, 1.4, 2.2, xc + sx * (OUT + 0.15), 1.8, MOUTH + 0.1)
  if (level >= 3) for (const sx of [-1, 1]) g.light(0x7ae8e0, 0.5, 1.0, xc + sx * (OUT + 0.45), 1.2, MOUTH)
  return g
}
