import { art } from './kesh/art'
import { MirroredRepeatWrapping } from 'three'
import { hash } from './hash'
import { RENDER } from './config'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
} from 'three'

export interface CityLayer {
  group: Group
  lag: number
}

export interface City {
  root: Group
  layers: CityLayer[]
  sky: Mesh
  stars: Points
}

export function buildCity(length: number, night: boolean): City {
  const root = new Group()
  const layers: CityLayer[] = []
  const sky = skyPlane()
  const stars = starField(length)
  sky.add(stars)
  const group = new Group()
  const map = art('vista')
  map.wrapS = MirroredRepeatWrapping
  map.repeat.x = 7.3
  const backdrop = new Mesh(new PlaneGeometry(220, 22), new MeshBasicMaterial({
    map, color: night ? 0x7167a3 : 0x9997b6, fog: false,
  }))
  backdrop.position.set(0, 7.4, -13.4)
  group.add(backdrop)
  layers.push({ group, lag: .68 })
  root.add(sky,group)
  return { root, layers, sky, stars }
}

function skyPlane(): Mesh {
  const geo = new PlaneGeometry(280, RENDER.city.skyHeight)
  const color = new BufferAttribute(new Float32Array(4 * 3), 3)
  const top = new Color(RENDER.city.placeholderTop)
  const bottom = new Color(RENDER.city.placeholderHorizon)
  for (let i = 0; i < 2; i++) color.setXYZ(i, top.r, top.g, top.b)
  for (let i = 2; i < 4; i++) color.setXYZ(i, bottom.r, bottom.g, bottom.b)
  geo.setAttribute('color', color)
  const mesh = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }))
  mesh.position.set(0, RENDER.city.skyY, -48)
  mesh.frustumCulled = false
  mesh.renderOrder = -2
  return mesh
}

function starField(length: number): Points {
  const count = RENDER.city.starCount
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = -50 + hash(i, 21) * (length + 100)
    positions[i * 3 + 1] = 6 + hash(i, 22) * 36
    positions[i * 3 + 2] = -1
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(positions, 3))
  return new Points(geo, new PointsMaterial({
    color: RENDER.city.star,
    size: RENDER.city.starSize,
    transparent: true,
    opacity: RENDER.city.starOpacity,
    depthWrite: false,
    sizeAttenuation: true,
  }))
}

export function paintSky(sky: Mesh, topHex: number, bottomHex: number): void {
  const attr = sky.geometry.getAttribute('color') as BufferAttribute
  const top = new Color(topHex)
  const bottom = new Color(bottomHex)
  for (let i = 0; i < 2; i++) attr.setXYZ(i, top.r, top.g, top.b)
  for (let i = 2; i < 4; i++) attr.setXYZ(i, bottom.r, bottom.g, bottom.b)
  attr.needsUpdate = true
}
