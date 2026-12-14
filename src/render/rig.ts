import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, type MeshToonMaterial } from 'three'
import type { ClassId } from '../data/classes'
import type { SpeciesId } from '../data/species'
import { RENDER } from './config'
import { heroMaterial, outlineMaterial } from './toon'

/**
 * Jointed voxel heroes (George's style B). Every figure is built at runtime from
 * painted segments, voxelised at RENDER.rig.res voxels per world unit, on one
 * skeleton:
 *
 *   pelvis ─ waist ─ neck ─ head
 *          │       └ shoulderL/R ─ elbowL/R ─ wristL/R
 *          └ hipL/R ─ kneeL/R ─ ankleL/R
 *
 * Segment geometry is cached by species and colours, so a street full of
 * villagers shares a handful of meshes.
 */

export type Paint = (u: number, v: number, w: number) => number | null

export interface Look {
  skin: number
  skin2: number
  hair: number
  tunic: number
  tunic2: number
  belt: number
  pants: number
  boots: number
  /** Head size in world units: width, height, depth. */
  head: [number, number, number]
  trunk: number
  arm: number
  leg: number
  /** Forward lean of the waist when standing, radians. Goblins hunch. */
  hunch: number
  /** Rest height of the pelvis joint, for rigs that are not built from RENDER.rig (the sculpted species). */
  hipY?: number
}

export interface RigFigure {
  root: Group
  joints: Record<string, Group>
  look: Look
}

const cache = new Map<string, BufferGeometry>()
let shared: MeshToonMaterial | null = null

/** The shared hero material (vertex colours, hero shading). */
export function heroBody(): MeshToonMaterial {
  return bodyMaterial()
}

function bodyMaterial(): MeshToonMaterial {
  if (!shared) shared = heroMaterial({ vertexColors: true })
  return shared
}

/**
 * Give a mesh the dark outline: a back-face copy pushed out along normals averaged at each
 * corner (computed once per geometry), so the shell has no cracks at the voxel edges.
 */
export function addOutline(mesh: Mesh): void {
  const geo = mesh.geometry
  if (!geo.getAttribute('outline')) {
    const pos = geo.getAttribute('position')
    const nor = geo.getAttribute('normal')
    if (!pos || !nor) return
    const sums = new Map<string, [number, number, number]>()
    const keyOf = (i: number): string => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
    for (let i = 0; i < pos.count; i++) {
      const k = keyOf(i)
      const acc = sums.get(k) ?? [0, 0, 0]
      acc[0] += nor.getX(i)
      acc[1] += nor.getY(i)
      acc[2] += nor.getZ(i)
      sums.set(k, acc)
    }
    const out = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = sums.get(keyOf(i)) ?? [0, 1, 0]
      const len = Math.hypot(x, y, z) || 1
      out.set([x / len, y / len, z / len], i * 3)
    }
    geo.setAttribute('outline', new Float32BufferAttribute(out, 3))
  }
  const shell = new Mesh(geo, outlineMaterial())
  shell.name = 'outline'
  shell.raycast = () => undefined
  mesh.add(shell)
}

function hashSeed(seed: number, salt: number): number {
  const n = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453
  return n - Math.floor(n)
}

const HAIR = [0x6a3a22, 0x2a1a12, 0xc89048, 0x8a3a1a, 0x4a3a32]
const SKIN = [0xecb88e, 0xd8a070, 0xb07a52, 0xf2c8a0]

const CLASS_TUNIC: Record<ClassId, [number, number]> = {
  mage: [0x623782, 0xc184ee],
  scout: [0x3d6a44, 0x2a4a30],
  striker: [0x9a3a2e, 0x6a2a20],
  warden: [0x34508a, 0x243a66],
}

/** The base look of each species. Clothes are swapped in by `lookFor`. */
function speciesLook(species: SpeciesId, seed: number): Look {
  const base = {
    tunic: 0x3a5c96, tunic2: 0x2a4070, belt: 0x5a3a22, pants: 0x5a4a3a, boots: 0x4a3020,
    head: [0.42, 0.38, 0.38] as [number, number, number], trunk: 1, arm: 1, leg: 1, hunch: 0,
  }
  if (species === 'goblin') {
    return { ...base, skin: [0x7aa642, 0x6e9e3e, 0x86ae4a][seed % 3], skin2: 0x5a8030, hair: 0x3a2a1a, head: [0.46, 0.4, 0.4], trunk: 0.92, arm: 1.15, leg: 0.88, hunch: 0.22 }
  }
  if (species === 'burrowkin') {
    return { ...base, skin: 0x7a6a5c, skin2: 0x5e5248, hair: 0xeee8dc, head: [0.44, 0.36, 0.4], trunk: 1.12, arm: 0.95, leg: 0.85, hunch: 0.05 }
  }
  if (species === 'corvi') {
    return { ...base, skin: 0x2c2e3a, skin2: 0x22242e, hair: 0x3a3e52, head: [0.38, 0.38, 0.38], trunk: 0.95, arm: 1.05, leg: 1.05, hunch: 0.08 }
  }
  if (species === 'mirefolk') {
    return { ...base, skin: 0x6ea84a, skin2: 0x568a38, hair: 0xd8e0a8, head: [0.48, 0.3, 0.4], trunk: 1, arm: 1, leg: 0.95, hunch: 0.04 }
  }
  if (species === 'stonebound') {
    return { ...base, skin: 0x8d9198, skin2: 0x6e7278, hair: 0x5a7a44, head: [0.44, 0.38, 0.4], trunk: 1.2, arm: 1.12, leg: 0.95, hunch: 0 }
  }
  return { ...base, skin: SKIN[seed % SKIN.length], skin2: 0xc88e68, hair: HAIR[Math.floor(hashSeed(seed, 3) * HAIR.length)] }
}

/** Clothes: hirelings wear their class colours, villagers a seeded pick from the town outfits. */
export function lookFor(species: SpeciesId, seed: number, classId: ClassId, town: boolean): Look {
  const look = speciesLook(species, seed)
  if (town) {
    const pick = RENDER.outfits.town[seed % RENDER.outfits.town.length]
    return { ...look, tunic: pick[0], tunic2: shade(pick[0], 0.75), pants: pick[1] }
  }
  const [tunic, tunic2] = species === 'goblin' ? [0x8a3a2a, 0x6a2a1e] : CLASS_TUNIC[classId]
  return { ...look, tunic, tunic2 }
}

