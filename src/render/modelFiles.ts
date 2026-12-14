import { ITEMS, type ItemId } from '../data/items'
import type { SpeciesId } from '../data/species'
import type { Hero } from '../sim/types'
import { cropVox, parseVox, voxObject, type VoxMeta, type VoxModel } from './vox'
import { Group } from 'three'

/** Written by scripts/models/build_vox.py (goblin) and build_heroes.py (everyone else). */
export const HERO_VOX: Partial<Record<SpeciesId, string>> = {
  goblin: 'heroes/goblin.vox',
  human: 'heroes/human.vox',
  burrowkin: 'heroes/burrowkin.vox',
  corvi: 'heroes/corvi.vox',
  mirefolk: 'heroes/mirefolk.vox',
  stonebound: 'heroes/stonebound.vox',
}

export type Socket = 'handR' | 'handL' | 'head' | 'chest' | 'shoulderL' | 'shoulderR'

export interface GearPiece {
  file: string
  socket: Socket
}

/**
 * The authored parts a hero's kit snaps on. Each species has its own look for
 * every tier, in public/models/gear/<species>/ (build_heroes.py).
 */
export function gearFor(hero: Pick<Hero, 'species' | 'weapon' | 'armour'> & Partial<Pick<Hero, 'helm' | 'offhand'>>): GearPiece[] {
  const dir = `gear/${hero.species}`
  const pieces: GearPiece[] = []
  const tier = (id: ItemId | null | undefined) => (id ? ITEMS[id].tier ?? 0 : 0)
  const w = tier(hero.weapon)
  const a = tier(hero.armour)
  const h = tier(hero.helm)
  const o = tier(hero.offhand)
  if (w) pieces.push({ file: `${dir}/weapon-${w}.vox`, socket: 'handR' })
  if (o) pieces.push({ file: `${dir}/shield-${o}.vox`, socket: 'handL' })
  if (h) pieces.push({ file: `${dir}/helm-${h}.vox`, socket: 'head' })
  if (a) {
    pieces.push({ file: `${dir}/chest-${a}.vox`, socket: 'chest' })
    if (a >= 2) {
      pieces.push({ file: `${dir}/pauldron-${a}.vox`, socket: 'shoulderL' })
      pieces.push({ file: `${dir}/pauldron-${a}.vox`, socket: 'shoulderR' })
    }
  }
  return pieces
}

interface Loaded {
  model: VoxModel
  meta: VoxMeta
  size: [number, number, number]
  object: () => Group
}

const pending = new Map<string, Promise<Loaded | null>>()
const ready = new Map<string, Loaded | null>()
let epoch = 0

export function modelEpoch(): number {
  return epoch
}

export function modelState(file: string): 'idle' | 'loading' | 'missing' | 'ready' {
  if (!pending.has(file)) return 'idle'
  if (!ready.has(file)) return 'loading'
  return ready.get(file) ? 'ready' : 'missing'
}

export function requestModel(file: string): void {
  if (pending.has(file)) return
  const job = fetchModel(file)
  pending.set(file, job)
  void job.then((model) => {
    ready.set(file, model)
    epoch += 1
    window.dispatchEvent(new Event('guild-models'))
  })
}

/** A fresh mesh in voxel units, or null while the file is still loading or missing. */
export function instantiate(file: string): { group: Group; meta: VoxMeta; size: [number, number, number] } | null {
  const hit = ready.get(file)
  if (hit === undefined) {
    requestModel(file)
    return null
  }
  if (hit === null) return null
  return { group: hit.object(), meta: hit.meta, size: hit.size }
}

export interface Rig {
  /** Everything that does not move on its own. */
  base: Group
  /** One pivot per moving part, already placed at its joint. Children hang from it. */
  joints: Record<string, Group>
  meta: VoxMeta
  size: [number, number, number]
}

/**
 * A hero cut into its parts. Each part keeps the model's coordinates inside a
 * pivot group, so rotating the pivot swings the part about its joint.
 */
export function instantiateRig(file: string, recolor: Record<number, number> = {}): Rig | null {
  const hit = ready.get(file)
  if (hit === undefined) {
    requestModel(file)
    return null
  }
  if (hit === null) return null
  const model = recolored(hit.model, recolor)
  const parts = hit.meta.parts ?? {}
  const boxes = Object.values(parts).map((part) => part.box)
  const base = new Group()
  base.add(voxObject(cropVox(model, null, boxes), 1))
  const joints: Record<string, Group> = {}
  for (const [name, part] of Object.entries(parts)) {
    const joint = new Group()
    const [px, py, pz] = part.pivot
    joint.position.set(px, pz, py)
    const piece = voxObject(cropVox(model, part.box), 1)
    piece.position.set(-px, -pz, -py)
    joint.add(piece)
    base.add(joint)
    joints[name] = joint
  }
  return { base, joints, meta: hit.meta, size: hit.size }
}

/** The same model with some palette slots repainted, so one villager file can wear many outfits. */
function recolored(model: VoxModel, recolor: Record<number, number>): VoxModel {
  const entries = Object.entries(recolor)
  if (!entries.length) return model
  const palette = model.palette.slice()
  for (const [slot, hex] of entries) {
    const at = Number(slot) * 4
    palette[at] = (hex >> 16) & 255
    palette[at + 1] = (hex >> 8) & 255
    palette[at + 2] = hex & 255
  }
  return { ...model, palette }
}

async function fetchModel(file: string): Promise<Loaded | null> {
  const base = import.meta.env.BASE_URL || './'
  const url = `${base}models/${file}`
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const buffer = await res.arrayBuffer()
    let meta: VoxMeta = {}
    try {
      const metaRes = await fetch(url.replace(/\.vox$/, '.json'))
      if (metaRes.ok) meta = (await metaRes.json()) as VoxMeta
    } catch {
      meta = {}
    }
    const model = parseVox(buffer, meta)
    return {
      model,
      meta,
      size: model.size,
      object: () => voxObject(model, 1),
    }
  } catch {
    return null
  }
}
