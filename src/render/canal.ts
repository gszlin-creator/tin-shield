import { banks, brook, levelAt } from './kesh/route'
import { facade, hd, Mason, millTime, millWheel, streetLamp, tiles } from './kesh/art'
import { basin } from './kesh/basin'
import { Group } from 'three'
import { put, U, type Stamp } from './blocks'
import { CANAL, PLOTS } from './buildings'
import { RENDER } from './config'
import { hash } from './hash'
import { createWater, type Water } from './water'

/**
 * The canal: it runs from the foreground back past the street, under a stone
 * bridge that carries the street, and on past a watermill whose wheel turns in
 * the current. The wheel turns independently in the projected plane of its axle.
 */


/** A box in world units, as a stamp. */
function box(out: Stamp[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number): void {
  put(out, x0 / U, y0 / U, z0 / U, (x1 - x0) / U, (y1 - y0) / U, (z1 - z0) / U, color, { roughness: 1 })
}

function stoneTone(a: number, b: number): number {
  const stones = RENDER.canal.stone
  return stones[Math.floor(hash(a, b) * stones.length) % stones.length]
}

/** True when world x is over the open water of the canal. */
export function overCanal(x: number): boolean {
  return x > CANAL.x0 - 0.05 && x < CANAL.x1 + 0.05
}

/** True when (x, z) is on the bridge deck. */
export function onBridge(x: number, z: number): boolean {
  const spec = RENDER.canal
  return overCanal(x) && z > spec.bridgeZ0 && z < spec.bridgeZ1
}

/** Banks, bed, the bridge with its arches and parapets. Stamps, in block units. */
export function canalStamps(): Stamp[] {
  const spec = RENDER.canal
  const out: Stamp[] = []
  const { x0, x1 } = CANAL
  out.push(...raceStamps())
  box(out, x0 - 0.3, spec.bedY - 0.2, spec.far, x1 + 0.3, spec.bedY, spec.near, spec.bed)
  // Bank walls: coursed stone from the bed to the street, with a coping of bigger blocks.
  for (const [wx0, wx1, side] of [[x0 - 0.3, x0, 0], [x1, x1 + 0.3, 1]] as const) {
    const r = RENDER.kesh.basin
    box(out, wx0, spec.bedY, spec.far, wx1, -0.02, hd ? r.near : spec.near, spec.wall)
    if (hd) box(out, wx0, spec.bedY, r.far, wx1, -.02, spec.near, spec.wall)
    let n = 0
    for (let z: number = spec.far; z < spec.near; n++) {
      if (hd && z >= r.near && z < r.far) z = r.far
      const len = 0.28 + hash(n, side + 4) * 0.22
      for (let y = spec.waterY + 0.04; y < -0.08; y += 0.12) {
        const inset = hash(n * 7 + y * 10, side) * 0.02
        const face = side ? x1 : x0
        const dir = side ? 1 : -1
        box(out, Math.min(face, face - dir * (0.03 - inset)), y, z + (Math.round(y * 10) % 2) * 0.1, Math.max(face, face - dir * (0.03 - inset)), y + 0.1, z + len - 0.02, stoneTone(n, Math.round(y * 50)))
      }
      box(out, wx0 - (side ? 0 : 0.04), -0.02, z, wx1 + (side ? 0.04 : 0), 0.06, z + len - 0.03, stoneTone(n + 99, side))
      z += len
    }
  }
  // The bridge deck, then its arched faces front and back.
  const cx = (x0 + x1) / 2
  box(out, x0 - 0.35, spec.deckY - 0.22, spec.bridgeZ0, x1 + 0.35, spec.deckY, spec.bridgeZ1, spec.mortar)
  for (const face of [spec.bridgeZ0, spec.bridgeZ1 - 0.18]) {
    const rise = spec.deckY - spec.waterY
    for (let y = spec.waterY - 0.1, row = 0; y < spec.deckY - 0.02; y += 0.1, row++) {
      for (let x = x0 + (row % 2) * 0.09; x < x1; x += 0.18) {
        const ax = (x + 0.09 - cx) / ((x1 - x0) / 2)
        const ay = (y + 0.05 - (spec.waterY - 0.1)) / (rise * spec.arch * 1.6)
        if (ax * ax + ay * ay < 1) continue
        box(out, x, y, face, Math.min(x + 0.17, x1), y + 0.09, face + 0.18, stoneTone(row, Math.round(x * 60) + Math.round(face)))
      }
    }
    // Keystone.
    box(out, cx - 0.1, spec.waterY + rise * spec.arch * 1.6 - 0.02, face - 0.02, cx + 0.1, spec.waterY + rise * spec.arch * 1.6 + 0.16, face + 0.2, RENDER.canal.stone[2])
  }
  return out
}

/** The mill race's extent in world units: off the canal's right bank, in front of the mill. */
function raceBox(): { x0: number; x1: number; z0: number; z1: number } {
  const spec = RENDER.canal
  return { x0: CANAL.x1, x1: CANAL.x1 + spec.raceLength, z0: spec.millZ + 0.05, z1: spec.millZ + 0.05 + spec.raceWidth }
}

/** The race's stone walls and bed, and a cobbled quay between it and the street. */
export function raceStamps(): Stamp[] {
  const spec = RENDER.canal
  const out: Stamp[] = []
  const r = raceBox()
  // The race sits at street level (a leat): a dark bed and stone kerbs either side.
  box(out, r.x0, 0, r.z0, r.x1, 0.02, r.z1, spec.bed)
  for (let x = r.x0 + 0.3, n = 0; x < r.x1 + 0.15; x += 0.26, n++) {
    box(out, x, 0, r.z1, x + 0.24, 0.14, r.z1 + 0.22, stoneTone(n, 77))
    box(out, x, 0, r.z0 - 0.2, x + 0.24, 0.14, r.z0, stoneTone(n, 78))
  }
  box(out, r.x1, 0, r.z0 - 0.2, r.x1 + 0.2, 0.14, r.z1 + 0.22, stoneTone(5, 79))
  // Quay cobbles from the race to where the street's own cobbles begin.
  for (let z = r.z1 + 0.24, row = 0; z < 2; z += 0.2, row++) {
    for (let x = CANAL.x1 + 0.32 + (row % 2) * 0.12; x < CANAL.gapEnd; x += 0.26) {
      box(out, x, 0, z, x + 0.23, 0.07 + hash(row, Math.round(x * 30)) * 0.03, z + 0.17, stoneTone(row * 13, Math.round(x * 40)))
    }
  }
  return out
}

export interface Canal {
  group: Group
  step(seconds: number, night: boolean, frozen: boolean): void
}

// Painted blocks share the walker curve. Offset the first stone in alternate
// rows but trim both ends to the bank, leaving solid mortar below the joints.
function bridgeStone(stone: Mason) {
  const { deckY, bridgeZ0, bridgeZ1, parapet, hump } = RENDER.canal
  const left = CANAL.x0 - .3, right = CANAL.x1 + .3
  const rise = (x: number) => hump * (1 - ((2*x-left-right)/(right-left))**2)
  for (let row=0, z=bridgeZ0+.05; z<bridgeZ1-.05; z+=.2,row++) {
    for (let x=left-(row%2)*.13; x<right; x+=.26) {
      const a=Math.max(left,x), b=Math.min(right,x+.245)
      if (b-a<.02) continue
      // Vary the crop of the same painted stone used on the street walls.
      const u=.53+hash(row,x)*.35, v=.04+hash(x,row)*.35
      stone.box(['materials',u,v,.072,.048],a,deckY,z+.19,b-a,.04+rise((a+b)/2),.19)
    }
  }
  for (const z of [bridgeZ0+.02,bridgeZ1-.2]) {
    for (let x=left-.05; x<right+.05; x+=.24) {
      const h=parapet+rise(x+.12)
      stone.box(tiles.ashlar,x,deckY,z+.18,.232,h,.18)
      stone.box(tiles.coping,x-.01,deckY+h,z+.22,.239,.05,.24)
    }
  }
}

/** The water surface, the mill and its wheel. Built once; the mill appears when its file has loaded. */
export function createCanal(): Canal {
  const spec = RENDER.canal
  const group = new Group()
  const harbour = hd ? basin() : null
  if (harbour) group.add(harbour.group)
  const length = spec.near - spec.far
  const water: Water = createWater(CANAL.x1 - CANAL.x0, length, (CANAL.x0 + CANAL.x1) / 2, spec.waterY, (spec.near + spec.far) / 2, 'mill')
  const stream = createWater(banks[1]-banks[0], length, brook, levelAt(brook)+spec.waterY, (spec.near+spec.far)/2)
  group.add(water.mesh,stream.mesh)
  // Raised spillways feed the channels at the back of the street.
  const stone = new Mason()
  bridgeStone(stone)
  const falls = [water,stream].map(({mesh},i)=>{
    const {x,y}=mesh.position
    const width=i===0 ? spec.width : banks[1]-banks[0]
    const z=spec.far+.18
    const sheet=createWater(width,1.24,x,y+.6,z,'fall')
    group.add(sheet.mesh)
    stone.box(tiles.masonry,x-width/2,y,z-.035,width,1.16,.82)
    stone.box(tiles.stone,x-width/2,y+1.16,z-.01,width,.065,.86)
    for (const side of [-1,1]) {
      const edge=x+side*(width/2+.17)
      stone.box(tiles.masonry,edge-.18,y,z+.54,.36,1.42,1.56)
      stone.box(tiles.stone,edge-.22,y+1.42,z+.58,.44,.12,1.64)
    }
    return sheet
  })
  // The mill race returns to the main channel behind the stone sill.
  const race = raceBox()
  const raceWater: Water = createWater(race.z1 - race.z0, race.x1 - race.x0, (race.x0 + race.x1) / 2, 0.06, (race.z0 + race.z1) / 2)
  raceWater.mesh.rotation.y = Math.PI / 2
  group.add(raceWater.mesh)
  const mill=facade('mill',5.34,0).root
  const bank=CANAL.x1
  const base=RENDER.kesh.pavingY
  const front=spec.millZ+.74
  mill.position.set(bank+spec.millX,base,front)
  // Angle the wheel towards the street so its spokes read in parallel projection.
  const {axle,blades}=millWheel()
  const hub=spec.waterY+spec.wheelRadius-spec.wheelDepth
  const z=spec.wheelZ
  const angle=1.1
  axle.rotation.y=-angle
  axle.position.set((CANAL.x0+bank-spec.wheelWidth*Math.sin(angle))/2,hub,z+spec.wheelWidth*Math.cos(angle)/2)
  // Dress the exposed tops of both banks, leaving the quay open.
  const {near,far}=RENDER.kesh.basin
  for (const edge of [CANAL.x0-.3, bank]) {
    for (const [start,end] of [[spec.far,near],[far,spec.near]]) {
      for (let at=start;at<end;at+=.48) {
        const length=Math.min(.48,end-at)
        stone.box(tiles.coping,edge,.06,at+length,.3,.04,length-.008)
      }
    }
  }
  // Return the painted wall along the bank to the shaft bearing.
  stone.box(tiles.masonry,bank+.03,spec.waterY,z+.4,.88,hub-spec.waterY+.19,z+.4-front)
  stone.box(tiles.stone,bank,hub+.19,z+.44,.96,.1,z+.44-front)
  for (const post of [front+.18,z-.38,z+.24]) {
    stone.box(tiles.beam,bank-.03,base,post,.17,hub+.24-base,.15)
  }
  stone.box(tiles.beam,bank+.08,hub+.29,z+.33,.22,.14,z+.4-front)
  for (const x of [CANAL.x0-.21,bank+.21]) {
    for (const end of [spec.bridgeZ0+.1,spec.bridgeZ1-.1]) {
      const lamp=streetLamp(.58,true)
      lamp.position.set(x,spec.deckY+spec.parapet+.04,end)
      group.add(lamp)
    }
  }
  group.add(mill,axle,stone.finish(false))
  return {
    group,
    step(seconds, night, frozen) {
      harbour?.step(seconds, night, frozen)
      water.step(seconds, night, frozen)
      for (const fall of falls) fall.step(seconds,night,frozen)
      stream.step(seconds, night, frozen)
      raceWater.step(seconds * 1.6, night, frozen)
      if (!frozen) millTime.value=seconds*spec.wheelSpin
      blades.rotation.z=millTime.value
    },
  }
}

/** Ground pieces must skip the canal; this tells them the x ranges to the left and right of it. */
export function besideCanal(x0: number, x1: number): [number, number][] {
  const out: [number, number][] = []
  if (x0 < CANAL.x0 - 0.3) out.push([x0, Math.min(x1, CANAL.x0 - 0.3)])
  if (x1 > CANAL.x1 + 0.3) out.push([Math.max(x0, CANAL.x1 + 0.3), x1])
  return out
}

/** For street-lamp placement: lamp spots that would land in the canal move to the bridge ends. */
export function canalLampSpots(): number[] {
  return [CANAL.x0 - 0.45, CANAL.x1 + 0.45, PLOTS.length ? CANAL.gapEnd - 0.3 : CANAL.x1]
}
