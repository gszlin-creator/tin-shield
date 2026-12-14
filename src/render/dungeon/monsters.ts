import { strikeEnvelope } from './script'
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshToonMaterial, type Object3D } from 'three'
import { MONSTERS, type MonsterId } from '../../data/monsters'
import { buildCreature, warmCreatures } from './creatures'
import { DUNGEON_LOOK as L } from './look'

const BAR_GEO = new BoxGeometry(1, 1, 1)
const BAR_BACK = new MeshBasicMaterial({ color: 0x1a0e0c, toneMapped: false })
const BAR_FILL = new MeshBasicMaterial({ color: 0xe04a38, toneMapped: false })
const BAR_BOSS = new MeshBasicMaterial({ color: 0xf0b040, toneMapped: false })
const FLASH = new Color(0xffd8b0)
const BLACK = new Color(0x000000)

export { strikeEnvelope }

export interface MonsterPose {
  /** Seconds, for idle motion. */
  time: number
  hp: number
  fallen: number
  /** 0 to 1 through its own strike, 0 when not striking. */
  strike: number
  /** 0 to 1, how hard it was just hit. */
  hurt: number
  showBar: boolean
}

export interface Monster {
  id: MonsterId
  /** Place and turn this. */
  root: Group
  /** Model height in world units, once loaded. */
  height: number
  /** Half its length front to back, so big ones stand further off. */
  reach: number
  pose(p: MonsterPose): void
  dispose(): void
}

export function preloadMonsters(ids: MonsterId[]): void {
  warmCreatures(ids)
}

