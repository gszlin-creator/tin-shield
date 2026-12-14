import { banks, levelAt, steps } from './route'
import { streetBounds } from '../edges'
import { CANAL, PLOTS } from '../buildings'
import { RENDER } from '../config'
import { cutout, facade, Mason, streetLamp, tiles as t } from './art'
import { Group } from 'three'

let cached: Group | undefined

function garland(m:Mason,x:number,z:number,y:number,w:number,fall:number) {
  const point = (i:number): [number,number,number] => {
    const u=i/14
    return [x+w*u,y+fall*u-2.36*u*(1-u),z+1.32*u]
  }
  for (let i=0;i<14;i++) {
    const [a,b,c]=point(i), [d,e,f]=point(i+1)
    m.quad(t.beam,[a,b,c],[d,e,f],[d,e+.032,f],[a,b+.032,c])
    if (i%4===2) {
      m.box(t.beam,a-.026,b-.13,c,.052,.14,.052)
      m.box(t.amber,a-.082,b-.37,c+.079,.164,.24,.16)
      m.box(t.slate,a-.11,b-.14,c+.108,.22,.06,.22)
    } else if (i%2===1) {
      m.quad(i%3 ? t.pennant : t.awning,[a,b,c],[a+.23,b,c+.03],[a+.13,b-.32,c],[a+.13,b-.32,c])
    }
  }
}

