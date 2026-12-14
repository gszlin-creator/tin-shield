import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Matrix3,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from 'three'
import { rigSizes, segment, type RigFigure } from './rig'
import type { SpeciesId } from '../data/species'
import type { PoseKind } from './figures'

/**
 * Keyframed motion for the jointed heroes, in the spirit of hand-animated pixel sprites:
 * held key poses, eased in and out, with anticipation before a swing, a fast strike, a
 * freeze on contact (hit-stop), overshoot on the follow-through, and weight that moves
 * through the hips. Secondary pieces (cloth, ears, hair) trail on springs, and a smear
 * ribbon follows the weapon through the fast frames.
 */

export type Ease = 'linear' | 'in' | 'out' | 'inout' | 'hold' | 'back'

type Rot = [number, number, number]

export interface Key {
  /** Time of this key, as a fraction of the clip (0..1). */
  at: number
  /** Easing from this key to the next. */
  ease: Ease
  /** Joint rotations, added on top of the rest pose. Joints left out sit at rest. */
  pose: Partial<Record<string, Rot>>
  /** Pelvis offset from its rest height, world units. */
  hips?: Rot
}

export interface Clip {
  name: string
  seconds: number
  loop: boolean
  keys: Key[]
  /** Fraction where the weapon connects: the clip freezes here for `hitStop` seconds. */
  hitAt?: number
  hitStop?: number
  /** Fractions between which the weapon leaves a smear. */
  smear?: [number, number]
}

function eased(kind: Ease, t: number): number {
  switch (kind) {
    case 'linear':
      return t
    case 'in':
      return t * t * t
    case 'out':
      return 1 - (1 - t) ** 3
    case 'inout':
      return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
    case 'hold':
      return 0
    case 'back': {
      // Overshoot past the next key, then settle on it.
      const s = 1.9
      const u = t - 1
      return 1 + u * u * ((s + 1) * u + s)
    }
  }
}

const ZERO: Rot = [0, 0, 0]

/** Swap left and right and mirror the sideways rotations: turns the first half of a walk into the second. */
function mirrorKey(key: Key, shift: number): Key {
  const pose: Partial<Record<string, Rot>> = {}
  for (const [name, r] of Object.entries(key.pose)) {
    if (!r) continue
    const other = name.endsWith('L') ? `${name.slice(0, -1)}R` : name.endsWith('R') ? `${name.slice(0, -1)}L` : name
    pose[other] = [r[0], -r[1], -r[2]]
  }
  const hips = key.hips ? ([-key.hips[0], key.hips[1], key.hips[2]] as Rot) : undefined
  return { at: key.at + shift, ease: key.ease, pose, hips }
}

/** The joint rotations and hip offset of a clip at time `t` (0..1). */
export function sample(clip: Clip, t: number): { pose: Map<string, Rot>; hips: Rot } {
  const keys = clip.keys
  let i = keys.length - 1
  for (let k = 0; k < keys.length; k++) {
    if (keys[k].at > t) {
      i = k - 1
      break
    }
  }
  if (i < 0) i = 0
  const a = keys[i]
  const b = keys[i + 1] ?? (clip.loop ? { ...keys[0], at: 1 } : a)
  const span = Math.max(1e-6, b.at - a.at)
  const u = eased(a.ease, Math.min(1, Math.max(0, (t - a.at) / span)))
  const pose = new Map<string, Rot>()
  const names = new Set([...Object.keys(a.pose), ...Object.keys(b.pose)])
  for (const name of names) {
    const ra = a.pose[name] ?? ZERO
    const rb = b.pose[name] ?? ZERO
    pose.set(name, [ra[0] + (rb[0] - ra[0]) * u, ra[1] + (rb[1] - ra[1]) * u, ra[2] + (rb[2] - ra[2]) * u])
  }
  const ha = a.hips ?? ZERO
  const hb = b.hips ?? ZERO
  return { pose, hips: [ha[0] + (hb[0] - ha[0]) * u, ha[1] + (hb[1] - ha[1]) * u, ha[2] + (hb[2] - ha[2]) * u] }
}

