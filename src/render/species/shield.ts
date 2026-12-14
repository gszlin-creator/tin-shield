import type { Mesh } from 'three'
import { ellipsoid, sculpt } from '../sculpt'
import type { Roles } from './kit'

// The shared buckler for any hero with an offhand item (from the human warden mock): planks,
// a class-coloured ring, a brass rim and a steel boss. Tier repaints the rim and the boss.

const C = {
  rim: 0xe0b04a, ring: 0x2a56a8, ringHi: 0x3a6cc4, steel: 0xd0d8e0, steelLo: 0x8a98a8, wood: 0xa8743e, woodLo: 0x8a5a2e,
}

export const SHIELD_ROLES: Roles = { trim: C.rim, accent: C.ring, accentHi: C.ringHi, metal: C.steel, metalLo: C.steelLo }

/** The buckler, facing +z, centred on its boss. Turned and placed by the figure. */
export function buckler(): Mesh {
  return sculpt('shield-buckler', (p) => {
    const [x, y, z] = p
    const r = Math.hypot(x, y)
    let d = Math.max(r - 0.1, Math.abs(z + r * r * 1.2) - 0.008)
    const boss = ellipsoid(p, [0, 0, 0.004], [0.028, 0.028, 0.02])
    d = Math.min(d, boss)
    if (boss <= 0 && d === boss) return [d, z > 0.016 ? C.steel : C.steelLo]
    if (r > 0.086) return [d, C.rim]
    if (r > 0.074) return [d, C.ring]
    if (Math.abs(Math.sin(x * 120)) < 0.12) return [d, C.woodLo]
    return [d, Math.abs(x) < 0.03 && r > 0.04 ? C.ringHi : C.wood]
  }, [-0.11, -0.11, -0.04], [0.11, 0.11, 0.03])
}
