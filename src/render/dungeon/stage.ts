import { dressed, outfitIndex } from '../kesh/wardrobe'
import { approach, enemyRanks, heroRank } from './formation'
import { MONSTERS, type MonsterId } from '../../data/monsters'
import { element, effects as encounter } from '../../sim/training'
import { attackSchool } from '../../sim/gear'
import type { GameState, Hero, Party } from '../../sim/types'
import { RENDER } from '../config'
import { art } from '../kesh/art'
import { travellers } from '../kesh/travellers'
import { DUNGEON_LOOK as L } from './look'
import { beatFor, strikeEnvelope, themeForFloor, type Beat } from './script'

// Atlas order is independent of encounter order. Last three cells are attack effects.
export const bestiary: Record<MonsterId, [number, number]> = {
  bellmoth:[16,1.11],snail:[17,1.26],porter:[18,1.62],lily:[19,1.48],gardener:[20,1.51],rue:[21,2.26],
  rat:[0,.78], slime:[1,.94], smuggler:[2,1.37], mimic:[3,1.09],
  eel:[4,1.16], king:[5,1.89], wisp:[6,.81], warden:[7,1.77],
  acolyte:[8,1.34], candlewisp:[9,.89], bellmimic:[10,1.27], pewcrab:[11,1.04], abbess:[12,1.98],
}

export function enemyCell(ctx:CanvasRenderingContext2D, cell:number, size:number) {
  if(cell>=16) {
    const img=art('blooms').image as HTMLImageElement
    if(!img) return
    const n=cell-16
    // Crop within each silhouette's transparent gutter and keep its aspect ratio.
    const [x,y,w,h]=[[17,17,228,211],[258,24,244,203],[531,10,212,225],
      [23,255,220,239],[265,274,224,220],[504,247,264,253]][n]
    const width=size*w/h
    ctx.drawImage(img,x,y,w,h,-width/2,-size,width,size)
    return
  }
  const img=art('foes').image as HTMLImageElement
  if (!img) return
  // The illustration has uneven gutters between rows.
  const top=[0,153,302,455][cell>>2]
  const bottom=[148,300,453,624][cell>>2]
  const left=[0,162,317,475][cell%4]
  const right=[162,317,475,640][cell%4]
  ctx.drawImage(img,left,top,right-left,bottom-top,-size/2,-size,size,size)
}

const unit=RENDER.kesh.characterPixels
const effects={physical:13,ranged:14,magic:15}
const floorRows={cellar:0,hall:0,understreet:1,gate:1,chapel:2,apse:2}

/** One low-resolution canvas. The street owns the only live WebGL context. */
export class DungeonStage {
  private readonly ctx: CanvasRenderingContext2D
  private readonly motion=matchMedia('(prefers-reduced-motion: reduce)')
  private lastDraw=-Infinity
  private lastBeat: Beat | null=null
  private heads=new Map<string,{x:number; y:number}>()
  private readonly resize: ResizeObserver
  private pendingSize?: [number,number]
  private readonly backdrop=art('depths')

  constructor(private readonly canvas:HTMLCanvasElement) {
    const ctx=canvas.getContext('2d',{alpha:false})
    if (!ctx) throw new Error('Dungeon canvas unavailable')
    this.ctx=ctx
    const fit=(width:number,height:number)=>{
      if (!width || !height) return
      const scale=Math.min(1,unit*9/width,unit*5.5/height)
      this.pendingSize=[Math.round(width*scale),Math.round(height*scale)]
    }
    fit(canvas.clientWidth,canvas.clientHeight)
    this.resize=new ResizeObserver(([entry])=>fit(entry.contentRect.width,entry.contentRect.height))
    this.resize.observe(canvas)
    art('foes')
  }

  dispose() { this.resize.disconnect() }
  beat() { return this.lastBeat }
  headAt(id:string) { return this.heads.get(id) ?? null }

  private ground(x:number,y:number,size:number) {
    const c=this.ctx
    c.fillStyle='rgba(9,4,18,.63)'
    c.beginPath()
    c.ellipse(x,y,size*.36,size*.062,0,0,Math.PI*2)
    c.fill()
  }

