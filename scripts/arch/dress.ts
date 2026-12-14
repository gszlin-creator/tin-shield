// Street clutter shared by the buildings (George, 12-11: "more clutter on the buildings"): stacks of
// crates, barrels and sacks against the walls, a broom, pots, bunting across the front, pigeons on
// a ledge, a hanging bird cage. Placed per building around its door; more of it at higher levels.
import { C, FLOWERS, MISS, U, barrel, capsule, crate, ellipsoid, hash, pick, pot, rbox, sack, shade, type Hit, type V3 } from './kit'
import { Building, vox } from './building'

export interface Dress {
  /** Facade width (local x 0..w). */
  w: number
  /** Door span to keep clear. */
  door: [number, number]
  /** Height of the bunting line across the front (omit for none). */
  bunting?: number
  /** Ledge height for pigeons (omit for none). */
  ledge?: number
  /** How far in front of z = 0 the wall base is. */
  z?: number
  seed: number
}

/** A sagging line of little triangular flags from a to b. */
export function bunting(p: V3, a: V3, b: V3, seed: number): Hit {
  const [x, y, z] = p
  const t = (x - a[0]) / (b[0] - a[0])
  if (t < -0.02 || t > 1.02) return MISS
  const sag = 0.22 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))
  const ly = a[1] + (b[1] - a[1]) * t - sag
  const lz = a[2] + (b[2] - a[2]) * t
  let h: Hit = [Math.hypot(y - ly, z - lz) - 0.009, 0x9a8a6a]
  const n = Math.max(4, Math.round((b[0] - a[0]) / 0.18))
  const i = Math.floor(t * n)
  const ft = t * n - i
  const drop = 0.13 * (1 - Math.abs(ft - 0.5) * 2)
  const flag = Math.max(Math.abs(z - lz) - 0.008, y - ly, ly - drop - y, -ft + 0.08, ft - 0.92)
  if (flag < h[0]) h = [flag, shade(pick([0xb84a3a, 0xd8b050, 0x3e6a8a, 0xe8dcc0, 0x5a8a4a], hash(i, seed, 1)), 0.9)]
  return h
}

function pigeon(p: V3, seed: number): Hit {
  const body = ellipsoid(p, [0, 0.05, 0], [0.06, 0.045, 0.04])
  const head = ellipsoid(p, [0.05, 0.1, 0], [0.025, 0.025, 0.025])
  const d = Math.min(body, head)
  return [d, hash(seed, 1, 1) > 0.7 ? 0xd8d0c4 : d === head ? 0x5a6070 : 0x7a808e]
}

function broom(p: V3): Hit {
  const stick = capsule(p, [0, 0.2, 0], [0.12, 1.0, -0.1], 0.015, 0.015)[0]
  const brush = capsule(p, [-0.01, 0.0, 0.01], [0, 0.22, 0], 0.07, 0.03, [1, 1, 0.5])[0]
  const d = Math.min(stick, brush)
  return [d, d === brush ? 0xb89a5a : C.wood[2]]
}

/** A heap of crates, barrels and sacks against a wall, origin at its front-centre on the ground. */
function heap(p: V3, seed: number, big: boolean): Hit {
  const [x, y, z] = p
  let h: Hit = crate([x + 0.12, y, z + 0.14], 0.16, 0.15, 0.14, seed)
  if (big) h = U(h, crate([x + 0.08, y - 0.3, z + 0.16], 0.12, 0.11, 0.11, seed + 1))
  h = U(h, barrel([x - 0.22, y, z + 0.1], 0.12, 0.36, seed))
  h = U(h, sack([x - 0.02, y, z - 0.08], seed))
  if (big) h = U(h, sack([x + 0.32, y, z - 0.04], seed + 2))
  return h
}

export function dress(g: Building, level: number, s: Dress): void {
  if (level < 2) return
  const z0 = s.z ?? 0
  const left = Math.max(0.35, s.door[0] * 0.4)
  const right = Math.min(s.w - 0.35, s.door[1] + (s.w - s.door[1]) * 0.6)
  const leftRoom = s.door[0] > 0.8
  const rightRoom = s.w - s.door[1] > 0.8
  const top = Math.max(s.bunting ?? 0, s.ledge ?? 0) + 0.5
  g.add(vox((p) => {
    const [x, y, z] = p
    let h: Hit = MISS
    if (leftRoom) h = U(h, heap([x - left, y, z - z0 - 0.22], s.seed, level >= 3))
    if (rightRoom) {
      h = U(h, broom([x - (s.door[1] + 0.18), y, z - z0 - 0.08]))
      h = U(h, pot([x - right, y, z - z0 - 0.25], s.seed + 3, true))
      h = U(h, pot([x - right - 0.25, y, z - z0 - 0.3], s.seed + 4))
    }
    if (level >= 3 && s.bunting !== undefined) h = U(h, bunting(p, [0.05, s.bunting, z0 + 0.5], [s.w - 0.05, s.bunting + 0.05, z0 + 0.5], s.seed))
    if (level >= 3 && s.ledge !== undefined) {
      for (let i = 0; i < 3; i++) {
        const px = s.w * (0.2 + hash(i, s.seed, 7) * 0.6)
        h = U(h, pigeon([x - px, y - s.ledge, z - z0 - 0.12], s.seed + i))
      }
    }
    if (level >= 3) {
      // A bird cage on a hook beside the door, a finch inside.
      const cx = s.door[0] - 0.22, cy = 1.55
      const cage = Math.max(Math.abs(ellipsoid(p, [cx, cy, z0 + 0.25], [0.1, 0.13, 0.1])) - 0.006, cy - 0.12 - y)
      const bars = Math.abs(((Math.atan2(z - z0 - 0.25, x - cx) * 5 / Math.PI) % 1 + 1) % 1 - 0.5) > 0.38 || y < cy - 0.1
      if (cage < h[0] && bars) h = [cage, C.brass]
      const bird = ellipsoid(p, [cx, cy - 0.02, z0 + 0.25], [0.035, 0.03, 0.03])
      if (bird < h[0]) h = [bird, pick(FLOWERS, hash(s.seed, 9, 9))]
      const hook = capsule(p, [cx, cy + 0.13, z0 + 0.25], [cx, cy + 0.22, z0 + 0.02], 0.01, 0.01)[0]
      if (hook < h[0]) h = [hook, C.iron]
      const base = rbox(p, [cx, cy - 0.12, z0 + 0.25], [0.1, 0.012, 0.1], 0.004)
      if (base < h[0]) h = [base, C.wood[3]]
    }
    return h
  }, [-0.3, -0.05, z0 - 0.4], [s.w + 0.3, top, z0 + 0.8]))
}
