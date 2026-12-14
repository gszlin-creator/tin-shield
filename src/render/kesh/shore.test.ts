import { Raycaster, Texture, TextureLoader, Vector3 } from 'three'
import { expect, it, vi } from 'vitest'
import { CANAL } from '../buildings'
import { RENDER } from '../config'
import { streetBounds } from '../edges'
import { parapets } from './foreground'
import { paving } from './paving'
import { banks, brook } from './route'

it('continues the parapet past the gates, breaking only at the two waterways',()=>{
  const {left,right}=streetBounds()
  const [west,centre,east]=parapets()
  const mid=(CANAL.x0+CANAL.x1)/2
  const half=RENDER.kesh.basin.half
  expect(west[0]).toBeLessThan(left)
  expect(east[1]).toBeGreaterThan(right)
  for(const [end,bank] of [[west[1],mid-half],[centre[0],mid+half],[centre[1],banks[0]],[east[0],banks[1]]]){
    expect(Math.abs(end-bank)).toBeCloseTo(.24)
  }
})

it('fills the rear terrain behind each spillway and leaves water open in front',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockImplementation(()=>new Texture())
  try {
    const road=paving(false,false)
    road.updateMatrixWorld()
    const hits=(x:number,z:number)=>new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0)).intersectObject(road)
    for(const x of [(CANAL.x0+CANAL.x1)/2,brook]){
      expect(hits(x,RENDER.canal.far-.2)).not.toHaveLength(0)
      expect(hits(x,RENDER.canal.far+1)).toHaveLength(0)
    }
  } finally {
    loader.mockRestore()
  }
})