function shade(hex: number, k: number): number {
  return new Color(hex).multiplyScalar(k).getHex()
}

/** Voxelise a box of world size (sx, sy, sz) with a painter and cull hidden faces. Pivot at fractions (px, py, pz). */
export function segment(key: string, sx: number, sy: number, sz: number, paint: Paint, px = 0.5, py = 1, pz = 0.5, round = 0.3, outlined = true): Mesh {
  let geo = cache.get(key)
  if (!geo) {
    geo = voxelise(sx, sy, sz, paint, px, py, pz, round)
    cache.set(key, geo)
  }
  const mesh = new Mesh(geo, bodyMaterial())
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (outlined) addOutline(mesh)
  return mesh
}

const FACES: [number[], number[][]][] = [
  [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
  [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
  [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
]

function voxelise(sx: number, sy: number, sz: number, paint: Paint, px: number, py: number, pz: number, round: number): BufferGeometry {
  const res = RENDER.rig.res
  const nx = Math.max(2, Math.round(sx * res))
  const ny = Math.max(2, Math.round(sy * res))
  const nz = Math.max(2, Math.round(sz * res))
  const cells = new Map<number, number>()
  const id = (x: number, y: number, z: number): number => (x + 1) + (y + 1) * 512 + (z + 1) * 262144
  for (let x = 0; x < nx; x++) {
    for (let y = 0; y < ny; y++) {
      for (let z = 0; z < nz; z++) {
        const u = (x + 0.5) / nx
        const v = (y + 0.5) / ny
        const w = (z + 0.5) / nz
        const du = Math.abs(u - 0.5) * 2
        const dw = Math.abs(w - 0.5) * 2
        const dv = Math.abs(v - 0.5) * 2
        const r = 1 - round
        // Round the vertical edges and soften the top and bottom corners.
        if (round > 0 && du > r && dw > r && (du - r) ** 2 + (dw - r) ** 2 > round * round) continue
        if (round > 0 && dv > 1 - round * 0.7 && (du > r || dw > r) && (du - r) ** 2 + (dv - (1 - round * 0.7)) ** 2 + (dw - r) ** 2 > round * round * 1.2) continue
        const c = paint(u, v, w)
        if (c !== null) cells.set(id(x, y, z), c)
      }
    }
  }
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const s = 1 / res
  const tmp = new Color()
  const order = [0, 1, 2, 0, 2, 3]
  for (let x = 0; x < nx; x++) {
    for (let y = 0; y < ny; y++) {
      for (let z = 0; z < nz; z++) {
        const hex = cells.get(id(x, y, z))
        if (hex === undefined) continue
        tmp.setHex(hex)
        // Hand-shaded feel baked into the colours: a little grain, a darker underside, and
        // crevices where the voxel is hemmed in by neighbours above or beside.
        const grain = 1 + (hashSeed(x * 7 + z * 13, y * 5 + nx) - 0.5) * RENDER.rig.grain
        const under = y === 0 ? RENDER.rig.underside : 1
        const tucked = cells.has(id(x, y + 1, z)) && !cells.has(id(x, y - 1, z)) && y > 0 ? RENDER.rig.overhang : 1
        tmp.multiplyScalar(grain * under * tucked)
        for (const [n, quad] of FACES) {
          if (cells.has(id(x + n[0], y + n[1], z + n[2]))) continue
          for (const i of order) {
            const q = quad[i]
            pos.push((x + q[0] - nx * px) * s, (y + q[1] - ny * py) * s, (z + q[2] - nz * pz) * s)
            nor.push(n[0], n[1], n[2])
            col.push(tmp.r, tmp.g, tmp.b)
          }
        }
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  return geo
}

// --- Clothes and skin detail ------------------------------------------------------------

type Part = 'pelvis' | 'trunk' | 'upper' | 'fore' | 'hand' | 'thigh' | 'shin' | 'foot'

const BRASS = 0xd8b048
const LEATHER = 0x6a4428
const ROPE = [0xb89a62, 0x8a6e42]
const BONE = 0xeee4c8

/** A dotted seam: every other voxel along a line a shade lighter. */
function seam(t: number, base: number): number {
  return Math.floor(t * 40) % 2 ? shade(base, 1.18) : base
}

/**
 * Hand-placed detail for the species that have it so far (goblin and human): laces,
 * seams, buckles, straps, patches, wraps and scars. Others fall back to the plain paint.
 */
function detailPaint(species: SpeciesId, part: Part, l: Look): Paint | null {
  if (species === 'human') return humanPaint(part, l)
  if (species === 'goblin') return goblinPaint(part, l)
  if (species === 'burrowkin') return burrowPaint(part, l)
  if (species === 'corvi') return corviPaint(part, l)
  if (species === 'mirefolk') return mirePaint(part, l)
  if (species === 'stonebound') return stonePaint(part, l)
  return null
}

/** Burrowkin: badger-folk diggers. Fur streaks, a heavy leather apron with tool loops, claws, hobnailed boots. */
function burrowPaint(part: Part, l: Look): Paint {
  const fur = (u: number, v: number): number => (Math.floor(u * 14 + Math.sin(v * 9) * 2) % 3 === 0 ? l.skin2 : l.skin)
  const apron = 0x7a5232
  switch (part) {
    case 'trunk':
      return (u, v, w) => {
        const du = Math.abs(u - 0.5) * 2
        if (v < 0.13) return Math.abs(u - 0.5) < 0.06 && w > 0.85 ? BRASS : LEATHER
        // The apron bib over the tunic, with a tool loop and a hammer handle tucked in.
        if (w > 0.85 && du < 0.62 && v < 0.82) {
          if (Math.abs(u - 0.32) < 0.05 && v > 0.2 && v < 0.6) return 0x8a6a48
          if (Math.abs(v - 0.45) < 0.03) return shade(apron, 0.75)
          return du > 0.55 ? shade(apron, 0.8) : apron
        }
        if (v > 0.86) return 0xeee8dc
        if (du > 0.88) return seam(v, l.tunic)
        return l.tunic
      }
    case 'pelvis':
      return (u, v, w) => (w > 0.75 && Math.abs(u - 0.5) < 0.3 ? (v > 0.2 ? apron : null) : v > 0.55 ? l.tunic : l.pants)
    case 'upper':
      // Rolled-up sleeves.
      return (u, v) => (v > 0.55 ? l.tunic : v > 0.45 ? shade(l.tunic, 1.2) : fur(u, v))
    case 'fore':
      return (u, v) => (v > 0.85 ? shade(l.tunic, 1.2) : fur(u, v))
    case 'hand':
      // Big digging claws.
      return (u, v, w) => (v < 0.3 && w > 0.5 && Math.floor(u * 6) % 2 === 0 ? 0xe8e0d0 : l.skin2)
    case 'thigh':
      return (u, v, w) => (u > 0.2 && u < 0.45 && v > 0.3 && v < 0.6 && w > 0.5 ? shade(l.pants, 0.75) : Math.abs(u - 0.5) > 0.42 ? seam(v, l.pants) : l.pants)
    case 'shin':
      return (u, v) => (v > 0.8 ? shade(l.boots, 1.3) : v < 0.14 ? (Math.floor(u * 10) % 2 ? 0x9a948a : shade(l.boots, 0.7)) : l.boots)
    case 'foot':
      return (u, v, w) => (v < 0.3 ? (Math.floor(u * 8 + w * 8) % 3 === 0 ? 0x9a948a : 0x2a1e18) : l.boots)
  }
}

/** Corvi: crow-folk. Layered feather scallops, a fringed mantle, scaly yellow shins and talons. */
function corviPaint(part: Part, l: Look): Paint {
  const feather = (u: number, v: number, base: number): number => {
    const row = Math.floor(v * 9)
    const k = (u * 6 + (row % 2) * 0.5) % 1
    const tip = (v * 9) % 1 < 0.22 && Math.abs(k - 0.5) > 0.3
    return tip ? shade(base, 0.7) : (v * 9) % 1 > 0.8 ? shade(base, 1.25) : base
  }
  const scale = 0xc8a040
  switch (part) {
    case 'trunk':
      return (u, v, w) => {
        if (v < 0.12) return Math.floor(u * 16) % 4 === 0 ? BRASS : LEATHER
        // A satchel strap and a fringed feather mantle over the shoulders.
        if (Math.abs(u * 0.9 - (v - 0.12)) < 0.06 && (w > 0.8 || w < 0.2)) return LEATHER
        if (v > 0.62) return feather(u, v, l.skin)
        return feather(u, v, l.tunic)
      }
    case 'pelvis':
      return (u, v) => (v > 0.4 ? feather(u, v, l.tunic) : (Math.floor(u * 10) % 2 ? l.pants : null))
    case 'upper':
      return (u, v) => feather(u, v, v > 0.4 ? l.skin : l.tunic)
    case 'fore':
      // Feathered cuff, then bare scaly wrist.
      return (u, v) => (v > 0.55 ? feather(u, v, l.skin) : Math.floor(v * 14) % 2 ? scale : shade(scale, 0.8))
    case 'hand':
      return (u, v) => (v < 0.35 ? (Math.floor(u * 5) % 2 ? 0x1a1a1e : scale) : scale)
    case 'thigh':
      return (u, v) => feather(u, v, v > 0.5 ? l.pants : l.skin)
    case 'shin':
      // Bare scaly bird legs.
      return (u, v) => (Math.floor(v * 16 + (Math.floor(u * 4) % 2) * 0.5) % 2 ? scale : shade(scale, 0.78))
    case 'foot':
      // Talons.
      return (u, v, w) => (w > 0.8 && Math.floor(u * 6) % 2 === 0 ? 0x1a1a1e : v < 0.4 ? shade(scale, 0.7) : scale)
  }
}

/** Mirefolk: frog-folk. Spotted skin, a woven reed sash, shell beads, webbed hands and feet. */
function mirePaint(part: Part, l: Look): Paint {
  const spots = (u: number, v: number, w: number): number => (hashSeed(Math.floor(u * 7) + Math.floor(w * 7) * 9, Math.floor(v * 7)) > 0.8 ? shade(l.skin2, 0.8) : (v < 0.25 ? l.hair : l.skin))
  const reed = [0xb8a860, 0x8a7a40]
  const web = shade(l.skin, 1.25)
  switch (part) {
    case 'trunk':
      return (u, v, w) => {
        const du = Math.abs(u - 0.5) * 2
        if (v < 0.14) return Math.floor(u * 18 + v * 40) % 2 ? reed[0] : reed[1]
        // A diagonal reed sash, shell beads at the collar, a short mossy vest.
        if (Math.abs(u * 0.85 - (v - 0.14)) < 0.08) return Math.floor((u + v) * 30) % 2 ? reed[0] : reed[1]
        if (w > 0.85 && v > 0.7 && v < 0.78 && Math.floor(u * 14) % 2 === 0) return 0xf2e8d8
        if (du > 0.45 && v > 0.2) return Math.floor(v * 12 + u * 4) % 4 === 0 ? shade(l.tunic, 0.8) : l.tunic
        return spots(u, v, w)
      }
    case 'pelvis':
      return (u, v, w) => (v > 0.5 ? (Math.floor(u * 18) % 2 ? reed[0] : reed[1]) : Math.floor(u * 9 + w * 3) % 3 === 0 ? null : l.tunic)
    case 'upper':
    case 'thigh':
      return spots
    case 'fore':
      return (u, v, w) => (v < 0.3 && Math.floor(v * 20) % 2 ? reed[0] : spots(u, v, w))
    case 'hand':
      return (u, v) => (v < 0.4 && Math.floor(u * 6) % 2 ? web : l.skin2)
    case 'shin':
      return (u, v, w) => spots(u, v, w)
    case 'foot':
      return (u, v, w) => (w > 0.6 && Math.floor(u * 6) % 2 ? web : v < 0.3 ? shade(l.skin2, 0.8) : l.skin2)
  }
}

/** Stonebound: living stone. Cracks, moss in the seams, faintly glowing carved runes, iron bands. */
function stonePaint(part: Part, l: Look): Paint {
  const rune = 0x7adcc8
  const iron = 0x4a4e54
  const rock = (u: number, v: number, w: number): number => {
    if (Math.abs(Math.sin(u * 21 + v * 13)) < 0.07 || Math.abs(Math.sin(w * 17 - v * 9)) < 0.05) return shade(l.skin2, 0.85)
    if (hashSeed(Math.floor(u * 6) + Math.floor(w * 6) * 7, Math.floor(v * 6)) > 0.88) return l.hair
    return hashSeed(Math.floor(u * 4), Math.floor(v * 5) + Math.floor(w * 4) * 3) > 0.5 ? l.skin : shade(l.skin, 0.92)
  }
  switch (part) {
    case 'trunk':
      return (u, v, w) => {
        const du = Math.abs(u - 0.5) * 2
        // Riveted plate belt, a rune circle on the chest, a tabard down the middle.
        if (v < 0.14) return Math.floor(u * 12) % 3 === 0 && v > 0.05 && v < 0.1 ? 0x8a8e94 : iron
        if (w > 0.85) {
          const r = Math.hypot(u - 0.5, (v - 0.62) * 1.2)
          if (Math.abs(r - 0.14) < 0.025) return rune
          if (du < 0.3 && v < 0.5) return Math.abs(du - 0.28) < 0.04 ? l.tunic2 : l.tunic
        }
        if (w < 0.15 && du < 0.3 && v < 0.6) return l.tunic
        return rock(u, v, w)
      }
    case 'pelvis':
      return (u, v, w) => (w > 0.8 && Math.abs(u - 0.5) < 0.15 ? l.tunic : v > 0.5 ? iron : rock(u, v, w))
    case 'upper':
      return (u, v, w) => (v > 0.8 ? l.hair : w > 0.85 && Math.abs(v - 0.4) < 0.03 ? rune : rock(u, v, w))
    case 'fore':
      return (u, v, w) => (v < 0.28 ? (Math.floor(u * 8 + w * 8) % 4 === 0 ? 0x8a8e94 : iron) : rock(u, v, w))
    case 'hand':
      return (u, v, w) => (v < 0.3 ? shade(l.skin2, 0.85) : rock(u, v, w))
    case 'thigh':
      return rock
    case 'shin':
      return (u, v, w) => (v > 0.75 && v < 0.88 ? iron : rock(u, v, w))
    case 'foot':
      return (u, v, w) => (v < 0.3 ? shade(l.skin2, 0.75) : rock(u, v, w))
  }
}

function humanPaint(part: Part, l: Look): Paint {
  const dark = shade(l.tunic, 0.72)
  switch (part) {
    case 'trunk':
      return (u, v, w) => {
        const du = Math.abs(u - 0.5) * 2
        if (v < 0.14) {
          // Belt with a brass buckle and a darker hole row.
          if (w > 0.85 && du < 0.16) return du < 0.07 && v > 0.04 && v < 0.1 ? LEATHER : BRASS
          return Math.abs(v - 0.07) < 0.02 && Math.floor(u * 20) % 3 === 0 ? shade(LEATHER, 0.7) : LEATHER
        }
        // Baldric strap from the left shoulder to the right hip, with rivets.
        const strap = Math.abs((1 - u) * 0.95 - (v - 0.1)) < 0.07
        if (strap && (w > 0.8 || w < 0.2)) return Math.floor(v * 14) % 4 === 0 ? BRASS : LEATHER
        if (w > 0.85) {
          // V neck with the undershirt showing, and crossed laces down the chest.
          if (v > 0.78 && du < (v - 0.78) * 2.2) return 0xe8dcc0
          if (v > 0.5 && v < 0.8 && du < 0.08) return (Math.floor(v * 30) + Math.floor(u * 30)) % 2 ? 0xe8dcc0 : dark
        }
        if (v > 0.88) return l.tunic2
        if (du > 0.88) return seam(v, l.tunic)
        if (v < 0.2) return dark
        return l.tunic
      }
    case 'pelvis':
      return (u, v, w) => {
        // Tunic skirt with a notched hem over the trousers.
        const notch = Math.floor(u * 8 + w * 3) % 2 ? 0.45 : 0.3
        if (v > notch) return v > 0.85 ? l.tunic2 : l.tunic
        return l.pants
      }
    case 'upper':
      return (u, v) => {
        if (v > 0.5) return v > 0.92 ? shade(l.tunic, 1.12) : Math.abs(u - 0.5) > 0.4 ? seam(v, l.tunic) : l.tunic
        if (v > 0.42) return l.tunic2
        return l.skin
      }
    case 'fore':
      // Laced leather bracer.
      return (u, v, w) => {
        if (v < 0.2) return l.skin
        if (v < 0.75) return w > 0.8 && Math.abs(u - 0.5) < 0.2 && Math.floor(v * 24) % 3 === 0 ? 0xe8dcc0 : LEATHER
        return v > 0.92 ? shade(LEATHER, 1.25) : l.skin
      }
    case 'hand':
      return (_u, v, w) => (v < 0.3 && w > 0.6 ? shade(l.skin2, 0.85) : l.skin2)
    case 'thigh':
      return (u, v) => {
        if (v > 0.85) return l.tunic2
        if (Math.abs(u - 0.5) > 0.42) return seam(v, l.pants)
        return l.pants
      }
    case 'shin':
      // Boots with a folded cuff, laces up the front and a scuffed toe line.
      return (u, v, w) => {
        if (v > 0.78) return v > 0.92 ? shade(l.boots, 1.4) : shade(l.boots, 1.22)
        if (w > 0.85 && Math.abs(u - 0.5) < 0.12 && Math.floor(v * 26) % 3 === 0) return 0xc8b090
        return v < 0.12 ? shade(l.boots, 0.75) : l.boots
      }
    case 'foot':
      return (_u, v, w) => (v < 0.35 ? 0x2a1e18 : w > 0.82 ? shade(l.boots, 1.25) : l.boots)
  }
}

function goblinPaint(part: Part, l: Look): Paint {
  const rag = shade(l.tunic, 0.8)
  const hole = (u: number, v: number, w: number): boolean => hashSeed(Math.floor(u * 9) + Math.floor(w * 7) * 13, Math.floor(v * 7)) > 0.9
  switch (part) {
    case 'trunk':
      return (u, v, w) => {
        const du = Math.abs(u - 0.5) * 2
        // Twisted rope belt.
        if (v < 0.13) return (Math.floor(u * 22 + v * 60) % 2 ? ROPE[0] : ROPE[1])
        // Bone necklace: a U of teeth across the chest.
        if (w > 0.85 && v > 0.62 && Math.abs(v - (0.66 + du * du * 0.22)) < 0.035) return Math.floor(u * 18) % 2 ? BONE : 0x5a3a22
        // Ragged tunic: a torn hem, holes showing skin, and a stitched patch.
        if (v < 0.3 && hashSeed(Math.floor(u * 10) + Math.floor(w * 10) * 7, 3) > 0.55) return l.skin
        if (hole(u, v, w)) return l.skin2
        if (u > 0.58 && u < 0.82 && v > 0.32 && v < 0.52) {
          if (u < 0.61 || u > 0.79 || v < 0.35 || v > 0.49) return Math.floor((u + v) * 40) % 2 ? 0xd8c8a0 : 0x6a5a3a
          return 0x6a5a3a
        }
        if (v > 0.88) return l.skin
        return Math.floor(v * 20) % 6 === 0 ? rag : l.tunic
      }
    case 'pelvis':
      return (u, v, w) => {
        // Loincloth flaps over short ragged breeches.
        const flap = Math.abs(u - 0.5) < 0.25 && (w > 0.7 || w < 0.3)
        if (flap) return v > 0.15 ? rag : null
        if (v > 0.55) return l.tunic
        return hashSeed(Math.floor(u * 8), Math.floor(w * 8)) > 0.7 ? l.skin : l.pants
      }
    case 'upper':
      // Bare arm with a leather band and a scar.
      return (u, v, w) => {
        if (v > 0.6 && v < 0.74) return Math.floor(u * 10 + w * 10) % 5 === 0 ? BRASS : LEATHER
        if (w > 0.8 && Math.abs(v - 0.35 - (u - 0.5) * 0.4) < 0.03) return 0x4e6a2a
        return v > 0.85 ? l.skin2 : l.skin
      }
    case 'fore':
      // Grubby bandage wraps with skin between the turns.
      return (u, v) => {
        if (v < 0.55 && (Math.floor(v * 16 + u * 2) % 3 !== 0)) return Math.floor(v * 16) % 2 ? 0xd8ccb0 : 0xb8a88a
        return l.skin
      }
    case 'hand':
      return (_u, v, w) => (v < 0.25 ? (w > 0.6 ? 0x2a1e14 : l.skin2) : l.skin2)
    case 'thigh':
      return (u, v, w) => {
        if (v < 0.4) return l.skin
        if (u > 0.6 && v > 0.5 && v < 0.75 && w > 0.5) return Math.floor((u + v) * 36) % 2 ? 0xa08048 : 0x7a5a30
        return v < 0.48 ? (Math.floor(u * 12 + w * 12) % 2 ? l.pants : null) : l.pants
      }
    case 'shin':
      // Bare shins, foot wraps above the ankle.
      return (u, v) => (v < 0.3 ? (Math.floor(v * 30 + u * 3) % 2 ? 0xc8b898 : 0x9a8a6a) : v > 0.85 ? l.skin2 : l.skin)
    case 'foot':
      // Bare clawed toes poking out of the wraps.
      return (u, v, w) => (w > 0.85 && v < 0.6 ? (Math.floor(u * 8) % 2 ? 0x3a2a1a : l.skin2) : v < 0.3 ? 0x5a4a32 : 0xb8a888)
  }
}

// --- Heads ------------------------------------------------------------------------

function eyeAt(u: number, v: number, cu: number, cv: number, ru: number, rv: number): boolean {
  return Math.abs(u - cu) < ru && Math.abs(v - cv) < rv
}

/** Two eyes with a highlight in the upper outer corner. Returns a colour or null if (u, v) is not an eye. */
function eyes(u: number, v: number, cv: number, iris: number, pupil: number | null, size = 1): number | null {
  for (const cu of [0.32, 0.68]) {
    if (!eyeAt(u, v, cu, cv, 0.07 * size, 0.09 * size)) continue
    if (u - cu > 0.015 && v - cv > 0.02) return 0xffffff
    if (pupil !== null && Math.abs(u - cu) < 0.025 * size) return pupil
    return iris
  }
  return null
}

function headPaint(species: SpeciesId, l: Look): Paint {
  if (species === 'goblin') {
    return (u, v, w) => {
      const du = Math.abs(u - 0.5) * 2
      if (v > 0.72 && du > 1 - (v - 0.72) * 2.6) return null
      if (v < 0.12 && du > 0.85) return null
      if (v > 0.9 && du < 0.24) return l.hair
      if (w > 0.88) {
        const e = eyes(u, v, 0.5, 0xf2d24a, 0x8a1a1a)
        if (e !== null) return e
        if (Math.abs(v - 0.63) < 0.025 && (Math.abs(u - 0.32) < 0.09 || Math.abs(u - 0.68) < 0.09)) return l.skin2
        if (Math.abs(v - 0.19) < 0.04 && Math.abs(du - 0.26) < 0.06) return 0xf0e8c8
        if (Math.abs(v - 0.22) < 0.03 && du < 0.4) return 0x3a1a14
      }
      return l.skin
    }
  }
  if (species === 'burrowkin') {
    return (u, v, w) => {
      const du = Math.abs(u - 0.5) * 2
      if (v > 0.75 && du > 1 - (v - 0.75) * 1.6) return null
      const stripe = du < 0.22 && (v > 0.55 || w < 0.88)
      if (stripe && (v > 0.5 || w < 0.5)) return l.hair
      if (w > 0.88) {
        const e = eyes(u, v, 0.52, 0x1a1414, null, 0.85)
        if (e !== null) return e
        if (Math.abs(v - 0.52) < 0.13 && du > 0.22) return 0x2a2420 // the badger's mask
        if (v < 0.35 && du < 0.5) return 0xeee8dc
      }
      return du > 0.9 && v > 0.5 ? 0x2a2420 : l.skin
    }
  }
  if (species === 'corvi') {
    return (u, v, w) => {
      const du = Math.abs(u - 0.5) * 2
      if (v > 0.74 && du > 1 - (v - 0.74) * 1.5) return null
      if (w > 0.88) {
        const e = eyes(u, v, 0.55, 0xf0c24a, 0x111111, 0.9)
        if (e !== null) return e
      }
      return (Math.floor(v * 12) + Math.floor(u * 6)) % 5 === 0 ? l.hair : l.skin
    }
  }
  if (species === 'mirefolk') {
    return (u, v, w) => {
      const du = Math.abs(u - 0.5) * 2
      if (v > 0.8 && du > 1 - (v - 0.8) * 2) return null
      if (w > 0.88) {
        if (Math.abs(v - 0.36) < 0.04 && du < 0.8) return 0x3a5a2a // the wide frog grin
        if (v < 0.3) return l.hair
        if (Math.abs(v - 0.5) < 0.05 && Math.abs(du - 0.55) < 0.08) return 0xd88a7a
      }
      return (Math.floor(u * 9 + v * 5) % 7 === 0) ? l.skin2 : l.skin
    }
  }
  if (species === 'stonebound') {
    return (u, v, w) => {
      const du = Math.abs(u - 0.5) * 2
      if (v > 0.82 && du > 0.7) return null
      if (v > 0.88 && u < 0.6) return l.hair // moss cap
      if (w > 0.88) {
        if (eyeAt(u, v, 0.32, 0.5, 0.08, 0.035) || eyeAt(u, v, 0.68, 0.5, 0.08, 0.035)) return 0x9affe8
        if (Math.abs(v - 0.6) < 0.04 && du < 0.75) return l.skin2 // heavy brow
        if (Math.abs(v - 0.22) < 0.025 && du < 0.35) return 0x4a4e54
      }
      const crack = Math.abs(Math.sin(u * 23 + v * 17)) < 0.08 || Math.abs(Math.sin(w * 19 - v * 11)) < 0.06
      return crack ? l.skin2 : l.skin
    }
  }
  // Human.
  return (u, v, w) => {
    const du = Math.abs(u - 0.5) * 2
    if (v > 0.72 && du > 1 - (v - 0.72) * 1.4) return null
    if (v > 0.78 || (w < 0.35 && v > 0.25) || (du > 0.84 && v > 0.45)) return l.hair
    if (w > 0.88) {
      if (v > 0.7 && u < 0.55) return l.hair
      const e = eyes(u, v, 0.46, 0x2a2030, null)
      if (e !== null) return e
      if (Math.abs(v - 0.59) < 0.025 && (Math.abs(u - 0.32) < 0.09 || Math.abs(u - 0.68) < 0.09)) return l.hair
      if (Math.abs(v - 0.22) < 0.03 && du < 0.2) return 0xa0524a
      if (Math.abs(v - 0.32) < 0.05 && Math.abs(du - 0.6) < 0.1) return 0xf0a090
    }
    return v < 0.15 ? l.skin2 : l.skin
  }
}

/** Noses, ears, beaks, snouts and eye bumps: small blocks glued onto the head so they stick out. */
function headBits(head: Group, species: SpeciesId, l: Look, key: string): void {
  const [hw, hh, hd] = l.head
  const bit = (name: string, w: number, h: number, d: number, paint: Paint, x: number, y: number, z: number, px = 0.5, py = 0.5, pz = 0, round = 0.2): Mesh => {
    // Only the bits that change the silhouette get an outline; small ones on the face would draw lines across it.
    const m = segment(`${key}|${name}`, w, h, d, paint, px, py, pz, round, ['ear', 'beak', 'snout', 'crest', 'eye', 'jaw'].includes(name))
    m.position.set(x, y, z)
    head.add(m)
    return m
  }
  const front = hd / 2
  if (species === 'goblin') {
    const nose = bit('nose', 0.1, 0.12, 0.12, (u, v) => (u > 0.6 && v > 0.6 ? 0x6a8a32 : l.skin), 0, hh * 0.38, front)
    nose.rotation.x = 0.35
    for (const side of [-1, 1]) {
      const ear = bit('ear', 0.22, 0.1, 0.04, (u) => (u > 0.7 ? 0xd88a7a : l.skin), side * hw * 0.48, hh * 0.52, 0, 0, 0.5, 0.5)
      if (side < 0) ear.rotation.y = Math.PI
      ear.rotation.z = side * 0.35
    }
    // A few wiry hairs and a brow scar.
    for (const [x, tilt] of [[-0.05, 0.4], [0.02, -0.1], [0.07, -0.5]]) {
      const hair = bit('spike', 0.025, 0.1, 0.025, () => l.hair, x, hh * 0.92, -0.02, 0.5, 0, 0.5, 0)
      hair.rotation.z = tilt
    }
    bit('scar', 0.02, 0.09, 0.02, () => 0x4e6a2a, hw * 0.2, hh * 0.66, front, 0.5, 0.5, 0, 0).rotation.z = 0.5
    for (const [x, y] of [[0.12, 0.7], [-0.15, 0.28]]) bit('wart', 0.03, 0.03, 0.03, () => 0x5a7a2a, x * hw * 2.2, y * hh, front, 0.5, 0.5, 0, 0)
  } else if (species === 'human') {
    bit('nose', 0.06, 0.06, 0.05, () => l.skin2, 0, hh * 0.32, front)
    for (const side of [-1, 1]) bit('ear', 0.05, 0.09, 0.06, () => l.skin2, side * hw * 0.5, hh * 0.5, 0, 0.5, 0.5, 0.5, 0.1)
    const tuft = bit('tuft', 0.12, 0.08, 0.14, () => l.hair, -0.06, hh * 0.95, 0, 0.5, 0, 0.5, 0.3)
    tuft.rotation.z = 0.4
    // A swept fringe and a couple of loose locks.
    for (const [x, y, w, tilt] of [[-0.1, 0.86, 0.1, 0.5], [0.0, 0.9, 0.09, 0.3], [0.1, 0.84, 0.07, -0.3]]) {
      const lock = bit('lock', w, 0.06, 0.05, (_u, v) => (v > 0.5 ? l.hair : shade(l.hair, 0.8)), x * hw * 2, y * hh, front - 0.01, 0.5, 1, 0, 0.3)
      lock.rotation.z = tilt
    }
  } else if (species === 'burrowkin') {
    bit('snout', 0.14, 0.1, 0.1, (u, v, w) => (w > 0.7 && v > 0.5 && Math.abs(u - 0.5) < 0.3 ? 0x1a1414 : 0xeee8dc), 0, hh * 0.3, front)
    for (const side of [-1, 1]) bit('ear', 0.08, 0.07, 0.05, () => 0x2a2420, side * hw * 0.38, hh * 0.92, -0.04, 0.5, 0, 0.5, 0.3)
  } else if (species === 'corvi') {
    const beak = bit('beak', 0.08, 0.07, 0.16, (_u, v) => (v < 0.4 ? 0xb06a28 : 0xe0a050), 0, hh * 0.38, front, 0.5, 0.5, 0, 0.1)
    beak.rotation.x = 0.25
    const crest = bit('crest', 0.06, 0.14, 0.14, () => l.hair, 0, hh * 0.92, -0.04, 0.5, 0, 0.5, 0.2)
    crest.rotation.x = -0.5
  } else if (species === 'mirefolk') {
    for (const side of [-1, 1]) {
      bit('eye', 0.13, 0.11, 0.12, (u, v, w) => (w > 0.8 && Math.abs(u - 0.5) < 0.22 && Math.abs(v - 0.45) < 0.25 ? (u > 0.55 && v > 0.55 ? 0xffffff : 0x111111) : w > 0.6 ? 0xf2e2a0 : l.skin), side * hw * 0.3, hh * 0.92, hd * 0.2, 0.5, 0, 0.5, 0.35)
    }
  } else {
    bit('jaw', hw * 0.8, 0.06, hd * 0.6, () => l.skin2, 0, 0, front * 0.3, 0.5, 1, 0.5, 0.1)
  }
}

// --- Assembly -------------------------------------------------------------------------

function joint(name: string, parent: Group, x: number, y: number, z: number, out: Record<string, Group>): Group {
  const g = new Group()
  g.name = name
  g.position.set(x, y, z)
  parent.add(g)
  out[name] = g
  return g
}

/** Joint heights and the head envelope, for anyone authoring kit to fit. */
export function rigSizes(look: Look): { hip: number; shoulder: number; neck: number; brow: number; trunkDepth: number } {
  const legs = (RENDER.rig.thigh + RENDER.rig.shin + RENDER.rig.foot) * look.leg
  const trunk = RENDER.rig.trunk * look.trunk
  return { hip: look.hipY ?? legs + 0.02, shoulder: legs + 0.02 + trunk * 0.88, neck: legs + 0.02 + trunk, brow: look.head[1] * 0.62, trunkDepth: 0.2 * look.trunk }
}

export function buildRig(species: SpeciesId, look: Look): RigFigure {
  const spec = RENDER.rig
  const j: Record<string, Group> = {}
  const root = new Group()
  const key = `${species}|${look.skin}|${look.skin2}|${look.hair}|${look.tunic}|${look.tunic2}|${look.pants}`
  const ts = look.trunk
  const legLen = look.leg
  const as = look.arm
  const hipY = (spec.thigh + spec.shin + spec.foot) * legLen + 0.02
  const pelvis = joint('pelvis', root, 0, hipY, 0, j)
  pelvis.add(segment(`${key}|pelvis`, 0.3 * ts, 0.12, 0.19 * ts, detailPaint(species, 'pelvis', look) ?? ((_u, v) => (v > 0.6 ? look.tunic : look.pants)), 0.5, 1, 0.5))
  const waist = joint('waist', pelvis, 0, 0, 0, j)
  const trunkH = spec.trunk * ts
  waist.add(segment(`${key}|trunk`, 0.32 * ts, trunkH, 0.2 * ts, detailPaint(species, 'trunk', look) ?? ((u, v, w) => {
    if (v < 0.14) return Math.abs(u - 0.5) < 0.07 && w > 0.9 ? 0xd8b048 : look.belt
    if (w > 0.9 && Math.abs(u - 0.5) < 0.03 && v > 0.4) return look.tunic2
    if (v > 0.86) return look.tunic2
    return look.tunic
  }), 0.5, 0, 0.5))
  if (species !== 'stonebound') {
    // A pouch on the belt at the right hip, flap and toggle.
    const pouch = segment(`${key}|pouch`, 0.08, 0.08, 0.06, (_u, v, w) => (v > 0.6 ? (w > 0.8 && v < 0.75 ? BONE : shade(LEATHER, 1.2)) : LEATHER), 0.5, 1, 0.5, 0.3)
    pouch.position.set(-0.15 * ts, 0.05, 0.05 * ts)
    waist.add(pouch)
  }
  const neck = joint('neck', waist, 0, trunkH, 0, j)
  neck.add(segment(`${key}|neck`, 0.1, 0.05, 0.1, () => look.skin2, 0.5, 0, 0.5, 0))
  const head = joint('head', neck, 0, 0.04, 0, j)
  const [hw, hh, hd] = look.head
  head.add(segment(`${key}|head`, hw, hh, hd, headPaint(species, look), 0.5, 0, 0.5, 0.3))
  headBits(head, species, look, key)
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'R' : 'L'
    const shoulder = joint(`shoulder${n}`, waist, side * 0.2 * ts, trunkH * 0.88, 0, j)
    shoulder.add(segment(`${key}|upper`, 0.1, spec.upperArm * as, 0.1, detailPaint(species, 'upper', look) ?? ((_u, v) => (v > 0.45 ? look.tunic : look.skin)), 0.5, 1, 0.5, 0.35))
    const elbow = joint(`elbow${n}`, shoulder, 0, -spec.upperArm * as, 0, j)
    elbow.add(segment(`${key}|fore`, 0.09, spec.foreArm * as, 0.09, detailPaint(species, 'fore', look) ?? ((_u, v) => (v < 0.25 ? look.belt : look.skin)), 0.5, 1, 0.5, 0.35))
    const wrist = joint(`wrist${n}`, elbow, 0, -spec.foreArm * as, 0, j)
    wrist.add(segment(`${key}|hand`, 0.1, spec.hand, 0.09, detailPaint(species, 'hand', look) ?? (() => look.skin2), 0.5, 1, 0.5, 0.35))
    const hip = joint(`hip${n}`, pelvis, side * 0.08 * ts, -0.06, 0, j)
    hip.add(segment(`${key}|thigh`, 0.12, spec.thigh * legLen, 0.12, detailPaint(species, 'thigh', look) ?? ((_u, v) => (v > 0.85 ? look.tunic2 : look.pants)), 0.5, 1, 0.5, 0.35))
    const knee = joint(`knee${n}`, hip, 0, -spec.thigh * legLen, 0, j)
    knee.add(segment(`${key}|shin`, 0.11, spec.shin * legLen, 0.11, detailPaint(species, 'shin', look) ?? ((_u, v) => (v > 0.8 ? shade(look.boots, 1.2) : look.boots)), 0.5, 1, 0.5, 0.35))
    const ankle = joint(`ankle${n}`, knee, 0, -spec.shin * legLen, 0, j)
    ankle.add(segment(`${key}|foot`, 0.12, spec.foot, 0.19, detailPaint(species, 'foot', look) ?? ((_u, v) => (v < 0.3 ? shade(look.boots, 0.7) : look.boots)), 0.5, 1, 0.3, 0.3))
  }
  waist.rotation.x = look.hunch
  head.rotation.x = -look.hunch * 0.6
  return { root, joints: j, look }
}

// --- Motion ----------------------------------------------------------------------------

/** Walk cycle (or idle sway) on all three joints of each limb, with a waist twist and a counter-turn of the head. */
export function stepRig(r: RigFigure, phase: number, moving: boolean): void {
  const j = r.joints
  const hunch = r.look.hunch
  if (moving) {
    for (const [n, p] of [['L', phase], ['R', phase + Math.PI]] as const) {
      const s = Math.sin(p)
      j[`hip${n}`].rotation.set(-s * 0.6, 0, 0)
      j[`knee${n}`].rotation.set(Math.max(0, Math.sin(p - 1.3)) * 0.95 + 0.05, 0, 0)
      j[`ankle${n}`].rotation.set(s * 0.25, 0, 0)
      j[`shoulder${n}`].rotation.set(s * 0.5, 0, n === 'L' ? 0.06 : -0.06)
      j[`elbow${n}`].rotation.set(-0.3 - Math.max(0, -s) * 0.4, 0, 0)
      j[`wrist${n}`].rotation.set(0.1, 0, 0)
    }
    j.waist.rotation.set(hunch + 0.05, Math.sin(phase) * 0.12, 0)
    j.head.rotation.set(-hunch * 0.6, -Math.sin(phase) * 0.09, Math.sin(phase * 0.5) * 0.03)
    j.pelvis.position.y = rigSizes(r.look).hip - 0.015 + Math.abs(Math.cos(phase)) * 0.025
  } else {
    const b = Math.sin(phase * 0.35)
    for (const n of ['L', 'R']) {
      j[`hip${n}`].rotation.set(0, 0, n === 'L' ? 0.03 : -0.03)
      j[`knee${n}`].rotation.set(0.04, 0, 0)
      j[`ankle${n}`].rotation.set(-0.04, 0, n === 'L' ? -0.03 : 0.03)
      j[`shoulder${n}`].rotation.set(b * 0.04, 0, n === 'L' ? 0.1 : -0.1)
      j[`elbow${n}`].rotation.set(-0.25 + b * 0.05, 0, 0)
      j[`wrist${n}`].rotation.set(0.05, 0, 0)
    }
    j.waist.rotation.set(hunch + b * 0.02, 0, 0)
    j.head.rotation.set(-hunch * 0.6, Math.sin(phase * 0.13) * 0.25, Math.sin(phase * 0.2) * 0.06)
    j.pelvis.position.y = rigSizes(r.look).hip - 0.01 + b * 0.006
  }
}

export interface PoseParts {
  armR: number
  armL: number
  lean: number
  lift: number
  twist: number
}

/** Layer an action (attack, hit, block, cheer) over the walk: arms, elbows, waist and a little knee bend. */
export function poseRig(r: RigFigure, pose: PoseParts): void {
  const j = r.joints
  j.shoulderR.rotation.x = pose.armR
  j.shoulderL.rotation.x = pose.armL
  j.elbowR.rotation.x = -0.25 - Math.min(0.6, Math.abs(pose.armR) * 0.2)
  j.elbowL.rotation.x = -0.25 - Math.min(0.9, Math.abs(pose.armL) * 0.5)
  j.shoulderR.rotation.z = pose.armR < -1.5 ? -0.3 : -0.08
  j.waist.rotation.x = r.look.hunch + pose.lean
  j.waist.rotation.y = pose.twist
  j.head.rotation.x = -r.look.hunch * 0.6 - pose.lean * 0.5
  j.kneeL.rotation.x = Math.max(j.kneeL.rotation.x, Math.abs(pose.lean) * 0.8)
  j.kneeR.rotation.x = Math.max(j.kneeR.rotation.x, Math.abs(pose.lean) * 0.8)
  j.pelvis.position.y += pose.lift - Math.abs(pose.lean) * 0.03
}

/** Mark kit meshes that glow, so setGlow can pulse them. */
export function markGlow(group: Group): void {
  group.traverse((node) => {
    if (node instanceof Mesh && node.material instanceof MeshBasicMaterial) node.userData.kitGlow = true
  })
}
