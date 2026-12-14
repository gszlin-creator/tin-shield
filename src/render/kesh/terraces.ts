import type { Group } from 'three'
import { PLOTS, CANAL } from '../buildings'
import { RENDER } from '../config'
import { pitRect } from '../layout'
import { streetBounds } from '../edges'
import { Mason, streetLamp, tiles as t } from './art'
import { banks, bridgeLift, brook, levelAt, steps } from './route'

let cached: Group | undefined
export function terraces() {
  if (cached) return cached.clone()
  const m = new Mason()
  const lamps=[]
  const {left,right} = streetBounds()
  const y = (x:number) => levelAt(x)+RENDER.kesh.pavingY
  // Full-width stone risers, with a lighter projecting lip across the lane.
  for (const {x,rise} of steps) {
    const bottom=y(x), top=bottom+rise, centre=RENDER.yard.laneZ
    for (let z=-13;z<19.8;z+=1.6) {
      m.quad(t.masonry,[x,bottom,z],[x,top+.017,z],[x,top+.017,z+1.6],[x,bottom,z+1.6],.65)
    }
    for (let j=-3;j<3;j++) m.box(t.stone,x-.14,top-.045,centre+(j+1)*.58,.17,.075,.573)
    for (const side of [-1,1]) {
      const z=centre+side*1.88
      m.box(t.masonry,x-.26,bottom,z+.16,.3,rise+.18,.32)
      m.box(t.stone,x-.29,top+.18,z+.19,.36,.07,.38)
    }
  }
  // Inlaid stone courses follow the road. Leave the crossings clear.
  for (let x=left;x<right-.36;x+=.36) {
    if ((x>CANAL.x0-.75 && x<CANAL.x1+.38) || Math.abs(x-brook)<1.95) continue
    const b=x+.35
    if (y(x)!==y(b)) continue
    for (const side of [-1,1]) {
      const z=RENDER.yard.laneZ+side*RENDER.terraces.width/2
      m.quad(t.stone,[x,y(x)+.033,z],[b,y(b)+.033,z],[b,y(b)+.033,z+.13],[x,y(x)+.033,z+.13],side === 1 ? .74 : .93)
    }
  }

  // Real depth under the fishing station, with illustrated cargo on top.
  const quay=RENDER.quay
  const bank=CANAL.x0-.3
  for (let i=0;i<10;i++) {
    const depth=(quay.z1-quay.z0)/10
    m.box(t.beam,bank-quay.width,.02,quay.z0+depth*(i+1),quay.width,.07+quay.height,depth-.009)
  }
  for (const z of [quay.z0+.19,quay.z1-.05]) {
    m.box(t.beam,bank-.18,-.46,z,.19,.97,.19)
    m.box(t.stone,bank-.2,.49,z+.02,.23,.075,.23)
  }

  // Dressed cheeks and paired lanterns lead down into the recessed vault.
  const pit=pitRect()
  for (const x of [pit.x0,pit.x1]) {
    const base=y(x)
    const n=RENDER.stair.steps, depth=(pit.z1-pit.z0)/n
    for (let i=0;i<n;i++) {
      const z=pit.z1-i*depth
      m.box(t.masonry,x-.14,base,z,.28,.28,depth)
      m.box(t.stone,x-.17,base+.28,z+.01,.34,.08,depth-.01)
    }
    m.box(t.masonry,x-.18,base+.36,pit.z1,.36,.21,.36)
    m.box(t.stone,x-.21,base+.57,pit.z1+.03,.42,.08,.42)
    const lamp=streetLamp(.58,true)
    lamp.position.set(x,base+.65,pit.z1-.15)
    lamps.push(lamp)
  }

  // The guild terrace overlooks the west fountain. A wide fan of stairs
  // descends to the plaza with carved cheeks and paired brass lamps.
  const g=PLOTS.find(p=>p.id==='guild')!
  const cx=g.x+g.w/2, base=y(cx), h=RENDER.terraces.guildRise
  m.box(t.masonry,g.x-.62,base-.09,.56,g.w+1.02,h+.07,5.78)
  m.box(t.stone,g.x-.68,base+h-.09,RENDER.terraces.guildLip,g.w+1.14,.09+RENDER.terraces.guildCap,5.93)
  for (let j=0;j<9;j++) {
    const w=2.7+j*.18, rise=h*(9-j)/9
    m.box(t.masonry,cx-w/2,base,.94+j*.29,w,rise,.36)
    // Short courses preserve the grain of the atlas across the fan.
    const n=5+Math.floor(j/3), block=(w+.07)/n
    for (let i=0;i<n;i++) {
      const x=cx-w/2-.035+i*block
      const z=1+j*.29, top=base+rise+.008
      const light=1.45+.58*(1-j/9)+.17*((i+j)%3)
      m.front(t.masonry,x,top-.16,z-.055,block-.009,.11,light*.67)
      m.front(t.stone,x,top-.055,z,block-.009,.055,light)
      m.quad(t.masonry,[x,top,z],[x+block-.009,top,z],[x+block-.009,top,z-.4],[x,top,z-.4],light)
    }
    if (j%3===0) for (const side of [-1,1]) {
      const x=cx+side*(w/2+.17), z=.89+j*.29
      m.box(t.masonry,x-.17,base,z,.34,rise+.34,.4)
      m.box(t.stone,x-.21,base+rise+.32,z+.04,.42,.09,.48)
      if (j===0) {
        m.box(t.beam,x-.05,base+rise+.4,z-.12,.1,.66,.1)
        const lamp=streetLamp(.68,true)
        lamp.position.set(x,base+rise+1,z)
        lamps.push(lamp)
      }
    }
  }

  // A narrower timber crossing takes the descending road out of Market.
  const floor=y(brook)
  for (const x of banks) {
    for (let j=0;j<24;j++) {
      const z = -5.8+j*1.05
      m.box(t.masonry,x-.1,floor-1.4,z,.2,1.39,1.05)
      if (Math.abs(z-.53-RENDER.yard.laneZ) < 2.2) continue
      m.box(t.stone,x-.16,floor-.03,z,.32,.19,1.03)
      if (j%3===0) m.box(t.masonry,x-.15,floor+.14,z,.3,.35,.31)
    }
  }
  for (let j=0;j<18;j++) {
    const x=brook-1.62+j*.18, z=RENDER.yard.laneZ, top=floor+bridgeLift(x+.09)
    // Recess the beam below individual deck boards so the seams stay solid.
    m.box(t.beam,x,top-.18,z+1.65,.181,.168,3.3)
    const joint=.68+((j*7)%11)*.17
    m.box(t.beam,x,top-.02,z+1.65,.167,.03,joint-.01)
    m.box(t.beam,x,top-.02,z+1.65-joint,.167,.03,3.3-joint-.01)
    for (const side of [-1,1]) {
      const edge=z+side*1.49
      m.box(t.masonry,x,top-.38,edge+.08,.19,.39,.19)
      if (j%4===0 || j===17) {
        m.box(t.beam,x,top-.15,edge+.08,.16,.79,.17)
        m.box(t.stone,x-.025,top+.61,edge+.1,.21,.07,.21)
        if (j===0 || j===17) {
          const lamp=streetLamp(.56,true)
          lamp.position.set(x+.08,top+.68,edge)
          lamps.push(lamp)
        }
      }
      m.box(t.beam,x,top+.47,edge+.05,.195,.085,.11)
    }
  }
  cached = m.finish()
  cached.add(...lamps)
  return cached.clone()
}
