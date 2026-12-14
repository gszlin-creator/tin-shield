import type { Object3D } from 'three'
import type { ClassId } from '../../data/classes'
import type { SpeciesId } from '../../data/species'
import type { Pose, SculptRig, V3 } from '../sculpt'

// ---------------------------------------------------------------------------
// What the sculpted species share: paint roles (so one drawn part can be repainted for skin,
// class colour, villager outfit and kit tier), the tier palette, and the shape of a species.
// Everything here except the types is pure data and pure functions.
// ---------------------------------------------------------------------------

/**
 * A paint role: which job a drawn colour does. Each species names the colour it drew for a role;
 * a look then says what colour that role should be.
 */
export type Role =
  | 'skin' | 'skinLo' | 'skinHi'
  | 'hair' | 'hairLo' | 'hairHi'
  | 'cloth' | 'clothLo' | 'clothHi'
  | 'pants' | 'pantsLo'
  | 'accent' | 'accentLo' | 'accentHi'
  | 'gem' | 'gemHi'
  | 'plate' | 'plateLo' | 'plateHi'
  | 'trim' | 'trimLo'
  | 'metal' | 'metalLo' | 'metalHi'

export type Roles = Partial<Record<Role, number>>

/** A held piece of kit: the object (already placed in the wrist's frame) and its blade line in the object's frame. */
export interface Held {
  object: Object3D
  base: V3
  tip: V3
}

export interface SpeciesDef {
  id: SpeciesId
  /** The colour drawn for each role (reference look, as in the approved mock). */
  roles: Roles
  /** Seeded variation: skin, fur, feather or hair sets, picked by hero seed. */
  variants: Roles[]
  /** The role a villager's outfit colour repaints (their main garment). */
  outfit: 'cloth' | 'accent'
  /** The body with its own accessories, no weapon. */
  body(): SculptRig
  /** The species' signature weapon, held in the right hand. */
  weapon(): Held
  /** Where the shared buckler sits on the left wrist, and its size. */
  shield: { at: V3; scale: number }
  /** Standing pose with attitude (absolute joint rotations). */
  idle: Pose
  /** Points on the soles in ankle space, to keep the feet on the cobbles. */
  sole: V3[]
  /** Forward lean of the waist under every clip (radians). */
  hunch: number
  /** Where the carried chest rides, in waist space, and its size. */
  carry: { at: V3; size: number }
}

// --- Tiers -----------------------------------------------------------------------------------

export interface TierPaint {
  metal: number
  metalLo: number
  metalHi: number
  trim: number
  trimLo: number
  plate: number
  plateLo: number
  plateHi: number
}

/**
 * Kit tier by palette (interim, until each tier gets its own sculpted kit): scrap, iron,
 * cellar-steel, crown, drowned. Metal is blades and bosses, trim is buckles, guards and rims,
 * plate is the armour's main colour.
 */
export const TIER_PAINT: Record<1 | 2 | 3 | 4 | 5, TierPaint> = {
  // Scrap: rusty brown blades, dull bronze, patched brown leather.
  1: { metal: 0xa0623a, metalLo: 0x6e3e22, metalHi: 0xc08050, trim: 0x8a6a3a, trimLo: 0x5e4626, plate: 0x8a6440, plateLo: 0x684a2e, plateHi: 0xa07a50 },
  // Iron: plain grey, iron fittings, dark stitched leather.
  2: { metal: 0xa8acb0, metalLo: 0x6e7276, metalHi: 0xc8ccd0, trim: 0x7a7e84, trimLo: 0x55595e, plate: 0x6a4a30, plateLo: 0x4e3622, plateHi: 0x84603e },
  // Cellar-steel: cool blue steel, brass, grey mail.
  3: { metal: 0xb4c8e4, metalLo: 0x6a84a8, metalHi: 0xdce8f8, trim: 0xe0b04a, trimLo: 0xa87a2a, plate: 0x7c8898, plateLo: 0x5a6474, plateHi: 0x98a4b4 },
  // Crown: bright steel with gold, gloomsteel plate.
  4: { metal: 0xd8dee8, metalLo: 0x9aa6b8, metalHi: 0xf4f8ff, trim: 0xffd04a, trimLo: 0xc8922a, plate: 0x4a4e64, plateLo: 0x34384a, plateHi: 0x62687e },
  // Drowned: sea-green, pearl trim, tide-scale.
  5: { metal: 0x7ee8cc, metalLo: 0x2e9a88, metalHi: 0xc8fff0, trim: 0xd8f4ec, trimLo: 0x7ac0b0, plate: 0x3a8a7e, plateLo: 0x266258, plateHi: 0x58aa9a },
}

