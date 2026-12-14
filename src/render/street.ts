import { distillery, workshop } from './kesh/workshop'
import { cutout, facade, streetLamp, streetTime, twilight } from './kesh/art'
import { terraces } from './kesh/terraces'
import { levelAt, placeWalker } from './kesh/route'
import { U, type Stamp } from './blocks'
import { foreground } from './kesh/foreground'
import { paving } from './kesh/paving'
import { createGateLight, type GateLight } from './gatelight'
import { Group, OrthographicCamera, Scene, WebGLRenderer } from 'three'
import type { BuildingId } from '../data/buildings'
import type { SeasonId } from '../data/weather'
import { hourOf, seasonOf } from '../sim/time'
import type { GameState } from '../sim/types'
import { stampGroup } from './blocks'
import { CANAL, PLOTS, STREET_END } from './buildings'
import { buildCity, type City } from './city'
import { StreetCamera } from './camera'
import { RENDER, type Look } from './config'
import { Avoidance, type Walker } from './avoid'
import { groundStamps, streetLamps } from './ground'
import { edgeStamps, edgeTrees, streetBounds } from './edges'
import { flicker } from './flames'
import { canalStamps, createCanal, type Canal } from './canal'
import { applyLighting, createLights, isNightHour, type StreetLights } from './lighting'
import { modelEpoch } from './modelFiles'
import { BAKED_YARDS, bargeSpot, yardStamps } from './yards'
import { plotCentre } from './layout'
import { createMotes, stepMotes, type Motes } from './particles'
import { assemblePlots, raisePlots, type PlacedLamp, type PlotNode } from './plots'
import { PostPass } from './post'
import { createRenderer } from './scene'
import { createRegulars, stepHeroes, type HeroActor } from './heroes'
import { createTownsfolk, stepTownsfolk, turnAtGates, type Town } from './townsfolk'

export type { Look } from './config'

/**
 * The street view. It only reads GameState. Input, lighting, models, and
 * people live in the neighbouring modules.
 */
function lifted(stamps: Stamp[]) {
  for (const item of stamps) {
    const x = (item.x + item.w / 2) * U
    item.y += levelAt(x) / U
  }
  return stampGroup(stamps)
}

export class Street {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera: OrthographicCamera
  private readonly view: StreetCamera
  private readonly lights: StreetLights
  private readonly post: PostPass
  private readonly world = new Group()
  private readonly smithy=workshop(true)
  private readonly still=distillery()
  private readonly canal: Canal = createCanal()
  private readonly gateLight: GateLight = createGateLight()
  private slots: { lamp: PlacedLamp | null; fade: number }[] = []
  private wantedLamps = new Set<PlacedLamp>()
  private waterFrozen = false
  private readonly actors = new Group()
  private readonly stepRegulars = createRegulars(this.actors)
  private readonly motes: Motes
  private roots = new Map<BuildingId, PlotNode>()
  private heroActors = new Map<string, HeroActor>()
  private readonly towns: Town[]
  private readonly avoid = new Avoidance()
  private builtKey = ''
  private placedLamps: PlacedLamp[] = []
  private lampNight = false
  private lampCam = Number.NaN
  private city: City | null = null
  private cityKey = ''
  private cssW = 0
  private cssH = 0
  private lastNow = 0
  private fpsFrames = 0
  private panelOpen = false
  private lastDraw = 0
  private lastGov = 0
  private govStamp = 0
  private avgMs = 16
  private tier = 0
  private tierAt = 0
  private calm: number = RENDER.perf.calmMs
  private shadowTick = 0
  private fpsStamp = 0

  constructor(canvas: HTMLCanvasElement, onSelect: (id: BuildingId) => void) {
    const look = detectLook()
    const shadows = look === 'full' && new URLSearchParams(location.search).get('shadow') !== '0'
    canvas.style.imageRendering = 'pixelated'
    this.renderer = createRenderer(canvas, false, shadows)
    this.camera = new OrthographicCamera(-1, 1, 1, -1, RENDER.camera.near, RENDER.camera.far)
    this.scene.add(this.world, this.actors, this.canal.group, this.gateLight.group)
    this.lights = createLights(this.scene)
    this.post = new PostPass(this.renderer, look)
    this.motes = createMotes(look === 'full' ? RENDER.fullMoteCount : RENDER.lightMoteCount)
    this.scene.add(this.motes.points)
    this.towns = createTownsfolk()
    this.view = new StreetCamera(canvas, this.camera, onSelect, ray => {
      // Ground projection alone misses upper storeys in an oblique view.
      let nearest = Infinity
      let picked: BuildingId | undefined
      for (const [id, root] of this.roots) {
        const hit = ray.intersectObject(root.model, true)[0]
        if (hit && hit.distance < nearest) {
          nearest = hit.distance
          picked = id
        }
      }
      return picked
    })
    this.resize()
  }