/** Put a sampled pose on the rig. Rest rotations (the hunch) stay underneath. */
export function applyPose(rig: RigFigure, pose: Map<string, Rot>, hips: Rot): void {
  const hunch = rig.look.hunch
  for (const [name, node] of Object.entries(rig.joints)) {
    const r = pose.get(name) ?? ZERO
    node.rotation.set(r[0], r[1], r[2])
  }
  rig.joints.waist.rotation.x += hunch
  rig.joints.head.rotation.x += -hunch * 0.6
  const hip = rigSizes(rig.look).hip
  rig.joints.pelvis.position.set(hips[0], hip + hips[1], hips[2])
}

// --- Clips ------------------------------------------------------------------------------

/**
 * Walk: four key poses per step (contact, down, passing, up), mirrored for the other foot.
 * The hips drop on the down, rise on the up, roll toward the swinging leg, and turn with the
 * leading leg; the chest counter-turns and the head stays level.
 */
const WALK_HALF: Key[] = [
  {
    at: 0,
    ease: 'out',
    hips: [0, -0.012, 0],
    pose: {
      hipL: [-0.52, 0, 0], kneeL: [0.06, 0, 0], ankleL: [-0.22, 0, 0],
      hipR: [0.42, 0, 0], kneeR: [0.22, 0, 0], ankleR: [0.38, 0, 0],
      shoulderR: [-0.42, 0, -0.06], elbowR: [-0.45, 0, 0], shoulderL: [0.38, 0, 0.06], elbowL: [-0.12, 0, 0],
      pelvis: [0, -0.1, 0], waist: [0.04, 0.16, 0], head: [-0.02, -0.06, 0],
    },
  },
  {
    at: 0.12,
    ease: 'inout',
    hips: [0.014, -0.04, 0],
    pose: {
      hipL: [-0.34, 0, 0], kneeL: [0.32, 0, 0], ankleL: [0.02, 0, 0],
      hipR: [0.3, 0, 0], kneeR: [0.62, 0, 0], ankleR: [0.42, 0, 0],
      shoulderR: [-0.3, 0, -0.06], elbowR: [-0.55, 0, 0], shoulderL: [0.3, 0, 0.06], elbowL: [-0.2, 0, 0],
      pelvis: [0, -0.07, 0.07], waist: [0.08, 0.12, -0.05], head: [-0.06, -0.04, -0.03],
    },
  },
  {
    at: 0.25,
    ease: 'inout',
    hips: [0.01, -0.006, 0],
    pose: {
      hipL: [0.02, 0, 0], kneeL: [0.1, 0, 0], ankleL: [-0.04, 0, 0],
      hipR: [-0.35, 0, 0], kneeR: [1.05, 0, 0], ankleR: [0.2, 0, 0],
      shoulderR: [-0.02, 0, -0.06], elbowR: [-0.4, 0, 0], shoulderL: [0.02, 0, 0.06], elbowL: [-0.3, 0, 0],
      pelvis: [0, 0, 0.04], waist: [0.04, 0.02, -0.03], head: [-0.02, 0, -0.02],
    },
  },
  {
    at: 0.37,
    ease: 'in',
    hips: [0.004, 0.018, 0],
    pose: {
      hipL: [0.3, 0, 0], kneeL: [0.04, 0, 0], ankleL: [0.34, 0, 0],
      hipR: [-0.62, 0, 0], kneeR: [0.4, 0, 0], ankleR: [-0.1, 0, 0],
      shoulderR: [0.26, 0, -0.06], elbowR: [-0.25, 0, 0], shoulderL: [-0.3, 0, 0.06], elbowL: [-0.5, 0, 0],
      pelvis: [0, 0.07, 0], waist: [0.02, -0.12, 0], head: [0, 0.05, 0],
    },
  },
]

export const WALK: Clip = {
  name: 'walk',
  seconds: 0.92,
  loop: true,
  keys: [...WALK_HALF.map((k) => ({ ...k, at: k.at * (0.5 / 0.5) })), ...WALK_HALF.map((k) => mirrorKey(k, 0.5))],
}

/**
 * Overhead chop with a one-handed weapon in the right hand.
 * Anticipation: sink, coil the chest back, lift the weapon high behind the head (slow).
 * Strike: two fast frames down and across. Contact: freeze. Follow-through: the body
 * overshoots forward and down, then recovers to guard.
 */
