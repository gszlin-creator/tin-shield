import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three'
import type { GameState } from '../sim/types'
import { PLOTS } from './buildings'
import { RENDER } from './config'
import { hash } from './hash'

export interface Motes {
  points: Points
  positions: Float32Array
}

export function createMotes(count: number): Motes {
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = hash(i, 9) * 20
    positions[i * 3 + 1] = hash(i, 10) * 4
    positions[i * 3 + 2] = 1 + hash(i, 11) * 4
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  const points = new Points(geometry, new PointsMaterial({
    color: RENDER.motes.emberColor,
    size: RENDER.motes.emberSize,
    transparent: true,
    opacity: RENDER.motes.emberOpacity,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  }))
  points.frustumCulled = false
  return { points, positions }
}

export function stepMotes(motes: Motes, state: GameState, dt: number, night: boolean, cam: number): void {
  const { positions } = motes
  const count = positions.length / 3
  const rain = state.weather === 'rain' || state.weather === 'storm'
  const snow = state.weather === 'snow'
  const forge = PLOTS.find((plot) => plot.id === 'forge')
  const forgeOn = Boolean(forge && (state.buildings.forge.level > 0 || state.buildings.forge.upgradingTo > 0))
  const mat = motes.points.material as PointsMaterial
  const spec = RENDER.motes
  mat.color.setHex(rain ? spec.rainColor : snow ? spec.snowColor : spec.emberColor)
  mat.size = rain ? spec.rainSize : snow ? spec.snowSize : spec.emberSize
  mat.opacity = rain ? spec.rainOpacity : spec.emberOpacity
  for (let i = 0; i < count; i++) {
    const ember = !rain && !snow && i < count * spec.emberShare
    let x = positions[i * 3]
    let y = positions[i * 3 + 1]
    let z = positions[i * 3 + 2]
    if (rain || snow) {
      y -= dt * (snow ? spec.snowFall : spec.rainFall)
      x += dt * (snow ? spec.snowDrift : spec.rainDrift)
      if (y < 0) {
        y = 6 + hash(i, 1) * 3
        x = cam - 6 + hash(i, 2) * 12
        z = 1 + hash(i, 4) * 5
      }
    } else if (ember && forgeOn && forge) {
      y += dt * spec.emberRise
      x += Math.sin(y * 4 + i) * 0.004
      if (y > 4.5) {
        y = 1.2
        x = forge.x + forge.w * 0.5 + (hash(i, 5) - 0.5) * 1.2
        z = 2.2
      }
    } else {
      y += dt * spec.dustRise
      x += dt * spec.dustDrift
      if (y > 5 || x > cam + 8) {
        y = 0.4 + hash(i, 6) * 3
        x = cam - 5 + hash(i, 7) * 10
        z = 1 + hash(i, 8) * 4
      }
    }
    if (!night && ember && !forgeOn) y = -2
    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z
  }
  motes.points.geometry.attributes.position.needsUpdate = true
}