  private corridor(beat:Beat,t:number) {
    const c=this.ctx, {width:w,height:h}=this.canvas
    const garden=beat.zone==='gardens'
    const image=(garden?art('gardens'):this.backdrop).image as HTMLImageElement
    c.fillStyle='#151327'
    c.fillRect(0,0,w,h)
    if (!image) return
    const row=garden?Math.floor((beat.floor-15)/2):floorRows[themeForFloor(beat.floor)]
    const [top,bottom]=(garden?[[2,338],[344,678],[684,1022]]:[[1,217],[220,476],[480,767]])[row]
    // A mirrored repeat keeps the stone courses continuous on long walks.
    const span=Math.max(w,Math.round(h*image.width/(bottom-top)))
    const shift=Math.round(beat.scroll*unit)
    const start=Math.floor(shift/span)
    for (let i=start;i<=start+1;i++) {
      c.save()
      c.translate(i*span-shift+(i%2?span:0),0)
      if (i%2) c.scale(-1,1)
      c.drawImage(image,0,top,image.width,bottom-top,0,0,span,h)
      c.restore()
    }
    // Quiet the glass behind silhouettes, keeping the canopy and reflections lit.
    if (garden) {
      const shade=c.createLinearGradient(0,0,0,h)
      shade.addColorStop(0,'#130e2d22')
      shade.addColorStop(.58,'#130e2d85')
      shade.addColorStop(.78,'#130e2d78')
      shade.addColorStop(1,'#130e2d39')
      c.fillStyle=shade
    } else c.fillStyle='rgba(15,9,30,.26)'
    c.fillRect(0,0,w,h)
    for (let i=0;i<12;i++) {
      c.fillStyle=garden?'#ffabfc':i%3?'#ffba60':'#ffe2ac'
      c.globalAlpha=.44+.34*Math.sin(t*3+i)
      c.fillRect(Math.round((i*71+Math.sin(i+t)*4+w)%w),Math.floor(h*.78-(t*7+i*11)%(h*.65)),1,1)
    }
    c.globalAlpha=1
  }

