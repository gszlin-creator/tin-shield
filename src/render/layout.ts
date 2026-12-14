import type { BuildingId } from '../data/buildings'
import { CANAL, PLOTS } from './buildings'
import { RENDER } from './config'
import { hash } from './hash'

/**
 * Where things stand in the yards: workstations, the quay, the cellar stair, and the
 * routes heroes walk between them. Pure numbers (world units, x along the street,
 * z toward the camera), so it can be tested without a renderer.
 */

export interface Vec2 {
  x: number
  z: number
}

export type ActivityKind = 'drink' | 'hammer' | 'stir' | 'fish'

export interface Station extends Vec2 {
  resident?: 'goblin' | 'corvi'
  id: string
  kind: ActivityKind
  /** The building that must stand (and not be under works) for this to be open. Null: always open. */
  building: BuildingId | null
  /** Height of the standing surface above the street cobbles. */
  lift: number
  /** Facing, radians about y (0 faces the camera, pi/2 faces +x). */
  face: number
  /** Points walked through, in order, from the yard's kerb to the spot. */
  access: Vec2[]
}

/** Centre of a building's model along the street. */
export function plotCentre(id: BuildingId): number {
  const plot = PLOTS.find((item) => item.id === id) ?? PLOTS[0]
  return plot.x + plot.w / 2
}

/** The cellar stair: the head on the yard side and the dark doorway at its foot. */
export interface StairSpec {
  x: number
  headZ: number
  footZ: number
  steps: number
  riser: number
  width: number
}

export const GATE_FRONT = RENDER.stair.modelFront - RENDER.yard.setBack

export function cellarStair(): StairSpec {
  const spec = RENDER.stair
  return { x: plotCentre('gate'), headZ: spec.headZ, footZ: GATE_FRONT + 0.3, steps: spec.steps, riser: spec.riser, width: spec.width }
}

/** The quay's spots on the near bank of the canal. */
export function quayX(): number {
  return CANAL.x0 - 0.3 - RENDER.quay.width * 0.5
}

const KERB_IN = RENDER.yard.kerbZ - 0.25

function at(x: number, z: number): Vec2 {
  return { x, z }
}

/** The approach stays on the worker's side of the prop, including for wide bodies. */
export function workshopStation(building: 'forge' | 'alchemist', side: number, resident?: Station['resident'], wide = false): Station {
  const { z, offset } = RENDER.yard.workshop[building]
  const x = plotCentre(building) + side * (offset + (wide ? RENDER.yard.stoneboundClearance : 0))
  return {
    id: building + (side < 0 ? '-left' : '-right'), building, resident,
    kind: building === 'forge' ? 'hammer' : 'stir', lift: 0,
    x, z: z - RENDER.yard.workerSetback, face: -side * Math.PI / 2, access: [at(x, KERB_IN)],
  }
}

/** Every workstation, in a fixed order (assignment depends on it). */
export function buildStations(): Station[] {
  const out: Station[] = []
  const tx = plotCentre('tavern')
  const {tables, tableZ, seatOffset}=RENDER.yard
  for (const [i,dx] of tables.entries()) {
    const centre=tx+dx
    for (const side of [-1,1]) {
      const x=centre+side*seatOffset
      out.push({id:'tavern-'+i+'-'+side,kind:'drink',building:'tavern',lift:0,x,z:tableZ,
        face:-side*Math.PI/2,access:[at(x,KERB_IN)],
        resident:i===0 ? (side<0?'goblin':'corvi') : undefined})
    }
    out.push({id:'tavern-front-'+i,kind:'drink',building:'tavern',lift:0,
      x:centre,z:tableZ+.84,face:Math.PI,access:[at(centre,KERB_IN)]})
  }

  for (const building of ['forge','alchemist'] as const) {
    const forge = building === 'forge'
    for (const side of [-1,1]) {
      const resident = forge ? (side < 0 ? 'corvi' : undefined) : (side > 0 ? 'goblin' : undefined)
      out.push(workshopStation(building, side, resident))
    }
  }

  const qx = quayX()
  const [qa, qb] = RENDER.quay.spots
  out.push({ id: 'quay-near', kind: 'fish', building: null, lift: RENDER.quay.height, x: qx - 0.05, z: qb, face: Math.PI / 2, access: [at(qx - 0.05, KERB_IN)] })
  out.push({ id: 'quay-far', kind: 'fish', building: null, lift: RENDER.quay.height, x: qx + 0.1, z: qa, face: Math.PI / 2, access: [at(qx - 0.55, KERB_IN), at(qx - 0.55, qa)] })
  return out
}

