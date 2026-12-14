import { dressed, outfitIndex } from './wardrobe'
import { CircleGeometry, Group, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial } from 'three'
import type { FigureSpec, PoseKind } from '../figures'
import type { SpeciesId } from '../../data/species'
import { RENDER } from '../config'
import { art, pixelMap, streetTime } from './art'

export type { PoseKind }
export type Figure = ReturnType<typeof makeFigure>
// Top-down atlas rows. Measure the painted height separately from cell padding.
export const travellers = {
  elf: {page:'kin', row:0, rows:3, ink:.83, foot:.092, ratio:.75},
  dwarf: {page:'kin', row:1, rows:3, ink:.80, foot:.106, ratio:.75},
  drake: {page:'kin', row:2, rows:3, ink:.87, foot:.084, ratio:.75},
  goblin: {page:'pair', row:0, rows:2, ink:.90, foot:.078, ratio:1.09},
  corvi: {page:'pair', row:1, rows:2, ink:.96, foot:.015, ratio:.82},
  human: {page:'folk', row:0, rows:4, ink:.92, foot:.04, ratio:1},
  burrowkin: {page:'folk', row:1, rows:4, ink:.90, foot:.06, ratio:1.08},
  mirefolk: {page:'folk', row:2, rows:4, ink:.92, foot:.05, ratio:1},
  stonebound: {page:'folk', row:3, rows:4, ink:.92, foot:.05, ratio:1.04},
} as const satisfies Record<SpeciesId,{page:'pair'|'folk'|'kin'; row:number; rows:number; ink:number; foot:number; ratio:number}>

const reducedMotion=typeof matchMedia==='function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
const disk = new CircleGeometry(.37,12)
export function makeFigure({species,seed,outfit}: FigureSpec & {outfit?:number}) {
  const {page,row,rows,ink,foot,ratio} = travellers[species]
  const root = new Group()
  const source = art(page)
  const map = dressed(page,outfitIndex({seed,outfit})).clone()
  let facing = 1
  const sprite = new Sprite(new SpriteMaterial({ map, alphaTest: .4, transparent: false, toneMapped: false }))
  sprite.material.onBeforeCompile=shader=>{
    pixelMap(shader,RENDER.kesh.characterPixels)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor *= textureGrad(map,pixelUV,vec2(mapTransform[0].x/artGrid.x,0.),vec2(0.,mapTransform[1].y/artGrid.y));')
  }
  const height = RENDER.sculpt.height[species]
  const size = height / ink
  const width = size * ratio
  sprite.scale.set(width,size,1)
  sprite.center.set(.5, foot)
  const shadow = new Mesh(disk, new MeshBasicMaterial({
    color: 0x201327, opacity: .45, transparent: true, depthWrite: false,
  }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = .018
  shadow.scale.set(width*.94,width*.61,1)
  const wristR = new Group(), wristL = new Group()
  wristR.position.set(-.12,height*.59,.32)
  wristL.position.set(.12,height*.57,.3)
  root.add(shadow,sprite,wristR,wristL)
  return {
    root, wristR, wristL, width,
    setStep(phase:number, moving:boolean) {
      sprite.visible = !!source.image
      facing = (root.rotation.y || root.parent?.rotation.y || 0) < 0 ? -1 : 1
      // Alternate planted poses occasionally while resting, staggered by actor.
      const idle = !moving && !reducedMotion?.matches && (streetTime.value + root.id*.73)%7 > 5.3
      const frame = moving ? Math.floor(Math.abs(phase)*RENDER.kesh.animationRate)%4 : idle ? 3 : 1
      map.repeat.set(facing*.248,1/rows-.004)
      map.offset.set(frame/4+(facing<0 ? .249 : .001),1-(row+1)/rows+.002)
      sprite.position.set(0,0,0)
      sprite.material.rotation = 0
      sprite.material.color.setScalar(1)
      sprite.scale.y = size
    },
    setPose(kind:PoseKind, t:number) {
      const lift = Math.sin(Math.PI*t)
      if (kind==='cheer') sprite.position.y = .17*lift
      if (kind==='attack') sprite.material.rotation = -facing*.23*lift
      if (kind==='block') sprite.scale.y = size*(1-.11*lift)
      if (kind==='hit') {
        sprite.material.rotation = facing*.19*lift
        sprite.material.color.setRGB(1,1-lift*.68,1-lift*.68)
      }
    },
    setCarry(on:boolean) { sprite.scale.y *= on ? .96 : 1 },
    setGlow(seconds:number) { sprite.material.color.multiplyScalar(.98+.02*Math.cos(seconds*3)) },
    dispose() { sprite.material.dispose(); map.dispose(); shadow.material.dispose() },
  }
}
