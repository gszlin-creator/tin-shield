import { Group } from 'three'
import { RENDER } from '../config'
import { CANAL } from '../buildings'
import { createWater } from '../water'
import { Mason, tiles as t } from './art'

/** A shared water level, two connected quays and room to continue the street across the water. */
export function basin() {
  const r = RENDER.kesh.basin
  const spec = RENDER.canal
  const mid = (CANAL.x0 + CANAL.x1)/2
  const group = new Group()
  const m = new Mason()
  const wings = [-1,1].map(sign => {
    const bank = mid + sign*r.half
    const w = r.half - spec.width/2
    const water = createWater(w,r.far-r.near,bank-sign*w/2,spec.waterY,(r.far+r.near)/2)
    group.add(water.mesh)
    for (let i = 0; i < 8; i++) {
      const x = Math.min(bank,bank-sign*w) + i*w/8
      for (const z of [r.near,r.far]) {
        m.box(t.masonry,x,-.48,z+.07,w/8,.56,.14)
        m.box(t.stone,x,-.02,z+.13,w/8-.012,.16,.26)
        if (i%3 === 1) {
          m.box(t.beam,x,-.48,z+.16,.16,.92,.24)
          m.box(t.stone,x-.015,.4,z+.17,.19,.065,.26)
        }
      }
    }
    m.box(t.masonry,bank-.07,-.45,r.far,.14,.57,r.far-r.near)
    return water
  })
  // A timber landing on each bank. Neither intrudes into the bridge path.
  for (const [x,z,dir] of [[mid-2.9,r.near,1],[mid+1.55,r.far,-1]]) {
    for (let i=0;i<10;i++) m.box(t.beam,x,.015,z+dir*(i+.5)*.17+.08,1.34,.092,.162)
    for (const dx of [0,1.19]) {
      m.box(t.beam,x+dx,-.5,z+dir*1.58+.11,.15,.96,.18)
      m.box(t.stone,x+dx-.01,.42,z+dir*1.58+.12,.17,.07,.2)
    }
  }
  group.add(m.finish())
  return { group, step(seconds: number, night: boolean, frozen: boolean) {
    for (const wing of wings) wing.step(seconds,night,frozen)
  } }
}
