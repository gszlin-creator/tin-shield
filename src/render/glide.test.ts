import { levelAt } from './kesh/route'
import { RENDER } from './config'
import { OrthographicCamera, Vector3 } from 'three'
import { StreetCamera, streetStops } from './camera'
import { describe, expect, it, vi } from 'vitest'
import { framing, Glide, swipeStep, type Stop } from './glide'

const stops: Stop[] = [{ id: 'square', x: -4 }, { id: 'guild', x: 2 }, { id: 'tavern', x: 8 }]

describe('street compositions', () => {
  it('ignores small and vertical gestures', () => {
    expect([swipeStep(8, 1), swipeStep(55, 60), swipeStep(-45, 4), swipeStep(90, 0)]).toEqual([0, 0, 1, -1])
  })

  it('moves one stop in 400ms and removes blur even on a dropped frame', () => {
    const ride = new Glide(stops, 'guild')
    ride.step(1, 50, false)
    ride.tick(250)
    expect(ride.current.x).toBe(5)
    expect(ride.blur).toBeGreaterThan(0)
    ride.tick(450)
    expect(ride.current.x).toBe(8)
    expect(ride.blur).toBe(0)
    ride.step(1, 600, false)
    ride.tick(800)
    expect(ride.blur).toBe(0)
    ride.focus('guild', 900, false)
    ride.tick(5000)
    expect(ride.current.x).toBe(2)
    expect(ride.blur).toBe(0)
  })

  it('reverses from the displayed pose and honours reduced motion', () => {
    const ride = new Glide(stops, 'guild')
    ride.step(-1, 0, false)
    ride.tick(150)
    const before = ride.current
    ride.step(1, 150, false)
    expect(ride.current).toEqual(before)
    ride.tick(550)
    expect(ride.current.x).toBe(2)
    ride.step(-1, 600, true)
    expect(ride.current.x).toBe(-4)
    expect(ride.blur).toBe(0)
  })
})

describe('street viewport fit', () => {
  it('retains the full scene width and enough height for the street at every aspect', () => {
    for (const aspect of [320 / 880, 390 / 780, 466 / 480, 626 / 830, 534 / 626, 1, 1.5, 2.4]) {
      const { width, height } = framing(aspect)
      expect(width).toBeGreaterThan(8.96)
      expect(height).toBeGreaterThanOrEqual(RENDER.glide.minHeight)
      expect(width/height).toBeCloseTo(aspect)
    }
  })
})

it('crosses the mill without dollying or bobbing', () => {
  const ride = new Glide(streetStops(), 'alchemist')
  const start = ride.current
  for (const t of [0, 400]) {
    ride.step(1,t,false)
    for (const dt of [100,200,300,400]) {
      ride.tick(t+dt)
      expect(ride.current.z).toBe(start.z)
      expect(ride.current.y).toBe(start.y)
      expect(ride.current.x).toBeGreaterThan(start.x)
    }
  }
})

it('keeps the painted horizon and verticals stable at every stop and during swipes', () => {
  const route = streetStops()
  const camera = new OrthographicCamera()
  const direction = new Vector3()
  const canvas = Object.assign(new EventTarget(), { style: {}, dataset: {} }) as HTMLCanvasElement
  let now = 0
  vi.stubGlobal('location', { search: '?cam=' + route[0].x })
  vi.stubGlobal('window', Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }) }))
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now)
  const view = new StreetCamera(canvas, camera, () => undefined, () => undefined)
  try {
    for (const [i, stop] of route.entries()) {
      now = i * 500
      if (i) view.nudge(1)
      for (const t of [0, 100, 200, 300, 400]) {
        now = i * 500 + t
        view.tick()
        view.aim()
        camera.getWorldDirection(direction)
        const project = (z:number) => new Vector3(stop.x,0,z).project(camera).x
        expect(project(0)).toBeCloseTo(project(9))
        expect(direction.x).toBeCloseTo(0)
        expect(direction.y).toBeCloseTo(-Math.sin(RENDER.camera.pitchDeg * Math.PI / 180))
        expect(direction.z).toBeLessThan(0)
      }
      expect(view.cam).toBeCloseTo(stop.x)
    }
  } finally {
    view.destroy()
    clock.mockRestore()
    vi.unstubAllGlobals()
  }
})

it('keeps the guild chimneys and the street below the stairs in frame on short screens', () => {
  const pose = new Glide(streetStops(), 'guild').current
  const base = levelAt(pose.x)
  const pitch = RENDER.camera.pitchDeg * Math.PI / 180
  for (const aspect of [390/844, 1, 1.5, 2.4]) {
    const { width, height } = framing(aspect)
    const { distance } = RENDER.camera
    const camera = new OrthographicCamera(-width/2,width/2,height/2,-height/2)
    camera.position.set(pose.x,pose.y+distance*Math.sin(pitch),pose.z+distance*Math.cos(pitch))
    camera.lookAt(pose.x,pose.y,pose.z)
    camera.updateMatrixWorld()
    expect(new Vector3(pose.x,base+9,.58).project(camera).y).toBeLessThan(.85)
    expect(new Vector3(pose.x,base,RENDER.yard.laneZ+1.26).project(camera).y).toBeGreaterThan(-.8)
  }
})