/** The roles a tier repaints on a weapon or shield. Tier 0 (no item) keeps the drawn colours. */
export function weaponWant(tier: number): Roles {
  const p = TIER_PAINT[tier as 1 | 2 | 3 | 4 | 5]
  if (!p) return {}
  return { metal: p.metal, metalLo: p.metalLo, metalHi: p.metalHi, trim: p.trim, trimLo: p.trimLo }
}

/** The roles a tier repaints on the body's armour: the main armour colour and its trim. */
export function armourWant(tier: number): Roles {
  const p = TIER_PAINT[tier as 1 | 2 | 3 | 4 | 5]
  if (!p) return {}
  return { plate: p.plate, plateLo: p.plateLo, plateHi: p.plateHi, trim: p.trim, trimLo: p.trimLo }
}

// --- Class and villager colours ----------------------------------------------------------------

/** Each class's accent (the one strong colour on a hero: a scarf, a tabard, a kerchief). */
export const CLASS_ACCENT: Record<ClassId, { accent: number; accentLo: number; accentHi: number; gem: number; gemHi: number }> = {
  mage: { accent: 0x71418d, accentLo: 0x492657, accentHi: 0xc17ef0, gem: 0xab67e8, gemHi: 0xecdeff },
  scout: { accent: 0x4e8a46, accentLo: 0x366632, accentHi: 0x6aa85c, gem: 0x4ac46a, gemHi: 0x9ae8a8 },
  striker: { accent: 0xc8342a, accentLo: 0x8a2420, accentHi: 0xe85a3a, gem: 0xd8602a, gemHi: 0xffa860 },
  warden: { accent: 0x2a56a8, accentLo: 0x1e4084, accentHi: 0x3a6cc4, gem: 0x2aa8c4, gemHi: 0x72e0f4 },
}

/** Scale a colour's channels by k (clamped). */
export function shade(hex: number, k: number): number {
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * k)))
  return (c((hex >> 16) & 255) << 16) | (c((hex >> 8) & 255) << 8) | c(hex & 255)
}

export interface Dress {
  seed: number
  classId: ClassId
  /** A villager's outfit: [garment, breeches]. Heroes leave it out. */
  outfit?: readonly [number, number]
  /** Armour tier 0..5 (0 keeps the drawn clothes). */
  armour: number
}

/** The body's repaint for a look: seeded skin, class accent or villager outfit, armour tier. */
export function bodyWant(def: Pick<SpeciesDef, 'variants' | 'outfit'>, dress: Dress): Roles {
  const want: Roles = {}
  const variant = def.variants.length ? def.variants[Math.abs(Math.floor(dress.seed)) % def.variants.length] : {}
  Object.assign(want, variant)
  if (dress.outfit) {
    const [garment, breeches] = dress.outfit
    if (def.outfit === 'cloth') Object.assign(want, { cloth: garment, clothLo: shade(garment, 0.72), clothHi: shade(garment, 1.18) })
    else Object.assign(want, { accent: garment, accentLo: shade(garment, 0.72), accentHi: shade(garment, 1.18) })
    Object.assign(want, { pants: breeches, pantsLo: shade(breeches, 0.82) })
  } else {
    Object.assign(want, CLASS_ACCENT[dress.classId])
  }
  Object.assign(want, armourWant(dress.armour))
  return want
}

/** Turn wanted role colours into a repaint (drawn colour → shown colour) for a part drawn with `roles`. */
export function paintMap(roles: Roles, want: Roles): Map<number, number> {
  const out = new Map<number, number>()
  for (const [role, hex] of Object.entries(want) as [Role, number][]) {
    const drawn = roles[role]
    if (drawn !== undefined && drawn !== hex) out.set(drawn, hex)
  }
  return out
}

/** The joints every sculpted species must have (the game rig's names; motion.ts drives them). */
export const JOINTS = [
  'pelvis', 'waist', 'neck', 'head',
  'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR',
  'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR',
] as const
