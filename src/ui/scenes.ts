import { RENDER } from '../render/config'
import { art } from '../render/kesh/art'
import { paintWild } from '../render/kesh/kin'
import type { FieldId, Post } from '../data/frontier'
import { attackSchool } from '../sim/gear'
import { element } from '../sim/training'
import type { Hero } from '../sim/types'
import { el } from './dom'

const rooms:Record<Post,number>={guild:0,tavern:1,alchemist:2,forge:3,market:4,shrine:5,gate:6,west:7}
const focus=[.51,.54,.55,.50]
const unit=RENDER.kesh.characterPixels

/** Preserve the source aspect ratio and inset each crop to keep adjacent scenes out. */
function panel(page:'harbour'|'roads'|'workshops',index:number) {
  const outdoor=page!=='workshops'
  const root=el('div','miniature '+(outdoor?'pasture':'room'))
  const canvas=el('canvas')
  canvas.width=8*unit
  canvas.height=Math.round(3.2*unit)
  root.append(canvas)
  const atlas=art(page)
  const paint=()=>{
    const image=atlas.image as HTMLImageElement
    const ctx=canvas.getContext('2d')!
    const columns=outdoor?1:2
    const cellW=image.width/columns, cellH=image.height/4
    const scale=Math.min((cellW-10)/canvas.width,(cellH-10)/canvas.height)
    const w=canvas.width*scale,h=canvas.height*scale
    const x=(index%columns)*cellW+(cellW-w)*(outdoor?focus[index]:.5)
    const y=Math.floor(index/columns)*cellH+(cellH-h)*(outdoor ? .5 : .76)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height)
    // Cool the midground behind the actors, retaining reflections under their feet.
    const veil=ctx.createLinearGradient(0,0,0,canvas.height)
    veil.addColorStop(0,'rgba(15,9,30,.10)')
    veil.addColorStop(.64,page==='harbour'?'rgba(15,9,30,.48)':'rgba(15,9,30,.36)')
    veil.addColorStop(1,'rgba(15,9,30,.17)')
    ctx.fillStyle=veil
    ctx.fillRect(0,0,canvas.width,canvas.height)
    canvas.dataset.art='ready'
  }
  if(atlas.image) paint()
  else window.addEventListener('kesh-'+page,paint,{once:true})
  return root
}

export function room(post:Post,level:number) {
  const root=panel('workshops',rooms[post])
  const badge=el('span','post-grade','◆'.repeat(level))
  badge.setAttribute('aria-label','Level '+level)
  root.append(badge)
  return root
}

export function grass(index:number,id:FieldId,hero?:Hero) {
  const root=index<4?panel('roads',index):panel('harbour',index-4)
  if(hero) {
    root.dataset.school=attackSchool(hero)
    root.dataset.element=element(hero)
  }
  const flying=['wasp','rook','moth'].includes(id)
  const foe=el('canvas',flying?'foe flying':'foe')
  paintWild(foe,id)
  foe.style.width=(100*foe.width/(8*unit))+'%'
  const strike=el('i','strike')
  strike.style.top=(100-(flying?29:16)-50*foe.height/(3.2*unit))+'%'
  strike.style.setProperty('--hit', (84-50*foe.width/(8*unit))+'%')
  root.append(foe,strike)
  return root
}
