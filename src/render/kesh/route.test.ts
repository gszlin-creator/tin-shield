import { createTownsfolk, stepTownsfolk, turnAtGates } from '../townsfolk'
import { streetBounds } from '../edges'
import { pitRect, plotCentre } from '../layout'
import { expect, it, vi } from 'vitest'
import { Group, Mesh, Texture, TextureLoader, Vector3 } from 'three'
import { createGame } from '../../sim/create'
import { assemblePlots, raisePlots } from '../plots'
import { CANAL, PLOTS } from '../buildings'
import { RENDER } from '../config'
import { bridgeLift, brook, levelAt, placeWalker, steps, throughGate } from './route'

it('descends towards the cellar', () => {
  const samples = Array.from({length:420},(_,i)=>i/10)
  for (const x of samples) {
    expect(levelAt(x+.1)).toBeLessThanOrEqual(levelAt(x))
  }
  expect(levelAt(2)-levelAt(PLOTS[PLOTS.length-1].x+2)).toBeGreaterThan(2)
})

it('keeps traffic between both pairs of parapets', () => {
  for (const mid of [(CANAL.x0+CANAL.x1)/2,brook]) {
    for (const z of [4.13,4.75,5.75]) {
      const p = {x:mid,y:0,z}
      placeWalker(p)
      expect(Math.abs(p.z-RENDER.yard.laneZ)).toBeLessThan(.65)
      expect(p.y).toBeCloseTo(levelAt(mid)+bridgeLift(mid)+.018)
    }
  }
  expect(bridgeLift(brook)).toBeGreaterThan(0)
})

it('centres the gate on the stair and keeps paving clear of the first step', () => {
  const pit = pitRect()
  expect((pit.x0+pit.x1)/2).toBeCloseTo(plotCentre('gate')+RENDER.glide.offset.gate)
  expect(RENDER.yard.laneZ-RENDER.terraces.width/2).toBeGreaterThan(pit.z1)
})

it('keeps the centre of the road straight through every district', () => {
  for (let x=0;x<plotCentre('gate');x+=.1) {
    const p = { x, y: 0, z: RENDER.yard.laneZ }
    placeWalker(p)
    expect(p.z).toBeCloseTo(RENDER.yard.laneZ)
  }
})

it('keeps the full chapel descent within the two landings with room for each tread', () => {
  const shrine=PLOTS.find(p=>p.id==='shrine')!
  const gate=PLOTS.find(p=>p.id==='gate')!
  const upper=shrine.x+shrine.w
  const flight=steps.filter(s=>s.x>upper && s.x<gate.x)
  expect(levelAt(upper)-levelAt(gate.x)).toBeCloseTo(.86)
  for (const [i,step] of flight.entries()) {
    const previous=i ? flight[i-1].x : upper
    expect(step.x-previous).toBeGreaterThan(.17)
    expect(RENDER.yard.laneZ-RENDER.terraces.width/2).toBeGreaterThan(pitRect().z1)
  }
})

it('keeps plots level and puts walkable stone steps between them', () => {
  for (const plot of PLOTS) expect(levelAt(plot.x)).toBe(levelAt(plot.x+plot.w))
  for (const id of ['tavern','forge','shrine']) {
    const index = PLOTS.findIndex(p=>p.id===id)
    const start = PLOTS[index].x+PLOTS[index].w
    const end = PLOTS[index+1].x
    let last = levelAt(start), count = 0
    for (let x=start;x<end;x+=.01) {
      const p = {x,y:0,z:RENDER.yard.laneZ}
      placeWalker(p)
      expect(p.y).toBeCloseTo(levelAt(x)+.018)
      if (levelAt(x)===last) continue
      expect(last-levelAt(x)).toBeGreaterThan(.1)
      expect(last-levelAt(x)).toBeLessThan(.17)
      last = levelAt(x)
      count++
    }
    expect(count).toBeGreaterThanOrEqual(5)
  }
})

