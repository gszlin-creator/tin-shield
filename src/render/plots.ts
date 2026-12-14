import { levelAt } from './kesh/route'
import { cutout, Mason, tiles } from './kesh/art'
import { house } from './kesh/houses'
import { Vector3, CanvasTexture, Group, Mesh, PlaneGeometry, SRGBColorSpace } from 'three'
import { toonMaterial } from './toon'
import { RUN } from '../data/balance'
import type { BuildingId } from '../data/buildings'
import type { GameState } from '../sim/types'
import { U, stampGroup } from './blocks'
import { FOOT, PLOTS, buildingLamps, plotModel, scaffoldModel } from './buildings'
import { RENDER } from './config'

export interface PlotNode {
  model: Group
  scaffold: Group
}

export interface PlacedLamp {
  x: number
  y: number
  z: number
  color: number
  intensity: number
  distance: number
}

/** Place the artwork, scaffolding and lamps in the same rotated plot frame. */
export function assemblePlots(
  world: Group,
  state: GameState,
): { roots: Map<BuildingId, PlotNode>; lamps: PlacedLamp[] } {
  const roots = new Map<BuildingId, PlotNode>()
  const lamps: PlacedLamp[] = []
  for (const plot of PLOTS) {
    const built = state.buildings[plot.id]
    const rising = built.upgradingTo > 0
    const level = rising ? built.upgradingTo : built.level
    const group = new Group()
    group.position.set(plot.x, level>0 ? RENDER.kesh.pavingY : 0, -RENDER.yard.setBack)
    if (level > 0) group.add(house(plot.id, level, plot.w))
    else {
      // Give the unfinished lot a raised stone perimeter. The dark soil alone
      // reads as a cut through the paving, especially behind the mill.
      const w=FOOT[plot.id].w*U, d=FOOT[plot.id].d*U
      const rim=new Mason()
      const n=Math.ceil(w/.58)
      for(const z of [.12,d]) for(let i=0;i<n;i++) {
        rim.box(tiles.coping,i*w/n,.08,z,w/n-.007,.16,.15,tiles.ashlar)
      }
      for(const x of [0,w-.15]) rim.box(tiles.ashlar,x,.08,d-.15,.15,.16,d-.27)
      const supplies=cutout('crates',1.18)
      supplies.position.set(.72,.19,d-.38)
      const growth=cutout('flowers',.89)
      growth.position.set(w-.69,.19,d-.33)
      group.add(stampGroup(plotModel(plot.id).stamps),rim.finish(),supplies,growth)
    }
    const scaffold = stampGroup(scaffoldModel(plot.id).stamps)
    scaffold.position.set(plot.x, 0, -RENDER.yard.setBack)
    scaffold.visible = rising
    const [depth,turn] = RENDER.terraces.fronts[plot.id]
    const pivot = new Group()
    const centre = plot.x+plot.w/2
    pivot.position.set(centre, levelAt(centre)+(plot.id==='guild'?RENDER.terraces.guildRise+RENDER.terraces.guildCap:0),depth)
    pivot.rotation.y = turn
    group.position.x -= centre
    scaffold.position.x -= centre
    pivot.add(group,scaffold)
    world.add(pivot)
    roots.set(plot.id, { model: group, scaffold })
    for (const lamp of buildingLamps(plot.id, level)) {
      const point = pivot.localToWorld(new Vector3(lamp.x*U-plot.w/2,lamp.y*U,lamp.z*U+RENDER.lanternOut-RENDER.yard.setBack))
      lamps.push({
        x: point.x, y: point.y, z: point.z,
        color: lamp.color,
        intensity: lamp.intensity,
        distance: lamp.distance,
      })
    }
    if (plot.id === 'tavern' && level > 0) pivot.add(signMesh(state.innName, -plot.w/2))
  }
  return { roots, lamps }
}

export function raisePlots(roots: Map<BuildingId, PlotNode>, state: GameState): void {
  for (const plot of PLOTS) {
    const node = roots.get(plot.id)
    if (!node) continue
    const built = state.buildings[plot.id]
    if (built.upgradingTo > 0) {
      const remain = Math.max(0, built.upgradeDoneAt - state.timeMs)
      const t = 1 - Math.min(1, remain / RUN.upgradeMs)
      node.model.scale.y = RENDER.scaffold.min + RENDER.scaffold.span * t
      node.scaffold.visible = true
    } else {
      node.model.scale.y = 1
      node.scaffold.visible = false
    }
  }
}

function signMesh(name: string, plotX: number): Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#3a2618'
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = '#e0c48a'
    ctx.lineWidth = 14
    ctx.strokeRect(16, 16, 480, 224)
    ctx.fillStyle = '#f6edd8'
    ctx.font = '600 64px "Avenir Next", "Segoe UI", "Helvetica Neue", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const label = name.length > 18 ? `${name.slice(0, 17)}…` : name
    ctx.fillText(label, 256, 136)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const spec = RENDER.sign
  const mesh = new Mesh(
    new PlaneGeometry(spec.width, spec.height),
    toonMaterial({ map: texture }),
  )
  mesh.position.set(plotX + spec.x, spec.y, spec.z - RENDER.yard.setBack)
  return mesh
}
