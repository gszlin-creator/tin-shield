import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { ClassId } from '../data/classes'
import type { ItemId } from '../data/items'
import type { SpeciesId } from '../data/species'
import { material } from './blocks'
import { RENDER } from './config'
import { ATTACK, WALK, Smear, applyPose, bladeLine, dressTrailers, poseAngles, sample, strikeTime } from './motion'
import { gearFor, instantiate, modelState, requestModel, type Socket } from './modelFiles'
import { makeSculptedFigure } from './sculpted'
import { addOutline, buildRig, heroBody, lookFor, markGlow, poseRig, rigSizes, stepRig, type RigFigure } from './rig'

export interface FigureSpec {
  species: SpeciesId
  seed: number
  weapon: ItemId | null
  armour: ItemId | null
  helm?: ItemId | null
  offhand?: ItemId | null
  classId: ClassId
  town?: boolean
}

/** A short action layered over the walk or idle. `t` runs 0 to 1 through the move. */
export type PoseKind = 'none' | 'attack' | 'hit' | 'block' | 'cheer'

export interface Figure {
  root: Group
  /** The jointed rig underneath, for keyframed motion (motion.ts). */
  rig: RigFigure
  setStep(phase: number, moving: boolean): void
  setCarry(on: boolean): void
  /** Call after setStep. Overrides the arms (and leans the body) for an action. */
  setPose(kind: PoseKind, t: number): void
  /** Pulses glowing kit (tier 4 ruby, tier 5 pearl). `seconds` is any running clock. */
  setGlow(seconds: number): void
}

export { poseAngles }

const BOX = new BoxGeometry(1, 1, 1)

let style: 'rig' | 'sculpt' | null = null

/** Which bodies to build: RENDER.figures, or `?figures=sculpt|rig` for this page load (read once). */
export function figureStyle(): 'rig' | 'sculpt' {
  if (style) return style
  const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('figures')
  style = asked === 'sculpt' || asked === 'rig' ? asked : RENDER.figures
  return style
}

/**
 * A hero, hireling or villager: the jointed voxel rig from rig.ts, with kit
 * from public/models/gear/<species>/ mounted on its joints once the files load.
 * With `figureStyle()` 'sculpt' it is a sculpted species instead (sculpted.ts).
 */
export function makeFigure(spec: FigureSpec): Figure {
  if (figureStyle() === 'sculpt') return makeSculptedFigure(spec)
  const root = new Group()
  const look = lookFor(spec.species, spec.seed, spec.classId, spec.town === true)
  const rig = buildRig(spec.species, look)
  root.add(rig.root)
  const chest = new Mesh(BOX, material({ color: 0x6a4a2c }))
  chest.scale.set(0.2, 0.18, 0.16)
  chest.position.set(0, 0.16, -0.2)
  chest.visible = false
  rig.joints.waist.add(chest)
  if (!spec.town) mountKit(spec, rig)
  // Heroes get trailing cloth and a swing smear; townsfolk stay cheap.
  const trailers = spec.town ? [] : dressTrailers(rig, spec.species)
  const smear = spec.town ? null : new Smear(6)
  if (smear) root.add(smear.mesh)
  let blade: { base: Vector3; tip: Vector3 } | null = null
  let last = 0
  let frozen = false
  const a = new Vector3()
  const b = new Vector3()
  return {
    root,
    rig,
    setStep(phase, moving) {
      if (moving) {
        const s = sample(WALK, (((phase / (Math.PI * 2)) % 1) + 1) % 1)
        applyPose(rig, s.pose, s.hips)
      } else stepRig(rig, phase, false)
      const now = performance.now() / 1000
      const dt = last ? Math.min(0.05, now - last) : 1 / 60
      last = now
      if (!trailers.length || frozen) return
      root.updateMatrixWorld(true)
      for (const trailer of trailers) trailer.step(dt)
    },
    setCarry(on) {
      chest.visible = on
    },
    setPose(kind, t) {
      frozen = false
      if (kind !== 'attack') {
        smear?.push(a, b, false)
        if (kind === 'none') return
        poseRig(rig, poseAngles(kind, t))
        return
      }
      const at = strikeTime(t)
      frozen = at.frozen
      const s = sample(ATTACK, at.t)
      applyPose(rig, s.pose, s.hips)
      if (!smear) return
      root.updateMatrixWorld(true)
      const wrist = rig.joints.wristR
      blade ??= bladeLine(wrist)
      if (!blade) return
      a.copy(blade.base).applyMatrix4(wrist.matrixWorld)
      b.copy(blade.tip).applyMatrix4(wrist.matrixWorld)
      root.worldToLocal(a)
      root.worldToLocal(b)
      const window = ATTACK.smear ?? [0, 0]
      if (!at.frozen) smear.push(a, b, at.t >= window[0] && at.t <= window[1])
    },
    setGlow(seconds) {
      const glow = 1 + Math.sin(seconds * 2.4) * 0.35
      rig.root.traverse((node) => {
        if (node instanceof Mesh && node.material instanceof MeshBasicMaterial && node.userData.kitGlow) node.material.color.setScalar(glow)
      })
    },
  }
}

