import type { FieldId } from '../../data/frontier'
import { RENDER } from '../config'
import { art } from './art'

// Source bounds on wild.webp (800 square), followed by the frame height in world units.
// The stag's antlers extend above the last third of the sheet.
const cells: Record<FieldId, [number,number,number,number,number]> = {
  hare:[0,0,200,267,1.02], rook:[200,0,200,267,1.15],
  slug:[400,0,200,267,.94], wasp:[600,0,200,267,.88],
  boar:[0,267,200,244,1.42], ram:[200,267,200,244,1.46],
  wolf:[400,267,200,244,1.42], moth:[600,267,200,244,1.02],
  grub:[0,511,200,270,1], stag:[200,511,200,270,1.96],
}

export function paintWild(canvas:HTMLCanvasElement,id:FieldId) {
  const [x,y,w,h,height]=cells[id]
  canvas.height=Math.round(height*RENDER.kesh.characterPixels)
  canvas.width=Math.round(canvas.height*w/h)
  const atlas=art('wild')
  const paint=()=>{
    const ctx=canvas.getContext('2d')!
    const width=Math.round(canvas.height*w/h)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(atlas.image,x,y,w,h,Math.round((canvas.width-width)/2),0,width,canvas.height)
  }
  if(atlas.image) paint()
  else window.addEventListener('kesh-wild',paint,{once:true})
}
