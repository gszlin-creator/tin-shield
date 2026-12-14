import { levelAt } from './kesh/route'
import { RENDER } from './config'

const spec = RENDER.glide
export type SceneId = keyof typeof spec.offset
export type Stop = { id: SceneId; x: number }
type Pose = { x: number; y: number; z: number }

// A fixed screen scale across all stops, including the river.
export function framing(aspect: number) {
  const height = Math.max(spec.minHeight, RENDER.camera.spanPhone * spec.zoomOut / aspect)
  return { width: height * aspect, height }
}

function pose(stop: Stop): Pose {
  return { x: stop.x, y: spec.targetY + levelAt(stop.x), z: spec.targetZ }
}

export function swipeStep(dx: number, dy: number): number {
  return Math.abs(dx) >= spec.swipePx && Math.abs(dx) > Math.abs(dy) ? -Math.sign(dx) : 0
}

/** Time-based so the ride lasts equally long on a 30 or 120 Hz phone. */
export class Glide {
  private index: number
  private from: Pose
  private to: Pose
  private start = -Infinity
  current: Pose
  blur = 0

  constructor(private readonly stops: Stop[], initial: SceneId) {
    this.index = Math.max(0, stops.findIndex(s => s.id === initial))
    this.current = this.from = this.to = pose(stops[this.index])
  }

  get destination(): SceneId { return this.stops[this.index].id }

  step(direction: number, now: number, reduced: boolean): void {
    const i = Math.max(0, Math.min(this.stops.length - 1, this.index + Math.sign(direction)))
    this.focus(this.stops[i].id, now, reduced)
  }

  focus(id: SceneId, now: number, reduced: boolean): void {
    const i = this.stops.findIndex(stop => stop.id === id)
    if (i < 0 || i === this.index) return
    this.index = i
    this.from = this.current
    this.to = pose(this.stops[i])
    // Jump over distant stops when a menu selects a building across town.
    this.start = reduced || Math.abs(this.from.x - this.to.x) > RENDER.camera.spanWide ? -Infinity : now
    this.tick(now)
  }

  tick(now: number): void {
    const t = Math.max(0, (now - this.start) / spec.durationMs)
    if (t >= 1) {
      this.current = this.to
      this.blur = 0
      return
    }
    const p = t * t * (3 - 2 * t)
    const mix = (a: number, b: number) => a + (b - a) * p
    this.current = {
      x: mix(this.from.x, this.to.x),
      y: mix(this.from.y, this.to.y),
      z: mix(this.from.z, this.to.z),
    }
    this.blur = 4 * t * (1 - t) * spec.blurWidth
  }
}
