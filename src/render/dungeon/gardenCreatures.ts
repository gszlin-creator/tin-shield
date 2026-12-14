import { Group } from 'three'
import type { MonsterId } from '../../data/monsters'
import { capsule, ellipsoid, sculpt, type Field } from '../sculpt'
import { sh, union, type Creature, type Shape } from './creatures'

// Sculpted counterparts for the model viewer. The live panel uses blooms.webp.
const sizes:Partial<Record<MonsterId,Creature['size']>>={
  bellmoth:[1.4,.46,.9], snail:[.86,1.2,1], lily:[1.36,1.2,.86],
  porter:[1.06,.92,1.42], gardener:[.94,.96,1.54], rue:[1.86,1.44,2.1],
}
export function hasGardenSculpt(id:MonsterId) { return !!sizes[id] }

export function gardenCreature(id:MonsterId):Creature|null {
  const size=sizes[id]
  if(!size) return null
  const [w,d,h]=size
  const leaf=0x387555, bud=0xc96891, gold=0xf9c35d, bark=0x875132, ink=0x29223e
  const field:Field=([x,y,z])=>{
    const p:[number,number,number]=[Math.abs(x),y,z]
    const shapes:Shape[]=[]
    function oval(a:number,b:number,c:number,u:number,v:number,r:number,color:number) {
      shapes.push(sh(ellipsoid(p,[a,b,c],[u,v,r]),color))
    }
    function stem(a:number,b:number,c:number,u:number,v:number,r:number,width:number,color:number) {
      shapes.push(sh(capsule(p,[a,b,c],[u,v,r],width,width*.45)[0],color))
    }
    if(id==='bellmoth') {
      oval(0,.39,0,.13,.35,.15,bark)
      oval(.34,.57,0,.32,.26,.07,0x9359bf)
      oval(.29,.23,0,.22,.19,.08,bud)
      oval(.44,.59,.06,.12,.13,.04,gold)
      oval(.44,.59,.1,.07,.08,.03,ink)
      stem(.06,.64,0,.21,.87,.04,.03,gold)
      oval(.065,.59,.13,.04,.052,.03,gold)
    } else if(id==='snail') {
      oval(0,.17,0,.32,.17,.55,0x7389b0)
      oval(0,.54,-.12,.39,.42,.41,0x524386)
      oval(.35,.54,-.12,.06,.24,.24,gold)
      oval(.4,.54,-.12,.02,.14,.14,ink)
      stem(.08,.19,.4,.19,.57,.5,.07,0x7389b0)
      oval(.19,.57,.5,.065,.065,.065,gold)
    } else if(id==='lily') {
      oval(0,.12,0,.64,.12,.56,leaf)
      oval(0,.38,0,.32,.26,.3,ink)
      for(const t of [0,1,2,3]) {
        oval(.39*Math.sin(t),.49,.36*Math.cos(t),.18,.29,.16,bud)
      }
      stem(.1,.47,.25,.16,.77,.27,.055,gold)
    } else {
      const queen=id==='rue', basket=id==='porter'
      const coat=queen?bark:basket?(Math.sin(y*45)>0?bark:0xb68445):0x285e57
      oval(0,h*.48,0,w*.32,h*.35,d*.34,coat)
      stem(w*.26,h*.62,0,w*.43,h*.26,.21,w*.11,coat)
      stem(w*.14,.49,0,w*.18,.09,.12,.14,bark)
      oval(0,h*.74,.08,.26,.28,.25,queen?gold:leaf)
      oval(0,h*.72,.24,.21,.19,.12,ink)
      oval(.09,h*.74,.35,.05,.032,.03,gold)
      if(basket) oval(.17,1.21,-.14,.17,.18,.21,leaf)
      else if(!queen) stem(0,1.07,.3,0,.9,.46,.09,0xedd7ad)
      else {
        stem(.16,1.5,0,.72,1.98,0,.12,bark)
        stem(.46,1.76,0,.37,2,.07,.07,leaf)
        oval(.72,1.98,0,.12,.11,.13,bud)
        stem(.19,.52,0,.74,.09,.37,.23,leaf)
        oval(0,1,.47,.16,.23,.09,gold)
      }
    }
    return union(.018,...shapes)
  }
  const body=new Group()
  body.add(sculpt('gardens:'+id,field,[-w/2,-.05,-d/2],[w/2,h+.05,d/2]))
  return {body,joints:{},size}
}
