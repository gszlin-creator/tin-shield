import { CANAL, PLOTS } from '../buildings'
import { RENDER } from '../config'
import { plotCentre } from '../layout'

const mill = (CANAL.x0 + CANAL.x1) / 2
const shrine = plotCentre('shrine')
const market = plotCentre('market')
const gate = plotCentre('gate')
const tavern = plotCentre('tavern')
export const brook = (PLOTS.find(p => p.id === 'shrine')!.x - (RENDER.terraces.crossing + .7) / 2)
export const banks = [brook - 1.32, brook + 1.32] as const

// Cubic easing keeps both ends tangent to the flat landings.
function ease(x: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (x-a)/(b-a)))
  return t*t*(3-2*t)
}
// Each riser is also a mesh seam. The tread above it ends exactly where
// the next one starts, so feet and paving agree even on a diagonal path.
const forge = plotCentre('forge')
const apothecary = plotCentre('alchemist')
export const steps = [
  { start:tavern+2.55, end:apothecary-2.91, count:6, drop:.88 },
  { start:forge+2.12, end:market-2.56, count:5, drop:.64 },
  { start:shrine+2.36, end:gate-2.44, count:6, drop:.86 },
].flatMap(({start,end,count,drop}) => Array.from({length:count},(_,i)=>({
  x:start+(end-start)*i/(count-1), rise:drop/count,
})))

export function levelAt(x: number) {
  let y = .88
  for (const step of steps) {
    if (x < step.x) break
    y -= step.rise
  }
  return y
}

export function bridgeLift(x: number) {
  const u = (x-brook)/1.62
  return Math.abs(u) < 1 ? .27*(1-u*u) : 0
}

export function placeWalker(p: {x:number; y:number; z:number}) {
  const x = p.x
  const nearBridge = Math.min(Math.abs(x-mill),Math.abs(x-brook)) < 1.65
  const onRoad = nearBridge && p.z>2.53 ? 1 : ease(p.z,3.46,4.1)
  // Draw traffic into single narrow channels between parapets.
  const neck = Math.max(1-ease(Math.abs(x-mill),1.26,2.35),1-ease(Math.abs(x-brook),1.63,2.5))
  p.z += (RENDER.yard.laneZ-p.z)*neck*onRoad*.48
  if (nearBridge && onRoad) p.z = Math.max(RENDER.yard.laneZ-.98,Math.min(RENDER.yard.laneZ+.98,p.z))
  p.y += levelAt(x)+(bridgeLift(x)+.018)*onRoad
}

// A traveller's trip coordinate keeps increasing through the bend. Turn it
// into a curve tangent to the arch normal, after avoidance has chosen a lane.
export function throughGate(p: {x:number; z:number}, centre:number, inward:number) {
  const {approach, turn, z} = RENDER.gateLight
  const d = (p.x-centre)*inward
  if (d >= approach) return
  const u = Math.max(0,d/approach)
  const forward = Math.sin(turn)
  p.x = centre + inward*d*(forward+(1-forward)*u*(2-u))
  p.z = z + Math.cos(turn)*d*(1-u)*(1-u) + (p.z-z)*u*u*(3-2*u)
}