/** Standing spots on the street for heroes with nothing to do (and nowhere free to do it). */
export function loiterSpots(): Vec2[] {
  const spec = RENDER.hero
  const tavern = PLOTS.find((item) => item.id === 'tavern') ?? PLOTS[0]
  const out: Vec2[] = []
  for (let i = 0; i < 8; i++) out.push({ x: tavern.x + spec.homeX + (i % 4) * spec.homeSpread, z: spec.homeZ + (i % 2) * spec.homeZStep })
  return out
}

export interface Candidate {
  id: string
  seed: number
}

/**
 * Who goes where. Each hero has a taste (their seed) and a dwell time, after which they
 * pick again. Heroes are served in a fixed order and take their favourite free station, so
 * no two share a spot. A hero with no free station gets `null` and loiters on the street.
 */
export function assignStations(
  heroes: Candidate[],
  timeMs: number,
  open: Station[],
  held: ReadonlyMap<string, string> = new Map(),
): Map<string, Station | null> {
  open = open.filter(station => !station.resident)
  const spec = RENDER.hero
  const taken = new Set<string>()
  const out = new Map<string, Station | null>()
  // Heroes already on their way keep their station.
  for (const hero of heroes) {
    const keep = open.find((station) => station.id === held.get(hero.id) && !taken.has(station.id))
    if (!keep) continue
    taken.add(keep.id)
    out.set(hero.id, keep)
  }
  const ordered = heroes.filter((hero) => !out.has(hero.id)).sort((a, b) => (a.id < b.id ? -1 : 1))
  for (const hero of ordered) {
    const dwell = spec.dwellMs * (1 + hash(hero.seed, 3) * spec.dwellSpread)
    const epoch = Math.floor((timeMs + hash(hero.seed, 5) * dwell) / dwell)
    const ranked = open
      .map((station, index) => ({ station, rank: hash(hero.seed * 7 + epoch, index + 11) }))
      .sort((a, b) => a.rank - b.rank)
    // Some turns are spent idling on the street instead, so the yards are not always full.
    const rest = hash(hero.seed + epoch * 13, 91) < 0.18
    const pick = rest ? undefined : ranked.find((item) => !taken.has(item.station.id))
    if (pick) taken.add(pick.station.id)
    out.set(hero.id, pick?.station ?? null)
  }
  return out
}

const same = (a: Vec2, b: Vec2): boolean => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.z - b.z) < 1e-6

/** Where a spot meets the lane: the point on the street straight out from its yard (or the spot itself on the street). */
function laneOf(spot: Vec2, access: Vec2[]): Vec2 {
  return { x: access.length ? access[0].x : spot.x, z: RENDER.yard.laneZ }
}

/** The walk between two spots: out of the first yard to the lane, along it, and into the second yard. */
export function routeBetween(from: Vec2, fromAccess: Vec2[], to: Vec2, toAccess: Vec2[]): Vec2[] {
  const out: Vec2[] = [from]
  const push = (p: Vec2): void => {
    if (!same(out[out.length - 1], p)) out.push(p)
  }
  for (const p of [...fromAccess].reverse()) push(p)
  push(laneOf(from, fromAccess))
  push(laneOf(to, toAccess))
  for (const p of toAccess) push(p)
  push(to)
  return out
}

export function pathLength(path: Vec2[]): number {
  let total = 0
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)
  return total
}

