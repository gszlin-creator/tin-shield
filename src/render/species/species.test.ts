import { Box3, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { SPECIES_IDS } from '../../data/species'
import { RENDER } from '../config'
import { clearSculptCache, sculptSkip, sculptStats, withRes, withTint } from '../sculpt'
import { SPECIES_DEFS } from './index'
import { CLASS_ACCENT, JOINTS, TIER_PAINT, armourWant, bodyWant, paintMap, shade, weaponWant } from './kit'

describe('sculpted species', () => {
  it('every species has the game rig joints, an idle on known joints, and a weapon with a blade line', () => {
    for (const id of SPECIES_IDS) {
      const def = SPECIES_DEFS[id]
      expect(def.id).toBe(id)
      const t0 = performance.now()
      const before = { ...sculptStats }
      const res = RENDER.sculpt.resBy[id] ?? RENDER.sculpt.res
      const body = withRes(res, () => def.body())
      const held = withRes(res, () => def.weapon())
      const ms = performance.now() - t0
      for (const name of JOINTS) expect(body.j[name], `${id} ${name}`).toBeDefined()
      for (const name of Object.keys(def.idle)) expect(JOINTS as readonly string[]).toContain(name)
      expect(held.tip).not.toEqual(held.base)
      let tris = 0
      body.root.traverse((n) => {
        if (n instanceof Mesh) tris += (n.geometry.getAttribute('position')?.count ?? 0) / 3
      })
      held.object.traverse((n) => {
        if (n instanceof Mesh) tris += (n.geometry.getAttribute('position')?.count ?? 0) / 3
      })
      const box = new Box3().setFromObject(body.root)
      // Feet rest on the floor in the rest pose (within two voxels).
      expect(Math.abs(box.min.y)).toBeLessThan(2 / res + 0.008)
      console.log(`${id}: ${Math.round(tris)} triangles, first build ${Math.round(ms)} ms (${sculptStats.parts - before.parts} parts), rest height ${box.max.y.toFixed(3)} local`)
    }
  }, 120_000)

  it('skipping clear blocks while voxelising changes no part', () => {
    const sums = (): string[] => {
      const out: string[] = []
      for (const id of SPECIES_IDS) {
        const def = SPECIES_DEFS[id]
        for (const root of [def.body().root, def.weapon().object]) {
          root.traverse((n) => {
            if (!(n instanceof Mesh)) return
            const pos = n.geometry.getAttribute('position')
            const col = n.geometry.getAttribute('color')
            let p = 0
            let c = 0
            for (let i = 0; i < pos.count; i++) {
              p += pos.getX(i) * 1.7 + pos.getY(i) * 2.3 + pos.getZ(i) * 3.1
              c += col.getX(i) + col.getY(i) * 2 + col.getZ(i) * 3
            }
            out.push(`${id} ${pos.count} ${p.toFixed(2)} ${c.toFixed(2)}`)
          })
        }
      }
      return out
    }
    clearSculptCache()
    sculptSkip.on = false
    const slow = sums()
    clearSculptCache()
    sculptSkip.on = true
    expect(sums()).toEqual(slow)
  }, 120_000)

  it('repainting shares the shape and only changes colours', () => {
    const def = SPECIES_DEFS.goblin
    const plain = def.body()
    const tint = paintMap(def.roles, bodyWant(def, { seed: 1, classId: 'warden', armour: 5 }))
    expect(tint.size).toBeGreaterThan(0)
    const painted = withTint(tint, () => def.body())
    const meshes = (root: typeof plain.root): Mesh[] => {
      const out: Mesh[] = []
      root.traverse((n) => {
        if (n instanceof Mesh) out.push(n)
      })
      return out
    }
    const a = meshes(plain.root)
    const b = meshes(painted.root)
    expect(a.length).toBe(b.length)
    let changed = 0
    a.forEach((m, i) => {
      expect(b[i].geometry.getAttribute('position')).toBe(m.geometry.getAttribute('position'))
      if (b[i].geometry !== m.geometry) changed++
    })
    expect(changed).toBeGreaterThan(0)
    // The same look again reuses the repainted geometry.
    const again = meshes(withTint(tint, () => def.body()).root)
    again.forEach((m, i) => expect(m.geometry).toBe(b[i].geometry))
  })
})

describe('tier and look palette', () => {
  it('maps tiers 1..5 to scrap, iron, cellar-steel, crown and drowned paint; tier 0 keeps the drawn colours', () => {
    expect(weaponWant(0)).toEqual({})
    expect(armourWant(0)).toEqual({})
    for (const tier of [1, 2, 3, 4, 5] as const) {
      expect(weaponWant(tier).metal).toBe(TIER_PAINT[tier].metal)
      expect(armourWant(tier).plate).toBe(TIER_PAINT[tier].plate)
    }
    const hue = (hex: number): [number, number, number] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
    const [r1, , b1] = hue(TIER_PAINT[1].metal)
    expect(r1).toBeGreaterThan(b1) // rust
    const [r3, , b3] = hue(TIER_PAINT[3].metal)
    expect(b3).toBeGreaterThan(r3) // blue steel
    const [r4, g4, b4] = hue(TIER_PAINT[4].trim)
    expect(r4).toBeGreaterThan(b4 + 80) // gold
    expect(g4).toBeGreaterThan(b4)
    const [r5, g5] = hue(TIER_PAINT[5].metal)
    expect(g5).toBeGreaterThan(r5 + 60) // sea-green
  })

  it('every species draws the roles a tier repaints', () => {
    for (const id of SPECIES_IDS) {
      const roles = SPECIES_DEFS[id].roles
      expect(roles.metal, id).toBeDefined()
      expect(roles.trim, id).toBeDefined()
      expect(roles.plate, id).toBeDefined()
    }
  })

  it('heroes wear their class accent, villagers their outfit', () => {
    const def = SPECIES_DEFS.human
    const hero = bodyWant(def, { seed: 0, classId: 'scout', armour: 0 })
    expect(hero.accent).toBe(CLASS_ACCENT.scout.accent)
    const town = bodyWant(def, { seed: 0, classId: 'scout', armour: 0, outfit: [0x8a6a4a, 0x4a3020] })
    expect(town.accent).toBe(0x8a6a4a)
    expect(town.pants).toBe(0x4a3020)
    expect(paintMap(def.roles, town).get(def.roles.accent ?? -1)).toBe(0x8a6a4a)
  })

  it('seeds pick skin variants and shade clamps', () => {
    const def = SPECIES_DEFS.goblin
    const skins = new Set([0, 1, 2].map((seed) => bodyWant(def, { seed, classId: 'striker', armour: 0 }).skin))
    expect(skins.size).toBe(3) // variant 0 keeps the drawn skin (no entry), the others repaint it
    expect(shade(0xffffff, 2)).toBe(0xffffff)
    expect(shade(0x808080, 0.5)).toBe(0x404040)
  })
})
