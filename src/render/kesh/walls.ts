import { Group } from 'three'
import { U } from '../blocks'
import { RENDER } from '../config'
import { Mason, tiles as t } from './art'

const ramparts = new Map<number, Group>()

/** Build in the plane of the wall, then turn the painted face into the city. */
export function rampart(side: -1 | 1, inner: number) {
  const cached = ramparts.get(side)
  if (cached) return cached.clone()
  const m = new Mason()
  const s = RENDER.edges
  const a = s.gateZ0 * U, b = s.gateZ1 * U
  const mid = (a+b)/2, radius = (b-a)/2
  const height = s.wallHeight * U, depth = s.wallThick * U
  const spring = s.gateHeight * U * .62
  const rise = s.gateHeight * U - spring
  for (const [from,to] of [[s.wallFrom*U,a],[b,s.wallTo*U]]) {
    const count = Math.ceil((to-from)/2.1)
    const w = (to-from)/count
    for (let i=0;i<count;i++) {
      const x = from + i*w
      for (let j=0;j<4;j++) m.box(t.masonry,x,j*height/4,0,w,height/4,depth)
      if (i%2 === 0) {
        m.box(t.stone,x,0,.17,.38,height-.3,.22,t.masonry)
        m.front(t.pennant,x+.55,3,.02,.82,1.55)
      }
    }
  }
  // Open arch with a stone reveal and separate wedge-shaped voussoirs.
  function point(i: number, margin: number, z: number): [number, number, number] {
    const angle = i * Math.PI/18
    return [mid - (radius+margin)*Math.cos(angle), spring+(rise+margin)*Math.sin(angle), z]
  }
  for (let i=0;i<18;i++) {
    const p = point(i,0,0), q = point(i+1,0,0)
    m.quad(t.masonry,p,q,[q[0],height,0],[p[0],height,0])
    m.quad(t.masonry,p,q,point(i+1,0,-depth),point(i,0,-depth),.56)
    m.quad(t.stone,point(i,0,.08),point(i+1,0,.08),point(i+1,.34,.08),point(i,.34,.08))
  }
  for (const x of [a-.41,b]) {
    m.box(t.masonry,x,0,.1,.41,spring,.14)
    m.box(t.stone,x-.06,spring-.18,.15,.53,.21,.24)
  }
  m.front(t.pennant,mid-.58,5.24,.12,1.16,1.82)
  for (let x=s.wallFrom*U;x<s.wallTo*U;x+=1.1) {
    m.box(t.stone,x,height-.2,.09,1.1,.2,depth+.09)
    m.box(t.masonry,x,height,0,.64,.63,depth)
  }
  const group = m.finish()
  group.position.x = inner
  group.rotation.y = -side*Math.PI/2
  group.scale.x = side
  ramparts.set(side,group)
  return group.clone()
}
