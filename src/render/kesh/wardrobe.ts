import { Texture } from 'three'
import type { SpeciesId } from '../../data/species'
import { art } from './art'

type Page = 'pair' | 'folk' | 'kin'
const rows:Record<Page,SpeciesId[]>={
  pair:['goblin','corvi'],folk:['human','burrowkin','mirefolk','stonebound'],kin:['elf','dwarf','drake'],
}
export function outfitIndex(hero:{seed?:number; outfit?:number}) {
  return hero.outfit ?? Math.abs(Math.floor(hero.seed ?? 0)) % 4
}

// Midtone and trim for three local materials per species. The original ink,
// pose, highlights and alpha come from the painted frames at every scale.
type Dye = [string,number,number]
const palette:Record<SpeciesId,[Dye,Dye,Dye]>={
  stonebound:[['Slate',0x61788e,0x49f7dd],['Basalt',0x514555,0xff6531],['Marble',0xc3b7a8,0x85a2ff]],
  goblin:[['Kelp',0x32877a,0x84a343],['Saffron',0xcf822d,0x8d9e50],['Plum',0x885395,0x739274]],
  corvi:[['Magpie',0x547a90,0x5ab4ac],['Russet',0xa04832,0xb7804c],['Starling',0x624489,0x779ad5]],
  human:[['Pine',0x508348,0x966747],['Claret',0xa53849,0x925337],['Iris',0x7355a9,0x70537a]],
  burrowkin:[['Marten',0x3a8076,0xb7793a],['Fox',0x974637,0xd2692a],['Ash',0x645890,0x8697b1]],
  mirefolk:[['Lagoon',0x266781,0x4ab597],['Newt',0x843c2e,0xeb823c],['Lotus',0x914774,0x92acda]],
  elf:[['Willow',0x39815c,0xb67540],['Autumn',0xad492c,0xd9954a],['Moon',0x6576ac,0xc6c7db]],
  dwarf:[['Verdigris',0x397e74,0xb26537],['Garnet',0xa93741,0x674437],['Iron',0x526585,0xabb3bb]],
  drake:[['Jade',0x77513a,0x329a79],['Sunscale',0x943f2a,0xd59936],['Amethyst',0x325779,0x965db7]],
}
export function looksFor(species:SpeciesId) {
  return ['Original',...palette[species].map(p=>p[0])]
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
// Select existing pigments instead of drawing new shapes over moving joints.
export function tintSheet(data:Uint8ClampedArray,width:number,height:number,page:Page,index:number) {
  if(index<1||index>3) return
  const rowH=height/rows[page].length
  for(let y=0;y<height;y++){
    const species=rows[page][Math.floor(y/rowH)]
    const [,cloth,accent]=palette[species][index-1]
    const v=y%rowH/rowH
    for(let x=0;x<width;x++){
      const i=(y*width+x)*4
      if(!data[i+3]) continue
      const r=data[i],g=data[i+1],b=data[i+2]
      const u=x%(width/4)/(width/4)
      const l=.28*r+.56*g+.16*b
      const gold=r>g*1.15 && g>b*1.65 && r>150
      const green=g>b*1.5 && g>r*.78
      const cool=b>r*.89 || g>r*.94
      let dye=cloth, weight=1, gain=1
      switch(species){
        case 'stonebound':
          if(green) dye=[0x52a384,0xa64e29,0x71934e][index-1]
          else if(gold) { dye=accent; gain=1.22 }
          else gain=[1.18,.91,1.65][index-1]
          break
        case 'goblin':
          if(green) dye=accent
          else if(r<g*2.02 || g>b*1.85 || v<.29) continue
          break
        case 'corvi':
          if(!cool || gold) continue
          if(v<.32) dye=accent
          gain=1.27
          break
        case 'human':
          if(!cool) continue
          break
        case 'burrowkin':
          if(gold || (u<.38 && v>.34)) continue
          if(v<.34) { if(l>125) continue; dye=accent }
          else if(v>.72) continue
          break
        case 'mirefolk':
          if(green) dye=accent
          else if(b<g*.94 || gold) continue
          break
        case 'elf':
          if(v<.34) { if(u>.54 || !gold) continue; dye=accent }
          else if(u<.31 && v<.57 || gold || v>.79) continue
          break
        case 'dwarf':
          if(v<.31 && u>.52 && l>95) continue
          if(u>.43 && r>g*1.49 && g>b*1.28 && v<.64) dye=accent
          else if(gold || u<.24 || v>.72) continue
          break
        case 'drake':
          if(gold || v<.21 && g>r*.72) continue
          if(r>g*1.55 && b<g*1.2) dye=accent
          else if(u<.34 && v<.65 || b<g*.95) continue
          break
      }
      // Preserve dark outlines and mix the original reflected light into highlights.
      weight*=clamp((l-10)/28)*clamp((256-l)/48)
      for(let k=0;k<3;k++){
        const pigment=dye>>(16-k*8)&255
        const shade=l*gain/114
        const target=pigment*Math.min(1,shade)+(255-pigment)*clamp((shade-1)*.66)
        data[i+k]+=(target-data[i+k])*weight*.87
      }
    }
  }
}

const cache=new Map<string,Texture>()
export function dressed(page:Page,index:number):Texture {
  const base=art(page)
  if(!index || typeof document==='undefined') return base
  const key=page+index
  const cached=cache.get(key)
  if(cached) return cached
  const canvas=document.createElement('canvas')
  const result=new Texture(canvas)
  result.colorSpace=base.colorSpace
  result.magFilter=base.magFilter
  result.minFilter=base.minFilter
  cache.set(key,result)
  const paint=()=>{
    const img=base.image as HTMLImageElement
    canvas.width=img.width
    canvas.height=img.height
    const c=canvas.getContext('2d')!
    c.drawImage(img,0,0)
    const pixels=c.getImageData(0,0,img.width,img.height)
    tintSheet(pixels.data,img.width,img.height,page,index)
    c.putImageData(pixels,0,0)
    result.needsUpdate=true
  }
  if(base.image) paint()
  else window.addEventListener('kesh-'+page,paint,{once:true})
  return result
}