export const ATTACK: Clip = {
  name: 'attack',
  seconds: 0.95,
  loop: false,
  hitAt: 0.42,
  hitStop: 0.09,
  smear: [0.33, 0.5],
  keys: [
    {
      at: 0,
      ease: 'inout',
      hips: [0, -0.01, 0],
      pose: {
        hipL: [-0.3, 0, 0.04], kneeL: [0.3, 0, 0], ankleL: [-0.02, 0, 0],
        hipR: [0.25, 0, -0.04], kneeR: [0.25, 0, 0], ankleR: [0.2, 0, 0],
        shoulderR: [-0.5, 0, -0.15], elbowR: [-0.9, 0, 0], wristR: [0.2, 0, 0],
        shoulderL: [-0.6, 0, 0.2], elbowL: [-0.9, 0, 0],
        waist: [0.06, 0, 0], head: [-0.04, 0, 0],
      },
    },
    {
      // Anticipation: sink and coil.
      at: 0.3,
      ease: 'in',
      hips: [-0.02, -0.05, -0.05],
      pose: {
        hipL: [-0.5, 0, 0.06], kneeL: [0.55, 0, 0], ankleL: [-0.02, 0, 0],
        hipR: [0.38, 0, -0.06], kneeR: [0.55, 0, 0], ankleR: [0.3, 0, 0],
        shoulderR: [-2.85, 0.2, -0.35], elbowR: [-1.25, 0, 0], wristR: [0.75, 0, 0],
        shoulderL: [-1.0, 0, 0.35], elbowL: [-1.0, 0, 0],
        pelvis: [0, -0.22, 0], waist: [-0.2, -0.45, 0.06], head: [0.1, 0.32, 0],
      },
    },
    {
      // Strike, mid-swing (one fast frame).
      at: 0.36,
      ease: 'linear',
      hips: [0, -0.03, 0.06],
      pose: {
        hipL: [-0.55, 0, 0.06], kneeL: [0.45, 0, 0], ankleL: [0, 0, 0],
        hipR: [0.42, 0, -0.06], kneeR: [0.35, 0, 0], ankleR: [0.32, 0, 0],
        shoulderR: [-2.0, 0, -0.2], elbowR: [-0.5, 0, 0], wristR: [0.2, 0, 0],
        shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0],
        pelvis: [0, 0.05, 0], waist: [0.15, 0.1, 0], head: [-0.02, -0.08, 0],
      },
    },
    {
      // Contact. The clip freezes here for the hit-stop.
      at: 0.42,
      ease: 'out',
      hips: [0.01, -0.07, 0.12],
      pose: {
        hipL: [-0.7, 0, 0.05], kneeL: [0.7, 0, 0], ankleL: [0.1, 0, 0],
        hipR: [0.5, 0, -0.05], kneeR: [0.4, 0, 0], ankleR: [0.4, 0, 0],
        shoulderR: [-1.35, -0.1, -0.1], elbowR: [-0.12, 0, 0], wristR: [-0.3, 0, 0],
        shoulderL: [0.3, 0, 0.25], elbowL: [-0.4, 0, 0],
        pelvis: [0, 0.18, 0], waist: [0.32, 0.4, 0], head: [-0.2, -0.22, 0],
      },
    },
    {
      // Follow-through: overshoot past contact.
      at: 0.58,
      ease: 'inout',
      hips: [0.01, -0.08, 0.13],
      pose: {
        hipL: [-0.75, 0, 0.05], kneeL: [0.78, 0, 0], ankleL: [0.12, 0, 0],
        hipR: [0.52, 0, -0.05], kneeR: [0.45, 0, 0], ankleR: [0.42, 0, 0],
        shoulderR: [-0.75, -0.3, 0.1], elbowR: [-0.1, 0, 0], wristR: [-0.5, 0, 0],
        shoulderL: [0.45, 0, 0.3], elbowL: [-0.35, 0, 0],
        pelvis: [0, 0.24, 0], waist: [0.42, 0.52, 0.04], head: [-0.26, -0.3, 0],
      },
    },
    {
      // Recover to guard.
      at: 1,
      ease: 'hold',
      hips: [0, -0.01, 0],
      pose: {
        hipL: [-0.3, 0, 0.04], kneeL: [0.3, 0, 0], ankleL: [-0.02, 0, 0],
        hipR: [0.25, 0, -0.04], kneeR: [0.25, 0, 0], ankleR: [0.2, 0, 0],
        shoulderR: [-0.5, 0, -0.15], elbowR: [-0.9, 0, 0], wristR: [0.2, 0, 0],
        shoulderL: [-0.6, 0, 0.2], elbowL: [-0.9, 0, 0],
        waist: [0.06, 0, 0], head: [-0.04, 0, 0],
      },
    },
  ],
}