  destroy(): void {
    this.view.destroy()
    this.post.dispose()
    this.renderer.dispose()
  }

  setLook(look: Look): void {
    try {
      localStorage.setItem(RENDER.lookKey, look)
    } catch {
      /* private mode */
    }
    this.post.setLook(look)
    this.renderer.shadowMap.enabled = look === 'full'
    this.scene.traverse((node) => {
      const mat = (node as { material?: { needsUpdate: boolean } | { needsUpdate: boolean }[] }).material
      if (Array.isArray(mat)) mat.forEach((m) => (m.needsUpdate = true))
      else if (mat) mat.needsUpdate = true
    })
    this.builtKey = ''
    this.cssW = 0
    this.resize()
  }

  lookMode(): Look {
    return this.post.look
  }

  postReport(): string {
    return this.post.report()
  }

  /** One pixel grid for the entire scene, independent of the screen's native DPR. */
  private pixelRatio(width: number, height: number): number {
    const k = RENDER.kesh
    const visibleHeight = Math.max(RENDER.glide.minHeight, RENDER.camera.spanPhone * RENDER.glide.zoomOut * height / width)
    const native = k.pixelsPerUnit * visibleHeight / height
    // Preserve the shared art grid on dense phones even after a slow frame.
    const floor = this.post.look === 'full' ? Math.min(1, Math.max(k.minRatio, native)) : .68
    return Math.max(floor, Math.min(k.maxRatio, window.devicePixelRatio || 1, native) * RENDER.perf.scales[this.tier])
  }

  resize(): void {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const width = Math.max(1, rect.width)
    const height = Math.max(1, rect.height)
    const ratio = this.pixelRatio(width, height)
    if (width === this.cssW && height === this.cssH && ratio === this.renderer.getPixelRatio()) return
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.view.cssW = width
    this.view.cssH = height
    this.view.aim()
    this.cssW = width
    this.cssH = height
    this.post.resize(Math.floor(width * ratio), Math.floor(height * ratio))
  }

  focus(id: BuildingId): void {
    this.view.focus(id)
  }

  nudge(dir: number): void {
    this.view.nudge(dir)
  }

  /** Pace the street independently of the small dungeon canvas. */
  setPanelOpen(open: boolean): void {
    this.panelOpen = open
  }

  frame(state: GameState, now: number): boolean {
    const flare = state.parties.some(p => p.flare)
    if (flare && this.lastDraw && now - this.lastDraw < 1000 / RENDER.perf.flareFps - 2) return false
    if (this.panelOpen && this.lastDraw) {
      const since = now - this.lastDraw
      const gap = 1000 / RENDER.perf.panelFps - 2
      if (since < gap) return false
    }
    this.lastDraw = now
    if (flare) this.lastGov = 0
    else this.govern(now)
    this.paint(state, now)
    return true
  }

  /** Quality governor: steps the render scale down when frames run long, and back up after a long calm. */
  private govern(now: number): void {
    const P = RENDER.perf
    if (this.lastGov) {
      const dt = Math.min(250, now - this.lastGov)
      this.avgMs += (dt - this.avgMs) * 0.08
    }
    this.lastGov = now
    if (now - this.govStamp < P.govEveryMs) return
    this.govStamp = now
    const target = this.panelOpen ? 1000 / P.panelFps : 1000 / 50
    let next = this.tier
    if (this.avgMs > target * P.slowFactor && next < P.scales.length - 1) {
      next += 1
      // Stepping back up too soon would flap: each time a step up is reverted, wait twice as long.
      if (now - this.tierAt < this.calm) this.calm = Math.min(this.calm * 2, 160000)
    } else if (this.avgMs < target * P.fastFactor && next > 0 && now - this.tierAt > this.calm) next -= 1
    if (next !== this.tier) {
      this.tier = next
      this.tierAt = now
      this.cssW = 0
      this.renderer.domElement.dataset.tier = String(this.tier)
    }
  }

