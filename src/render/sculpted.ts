import { Box3, BoxGeometry, Group, Matrix4, Mesh, Vector3 } from 'three'
import type { SpeciesId } from '../data/species'
import { tierOf } from '../data/items'
import { material } from './blocks'
import { RENDER } from './config'
import type { Figure, FigureSpec } from './figures'
import { ATTACK, WALK, Smear, applyPose, bladeLine, heldLines, poseAngles, sample, strikeTime } from './motion'
import { poseRig, type Look, type RigFigure } from './rig'
import { withRes, withTint, type Pose, type SculptRig } from './sculpt'
import { SPECIES_DEFS } from './species'
import { CLASS_ACCENT, bodyWant, paintMap, weaponWant, type Held, type Roles, type SpeciesDef } from './species/kit'
import { SHIELD_ROLES, buckler } from './species/shield'

// ---------------------------------------------------------------------------
// Heroes and villagers in the sculpted character design language (docs/ART-STYLE.md), behind
// RENDER.figures / ?figures=sculpt. Same Figure contract as figures.ts; the body is one of the
// six species in src/render/species, handed to motion.ts as a RigFigure (same joint names).
// Kit: each species keeps its own signature weapon; the tier of the hero's kit shows as paint
// (interim, see docs/STATUS.md). The old .vox kit is not mounted.
// ---------------------------------------------------------------------------

type Rot = [number, number, number]

/** Standing height of each species as drawn (local units), measured once from its rest pose. */
const restHeights = new Map<SpeciesId, number>()

function restHeight(id: SpeciesId, body: SculptRig): number {
  const known = restHeights.get(id)
  if (known) return known
  body.root.updateMatrixWorld(true)
  const h = Math.max(0.1, new Box3().setFromObject(body.root).max.y)
  restHeights.set(id, h)
  return h
}

/** Put a held piece in a `kit-` pivot on a joint, with its blade line for the swing smear. */
function mount(joint: Group, held: Held, name: string): Group {
  const pivot = new Group()
  pivot.name = name
  held.object.updateMatrix()
  pivot.add(held.object)
  heldLines.set(pivot, {
    base: new Vector3(...held.base).applyMatrix4(held.object.matrix),
    tip: new Vector3(...held.tip).applyMatrix4(held.object.matrix),
  })
  joint.add(pivot)
  return pivot
}

/** A plain Look for code that reads one (applyPose, poseRig); the sculpted body carries its own paint. */
function lookOf(def: SpeciesDef, want: Roles, hipY: number): Look {
  const r = { ...def.roles, ...want }
  const skin = r.skin ?? 0x888888
  const cloth = r.accent ?? r.cloth ?? 0x666666
  return {
    skin, skin2: r.skinLo ?? skin, hair: r.hair ?? skin, tunic: cloth, tunic2: r.accentLo ?? cloth,
    belt: 0x3e2a1a, pants: r.pants ?? cloth, boots: 0x4a3020,
    head: [0.3, 0.3, 0.3], trunk: 1, arm: 1, leg: 1, hunch: def.hunch, hipY,
  }
}

const BOX = new BoxGeometry(1, 1, 1)
const ARMS = ['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR']