// --- Playback with hit-stop ---------------------------------------------------------------

/** Turns wall-clock time into clip time, holding still for the hit-stop. Returns clip t (0..1) and whether it is frozen. */
export function clipTime(clip: Clip, seconds: number): { t: number; frozen: boolean } {
  const stop = clip.hitAt !== undefined ? clip.hitStop ?? 0 : 0
  const total = clip.seconds + stop
  let s = clip.loop ? seconds % total : Math.min(seconds, total)
  const hitS = (clip.hitAt ?? 2) * clip.seconds
  if (s < hitS) return { t: s / clip.seconds, frozen: false }
  if (s < hitS + stop) return { t: clip.hitAt ?? 0, frozen: true }
  s -= stop
  return { t: Math.min(1, s / clip.seconds), frozen: false }
}

// --- Secondary motion ------------------------------------------------------------------------

/** A dangling chain (cloth flap, ear, hair tail) that lags and swings behind its anchor. */
export class Trailer {
  readonly links: Group[] = []
  private angle: number[][] = []
  private speed: number[][] = []
  private last = new Vector3()
  private lastVel = new Vector3()
  private started = false
  private readonly world = new Vector3()
  private readonly local = new Vector3()

  /**
   * `anchor` is the joint it hangs from; `meshes` are the pieces, each hanging down (-y) from its pivot,
   * `length` apart. `stiff` and `damp` set the spring; `swing` how far acceleration throws it.
   */
  constructor(
    anchor: Object3D,
    at: [number, number, number],
    meshes: Mesh[],
    length: number,
    private stiff = 140,
    private damp = 9,
    private swing = 0.06,
    private rest: [number, number] = [0, 0],
  ) {
    let parent: Object3D = anchor
    meshes.forEach((mesh, i) => {
      const pivot = new Group()
      if (i === 0) pivot.position.set(at[0], at[1], at[2])
      else pivot.position.set(0, -length, 0)
      pivot.add(mesh)
      parent.add(pivot)
      this.links.push(pivot)
      this.angle.push([0, 0])
      this.speed.push([0, 0])
      parent = pivot
    })
  }

  step(dt: number): void {
    const root = this.links[0]
    root.parent?.updateWorldMatrix(true, false)
    root.getWorldPosition(this.world)
    if (!this.started) {
      this.last.copy(this.world)
      this.started = true
    }
    const vel = this.world.clone().sub(this.last).divideScalar(Math.max(dt, 1e-4))
    const acc = vel.clone().sub(this.lastVel).divideScalar(Math.max(dt, 1e-4))
    this.last.copy(this.world)
    this.lastVel.copy(vel)
    // Acceleration in the anchor's frame: the chain swings the opposite way, plus a drag from velocity.
    const parent = root.parent
    if (!parent) return
    const inv = parent.matrixWorld.clone().invert()
    this.local.copy(acc).addScaledVector(vel, 6).applyMatrix3(new Matrix3().setFromMatrix4(inv))
    // Keep hanging toward world down when the anchor tilts.
    const down = new Vector3(0, -1, 0).transformDirection(inv)
    const hangX = Math.atan2(-down.z, -down.y)
    const hangZ = Math.atan2(down.x, -down.y)
    for (let i = 0; i < this.links.length; i++) {
      const a = this.angle[i]
      const v = this.speed[i]
      const lag = i === 0 ? 1 : 0.6
      const targetX = (i === 0 ? hangX : 0) + Math.max(-1.1, Math.min(1.1, this.local.z * this.swing)) * lag + this.rest[0]
      const targetZ = (i === 0 ? hangZ : 0) + Math.max(-0.9, Math.min(0.9, -this.local.x * this.swing)) * lag + this.rest[1]
      const follow = i === 0 ? 0 : this.angle[i - 1][0] * 0.35
      v[0] += ((targetX + follow - a[0]) * this.stiff - v[0] * this.damp) * dt
      v[1] += ((targetZ - a[1]) * this.stiff - v[1] * this.damp) * dt
      a[0] += v[0] * dt
      a[1] += v[1] * dt
      this.links[i].rotation.set(a[0], 0, a[1])
    }
  }
}

// --- Weapon smear -------------------------------------------------------------------------------

/**
 * Held kit that knows its own blade (the sculpted species): the line from grip to tip in the
 * `kit-` pivot's frame. bladeLine uses it instead of guessing from the farthest vertex, which
 * would pick the butt of a spear held high on the shaft.
 */