  frame(state:GameState,party:Party,nowMs:number,force=false) {
    const fps=state.parties.some(p=>p.flare) ? Math.min(L.fps,RENDER.perf.flareFps) : L.fps
    if (!force && nowMs-this.lastDraw<1000/fps-2) return false
    this.lastDraw=nowMs
    // Only clear the backing buffer on a frame we are going to repaint.
    if(this.pendingSize) {
      const [width,height]=this.pendingSize
      this.pendingSize=undefined
      if(width!==this.canvas.width || height!==this.canvas.height) {
        this.canvas.width=width
        this.canvas.height=height
        this.ctx.imageSmoothingEnabled=false
      }
    }
    const reduced=this.motion.matches
    const t=reduced ? 0 : nowMs/1000, c=this.ctx, {width:w,height:h}=this.canvas
    const beat=this.lastBeat=beatFor(party)
    const fighting=!reduced && beat.mode==='fight' && beat.foes.some(f=>f.engaged)
    const members=party.heroIds.map(id=>state.heroes.find(hero=>hero.id===id))
      .filter((hero):hero is Hero=>!!hero && hero.status!=='dead')
    this.corridor(beat,t)
    this.heads.clear()
    const scale=Math.min(unit,h*.30,w*(members.length>=4 ? .094 : .116))
    const foot=Math.round(h*.77)
    const lead=Math.round(w*(beat.foes.length ? .4 : .58))
    const front=Math.round(w*.60+(beat.foes.length?beat.gap*scale:0))
    const live=beat.foes.filter(f=>f.fallen<1)
    const ranks=enemyRanks(live,w,front)
    const counter=fighting ? strikeEnvelope(Math.min(1,(t/L.swing.foePeriod%1)*1.8)).l : 0
    const focused=live.findIndex(f=>f.engaged)
    const target=focused<0 ? front : ranks[focused]-counter*scale*.38
    let hitY=foot-scale*.55
    for (let i=live.length-1;i>=0;i--) {
      const f=live[i], def=MONSTERS[f.id], [cell,height]=bestiary[f.id]
      const size=Math.round(scale*height)
      const bob=Math.sin(t*(def.gait==='scurry'?13:4)+i)
      const hover=(def.hover??0)*scale+(def.gait==='hop'?Math.max(0,bob)*4:bob*1.3)
      const x=Math.round(f.engaged?target:ranks[i])
      const y=foot-(i%2)*5
      if(f.engaged) hitY=y-hover-size*.47
      if (x>w+size) continue
      this.ground(x,y,size)
      c.save()
      c.translate(x,y-Math.round(hover))
      c.globalAlpha=1-f.fallen
      c.rotate(-f.fallen*1.42-(f.engaged?counter*.23:0))
      enemyCell(c,cell,size)
      if (f.hp>0 && f.hp<1) {
        c.fillStyle='#231724'
        c.fillRect(-10,-size-5,20,3)
        c.fillStyle='#fa805b'
        c.fillRect(-9,-size-4,Math.ceil(18*f.hp),1)
      }
      c.restore()
    }
    for (let i=members.length-1;i>=0;i--) {
      const hero=members[i], sheet=travellers[hero.species]
      if (!art(sheet.page).image) continue
      const image=dressed(sheet.page,outfitIndex(hero)).image as HTMLImageElement | HTMLCanvasElement
      const school=attackSchool(hero)
      const cycle=fighting ? (t/L.swing.period+1-i/members.length)%1 : 0
      const action=strikeEnvelope(Math.min(1,cycle*1.68))
      const home=heroRank(i,members.length,w,lead)
      const melee=school==='physical'
      const contact=melee ? .5/1.68 : .44
      const step=melee ? approach(cycle,contact) : 0
      const advance=step*(lead-home)+action.l*(melee?Math.max(0,target-lead-scale*1.15):scale*.12)
      const x=Math.round(home+advance-action.w*3-(i?0:counter*4))
      const y=foot-(i%2)*5+Math.round(step*6)
      const size=Math.round(scale*RENDER.sculpt.height[hero.species]/sheet.ink)
      const width=Math.round(size*sheet.ratio)
      const pace=hero.species==='stonebound' ? RENDER.hero.stoneboundPace : 1
      const frame=beat.walking && !reduced?Math.floor(t*7*pace+i)%4:action.l>.25?2:action.w>.5?3:1
      this.ground(x,y,width)
      this.heads.set(hero.id,{x:x/w,y:(y-size)/h})
      c.save()
      c.translate(x,y)
      if (beat.homeward) c.scale(-1,1)
      c.rotate(action.l*.19-action.w*.16-(i?0:counter*.14))
      const sw=image.width/4, sh=image.height/sheet.rows
      c.drawImage(image,frame*sw,sheet.row*sh,sw,sh,-Math.round(width/2),-Math.round(size*(1-sheet.foot)),width,size)
      c.restore()
      // Contact matches peak extension of strikeEnvelope at .5 / 1.68.
      if (fighting && cycle>.22 && cycle<contact+.11) {
        const progress=Math.min(1,(cycle-.22)/(contact-.22))
        const end=target-scale*.15
        const px=melee ? end : x+(end-x)*progress
        const arc=school==='ranged'?Math.sin(progress*Math.PI)*9:0
        const radius=scale*(melee?1.22:school==='magic'?.91:.82)
        c.save()
        c.translate(Math.round(px),Math.round((melee?hitY:y-size*.52+(hitY-y+size*.52)*progress)-arc+radius/2))
        c.globalAlpha=Math.min(1,(contact+.11-cycle)*10)
        const focus=element(hero)
        const tint=focus==='fire'?'#ff8d40':focus==='frost'?'#86eeff':focus==='venom'?'#b3e363':school==='magic'?'#e5b8ff':'#fff0ac'
        c.fillStyle=tint
        if (!melee) {
          // A straight fletching trail or two orbiting spell motes.
          for(let j=1;j<=6;j++) {
            const offset=school==='magic'?Math.round(Math.sin(t*14+j)*scale*.1):0
            c.fillRect(-3*j,Math.round(-radius/2)+offset,school==='magic'?2:3,2)
          }
        }
        if (melee) {
          c.translate(0,-radius/2)
          c.scale(-1,1)
          c.rotate((progress-.5)*1.1)
          c.translate(0,radius/2)
        }
        enemyCell(c,effects[school],radius)
        c.restore()
        if (progress===1) {
          c.fillStyle=tint
          const burst=(cycle-contact)/.11
          c.save()
          c.translate(Math.round(end),Math.round(hitY))
          c.globalAlpha=1-burst
          for(let k=0;k<6;k++) {
            const dx=Math.round((k-2.5)*scale*.09)
            if(focus==='fire') {
              const rise=Math.round(scale*(burst*.55+.08*(k%3)))
              c.fillRect(dx,-rise,3,Math.round(scale*.22))
            } else if(focus==='frost') {
              c.rotate(Math.PI/3)
              c.fillRect(-1,0,2,Math.round(scale*(.18+.32*burst)))
              c.fillRect(-3,Math.round(scale*.15),6,2)
            } else if(focus==='venom') {
              c.strokeStyle=tint
              c.beginPath()
              c.arc(dx,-Math.round(burst*scale*(.3+k%3*.18)),2+k%2,0,2*Math.PI)
              c.stroke()
            } else if(melee) {
              c.fillRect(dx,Math.round(-dx*(1+burst)),4,2)
            }
          }
          c.restore()
          const foe=live.find(f=>f.engaged)
          if(foe && encounter(hero,foe.id,party.floor).active) {
            c.fillStyle=party.floor%2?'#ffe1a1':'#8afadc'
            for(let k=0;k<12;k++) {
              const a=k*Math.PI/6+t*3
              c.fillRect(Math.round(x+Math.cos(a)*scale*.63),Math.round(y-size*.5+Math.sin(a)*scale*.63),2,2)
            }
          }
          for (let j=0;j<7;j++) {
            const r=(cycle-contact)*145
            c.fillRect(Math.round(end+Math.cos(j*2.7)*r),Math.round(hitY+Math.sin(j*2.7)*r),2,2)
          }
        }
      }
    }
    if (party.flare) {
      c.fillStyle=party.flare.pollen?'#ffcdff':'#ff6348'
      c.fillRect(lead+5,foot-scale*1.55,3,7)
      c.fillStyle=party.flare.pollen?'rgba(177,76,220,.14)':'rgba(255,62,31,.14)'
      c.fillRect(0,0,w,h)
    }
    if (beat.mode==='loot') {
      c.fillStyle='#ffce69'
      for (let i=0;i<7;i++) c.fillRect(target+i*4,foot-Math.round(Math.abs(Math.sin(i+beat.loot*7))*14*(1-beat.loot)),3,3)
    }
    return true
  }
}