/** A hero, hireling or villager as a sculpted species. Same contract as makeFigure. */
export function makeSculptedFigure(spec: FigureSpec): Figure {
  const def = SPECIES_DEFS[spec.species]
  const town = spec.town === true
  const outfits = RENDER.outfits.town
  const want = bodyWant(def, {
    seed: spec.seed,
    classId: spec.classId,
    armour: town ? 0 : tierOf(spec.armour),
    outfit: town ? outfits[Math.abs(spec.seed) % outfits.length] : undefined,
  })
  const res = RENDER.sculpt.resBy[spec.species] ?? RENDER.sculpt.res
  const body = withRes(res, () => withTint(paintMap(def.roles, want), () => def.body()))
  const j = body.j
  const scale = RENDER.sculpt.height[spec.species] / restHeight(spec.species, body)
  body.root.scale.setScalar(scale)
  const root = new Group()
  root.add(body.root)
  const rig: RigFigure = { root: body.root, joints: j, look: lookOf(def, want, j.pelvis.position.y) }

  if (!town && spec.weapon) {
    const held = withRes(res, () => withTint(paintMap(def.roles, weaponWant(tierOf(spec.weapon))), () => def.weapon()))
    mount(j.wristR, held, 'kit-handR')
  }
  if (!town && spec.offhand) {
    const accent = CLASS_ACCENT[spec.classId]
    const tint = paintMap(SHIELD_ROLES, { ...weaponWant(tierOf(spec.offhand)), accent: accent.accent, accentHi: accent.accentHi })
    const shield = withRes(res, () => withTint(tint, () => buckler()))
    shield.rotation.y = Math.PI / 2 - 0.35
    shield.position.set(...def.shield.at)
    shield.scale.setScalar(def.shield.scale)
    mount(j.wristL, { object: shield, base: [0, 0, 0], tip: [0, 0.1, 0] }, 'kit-handL')
  }

  const chest = new Mesh(BOX, material({ color: 0x6a4a2c }))
  chest.scale.setScalar(def.carry.size)
  chest.scale.y *= 0.9
  chest.position.set(...def.carry.at)
  chest.visible = false
  j.waist.add(chest)

  const smear = town ? null : new Smear(6)
  if (smear) root.add(smear.mesh)
  let blade: { base: Vector3; tip: Vector3 } | null = null
  const a = new Vector3()
  const b = new Vector3()
  const v = new Vector3()
  const inv = new Matrix4()

  /** Drop or lift the pelvis so the lowest sole point rests on y = 0 (the cobbles). */
  function ground(): void {
    root.updateMatrixWorld(true)
    inv.copy(root.matrixWorld).invert()
    let low = Infinity
    for (const ankle of [j.ankleL, j.ankleR]) {
      for (const s of def.sole) low = Math.min(low, v.set(s[0], s[1], s[2]).applyMatrix4(ankle.matrixWorld).applyMatrix4(inv).y)
    }
    if (Number.isFinite(low)) j.pelvis.position.y -= low / scale
  }

  /** The species' idle with a breath and a slow look around. Rest lean (hunch) is taken back out: applyPose adds it. */
  function idle(phase: number): Map<string, Rot> {
    const breath = Math.sin(phase * 0.35)
    const pose = new Map<string, Rot>()
    const held: Pose = def.idle
    for (const [name, r] of Object.entries(held)) if (r) pose.set(name, [r[0], r[1], r[2]])
    const waist = pose.get('waist') ?? [0, 0, 0]
    pose.set('waist', [waist[0] - def.hunch + breath * 0.02, waist[1], waist[2]])
    const head = pose.get('head') ?? [0, 0, 0]
    pose.set('head', [head[0] + def.hunch * 0.6, head[1] + Math.sin(phase * 0.13) * 0.18, head[2] + Math.sin(phase * 0.2) * 0.04])
    for (const n of ['shoulderL', 'shoulderR']) {
      const s = pose.get(n) ?? [0, 0, 0]
      pose.set(n, [s[0] + breath * 0.03, s[1], s[2]])
    }
    return pose
  }

  return {
    root,
    rig,
    setStep(phase, moving) {
      if (moving) {
        const s = sample(WALK, (((phase / (Math.PI * 2)) % 1) + 1) % 1)
        applyPose(rig, s.pose, s.hips)
      } else applyPose(rig, idle(phase), [0, 0, 0])
      ground()
    },
    setCarry(on) {
      chest.visible = on
    },
    setPose(kind, t) {
      if (kind !== 'attack') {
        smear?.push(a, b, false)
        if (kind === 'none') return
        // Start from plain arms so the species' idle attitude (hand on hip) does not twist the action.
        for (const n of ARMS) j[n].rotation.set(0, 0, 0)
        poseRig(rig, poseAngles(kind, t))
        return
      }
      const at = strikeTime(t)
      const s = sample(ATTACK, at.t)
      applyPose(rig, s.pose, s.hips)
      ground()
      if (!smear) return
      root.updateMatrixWorld(true)
      const wrist = j.wristR
      blade ??= bladeLine(wrist)
      if (!blade) return
      a.copy(blade.base).applyMatrix4(wrist.matrixWorld)
      b.copy(blade.tip).applyMatrix4(wrist.matrixWorld)
      root.worldToLocal(a)
      root.worldToLocal(b)
      const window = ATTACK.smear ?? [0, 0]
      if (!at.frozen) smear.push(a, b, at.t >= window[0] && at.t <= window[1])
    },
    setGlow() {
      // No glowing kit yet in the sculpted style (tier 5 is sea-green paint for now).
    },
  }
}