export const heldLines = new WeakMap<Object3D, { base: Vector3; tip: Vector3 }>()

/** The far tip and the grip end of the kit held at a joint (its `kit-` pivot), in that joint's frame. Null until the kit loads. */
export function bladeLine(joint: Object3D): { base: Vector3; tip: Vector3 } | null {
  const point = new Vector3()
  let far: Vector3 | null = null
  let best = 0
  const kit = joint.children.find((child) => child.name.startsWith('kit-'))
  if (!kit) return null
  const line = heldLines.get(kit)
  if (line) {
    kit.updateMatrix()
    return { base: line.base.clone().applyMatrix4(kit.matrix), tip: line.tip.clone().applyMatrix4(kit.matrix) }
  }
  joint.updateWorldMatrix(true, true)
  const inv = joint.matrixWorld.clone().invert()
  kit.traverse((node) => {
    if (!(node instanceof Mesh) || node.name === 'outline') return
    const pos = node.geometry.getAttribute('position')
    if (!pos) return
    for (let i = 0; i < pos.count; i += 3) {
      point.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld).applyMatrix4(inv)
      const d = point.length()
      if (d > best) {
        best = d
        far = point.clone()
      }
    }
  })
  if (!far) return null
  const tip: Vector3 = far
  return { tip, base: tip.clone().multiplyScalar(0.3) }
}

/** A fading ribbon swept by the weapon over the last few frames. */
export class Smear {
  readonly mesh: Mesh
  private history: [Vector3, Vector3][] = []
  private readonly geo = new BufferGeometry()