  private paint(state: GameState, now: number): void {
    const dt = this.lastNow ? Math.min(RENDER.camera.maxDt, now - this.lastNow) : RENDER.camera.defaultDt
    this.lastNow = now
    this.view.tick()
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (Math.abs(rect.width - this.cssW) > 1 || Math.abs(rect.height - this.cssH) > 1) this.resize()
    const hour = hourOf(state.timeMs)
    const season = seasonOf(state.timeMs)
    const night = isNightHour(hour)
    this.ensureWorld(state, night, season)
    this.syncCity(night)
    this.aimLamps()
    this.stepRegulars(state, dt)
    stepHeroes(this.actors, this.heroActors, state, dt)
    stepTownsfolk(this.towns, dt, this.actors)
    const walkers = this.walkers()
    this.avoid.step(walkers, dt)
    for (const walker of walkers) if (walker.root.visible) placeWalker(walker.root.position)
    turnAtGates(this.towns)
    applyLighting(this.lights, this.renderer, this.scene, hour, season, state.weather, night, this.city, this.view.cam)
    this.post.setHaze(this.lights.fog.color.getHex())
    stepMotes(this.motes, state, dt, night, this.view.cam)
    streetTime.value=now/1000
    if(this.still.group.parent) this.still.step(streetTime.value)
    twilight.value=Math.max(0,Math.min(1,Math.abs(hour-12)-5.5))
    this.canal.step(now / 1000, night, this.waterFrozen)
    this.gateLight.step(now / 1000, night)
    this.flickerLamps(now / 1000, dt)
    this.view.aim()
    if (this.city) {
      for (const layer of this.city.layers) layer.group.position.x = this.view.cam * layer.lag
      this.city.sky.position.x = this.view.cam
    }
    this.renderer.info.autoReset = false
    this.renderer.info.reset()
    // The sun's shadow map follows the camera; redrawing it every frame doubled the street's triangles.
    this.shadowTick += 1
    this.renderer.shadowMap.needsUpdate = this.shadowTick === 1 || this.view.blur > 0 || this.shadowTick % RENDER.perf.shadowEvery === 0
    this.post.render(this.scene, this.camera, this.view.blur, levelAt(this.view.cam))
    this.renderer.domElement.dataset.glide = this.view.blur ? 'moving' : 'still'
    this.renderer.domElement.dataset.calls = String(this.renderer.info.render.calls)
    this.renderer.domElement.dataset.tris = String(this.renderer.info.render.triangles)
    this.renderer.domElement.dataset.art = 'ready'
    this.renderer.domElement.dataset.cam = this.view.cam.toFixed(3)
    this.noteFps(now)
  }

  /** Everyone who walks the street, heroes and villagers alike, for the sidestep pass. */
  private walkers(): Walker[] {
    const out: Walker[] = []
    for (const [id, actor] of this.heroActors) out.push({ id: `h:${id}`, root: actor.figure.root, free: actor.free, ground: actor.ground, radius: RENDER.avoid.radii[actor.species] })
    this.towns.forEach((town, i) => out.push({ id: `t:${i}`, root: town.figure.root, free: true, ground: true, radius: RENDER.avoid.radii[town.species] }))
    return out
  }

