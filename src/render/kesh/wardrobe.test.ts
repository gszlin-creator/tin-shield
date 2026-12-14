import { expect,it } from 'vitest'
import { createGame } from '../../sim/create'
import { parseSave, serialize } from '../../sim/save'
import { outfitIndex, looksFor, tintSheet } from './wardrobe'
import { SPECIES_IDS } from '../../data/species'

it('supports the original and all three outfits on every species across saves',()=>{
  const state=createGame(32)
  for(const species of SPECIES_IDS) {
    const hero=state.heroes[0]
    hero.species=species
    for(let i=0;i<4;i++){
      hero.outfit=i
      const saved=parseSave(serialize(state,123),123)!.state.heroes[0]
      expect(outfitIndex(saved)).toBe(i)
      expect(new Set(looksFor(species)).size).toBe(4)
    }
  }
})

it('falls back to the same seeded look for old saves and invalid outfits',()=>{
  const state=createGame(90)
  const hero=state.heroes[0]
  const original=outfitIndex(hero)
  hero.outfit=99
  expect(outfitIndex(parseSave(serialize(state,1),1)!.state.heroes[0])).toBe(original)
})

it('preserves coverage and gives stone, moss and runes distinct pigments on all four poses',()=>{
  const frames=new Uint8ClampedArray(4*4*4*4)
  for(let pose=0;pose<4;pose++){
    frames.set([105,96,89,255, 96,125,38,184, 223,153,40,252, 0,0,0,0],(12+pose)*16)
  }
  const versions=[1,2,3].map(index=>{
    const copy=frames.slice()
    tintSheet(copy,16,4,'folk',index)
    expect(copy.filter((_,i)=>i%4===3)).toEqual(frames.filter((_,i)=>i%4===3))
    for(let pose=0;pose<4;pose++) {
      const start=(12+pose)*16
      expect(copy.slice(start,start+16)).toEqual(copy.slice(192,208))
      expect(copy.slice(start+12,start+16)).toEqual(new Uint8ClampedArray(4))
    }
    return copy
  })
  for(const start of [192,196,200]) {
    expect(new Set([frames,...versions].map(v=>v.slice(start,start+3).join()))).toHaveLength(4)
  }
})
