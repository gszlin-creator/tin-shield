import { MONSTERS, type MonsterId } from '../../data/monsters'
import { SPECIES_IDS, type SpeciesId } from '../../data/species'
import { portrait } from '../actors'
import { bestiary, enemyCell } from './stage'
import { strikeEnvelope } from './script'

/** Inspect the actual dungeon sprites with ?monsters&strike=1&only=rat,king. */
export function startMonsterGallery(root:HTMLElement) {
  const params=new URLSearchParams(location.search)
  const only=params.get('only')?.split(',')
  const ids=(Object.keys(MONSTERS) as MonsterId[]).filter(id=>!only || only.includes(id))
  const species=params.get('hero') as SpeciesId
  const hero=SPECIES_IDS.includes(species)?portrait({species},true):null
  const canvas=document.createElement('canvas')
  canvas.dataset.testid='gallery-canvas'
  root.replaceChildren(canvas)
  root.style.cssText='position:fixed;inset:0;display:grid;place-items:center;background:#141221'
  canvas.style.cssText='width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated'
  const c=canvas.getContext('2d')!
  const cols=Math.max(1,Math.min(ids.length,innerWidth<600?3:5))
  canvas.width=cols*130
  canvas.height=Math.ceil(ids.length/cols)*106
  c.imageSmoothingEnabled=false
  c.textAlign='center'
  c.font='10px sans-serif'
  let last=-Infinity, frames=0
  function frame(now:number) {
    requestAnimationFrame(frame)
    if (now-last<40) return
    last=now
    c.clearRect(0,0,canvas.width,canvas.height)
    ids.forEach((id,i)=>{
      const [cell,height]=bestiary[id]
      const cycle=(now/1600+i*.13)%1
      const strike=params.get('strike')==='1'?strikeEnvelope(Math.min(1,cycle*2)).l:0
      const x=i%cols*130+65,y=Math.floor(i/cols)*106+80
      c.save()
      c.translate(x,y)
      c.fillStyle='#f5ddac'
      c.fillText(MONSTERS[id].name,0,16)
      if (hero) c.drawImage(hero,-59,-56,44,56)
      c.translate((hero?21:0)-strike*10,params.get('spin')==='0'?0:Math.sin(cycle*6.28)*2)
      c.rotate(-strike*.24)
      enemyCell(c,cell,height*38)
      c.restore()
    })
    canvas.dataset.frames=String(++frames)
  }
  requestAnimationFrame(frame)
}