/** The near side of the street. Leave the pedestrian lanes and river view open. */
export function foreground() {
  if (cached) return cached.clone()
  const m = new Mason()
  const back = new Mason()
  const layers=new Group()
  const cargo=cutout('crates',1.17)
  cargo.position.set(CANAL.x0-1.53,.09+RENDER.quay.height,.67)
  layers.add(cargo)
  const {left,right}=streetBounds()
  // Continue the roofline beyond both gates for landscape views.
  for (let i=0; -12+i*3.34<right+14;i++) {
    const x=-12+i*3.34
    const z=-7.24-(i*5%4)*.83
    const roof=facade(i%3===0?'red':i%3===1?'homes':'blue',4.85+(i*7%5)*.61).root
    roof.position.set(x,levelAt(x)+RENDER.kesh.pavingY,z)
    layers.add(roof)
    const tree=cutout('tree',2.4+(i%3)*.46)
    tree.position.set(x+1.5,levelAt(x+1.5)+RENDER.kesh.pavingY,-6.62)
    layers.add(tree)
  }
  for (const [x,z,h] of [[right+6.8,-3,5.2],[right+8.2,.85,5.8],[right+10.7,3,4.7],
    [left-7.8,-2,5.3],[left-9.7,2.4,5.9]]) {
    const home=facade(z>0?'blue':'red',h).root
    home.position.set(x,levelAt(x)+RENDER.kesh.pavingY,z)
    layers.add(home)
  }
  for (const [i,plot] of PLOTS.entries()) {
    const x=plot.x, y=levelAt(x)+3.86
    if (plot.id==='tavern' || plot.id==='forge') {
      // Fill both oblique sightlines with a second row behind the working yard.
      const inn=plot.id==='tavern'
      const rear=-3.12
      for (const side of [-1,1]) {
        const at=x+plot.w/2+side*(inn?2.58:2.1)
        const home=facade(side<0?'blue':'red',side<0?5.45:4.9).root
        home.position.set(at,levelAt(at)+RENDER.kesh.pavingY,rear+side*.42)
        layers.add(home)
      }
      const tree=cutout('tree',3.18)
      const at=inn ? x+.12 : x+plot.w-.06
      tree.position.set(at,levelAt(at)+RENDER.kesh.pavingY,rear+1.65)
      layers.add(tree)
    }
    if (plot.id==='tavern') {
      const edge=x+plot.w, next=PLOTS[i+1].x
      const loft=facade('homes',5.34).root
      loft.position.set(edge+.28,levelAt(next)+RENDER.kesh.pavingY,-3.36)
      const tree=cutout('tree',3.68)
      tree.position.set(edge-.18,levelAt(edge)+RENDER.kesh.pavingY,.72)
      const stock=cutout('crates',1.42)
      stock.position.set(next+.23,levelAt(next)+RENDER.kesh.pavingY,-.45)
      layers.add(loft,tree,stock)
    }
    if (plot.id==='shrine') {
      // Keep the garden on the upper landing and the roof behind both doors.
      const edge=x+plot.w, lower=PLOTS[i+1].x
      const base=levelAt(edge)+RENDER.kesh.pavingY
      const roof=facade('blue',4.62).root
      roof.position.set((edge+lower)/2,levelAt(lower)+RENDER.kesh.pavingY,RENDER.yard.laneZ-7.1)
      const tree=cutout('tree',3.25)
      tree.position.set(edge,base,3.01)
      const flowers=cutout('flowers',.92)
      flowers.position.set(edge-.18,base+.29,3.66)
      back.box(t.masonry,edge-.82,base,3.78,1.04,.26,.5)
      back.box(t.stone,edge-.86,base+.26,3.81,1.12,.075,.56)
      layers.add(roof,tree,flowers)
    }
    const z=RENDER.yard.laneZ-3.74
    if (plot.id==='guild' || plot.id==='market' || plot.id==='alchemist') {
      const end=plot.id==='alchemist' ? CANAL.x0-1.62 : x+plot.w+.84
      garland(back,x-1.84,z,y,end-x+1.84,-.54)
      for (const a of [x-1.84,end]) {
        const h = a<x ? y : y-.54
        back.box(t.beam,a-.05,levelAt(a),z+(a<x ? 0 : 1.32),.1,h-levelAt(a)+.14,.1)
      }
    }
  }
  const mid = (CANAL.x0+CANAL.x1)/2
  const { half } = RENDER.kesh.basin
  const parapetZ=RENDER.yard.laneZ+2.93
  for (const [start,end] of parapets()) {
    // Break at terrace risers. Both ends of each course meet the next
    // course at exactly the same depth, at each landing.
    const joints=[start,...steps.map(s=>s.x).filter(x=>x>start && x<end),end]
    let distance=0,lit=false
    for (let i=1;i<joints.length;i++) {
      const a=joints[i-1], b=joints[i], y=levelAt((a+b)/2)+RENDER.kesh.pavingY
      const n=Math.ceil((b-a)/.64)
      for(let j=0;j<n;j++) {
        const x=a+(b-a)*j/n, next=a+(b-a)*(j+1)/n
        const z=parapetZ
        m.quad(t.ashlar,[x,y,z],[next,y,z],[next,y+.48,z],[x,y+.48,z],1.4)
        m.quad(t.coping,[x,y+.48,z+.04],[next,y+.48,z+.04],[next,y+.61,z+.04],[x,y+.61,z+.04],1.8)
        m.quad(t.ashlar,[x,y+.61,z+.04],[next,y+.61,z+.04],[next,y+.61,z-.38],[x,y+.61,z-.38],1.65)
        m.quad(t.ashlar,[next,y,z-.34],[x,y,z-.34],[x,y+.48,z-.34],[next,y+.48,z-.34])
        if(j===0 || distance>=2.45) {
          // Piers hide the risers. Space the lights by distance even on stairs.
          pier(x,y,z,distance>=2.45 && lit)
          if(distance>=2.45) {
            lit=!lit
            distance=0
          }
        }
        distance+=next-x
      }
    }
    pier(end,levelAt(end)+RENDER.kesh.pavingY,parapetZ,false)
  }

  function pier(x:number,y:number,z:number,lit:boolean) {
    m.box(t.ashlar,x-.19,y-.19,z+.08,.38,.94,.52)
    m.box(t.coping,x-.24,y+.75,z+.13,.48,.13,.62,t.ashlar)
    if(lit) {
      const lamp=streetLamp(1.36)
      lamp.position.set(x,y+.88,z-.16)
      layers.add(lamp)
    }
  }

  // Overlap the lower roofs and plant the spaces between gables.
  // Leave both waterways and the loading stages open.
  for(const [a,b] of [[left-10,mid-half],[mid+half,banks[0]],[banks[1],right+10]]) {
    const count=Math.ceil((b-a)/3.35)
    for(let i=0;i<count;i++){
      const x=a+(b-a)*(i+.5)/count
      const z=RENDER.yard.laneZ+11.75+(i%3)*.32
      const roof=facade(i%3===0?'red':i%3===1?'blue':'homes',5.24+(i%2)*.48).root
      roof.position.set(x,levelAt(x)+RENDER.kesh.pavingY,z)
      const shrub=cutout('tree',3.7+i%3*.27)
      shrub.position.set(x-1.46,levelAt(x-1.46)+RENDER.kesh.pavingY,z+.52)
      const bed=cutout(i%2?'flowers':'crates',1.42)
      bed.position.set(x+.52,levelAt(x+.52)+RENDER.kesh.pavingY,z+.34)
      layers.add(roof,shrub,bed)
    }
  }
  const near=m.finish()
  cached = new Group()
  cached.add(near,back.finish(false),layers)
  return cached.clone()
}


// Stop just inside each landing. Only the actual water interrupts the wall.
export function parapets() {
  const { left,right }=streetBounds()
  const mid=(CANAL.x0+CANAL.x1)/2
  const {half}=RENDER.kesh.basin
  return [[left-8,mid-half-.24],[mid+half+.24,banks[0]-.24],[banks[1]+.24,right+8]]
}