/** The point a distance along a path (clamped), and the heading of the leg it is on. */
export function along(path: Vec2[], dist: number): { x: number; z: number; face: number } {
  let left = Math.max(0, dist)
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x
    const dz = path[i].z - path[i - 1].z
    const len = Math.hypot(dx, dz)
    if (left <= len || i === path.length - 1) {
      const k = len > 0 ? Math.min(1, left / len) : 1
      return { x: path[i - 1].x + dx * k, z: path[i - 1].z + dz * k, face: len > 0 ? Math.atan2(dx, dz) : 0 }
    }
    left -= len
  }
  const last = path[path.length - 1] ?? { x: 0, z: 0 }
  return { x: last.x, z: last.z, face: 0 }
}

/**
 * How far below the street the walking surface is on the stair, at `u` from 0 (head) to 1 (foot).
 * Treads are flat; a short ramp at the start of each carries the foot down the riser.
 */
export function stairDrop(stair: StairSpec, u: number): number {
  const step = Math.min(stair.steps, Math.max(0, u * stair.steps))
  const whole = Math.floor(step)
  if (whole >= stair.steps) return stair.steps * stair.riser
  return (whole + Math.min(1, (step - whole) / 0.4)) * stair.riser
}

/** The route a party takes to the stair head, from where they stood: out to the lane, along it, down to the stair. */
export function routeToStair(from: Vec2, fromAccess: Vec2[]): Vec2[] {
  const stair = cellarStair()
  return routeBetween(from, fromAccess, { x: stair.x, z: stair.headZ }, [at(stair.x, KERB_IN)])
}

export interface Placement {
  x: number
  y: number
  z: number
  face: number
  /** 0 in the light, 1 in the dark. */
  dark: number
  hidden: boolean
}

/**
 * Party member `index` of `count` on the way down (`going`) or back up, `t` of the way through the march or the walk home.
 * Most of the time is on the street; the last `share` of it is the stair. One distance runs the whole way, street then stair,
 * and each follower hangs `lineGap` behind the one in front, so a party walks in single file down the stair instead of
 * piling onto one tread. On the march the stair share is stretched so the last in line is also out of sight at the end.
 */
export function stairWalk(route: Vec2[], t: number, going: boolean, index: number, count = 1): Placement {
  const spec = RENDER.stair
  const stair = cellarStair()
  const share = going ? spec.marchShare : spec.returnShare
  const progress = Math.min(1, Math.max(0, going ? t : 1 - t))
  const streetEnd = 1 - share
  const length = pathLength(route)
  const run = stair.headZ - stair.footZ
  const gap = RENDER.hero.lineGap
  const tail = going ? Math.max(0, count - 1) * gap : 0
  const base = progress < streetEnd ? (progress / streetEnd) * length : length + ((progress - streetEnd) / share) * (run + tail)
  const d = going ? base - index * gap : base + index * gap
  if (d <= length) {
    const here = along(route, d)
    return { x: here.x, y: 0, z: here.z, face: going ? here.face : here.face + Math.PI, dark: 0, hidden: false }
  }
  const down = Math.min(1, (d - length) / run)
  const dark = Math.min(1, Math.max(0, (down - spec.fadeFrom) / (spec.fadeTo - spec.fadeFrom)))
  const z = stair.headZ + (stair.footZ - stair.headZ) * down
  return {
    x: stair.x,
    y: -stairDrop(stair, down),
    z,
    face: going ? Math.PI : 0,
    dark,
    // Gone once the dark has taken them, well before the barbican's arch.
    hidden: dark >= 0.999 || down >= 0.995,
  }
}

/** The ground the stair trench takes out of the street. */
export function pitRect(): { x0: number; x1: number; z0: number; z1: number } {
  const stair = cellarStair()
  const half = stair.width / 2 + 0.15
  return { x0: stair.x - half, x1: stair.x + half, z0: GATE_FRONT - 0.02, z1: stair.headZ + 0.15 }
}