  private ensureWorld(state: GameState, night: boolean, season: SeasonId): void {
    const wet = state.weather === 'rain' || state.weather === 'storm'
    const snowy = state.weather === 'snow'
    const parts = PLOTS.map((plot) => {
      const built = state.buildings[plot.id]
      return `${plot.id}:${built.level}:${built.upgradingTo}`
    }).join(',')
    const key = `${parts}|${state.quay.cleared}|${state.stats.rue}|${night ? 1 : 0}|${season}|${wet ? 1 : 0}|${snowy ? 1 : 0}|${state.innName}|${modelEpoch()}`
    if (key === this.builtKey) {
      raisePlots(this.roots, state)
      return
    }
    this.builtKey = key
    this.world.clear()
    this.world.add(paving(wet || night, snowy), foreground(), terraces())
    const foundation = stampGroup(groundStamps())
    foundation.position.y = -2.8
    this.world.add(foundation)
    const { left, right } = streetBounds()
    this.world.add(lifted(edgeStamps(season, snowy, night, true, true)))
    for (const t of edgeTrees()) {
      const tree=cutout('tree',2.94*t.size)
      tree.position.set(t.x,levelAt(t.x)+.1,t.x>right-1?-1.24:t.z)
      this.world.add(tree)
    }
    const fountain=cutout('fountain',3.55)
    fountain.position.set(left+RENDER.edges.square.fx,levelAt(left)+.1,RENDER.edges.square.fz)
    this.world.add(fountain)
    for (const side of [-1,1]) {
      const x=fountain.position.x+side*2.56
      const seat=cutout('bench',1.23)
      seat.position.set(x,levelAt(x)+.1,1.27)
      const lamp=streetLamp(2.65)
      lamp.position.set(x+side*.78,levelAt(x)+.1,1.04)
      this.world.add(seat,lamp)
    }
    for (const [x,z,h] of [[left-5.3,.3,4.9],[left-4.3,6.15,4.1],[right-3,-2.5,4.5],[right+4,.22,5.1],[left+.42,-.38,5.4],[left+4,-2.8,4.3],[left+7,-1.2,3.7]]) {
      const home=facade(z < -2?'red':'homes',h).root
      home.position.set(x,levelAt(x)+RENDER.kesh.pavingY,z)
      this.world.add(home)
    }
    this.world.add(stampGroup(canalStamps()))
    this.waterFrozen = snowy
    const placed = assemblePlots(this.world, state)
    this.roots = placed.roots
    const posts = streetLamps(night)
    for (const p of posts.lamps) {
      const lamp=streetLamp(2.9)
      lamp.position.set(p.x,levelAt(p.x)+.1,p.z)
      this.world.add(lamp)
    }
    const standing = new Set(PLOTS.filter((plot) => state.buildings[plot.id].level > 0 && state.buildings[plot.id].upgradingTo === 0).map((plot) => plot.id))
    const bakedYards = new Set(BAKED_YARDS)
    for (const id of bakedYards) {
      if (!standing.has(id)) continue
      const x=plotCentre(id)
      if (id==='tavern') {
        for (const dx of RENDER.yard.tables) {
          const table=cutout('bench',1.43)
          table.position.set(x+dx,levelAt(x)+.1,RENDER.yard.tableZ)
          this.world.add(table)
        }
      } else {
        const prop=id==='forge'?this.smithy:this.still.group
        prop.position.set(x,levelAt(x)+.1,RENDER.yard.workshop[id==='forge'?'forge':'alchemist'].z)
        this.world.add(prop)
      }
    }
    for (const plot of PLOTS) {
      if (!standing.has(plot.id) || plot.id==='gate') continue
      const x=plot.x+.42
      const prop=cutout(plot.id==='guild'||plot.id==='forge'?'crates':'flowers',.91)
      prop.position.set(x,levelAt(x)+.1,1.07)
      this.world.add(prop)
    }
    if(state.stats.rue) {
      const rue=cutout('flowers',1.18)
      const x=plotCentre('alchemist')
      rue.position.set(x+.92,levelAt(x)+.1,1.32)
      this.world.add(rue)
    }
    const yards = yardStamps(standing,true,bakedYards,true)
    const at=bargeSpot()
    for (const [x,z,h] of [[at.x,at.z,1.48],[at.x-1.55,RENDER.kesh.basin.near+2.23,2.04]]) {
      const boat=cutout('boat',h)
      boat.position.set(x,at.y,z)
      this.world.add(boat)
    }
    const milestones = [
      ['boat',1.76,at.x+1.72,at.y,RENDER.kesh.basin.near+1.95],
      ['lamp',1.62,CANAL.x0-.38,RENDER.quay.height+.09,2.45],
      ['crates',1.02,CANAL.x0-.52,RENDER.quay.height+.09,1.08],
      ['flowers',.86,CANAL.x0-1.36,RENDER.quay.height+.09,2.66],
    ] as const
    for(const [sprite,height,x,y,z] of milestones.slice(0,state.quay.cleared)) {
      const prop=cutout(sprite,height)
      prop.position.set(x,y,z)
      this.world.add(prop)
    }
    this.world.add(lifted(yards.stamps))
    const raised = <T extends {x:number; y:number; z:number}>(p:T) => ({ ...p, y:p.y+levelAt(p.x) })
    this.placedLamps = [...placed.lamps, ...posts.lamps.map(raised), ...yards.lamps.map(raised)]
    this.lampNight = night

    this.lampCam = Number.NaN
    this.slots = []
    this.wantedLamps = new Set()
    raisePlots(this.roots, state)
  }