export function makeMonster(id: MonsterId): Monster {
  const def = MONSTERS[id]
  const root = new Group()
  const fall = new Group()
  const body = new Group()
  root.add(fall)
  fall.add(body)
  const back = new Mesh(BAR_GEO, BAR_BACK)
  const fill = new Mesh(BAR_GEO, def.toughness >= 3 ? BAR_BOSS : BAR_FILL)
  const bar = new Group()
  bar.add(back, fill)
  root.add(bar)
  back.scale.set(L.bar.width + 0.04, L.bar.height + 0.04, 0.02)
  fill.position.z = 0.015
  fill.scale.set(L.bar.width, L.bar.height, 0.02)

  const creature = buildCreature(id)
  if (!creature) throw new Error('Missing creature art for ' + id)
  const [width,depth,h] = creature.size
  const holder = new Group()
  holder.scale.setScalar(def.scale)
  holder.add(creature.body)
  body.add(holder)
  const joints = creature.joints
  const height = h * def.scale
  const turn = Math.abs(Math.sin(L.foes.turn))
  const reach = (width*turn + depth*Math.sqrt(1-turn*turn))*def.scale*.5
  const mats: MeshToonMaterial[] = []
  holder.traverse(node => {
    if (node instanceof Mesh && node.material instanceof MeshToonMaterial) mats.push(node.material)
  })

  const monster: Monster = {
    id,
    root,
    get height() {
      return height
    },
    get reach() {
      return reach
    },
    pose(p) {
      const t = p.time
      const { w, l } = strikeEnvelope(p.strike)
      const wp = Math.max(0, w)
      body.position.set(0, def.hover ?? 0, 0)
      body.rotation.set(0, 0, 0)
      body.scale.set(1, 1, 1)
      // Shared strike shape: wind back and squash (anticipation), snap forward to contact at 0.5, recoil.
      body.position.z += l * 0.5 - wp * 0.14
      switch (def.gait) {
        case 'scurry':
          body.position.y += Math.abs(Math.sin(t * 9)) * 0.03 * (1 - wp) + l * 0.05
          body.rotation.x = -wp * 0.15 + l * 0.22
          body.scale.set(1 + wp * 0.05, 1 - wp * 0.1, 1 - wp * 0.05 + l * 0.08)
          if (joints.tail) joints.tail.rotation.y = Math.sin(t * 5) * 0.5 + (wp - l) * 0.7
          if (joints.head) joints.head.rotation.x = -wp * 0.5 + l * 0.7 + Math.sin(t * 7) * 0.05 * (1 - wp)
          break
        case 'hop': {
          const idle = Math.sin(t * 3.2) * 0.07
          const squash = idle * (1 - wp) + wp * 0.3 - l * 0.22
          body.scale.set(1 - squash * 0.55, 1 - squash, 1 - squash * 0.55)
          body.position.y += l * 0.22
          break
        }
        case 'stride':
          if (joints.armR) joints.armR.rotation.x = -wp * 2.7 - l * 1.5 + Math.sin(t * 1.6) * 0.08 * (1 - wp)
          if (joints.armL) joints.armL.rotation.x = Math.sin(t * 1.6 + 1) * 0.12 - wp * 0.5 + l * 0.4
          if (joints.head) joints.head.rotation.x = -wp * 0.3 + l * 0.4
          if (joints.head) joints.head.rotation.z = Math.sin(t * 0.9) * 0.08 * (1 - wp)
          body.rotation.x = -wp * 0.14 + l * 0.2
          body.scale.y = 1 - wp * 0.05
          break
        case 'lurk': {
          if (joints.lid) joints.lid.rotation.x = -(0.3 + Math.max(0, Math.sin(t * 2.4)) * 0.22 + wp * 0.95) * (1 - l * 0.9)
          body.position.y += Math.abs(Math.sin(t * 2.4)) * 0.02 * (1 - wp) + l * 0.14
          body.scale.set(1 + wp * 0.06, 1 - wp * 0.12, 1 + wp * 0.06)
          break
        }
        case 'sway':
          body.rotation.z = Math.sin(t * 1.4) * 0.08 * (1 - wp)
          body.rotation.x = Math.sin(t * 1.1) * 0.06 - wp * 0.4 + l * 0.45
          if (joints.head) joints.head.rotation.x = -wp * 0.5 + l * 0.9 + Math.sin(t * 2.2) * 0.06
          break
        case 'float':
          body.position.y += Math.sin(t * 2) * 0.08 + l * 0.05
          body.rotation.y = Math.sin(t * 0.8) * 0.3 + l * 0.3
          body.rotation.z = -l * 0.25
          body.scale.setScalar(1 + Math.sin(t * 6) * 0.03 - wp * 0.14 + l * 0.12)
          break
        case 'loom':
          body.scale.set(1 + Math.sin(t * 1.3) * 0.02, 1 + Math.sin(t * 1.3 + 1) * 0.025 - wp * 0.04, 1)
          if (joints.armR) joints.armR.rotation.x = -wp * 2.7 - l * 1.4
          if (joints.head) joints.head.rotation.x = Math.sin(t * 0.7) * 0.06 * (1 - wp) - wp * 0.3 + l * 0.4
          body.rotation.x = -wp * 0.18 + l * 0.22
          break
      }
      // Hit reaction: knocked back and tipped, squashed flat for a beat, then springing back.
      const hh = p.hurt
      body.position.z -= hh * 0.2
      body.rotation.x -= hh * 0.14
      body.scale.x *= 1 + hh * 0.1
      body.scale.y *= 1 - hh * 0.15
      body.scale.z *= 1 + hh * 0.1
      for (const mat of mats) mat.emissive.copy(p.hurt > 0.05 ? FLASH : BLACK).multiplyScalar(p.hurt * 0.2)
      // The fall: tip away from the party, sink, and shrink out.
      const f = p.fallen
      fall.rotation.x = -f * 1.25
      fall.position.y = -Math.max(0, f - 0.5) * 0.6
      const fade = f > 0.75 ? Math.max(0.001, 1 - (f - 0.75) * 4) : 1
      fall.scale.setScalar(fade)
      root.visible = f < 1

      bar.visible = p.showBar && p.hp > 0
      bar.position.set(0, height + (def.hover ?? 0) + L.bar.lift, 0)
      bar.rotation.y = -root.rotation.y
      fill.scale.x = Math.max(0.0001, L.bar.width * p.hp)
      fill.position.x = -(L.bar.width * (1 - p.hp)) / 2
    },
    dispose() {
      root.traverse((node: Object3D) => {
        const mesh = node as Mesh
        if (mesh.isMesh && mesh.geometry !== BAR_GEO) {
          mesh.geometry.dispose()
          const mat = mesh.material
          if (mat !== BAR_BACK && mat !== BAR_FILL && mat !== BAR_BOSS && !Array.isArray(mat)) mat.dispose()
        }
      })
    },
  }
  return monster
}
