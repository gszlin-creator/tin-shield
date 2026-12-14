import type { Group } from 'three'
import { SPECIES_IDS, type SpeciesId } from '../data/species'
import { CANAL } from './buildings'
import { U } from './blocks'
import { throughGate } from './kesh/route'
import { RENDER } from './config'
import { streetBounds } from './edges'
import { makeFigure, type Figure } from './kesh/travellers'
import { hash } from './hash'

/**
 * Travellers: a pool of villagers who come in through one town gate, walk the street and leave by the
 * other, then after a while come back in from either end on a new lane. They are scenery; the sim
 * knows nothing of them.
 */
export interface Town {
  figure: Pick<Figure, 'root' | 'setStep' | 'setCarry'>
  x: number
  z: number
  dir: number
  speed: number
  phase: number
  /** Seconds to wait out of sight before coming back in. */
  away: number
  /** Seconds left of a pause to look at something, and seconds until the next one. */
  pause: number
  nextPause: number
  trips: number
  index: number
  species: SpeciesId
}

function rand(index: number, trip: number, salt: number): number {
  return hash(index * 31 + salt, trip * 17 + salt * 3)
}

/** Out of sight beyond a gate (side -1 left, 1 right), world x. */
function outside(side: number): number {
  const { left, right } = streetBounds()
  const reach = RENDER.edges.wallThick * U + RENDER.travellers.beyond
  return side < 0 ? left - reach : right + reach
}

/** A new trip: pick a gate, a lane through the gates and a pace. */
function startTrip(town: Town, spreadOnStreet: boolean): void {
  const spec = RENDER.travellers
  const t = town.trips++
  const side = rand(town.index, t, 1) < 0.5 ? -1 : 1
  town.dir = -side
  town.z = spec.laneZ0 + rand(town.index, t, 2) * (spec.laneZ1 - spec.laneZ0)
  town.speed = spec.speed * (0.75 + rand(town.index, t, 3) * 0.5) * (town.species === 'stonebound' ? RENDER.hero.stoneboundPace : 1)
  town.nextPause = spec.pauseEvery * (0.5 + rand(town.index, t, 4))
  town.pause = 0
  if (spreadOnStreet) {
    // On load the street is already busy: start somewhere along it.
    const a = outside(-1)
    const b = outside(1)
    town.x = a + (b - a) * rand(town.index, t, 5)
  } else town.x = outside(side)
}

function makeTown(index: number): Town {
  const preview = index < 2
  const kind = SPECIES_IDS[index % SPECIES_IDS.length]
  const figure = makeFigure({ species: kind, seed: index * 7 + 3, weapon: null, armour: null, classId: 'scout', town: true })
  const town: Town = { figure, x: 0, z: 0, dir: 1, speed: 0, phase: index, away: 0, pause: 0, nextPause: 0, trips: 0, index, species: kind }
  startTrip(town, true)
  if (preview) {
    town.x = index ? 3.5 : 2.35
    town.z = index ? 4.35 : 5.26
    town.dir = index ? -1 : 1
    town.pause = RENDER.kesh.visitorPause
    town.speed = RENDER.kesh.visitorSpeed
  }
  // Stagger the first arrivals so both approaches are in use on opening.
  if (index >= 2 && index < 8) {
    const {left,right}=streetBounds()
    const side=index%2 ? 1 : -1
    town.dir=index<4 ? -side : side
    town.nextPause=RENDER.travellers.pauseEvery*2
    town.x=(side<0 ? left : right)+side*(index<4 ? 1.12 : index<6 ? -3.86 : -7.58)
  }
  return town
}

/** Lift over the humped canal bridge, so walkers don't wade through its deck. */
function liftAt(x: number, z: number): number {
  const spec = RENDER.canal
  if (z < spec.bridgeZ0 || z > spec.bridgeZ1) return 0
  const cx = (CANAL.x0 + CANAL.x1) / 2
  const half = (CANAL.x1 - CANAL.x0) / 2 + 0.3
  const u = (x - cx) / half
  if (Math.abs(u) > 1.2) return 0
  const deck = spec.deckY * Math.min(1, (1.2 - Math.abs(u)) / 0.2)
  return deck + Math.max(0, spec.hump * (1 - u * u))
}

/** Travellers start empty and join over time in stepTownsfolk. */
export function createTownsfolk(): Town[] {
  return []
}

let joinClock = 0

/** `dt` in ms, as the street's frame loop passes it. */
export function stepTownsfolk(towns: Town[], dt: number, parent: Group): void {
  const spec = RENDER.travellers
  // Build one traveller at a time, a little apart, so loading never stalls for long.
  joinClock += dt
  if (towns.length < spec.count && (towns.length < spec.first || joinClock > spec.joinMs)) {
    joinClock = 0
    const town = makeTown(towns.length)
    towns.push(town)
    parent.add(town.figure.root)
  }
  const secs = dt / 1000
  const {left,right}=streetBounds()
  for (const town of towns) {
    if (town.away > 0) {
      town.away -= secs
      if (town.away <= 0) {
        startTrip(town, false)
        town.figure.root.visible = true
      } else continue
    }
    town.figure.root.rotation.y = town.dir > 0 ? Math.PI / 2 : -Math.PI / 2
    if (town.pause > 0) {
      town.pause -= secs
      town.figure.setStep(town.phase, false)
    } else {
      town.x += town.dir * town.speed * secs
      town.phase += secs * spec.stride * town.speed
      town.nextPause -= secs
      if (town.nextPause <= 0 && Math.min(town.x-left,right-town.x)>RENDER.gateLight.approach) {
        town.pause = spec.pauseFor * (0.5 + rand(town.index, town.trips, 6))
        town.nextPause = spec.pauseEvery * (0.5 + rand(town.index, town.trips, 7))
      }
      town.figure.setStep(town.phase, true)
    }
    town.figure.setCarry(false)
    town.figure.root.position.set(town.x, liftAt(town.x, town.z), town.z)
    // Through the far gate and out of sight: wait a while, then come back in.
    const done = town.dir > 0 ? town.x > outside(1) : town.x < outside(-1)
    if (done) {
      town.figure.root.visible = false
      town.away = spec.awayMin + rand(town.index, town.trips, 8) * (spec.awayMax - spec.awayMin)
    }
  }
}

/** Only passing traffic continues through the outer walls. */
export function turnAtGates(towns: Town[]): void {
  const {left,right}=streetBounds()
  for (const {figure} of towns) {
    if (!figure.root.visible) continue
    const p=figure.root.position
    if (p.x < left+RENDER.gateLight.approach) throughGate(p,left,1)
    else if (p.x > right-RENDER.gateLight.approach) throughGate(p,right,-1)
  }
}
