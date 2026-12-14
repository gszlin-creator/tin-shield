import { levelAt } from './kesh/route'
import { OrthographicCamera, Raycaster, Vector2, Vector3, Plane } from 'three'
import type { BuildingId } from '../data/buildings'
import { framing, Glide, swipeStep, type Stop } from './glide'
import { CANAL, PLOTS } from './buildings'
import { RENDER } from './config'

export function streetStops(): Stop[] {
  const left = PLOTS[0].x - RENDER.edges.leftPad
  const stops: Stop[] = [
    { id: 'west', x: left + RENDER.camera.gateView },
    { id: 'square', x: left + RENDER.edges.square.fx },
  ]
  for (const plot of PLOTS) {
    stops.push({ id: plot.id, x: plot.x + plot.w / 2 + RENDER.glide.offset[plot.id] })
    if (plot.id === RENDER.canal.after) stops.push({ id: 'canal', x: (CANAL.x0 + CANAL.x1) / 2 })
  }
  const last = PLOTS[PLOTS.length - 1]
  stops.push({ id: 'east', x: last.x + last.w + RENDER.edges.rightPad - RENDER.camera.gateView })
  return stops
}

export class StreetCamera {
  cam: number
  private readonly glide: Glide
  private pointerId = -1
  private wheelAt = -Infinity
  private wheelSum = 0
  private wheelFired = false
  private get reduced(): boolean { return window.matchMedia('(prefers-reduced-motion: reduce)').matches }
  get blur(): number { return this.glide.blur }
  private dragging = false
  private moved = false
  private downX = 0
  private downY = 0
  cssW = 1
  cssH = 1
  private readonly raycaster = new Raycaster()
  private readonly pointer = new Vector2()
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0)
  private readonly hit = new Vector3()

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly camera: OrthographicCamera,
    private readonly onSelect: (id: BuildingId) => void,
    private readonly pickModel: (ray: Raycaster) => BuildingId | undefined,
  ) {
    const params = new URLSearchParams(location.search)
    const start = Number(params.get('cam'))
    const stops = streetStops()
    const initial = params.has('cam') && Number.isFinite(start)
      ? stops.reduce((a, b) => Math.abs(b.x - start) < Math.abs(a.x - start) ? b : a).id
      : 'guild'
    this.glide = new Glide(stops, initial)
    this.cam = this.glide.current.x
    canvas.style.touchAction = 'none'
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('pointermove', this.move)
    canvas.addEventListener('wheel', this.wheel, { passive: false })
    window.addEventListener('pointerup', this.up)
    window.addEventListener('pointercancel', this.up)
  }

  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.down)
    this.canvas.removeEventListener('pointermove', this.move)
    this.canvas.removeEventListener('wheel', this.wheel)
    window.removeEventListener('pointerup', this.up)
    window.removeEventListener('pointercancel', this.up)
  }

  tick(): void {
    this.glide.tick(performance.now())
    this.cam = this.glide.current.x
    if (this.canvas.dataset.scene !== this.glide.destination) this.canvas.dataset.scene = this.glide.destination
  }

  nudge(dir: number): void {
    this.glide.step(dir, performance.now(), this.reduced)
  }

  focus(id: BuildingId): void {
    this.glide.focus(id, performance.now(), this.reduced)
  }

  aim(): void {
    const { z: targetZ } = this.glide.current
    const el = RENDER.camera.pitchDeg * Math.PI / 180
    const { width, height } = framing(this.cssW / this.cssH)
    const { distance } = RENDER.camera
    const targetY = this.glide.current.y
    this.camera.left = -width / 2
    this.camera.right = width / 2
    this.camera.top = height / 2
    this.camera.bottom = -height / 2
    this.camera.position.set(this.cam, targetY + Math.sin(el) * distance, targetZ + Math.cos(el) * distance)
    this.camera.lookAt(this.cam, targetY, targetZ)
    this.camera.updateProjectionMatrix()
  }

  private down = (event: PointerEvent): void => {
    if (this.dragging || !event.isPrimary || event.button !== 0) return
    this.pointerId = event.pointerId
    this.dragging = true
    this.moved = false
    this.downX = event.clientX
    this.downY = event.clientY
    this.canvas.setPointerCapture?.(event.pointerId)
  }

  private move = (event: PointerEvent): void => {
    if (!this.dragging || event.pointerId !== this.pointerId) return
    if (Math.abs(event.clientX - this.downX) > RENDER.camera.dragSlop || Math.abs(event.clientY - this.downY) > RENDER.camera.dragSlop) {
      this.moved = true
    }
  }

  private up = (event: PointerEvent): void => {
    if (!this.dragging || event.pointerId !== this.pointerId) return
    this.dragging = false
    if (event.type === 'pointercancel') return
    const dx = event.clientX - this.downX
    const dy = event.clientY - this.downY
    const step = swipeStep(dx, dy)
    if (step) return this.nudge(step)
    if (Math.max(Math.abs(dx), Math.abs(dy)) > RENDER.camera.dragSlop || this.glide.blur > 0) return
    if (this.moved) return
    if(this.glide.destination==='west'||this.glide.destination==='east') return this.onSelect('gate')
    const rect = this.canvas.getBoundingClientRect()
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const id = this.pickModel(this.raycaster)
    if (id) return this.onSelect(id)
    this.ground.constant = -levelAt(this.cam)
    if (!this.raycaster.ray.intersectPlane(this.ground, this.hit)) return
    if (this.hit.z >= RENDER.kesh.basin.near) return
    const pad = RENDER.camera.hitPad
    const plot = PLOTS.find((spot) => this.hit.x >= spot.x - pad && this.hit.x <= spot.x + spot.w + pad)
    if (plot) this.onSelect(plot.id)
  }

  private wheel = (event: WheelEvent): void => {
    event.preventDefault()
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    const now = performance.now()
    if (now - this.wheelAt > RENDER.glide.wheelQuietMs) {
      this.wheelSum = 0
      this.wheelFired = false
    }
    this.wheelAt = now
    this.wheelSum += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.cssW : 1)
    if (!this.wheelFired && Math.abs(this.wheelSum) >= RENDER.glide.wheelPx) {
      this.wheelFired = true
      this.nudge(Math.sign(this.wheelSum))
    }
  }
}