  /**
   * Point lights are few, so they go to the lamps nearest the middle of the screen. A light keeps its lamp while
   * that lamp stays among the nearest; when the camera pans on, the old light fades out and the new lamp's light
   * fades in on a freed slot, so lamps never switch on or off in one frame (that read as a flash of the whole street).
   */
  private aimLamps(): void {
    const cam = this.view.cam
    if (Math.abs(cam - this.lampCam) < RENDER.lampReaim) return
    this.lampCam = cam
    const keep = this.post.look === 'full' ? RENDER.fullLampKeep : RENDER.lightLampKeep
    const near = [...this.placedLamps].sort((a, b) => Math.abs(a.x - cam) - Math.abs(b.x - cam))
    this.wantedLamps = new Set(near.slice(0, keep))
  }

  /** Fades lamp lights in and out, and gives each a small waver out of step with its neighbours, so the pools breathe like firelight. */
  private flickerLamps(seconds: number, dt: number): void {
    const sway = RENDER.flames.lightSway
    const step = dt / RENDER.lampFadeMs
    const gain = this.lampNight ? RENDER.lampGain.night : RENDER.lampGain.day
    const slots = this.lights.lamps
    while (this.slots.length < slots.length) this.slots.push({ lamp: null, fade: 0 })
    const held = new Set<PlacedLamp>()
    this.slots.forEach((slot, index) => {
      if (!slot.lamp) return
      if (this.wantedLamps.has(slot.lamp)) {
        slot.fade = Math.min(1, slot.fade + step)
        held.add(slot.lamp)
      } else {
        slot.fade = Math.max(0, slot.fade - step)
        if (slot.fade === 0) {
          slot.lamp = null
          slots[index].intensity = 0
        }
      }
    })
    const keep = this.post.look === 'full' ? RENDER.fullLampKeep : RENDER.lightLampKeep
    for (const lamp of this.wantedLamps) {
      if (held.has(lamp)) continue
      const index = this.slots.findIndex((slot, i) => i < keep && !slot.lamp)
      if (index < 0) break
      const light = slots[index]
      this.slots[index] = { lamp, fade: 0 }
      light.color.setHex(lamp.color)
      light.position.set(lamp.x, lamp.y, lamp.z)
      light.distance = lamp.distance
    }
    this.slots.forEach((slot, index) => {
      const light = slots[index]
      if (!slot.lamp) {
        light.intensity = 0
        return
      }
      const phase = slot.lamp.x * 3.7 + slot.lamp.z
      light.intensity = slot.lamp.intensity * gain * slot.fade * (1 + flicker(seconds, phase) * sway)
    })
  }

  private syncCity(night: boolean): void {
    const key = `${night ? 1 : 0}|${this.post.look}|${Math.round(STREET_END)}`
    if (key === this.cityKey && this.city) return
    this.cityKey = key
    if (this.city) this.scene.remove(this.city.root)
    const city = buildCity(STREET_END, night)
    this.scene.add(city.root)
    this.city = city
  }

  private noteFps(now: number): void {
    this.fpsFrames += 1
    if (!this.fpsStamp) this.fpsStamp = now
    if (now - this.fpsStamp < 500) return
    const fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsStamp))
    this.renderer.domElement.dataset.fps = String(fps)
    this.fpsFrames = 0
    this.fpsStamp = now
  }
}

function detectLook(): Look {
  try {
    const saved = localStorage.getItem(RENDER.lookKey) ?? localStorage.getItem('tin-shield-look')
    if (saved === 'full' || saved === 'light') return saved
  } catch {
    /* private mode */
  }
  return 'full'
}
