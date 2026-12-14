import { CANAL } from './buildings'
import { Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { Avoidance, type Walker } from './avoid'
import { RENDER } from './config'
import { groundHeight } from './ground'
import { cellarStair, loiterSpots, routeToStair, stairWalk } from './layout'

function walker(id: string, x: number, z: number, free = true): Walker {
  const root = new Object3D()
  root.position.set(x, 0, z)
  return { id, root, free, radius: 0.3, ground: false }
}

describe('walker avoidance', () => {
  it('splits two walkers heading at each other onto opposite sides, and eases them back once past', () => {
    const av = new Avoidance()
    const a = walker('a', 5, 4.75)
    const b = walker('b', 5.2, 4.75)
    for (let i = 0; i < 60; i++) {
      a.root.position.set(5, 0, 4.75)
      b.root.position.set(5.2, 0, 4.75)
      av.step([a, b], 16)
    }
    expect(Math.abs(a.root.position.z - b.root.position.z)).toBeGreaterThan(0.4)
    expect(Math.abs(a.root.position.z - 4.75)).toBeLessThanOrEqual(RENDER.avoid.maxZ + 0.3 + 1e-6)
    for (let i = 0; i < 200; i++) {
      a.root.position.set(5, 0, 4.75)
      b.root.position.set(9, 0, 4.75)
      av.step([a, b], 16)
    }
    expect(a.root.position.z).toBeCloseTo(4.75, 2)
  })

  it('goes round a figure standing on its mark without moving it', () => {
    const av = new Avoidance()
    const walk = walker('w', 3, 4.8)
    const stand = walker('s', 3.1, 4.75, false)
    for (let i = 0; i < 80; i++) {
      walk.root.position.set(3, 0, 4.8)
      stand.root.position.set(3.1, 0, 4.75)
      av.step([walk, stand], 16)
    }
    expect(stand.root.position.z).toBe(4.75)
    expect(Math.hypot(walk.root.position.x - 3.1, walk.root.position.z - 4.75)).toBeGreaterThan(0.5)
  })
})

describe('big bodies', () => {
  it('gives a stonebound room to pass a human in the same lane', () => {
    const av = new Avoidance()
    const big = { ...walker('big', 6, 5), radius: RENDER.avoid.radii.stonebound }
    const small = { ...walker('small', 6.3, 5), radius: RENDER.avoid.radii.human }
    for (let i = 0; i < 120; i++) {
      big.root.position.set(6, 0, 5)
      small.root.position.set(6.3, 0, 5)
      av.step([big, small], 16)
    }
    const apart = Math.hypot(big.root.position.x - small.root.position.x, big.root.position.z - small.root.position.z)
    expect(apart).toBeGreaterThan((RENDER.avoid.radii.stonebound + RENDER.avoid.radii.human) * 0.95)
  })
})

describe('ground height', () => {
  it('tracks the paving and the raised crown of the bridge', () => {
    const c = RENDER.canal
    const mid = (CANAL.x0 + CANAL.x1) / 2
    const z = (c.bridgeZ0 + c.bridgeZ1) / 2
    const crown = c.deckY + .04 + c.hump
    expect(groundHeight(mid, z)).toBeCloseTo(crown)
    expect(groundHeight(mid, c.bridgeZ1 + .1)).toBe(RENDER.kesh.pavingY)
    for (let i = 0; i < 400; i++) {
      const x = 2 + i * .07
      const height = groundHeight(x, z)
      if (Math.abs(x - mid) > c.width / 2 + .3) {
        expect(height).toBe(RENDER.kesh.pavingY)
      } else {
        expect(height).toBeGreaterThanOrEqual(c.deckY + .04)
        expect(height).toBeLessThanOrEqual(crown)
        expect(height).toBeCloseTo(groundHeight(2 * mid - x, z))
      }
    }
  })
})

describe('a party on the stair', () => {
  const stair = cellarStair()
  const route = routeToStair(loiterSpots()[0], [])
  it('goes down in single file, a body apart, and is all out of sight when the march ends', () => {
    const count = 4
    for (let t = 0; t <= 1; t += 0.02) {
      const spots = Array.from({ length: count }, (_, i) => stairWalk(route, t, true, i, count))
      for (let i = 1; i < count; i++) {
        const gap = Math.hypot(spots[i - 1].x - spots[i].x, spots[i - 1].z - spots[i].z)
        if (!spots[i - 1].hidden && !spots[i].hidden && spots[i].z !== route[0].z) expect(gap).toBeGreaterThan(0.2)
      }
      void stair
    }
    for (let i = 0; i < count; i++) expect(stairWalk(route, 1, true, i, count).hidden).toBe(true)
  })
  it('comes up with the leader first and the rest still below until it is their turn', () => {
    const lead = stairWalk(route, 0.95, false, 0, 4)
    const last = stairWalk(route, 0.95, false, 3, 4)
    expect(lead.y).toBeGreaterThan(last.y - 1e-9)
  })
})