/** Where each kit socket sits on the rig: the joint it rides on, the offset from that joint, and the kit's scale. */
function socketPlace(socket: Socket, rig: RigFigure): { joint: Group; at: [number, number, number]; scale: number | [number, number, number] } {
  const k = RENDER.rig
  const sizes = rigSizes(rig.look)
  const j = rig.joints
  if (socket === 'handR') return { joint: j.wristR, at: [0, -k.hand * 0.5, 0], scale: k.kitHeld }
  if (socket === 'handL') return { joint: j.wristL, at: [0, -k.hand * 0.5, 0.02], scale: k.kitHeld }
  if (socket === 'head') {
    // Helms were drawn round a head ten kit voxels wide and seven deep; stretch them to this species' head.
    const [hw, hh, hd] = rig.look.head
    return { joint: j.head, at: [0, sizes.brow, 0], scale: [hw / k.helmFit[0], hh / k.helmFit[1], hd / k.helmFit[2]] }
  }
  if (socket === 'chest') return { joint: j.waist, at: [0, 0.05, sizes.trunkDepth / 2], scale: k.kitBody }
  if (socket === 'shoulderL') return { joint: j.shoulderL, at: [0.02, 0.02, 0], scale: k.kitBody }
  return { joint: j.shoulderR, at: [-0.02, 0.02, 0], scale: k.kitBody }
}

function mountKit(spec: FigureSpec, rig: RigFigure): void {
  const pieces = gearFor(spec)
  if (!pieces.length) return
  const apply = (): boolean => {
    for (const piece of pieces) {
      if (modelState(piece.file) === 'idle') requestModel(piece.file)
      if (modelState(piece.file) === 'loading') return false
    }
    for (const piece of pieces) {
      const gear = instantiate(piece.file)
      if (!gear) continue
      markGlow(gear.group)
      // Kit shares the heroes' shading and outline so it reads as one figure.
      gear.group.traverse((node) => {
        if (!(node instanceof Mesh) || node.name === 'outline' || node.material instanceof MeshBasicMaterial) return
        node.material = heroBody()
        addOutline(node)
      })
      const origin = gear.meta.origin ?? [0, 0, 0]
      const rotation = gear.meta.rotation ?? [0, 0, 0]
      gear.group.position.set(-origin[0], -origin[2], -origin[1])
      const place = socketPlace(piece.socket, rig)
      const pivot = new Group()
      pivot.name = `kit-${piece.socket}`
      pivot.position.set(...place.at)
      pivot.rotation.set(rotation[0], rotation[1], rotation[2])
      if (piece.socket === 'head') {
        // Fit the helm to this head from the helm's own size: a little wider than the head, height in proportion.
        const [hw, , hd] = rig.look.head
        const across = (hw * RENDER.rig.helmWrap) / Math.max(1, gear.size[0])
        pivot.scale.set(across, across, (hd * RENDER.rig.helmWrap) / Math.max(1, gear.size[2]))
      } else if (typeof place.scale === 'number') pivot.scale.setScalar(place.scale)
      else pivot.scale.set(...place.scale)
      pivot.add(gear.group)
      place.joint.add(pivot)
    }
    return true
  }
  if (!apply()) {
    const onReady = (): void => {
      if (apply()) window.removeEventListener('guild-models', onReady)
    }
    window.addEventListener('guild-models', onReady)
  }
}