  constructor(private keep = 6, color = 0xfff2d0) {
    this.geo.setAttribute('position', new BufferAttribute(new Float32Array(keep * 2 * 3), 3))
    this.geo.setAttribute('color', new BufferAttribute(new Float32Array(keep * 2 * 3), 3))
    const index: number[] = []
    for (let i = 0; i < keep - 1; i++) {
      const a = i * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    this.geo.setIndex(index)
    const mat = new MeshBasicMaterial({ color, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
    this.mesh = new Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
  }

  /** Feed the blade's world-space base and tip each frame; `on` says whether this frame should leave a trail. */
  push(base: Vector3, tip: Vector3, on: boolean): void {
    if (!on) {
      this.history.shift()
    } else {
      this.history.push([base.clone(), tip.clone()])
      if (this.history.length > this.keep) this.history.shift()
    }
    const pos = this.geo.getAttribute('position') as BufferAttribute
    const col = this.geo.getAttribute('color') as BufferAttribute
    const n = this.history.length
    for (let i = 0; i < this.keep; i++) {
      const pair = this.history[Math.max(0, Math.min(n - 1, i - (this.keep - n)))]
      const fade = n < 2 ? 0 : Math.max(0, (i - (this.keep - n)) / (n - 1))
      for (let s = 0; s < 2; s++) {
        const p = pair ? pair[s] : new Vector3()
        pos.setXYZ(i * 2 + s, p.x, p.y, p.z)
        const k = fade * fade * (s ? 1 : 0.35)
        col.setXYZ(i * 2 + s, k, k * 0.92, k * 0.75)
      }
    }
    pos.needsUpdate = true
    col.needsUpdate = true
    this.mesh.visible = n >= 2
  }
}

// --- Dressing a figure ------------------------------------------------------------------------

function clothPiece(name: string, w: number, h: number, color: number, color2: number): Mesh {
  return segment(`trail|${name}|${color}`, w, h, 0.03, (u, v) => ((u * 7 + v * 3) % 1 > 0.85 || v < 0.12 ? color2 : color), 0.5, 1, 0.5, 0.2)
}

function darker(hex: number, k: number): number {
  const r = ((hex >> 16) & 255) * k
  const g = ((hex >> 8) & 255) * k
  const b = (hex & 255) * k
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)
}

/** Tabard flaps front and back, a short cape, and a hair lock for humans: the pieces that trail on springs. */
export function dressTrailers(rig: RigFigure, species: SpeciesId): Trailer[] {
  const j = rig.joints
  const look = rig.look
  const tab = look.tunic2
  const dark = darker(tab, 0.7)
  const trunk = 0.32 * look.trunk
  const out = [
    new Trailer(j.pelvis, [0, -0.08, 0.1 * look.trunk + 0.01], [clothPiece('tabF1', 0.14, 0.09, tab, dark), clothPiece('tabF2', 0.12, 0.08, tab, dark)], 0.09, 160, 10, 0.05, [-0.05, 0]),
    new Trailer(j.pelvis, [0, -0.06, -0.1 * look.trunk - 0.01], [clothPiece('tabB1', 0.16, 0.1, tab, dark), clothPiece('tabB2', 0.14, 0.09, tab, dark)], 0.1, 140, 9, 0.06, [0.08, 0]),
  ]
  const cape = species === 'goblin' ? 0x4a3a2e : species === 'stonebound' ? 0x4a5a3a : 0x3a3448
  const capeD = darker(cape, 0.7)
  out.push(new Trailer(j.waist, [0, trunk * 0.92, -0.11 * look.trunk], [clothPiece('cape1', 0.3 * look.trunk, 0.13, cape, capeD), clothPiece('cape2', 0.28 * look.trunk, 0.12, cape, capeD), clothPiece('cape3', 0.26 * look.trunk, 0.1, cape, capeD)], 0.12, 110, 8, 0.07, [0.12, 0]))
  if (species === 'human') out.push(new Trailer(j.head, [0, look.head[1] * 0.85, -look.head[2] / 2], [clothPiece('hair1', 0.06, 0.07, look.hair, look.hair), clothPiece('hair2', 0.05, 0.06, look.hair, look.hair)], 0.07, 120, 7, 0.08, [0.3, 0]))
  return out
}

/**
 * The dungeon panel and the street play a strike as t 0..1 over about half a second.
 * This maps that onto the attack clip with the hit-stop inside it: wind-up to 0.4,
 * frozen on contact until 0.52, then follow-through and recovery.
 */
export function strikeTime(t: number): { t: number; frozen: boolean } {
  const hit = ATTACK.hitAt ?? 0.42
  const u = Math.min(1, Math.max(0, t))
  if (u < 0.4) return { t: (u / 0.4) * hit, frozen: false }
  if (u < 0.52) return { t: hit, frozen: true }
  return { t: hit + ((u - 0.52) / 0.48) * (1 - hit), frozen: false }
}

// --- Short actions over the walk (the old arm-angle poses) ------------------------------------

function ease(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)
}

/** Arm angles (radians about x; negative is forward and up) for each pose at time t. */
export function poseAngles(kind: PoseKind, t: number): { armR: number; armL: number; lean: number; lift: number; twist: number } {
  const u = Math.min(1, Math.max(0, t))
  if (kind === 'attack') {
    // Wind up overhead, a fast chop, then settle back.
    if (u < 0.4) {
      const k = ease(u / 0.4)
      return { armR: -2.7 * k, armL: -0.4 * k, lean: -0.12 * k, lift: 0, twist: 0.25 * k }
    }
    if (u < 0.55) {
      const k = ease((u - 0.4) / 0.15)
      return { armR: -2.7 + 2.2 * k, armL: -0.4 + 0.2 * k, lean: -0.12 + 0.34 * k, lift: 0, twist: 0.25 - 0.45 * k }
    }
    const k = ease((u - 0.55) / 0.45)
    return { armR: -0.5 * (1 - k), armL: -0.2 * (1 - k), lean: 0.22 * (1 - k), lift: 0, twist: -0.2 * (1 - k) }
  }
  if (kind === 'hit') {
    const k = Math.sin(u * Math.PI)
    return { armR: 0.5 * k, armL: 0.5 * k, lean: -0.35 * k, lift: 0, twist: Math.sin(u * Math.PI * 3) * 0.12 * k }
  }
  if (kind === 'block') {
    const k = Math.sin(Math.min(1, u * 1.3) * Math.PI * 0.5)
    return { armR: -0.3 * k, armL: -1.45 * k, lean: 0.08 * k, lift: 0, twist: -0.2 * k }
  }
  if (kind === 'cheer') {
    const wave = Math.sin(u * Math.PI * 4)
    const k = Math.sin(u * Math.PI)
    return { armR: (-2.6 + wave * 0.3) * k, armL: (-2.6 - wave * 0.3) * k, lean: -0.05 * k, lift: Math.abs(Math.sin(u * Math.PI * 2)) * 0.12, twist: 0 }
  }
  return { armR: 0, armL: 0, lean: 0, lift: 0, twist: 0 }
}
