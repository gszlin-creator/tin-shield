import type { Hero } from '../sim/types'
import { RENDER } from './config'
import { travellers } from './kesh/travellers'
import { art } from './kesh/art'
import { dressed, outfitIndex } from './kesh/wardrobe'

type Appearance=Pick<Hero,'species'> & Partial<Pick<Hero,'seed'|'outfit'>>

/** Cards draw the idle cell directly, including when the atlas arrives after the UI. */
export function portrait(hero: Appearance, full:boolean) {
  const canvas = document.createElement('canvas')
  const {width,height} = RENDER.portrait
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const {page,row,rows,ratio} = travellers[hero.species]
  const pair = art(page)
  function paint() {
    const img = dressed(page,outfitIndex(hero)).image as HTMLImageElement | HTMLCanvasElement
    const w = img.width/4, h = img.height/rows
    const size = full ? Math.min(height,width/ratio) : height*1.44
    ctx.drawImage(img,w,row*h,w,h,(width-size*ratio)/2,full?height-size:0,size*ratio,size)
  }
  if (pair.image) paint()
  if (!pair.image) window.addEventListener('kesh-'+page,paint,{once:true})
  return canvas
}

/** Fit the sprite to the room in world units, independent of background resolution. */
export function miniature(hero: Appearance) {
  const canvas=document.createElement('canvas')
  const {page,row,rows,ratio,ink,foot}=travellers[hero.species]
  const atlas=art(page)
  const height=RENDER.sculpt.height[hero.species]
  canvas.height=Math.round(height*RENDER.kesh.characterPixels/ink)
  canvas.width=Math.round(canvas.height*ratio)
  canvas.style.height=(100*canvas.height/(3.2*RENDER.kesh.characterPixels))+'%'
  canvas.style.bottom=(13-100*canvas.height*foot/(3.2*RENDER.kesh.characterPixels))+'%'
  const paint=()=>{
    const img=dressed(page,outfitIndex(hero)).image as HTMLImageElement | HTMLCanvasElement
    const w=img.width/4, h=img.height/rows
    const ctx=canvas.getContext('2d')!
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(img,w,row*h,w,h,0,0,canvas.width,canvas.height)
  }
  if(atlas.image) paint()
  else window.addEventListener('kesh-'+page,paint,{once:true})
  return canvas
}
