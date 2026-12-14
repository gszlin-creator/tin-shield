import { describe, expect, it } from 'vitest'
import { activityPhase, HAMMER, STIR } from './activities'
import { RENDER } from './config'
import {
  assignStations,
  buildStations,
  plotCentre,
  workshopStation,
  cellarStair,
  loiterSpots,
  pathLength,
  routeBetween,
  routeToStair,
  stairDrop,
  stairWalk,
} from './layout'

const heroes = Array.from({ length: 9 }, (_, i) => ({ id: `h${i + 1}`, seed: 1000 + i * 37 }))

describe('stations', () => {
  const all = buildStations()

  it('has a spot for each activity, with unique ids, and every access path starts inside the yard', () => {
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
    for (const kind of ['drink', 'hammer', 'stir', 'fish'] as const) expect(all.some((s) => s.kind === kind)).toBe(true)
    for (const s of all) if (s.access.length) expect(s.access[0].z).toBeLessThan(RENDER.yard.kerbZ)
  })

  it('keeps workers and their approach outside the tool bench on either side', () => {
    for (const building of ['forge','alchemist'] as const) {
      const centre = plotCentre(building)
      const prop = RENDER.yard.workshop[building]
      for (const side of [-1, 1]) {
        for (const wide of [false, true]) {
          const station = workshopStation(building, side, undefined, wide)
          expect(station.z).toBeLessThan(prop.z)
          expect(Math.sign(station.face)).toBe(-side)
          for (const point of [...station.access, station]) {
            const halfBody = wide ? .85 : .52
            expect((point.x - centre) * side - halfBody).toBeGreaterThan(.55)
          }
        }
      }
    }
  })

  it('leaves the regulars their places and keeps all four guest seats accessible', () => {
    const seats=all.filter(s=>s.kind==='drink' && !s.resident)
    expect(seats).toHaveLength(4)
    const full=assignStations(heroes,0,all)
    for (const s of full.values()) expect(s?.resident).toBeFalsy()
    for (const guest of seats) {
      expect(guest.z).toBeLessThan(RENDER.yard.kerbZ)
      for (const other of all.filter(s=>s.kind==='drink' && s!==guest))
        expect(Math.hypot(other.x-guest.x,other.z-guest.z)).toBeGreaterThan(.52)
    }
  })

  it('never gives two heroes the same station', () => {
    for (let t = 0; t < 40; t++) {
      const got = assignStations(heroes, t * 37_000, all)
      const ids = [...got.values()].filter((s) => s !== null).map((s) => s?.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(got.size).toBe(heroes.length)
    }
  })

  it('only uses open stations, and loiters when none is open', () => {
    const noTavern = all.filter((s) => s.building !== 'tavern')
    for (let t = 0; t < 20; t++) {
      for (const station of assignStations(heroes, t * 51_000, noTavern).values()) expect(station?.kind).not.toBe('drink')
    }
    for (const station of assignStations(heroes, 5, []).values()) expect(station).toBeNull()
  })

  it('lets a hero on their way keep the station they are walking to', () => {
    const target = all[2]
    const got = assignStations(heroes, 123_456, all, new Map([['h9', target.id]]))
    expect(got.get('h9')?.id).toBe(target.id)
    const others = [...got.entries()].filter(([id]) => id !== 'h9').map(([, s]) => s?.id)
    expect(others).not.toContain(target.id)
  })

  it('changes who is where over time', () => {
    const first = assignStations(heroes, 0, all)
    const moved = [100, 200, 300, 400].some((t) => heroes.some((h) => assignStations(heroes, t * 60_000, all).get(h.id)?.id !== first.get(h.id)?.id))
    expect(moved).toBe(true)
  })
})

describe('routes', () => {
  const all = buildStations()
  const [a, b] = [all[0], all[all.length - 1]]

  it('leaves the yard by its kerb, walks the lane, and enters the next yard', () => {
    const path = routeBetween({ x: a.x, z: a.z }, a.access, { x: b.x, z: b.z }, b.access)
    expect(path[0]).toEqual({ x: a.x, z: a.z })
    expect(path[path.length - 1]).toEqual({ x: b.x, z: b.z })
    expect(path.some((p) => p.z === RENDER.yard.laneZ)).toBe(true)
    expect(pathLength(path)).toBeGreaterThan(Math.abs(a.x - b.x))
  })

  it('skips repeated points', () => {
    const spot = loiterSpots()[0]
    const path = routeBetween(spot, [], spot, [])
    for (let i = 1; i < path.length; i++) expect(path[i]).not.toEqual(path[i - 1])
  })
})

describe('the cellar stair', () => {
  const stair = cellarStair()

  it('drops one riser per tread, level on each, ending at full depth', () => {
    expect(stairDrop(stair, 0)).toBe(0)
    expect(stairDrop(stair, 1)).toBeCloseTo(stair.steps * stair.riser)
    let last = 0
    for (let u = 0; u <= 1; u += 0.01) {
      const d = stairDrop(stair, u)
      expect(d).toBeGreaterThanOrEqual(last - 1e-9)
      last = d
    }
    expect(stairDrop(stair, 0.5 / stair.steps)).toBeCloseTo(stair.riser)
  })

  it('walks a hero out, down the steps into the dark, and hides them at the bottom', () => {
    const route = routeToStair(loiterSpots()[0], [])
    let lastY = 0
    let lastDark = 0
    let lastZ = Infinity
    for (let t = 0; t <= 1; t += 0.02) {
      const p = stairWalk(route, t, true, 0)
      expect(p.y).toBeLessThanOrEqual(lastY + 1e-9)
      expect(p.dark).toBeGreaterThanOrEqual(lastDark - 1e-9)
      if (p.x === stair.x && p.z <= stair.headZ) expect(p.z).toBeLessThanOrEqual(lastZ + 1e-9)
      lastY = p.y
      lastDark = p.dark
      lastZ = p.z
    }
    expect(stairWalk(route, 0, true, 0).y).toBe(0)
    expect(stairWalk(route, 0.5, true, 0).y).toBe(0)
    const end = stairWalk(route, 1, true, 0)
    expect(end.hidden).toBe(true)
    expect(end.dark).toBe(1)
    expect(stairWalk(route, 0.9, true, 0).y).toBeLessThan(-0.1)
  })

  it('climbs back up the same way on the walk home, ending on the street where the route began', () => {
    const route = routeToStair(loiterSpots()[1], [])
    const foot = stairWalk(route, 0, false, 0)
    expect(foot.y).toBeLessThan(-stair.steps * stair.riser * 0.8)
    const home = stairWalk(route, 1, false, 0)
    expect(home.y).toBe(0)
    expect(home.x).toBeCloseTo(loiterSpots()[1].x)
    expect(home.z).toBeCloseTo(loiterSpots()[1].z)
  })

  it('keeps the feet above the trench floor', () => {
    expect(RENDER.stair.steps * RENDER.stair.riser).toBeGreaterThan(0.8)
  })
})

describe('activity clips in time', () => {
  it('holds the strike pose through the hit-stop, then carries on', () => {
    const hit = (HAMMER.hitAt ?? 0) * HAMMER.seconds
    const stop = HAMMER.hitStop ?? 0
    expect(activityPhase(HAMMER, hit - 0.01).since).toBe(-1)
    expect(activityPhase(HAMMER, hit + stop / 2).u).toBe(HAMMER.hitAt)
    expect(activityPhase(HAMMER, hit + stop / 2).since).toBeGreaterThan(0)
    expect(activityPhase(HAMMER, hit + stop + 0.2).u).toBeGreaterThan(HAMMER.hitAt ?? 0)
  })

  it('loops plain clips', () => {
    expect(activityPhase(STIR, 0).u).toBe(0)
    expect(activityPhase(STIR, STIR.seconds * 3.25).u).toBeCloseTo(0.25)
    expect(activityPhase(STIR, -STIR.seconds * 0.25).u).toBeCloseTo(0.75)
  })
})