it('plants painted thresholds on the landing during construction and at full height', () => {
  const loader = vi.spyOn(TextureLoader.prototype,'load').mockImplementation(()=>new Texture())
  vi.stubGlobal('document',{ createElement:()=>({getContext:()=>null}) })
  try {
    const state = createGame(42)
    for (const {id} of PLOTS) state.buildings[id].level=1
    const world = new Group()
    const {roots} = assemblePlots(world,state)
    for (const rising of [true,false]) {
      for (const {id} of PLOTS) {
        const built=state.buildings[id]
        built.upgradingTo=rising ? 2 : 0
        built.upgradeDoneAt=state.timeMs+30000
      }
      raisePlots(roots,state)
      world.updateMatrixWorld(true)
      for (const {id} of PLOTS) {
        const meshes:Mesh[]=[]
        roots.get(id)!.model.traverse(o=>{
          if (o instanceof Mesh && !Array.isArray(o.material) && o.material.alphaTest>0) meshes.push(o)
        })
        expect(meshes).toHaveLength(1)
        const wall=meshes[0]
        const up=new Vector3(0,1,0).transformDirection(wall.matrixWorld)
        expect(up.y).toBeCloseTo(1)
        const right=new Vector3(1,0,0).transformDirection(wall.matrixWorld)
        expect(right.z).toBeCloseTo(-Math.sin(RENDER.terraces.fronts[id][1]))
        const surface=levelAt(plotCentre(id))+RENDER.kesh.pavingY+
          (id==='guild'?RENDER.terraces.guildRise+RENDER.terraces.guildCap:0)
        const bottom=wall.localToWorld(new Vector3(0,-.5,0))
        const top=wall.localToWorld(new Vector3(0,.5,0))
        expect(bottom.y).toBeLessThanOrEqual(surface)
        expect((surface-bottom.y)/(top.y-bottom.y)).toBeLessThan(.09)
        if (id==='gate') {
          const pit=pitRect()
          expect(bottom.z).toBeCloseTo(pit.z0+.02)
          expect(bottom.x).toBeCloseTo((pit.x0+pit.x1)/2)
        }
      }
    }
  } finally {
    loader.mockRestore()
    vi.unstubAllGlobals()
  }
})

it('takes both walking lanes through the centre of each arch in either direction', () => {
  for (const inward of [-1,1]) {
    const {z,turn,approach,halfWidth}=RENDER.gateLight
    for (const laneZ of [4.13,5.75]) {
      let prev=-Infinity
      for (let i=-20;i<=30;i++) {
        const p={x:inward*i/10,z:laneZ}
        throughGate(p,0,inward)
        const along=p.x*inward*Math.sin(turn)+(p.z-z)*Math.cos(turn)
        const across=p.x*Math.cos(turn)-(p.z-z)*inward*Math.sin(turn)
        expect(along).toBeGreaterThan(prev)
        prev=along
        if (Math.abs(along)<.5) expect(Math.abs(across)).toBeLessThan(halfWidth-.4)
        if (!i) expect(along).toBeCloseTo(0)
        if (i/10>=approach) expect(p.z).toBe(laneZ)
      }
    }
  }
})

it('brings travellers in and sends them out through both gates during normal street updates', () => {
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockImplementation(()=>new Texture())
  try {
    const towns=createTownsfolk(), group=new Group()
    const {left,right}=streetBounds()
    const trips=new Set<string>()
    for (let frame=0;frame<400;frame++) {
      stepTownsfolk(towns,50,group)
      for (const {figure} of towns) if (figure.root.visible) placeWalker(figure.root.position)
      turnAtGates(towns)
      for (const {figure,x,dir} of towns) {
        if (!figure.root.visible) continue
        const p=figure.root.position
        for (const centre of [left,right]) {
          if (Math.abs(x-centre)>.04) continue
          expect(Math.abs(p.x-centre)).toBeLessThan(.04)
          expect(Math.abs(p.z-RENDER.gateLight.z)).toBeLessThan(.06)
          trips.add(centre+'/'+dir)
        }
      }
    }
    expect(trips.size).toBe(4)
  } finally {
    loader.mockRestore()
  }
})

it('gives Stonebound a slower walk and step cycle on the same stretch of road', () => {
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockImplementation(()=>new Texture())
  try {
    const towns=createTownsfolk(), group=new Group()
    for (let i=0;i<100;i++) stepTownsfolk(towns,50,group)
    const stone=towns.find(t=>t.species==='stonebound')!
    const human=towns.find(t=>t.species==='human')!
    for (const t of [stone,human]) {
      t.x=plotCentre('guild')
      t.phase=t.pause=t.away=0
      t.dir=1
      t.nextPause=5
    }
    stepTownsfolk(towns,100,group)
    expect(stone.x).toBeGreaterThan(plotCentre('guild'))
    expect(stone.x).toBeLessThan(human.x)
    expect(stone.phase).toBeLessThan(human.phase)
  } finally {
    loader.mockRestore()
  }
})
