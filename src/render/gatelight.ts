// Paired gates with a shared light material and inward-facing shafts.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three'
import { facade } from './kesh/art'
import { levelAt } from './kesh/route'
import { RENDER } from './config'
import { streetBounds } from './edges'

export interface GateLight {
  group: Group
  step(seconds: number, night: boolean): void
}

/**
 * A grid quad from four corners (bilinear), with alpha per grid vertex from `alpha(u, v)`.
 * u runs a->b (and d->c), v runs a->d.
 */
function gradientQuad(a: number[], b: number[], c: number[], d: number[], nu: number, nv: number, alpha: (u: number, v: number) => number): BufferGeometry {
  const pos: number[] = []
  const col: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      for (let k = 0; k < 3; k++) {
        const top = a[k] + (b[k] - a[k]) * u
        const bot = d[k] + (c[k] - d[k]) * u
        pos.push(top + (bot - top) * v)
      }
      const al = alpha(u, v)
      col.push(1, 1, 1, al)
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const p = j * (nu + 1) + i
      idx.push(p, p + 1, p + nu + 2, p, p + nu + 2, p + nu + 1)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 4))
  g.setIndex(idx)
  return g
}

/** Separate rays within a sheet: bright streaks with dimmer gaps. */
const streak = (v: number, s: number): number => 0.35 + 0.65 * Math.pow(Math.sin(v * Math.PI * 3 + s * 1.7), 2)
const smooth = (t: number): number => t * t * (3 - 2 * t)
/** 0 at both ends, 1 in the middle band. */
const band = (t: number, edge: number): number => smooth(Math.min(1, Math.min(t, 1 - t) / edge))

export function createGateLight(): GateLight {
  const spec = RENDER.gateLight
  const group = new Group()
  const { left, right } = streetBounds()
  const portal = new Group()
  portal.add(facade('arch',spec.height).root)
  // Close the tunnel behind the walkers so they disappear inside the opening.
  const rear = gradientQuad([-1.22,-.18,-1.17],[1.22,-.18,-1.17],[1.22,2.42,-1.17],[-1.22,2.42,-1.17],1,1,()=>1)
  portal.add(new Mesh(rear,new MeshBasicMaterial({color:0x30243a,side:DoubleSide})))
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, color: new Color(spec.day) })
  // Give each shaft visible width across the opening, even looking head-on.
  for (let s=0;s<spec.sheets;s++) {
    const x = ((s+.5)/spec.sheets-.5)*spec.halfWidth*1.64
    const w = s%2 ? .16 : .29
    const top = 2.28-Math.abs(x)*.46
    const end = spec.reach*(.78+.07*s)
    const geo = gradientQuad([x-w,top,-.12],[x+w,top,-.12],
      [x+1.04+w*2,.04,end],[x+1.04-w*2,.04,end],14,16,
      (u,v)=>spec.sheetAlpha*band(u,.46)*band(v,.12)*(1-v)*streak(u,s))
    portal.add(new Mesh(geo,material))
  }
  const pool = gradientQuad(
    [-.78,.042,-.36],[.78,.042,-.36],[2.8,.042,spec.reach],[-.84,.042,spec.reach],
    14,14,(u,v)=>spec.poolAlpha*band(u,.48)*band(v,.21)*(1-v))
  portal.add(new Mesh(pool,material))
  for (const [x,inward] of [[left,1],[right,-1]]) {
    const gate=portal.clone()
    gate.position.set(x,levelAt(x)+RENDER.kesh.pavingY,spec.z)
    gate.rotation.y=inward*spec.turn
    gate.scale.x=inward
    group.add(gate)
  }
  const day = new Color(spec.day)
  const night = new Color(spec.night)
  return {
    group,
    step(seconds, isNight) {
      const shimmer = 1 + spec.shimmer * Math.sin(seconds * 0.7) * Math.sin(seconds * 0.23 + 1.3)
      material.color.copy(isNight ? night : day).multiplyScalar((isNight ? spec.nightGain : 1) * shimmer)
    },
  }
}
