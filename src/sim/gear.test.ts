import { describe, expect, it } from 'vitest'
import { GEAR_SLOTS, ITEMS, RECIPES, gearForSlot, tierOf } from '../data/items'
import { createGame } from './create'
import { canCraft, heroPower, partyReach, steadyFloor } from './derive'
import { attackSchool, magicSchool, reforgeInto, bestInStock, debugDress, equip, kitOut, kitStats, reforge, rollKitDrop, salvage, salvageYield, setTier, unequip } from './gear'
import { parseSave, serialize } from './save'

describe('kit', () => {
  it('has ten tiers in every slot, each with a recipe', () => {
    for (const slot of GEAR_SLOTS) {
      const tiers = gearForSlot(slot).map((id) => tierOf(id))
      expect(tiers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
      for (const id of gearForSlot(slot)) expect(RECIPES.some((r) => r.item === id)).toBe(true)
    }
  })

  it('each tier is stronger than the last', () => {
    for (const slot of GEAR_SLOTS) {
      const score = gearForSlot(slot).map((id) => ITEMS[id].strike + ITEMS[id].guard + (ITEMS[id].heart ?? 0))
      for (let i = 1; i < score.length; i++) expect(score[i]).toBeGreaterThan(score[i - 1])
    }
  })

  it('equips into the right slot and puts the old piece back', () => {
    const state = createGame(3)
    const hero = state.heroes[0]
    expect(hero.weapon).toBe('chipped')
    state.stock.knife = 1
    state.stock.kettle = 1
    expect(equip(state, hero.id, 'knife').ok).toBe(true)
    expect(equip(state, hero.id, 'kettle').ok).toBe(true)
    expect(hero.weapon).toBe('knife')
    expect(hero.helm).toBe('kettle')
    expect(state.stock.chipped).toBe(1)
    expect(state.stock.knife).toBe(0)
    expect(equip(state, hero.id, 'ore').ok).toBe(false)
    expect(unequip(state, hero.id, 'helm').ok).toBe(true)
    expect(hero.helm).toBe(null)
    expect(state.stock.kettle).toBe(1)
  })

  it('refuses to change kit while a hero is away', () => {
    const state = createGame(4)
    const hero = state.heroes[0]
    hero.status = 'away'
    state.stock.knife = 1
    expect(equip(state, hero.id, 'knife').ok).toBe(false)
  })

  it('kits out the strongest hero first, and only upgrades', () => {
    const state = createGame(5)
    const a = state.heroes[0]
    a.level = 4
    state.stock.mail = 1
    state.stock.cap = 2
    state.stock.chipped = 1
    expect(kitOut(state)).toBe(2)
    expect(a.armour).toBe('mail')
    expect(a.helm).toBe('cap')
    expect(a.weapon).toBe('chipped')
    expect(state.stock.chipped).toBe(1)
    expect(state.stock.cap).toBe(1)
    expect(bestInStock(state, 'helm')).toBe('cap')
    expect(kitOut(state)).toBe(0)
  })

  it('gives a full set a power bonus and more reach', () => {
    const state = createGame(6)
    const hero = state.heroes[0]
    const bare = { ...hero, weapon: null, armour: null, helm: null, offhand: null }
    const mixed = { ...hero, weapon: 'blade' as const, armour: 'mail' as const, helm: 'visor' as const, offhand: null }
    const full = { ...mixed, offhand: 'kite' as const }
    expect(setTier(full)).toBe(3)
    expect(setTier(mixed)).toBe(0)
    expect(heroPower(full)).toBeGreaterThan(heroPower(mixed))
    expect(heroPower(mixed)).toBeGreaterThan(heroPower(bare))
    expect(partyReach([full])).toBeGreaterThan(partyReach([bare]))
    expect(kitStats(full).guard).toBe(6 + 3 + 4)
  })

  it('breaks kit down into half its recipe', () => {
    const state = createGame(8)
    state.buildings.forge.level = 1
    state.stock.mail = 1
    expect(salvageYield('mail')).toEqual({ leather: 1, ore: 1 })
    expect(salvage(state, 'mail').ok).toBe(true)
    expect(state.stock.mail).toBe(0)
    expect(state.stock.leather).toBe(1)
    expect(salvage(state, 'ore').ok).toBe(false)
  })

  it('locks drowned kit behind the crown', () => {
    const state = createGame(9)
    state.buildings.forge.level = 3
    state.stock.pearl = 9
    state.stock.glass = 9
    state.stock.gloom = 9
    state.stock.hinge = 9
    const recipe = RECIPES.find((r) => r.item === 'tidecutter')
    expect(recipe).toBeDefined()
    if (!recipe) return
    expect(canCraft(state, recipe)).toBe(false)
    state.loreCrown = true
    expect(canCraft(state, recipe)).toBe(true)
  })

  it('drops deeper tiers on deeper floors', () => {
    const state = createGame(10)
    const found: Record<number, number[]> = {}
    for (const floor of [1, 2, 3, 4, 5, 6, 7, 8, 13]) {
      found[floor] = []
      for (let i = 0; i < 400; i++) {
        const id = rollKitDrop(state, floor, false)
        if (id) found[floor].push(tierOf(id))
      }
    }
    expect(found[1].length).toBeGreaterThan(5)
    expect(Math.max(...found[1])).toBe(1)
    expect(Math.min(...found[8])).toBe(4)
    expect(found[8]).not.toContain(5)
    expect(found[13]).toContain(5)
    expect(found[8].length).toBeGreaterThan(found[1].length)
  })

  it('debug dress cycles through every tier', () => {
    const state = createGame(11)
    const seen: number[] = []
    for (let i = 0; i < 11; i++) {
      debugDress(state)
      seen.push(setTier(state.heroes[0]))
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1])
  })

  it('loads an old save with no helm or offhand', () => {
    const state = createGame(12)
    const raw = JSON.parse(serialize(state, 0)) as { state: { heroes: Record<string, unknown>[]; flags: Record<string, unknown> } }
    for (const hero of raw.state.heroes) {
      delete hero.helm
      delete hero.offhand
    }
    delete raw.state.flags.autoKit
    const loaded = parseSave(JSON.stringify(raw), 0)
    expect(loaded?.state.heroes[0].helm).toBe(null)
    expect(loaded?.state.heroes[0].offhand).toBe(null)
    expect(loaded?.state.flags.autoKit).toBe(true)
    expect(loaded?.state.stock.tidecutter).toBe(0)
  })
})

describe('reforging and odds', () => {
  it('melts three into one of the next tier, gated like the forge', () => {
    const state = createGame(40)
    state.buildings.forge.level = 1
    state.stock.cap = 3
    expect(reforge(state, 'cap').ok).toBe(true)
    expect(state.stock.cap).toBe(0)
    expect(state.stock.kettle).toBe(1)
    state.stock.kettle = 3
    expect(reforge(state, 'kettle').ok).toBe(false)
    state.buildings.forge.level = 2
    expect(reforge(state, 'kettle').ok).toBe(true)
    expect(state.stock.visor).toBe(1)
    state.buildings.forge.level = 3
    state.loreCrown = true
    state.stock.crest = 3
    // Drowned kit is Chapel-only: crown kit will not melt up into it.
    expect(reforge(state, 'crest').ok).toBe(false)
    state.stock.tidehelm = 3
    expect(reforge(state, 'tidehelm').ok).toBe(false)
  })

  it('a kitted hero is steady deeper than a bare one', () => {
    const state = createGame(41)
    const hero = state.heroes[0]
    hero.level = 6
    hero.strike += 8
    hero.guard += 8
    const bare = steadyFloor(state, [{ ...hero, weapon: null }])
    const kitted = steadyFloor(state, [{ ...hero, weapon: 'crownblade', armour: 'crownplate', helm: 'crest', offhand: 'crownshield' }])
    expect(kitted).toBeGreaterThan(bare)
  })
})

describe('class affinity', () => {
  it('strikers get more from weapons, wardens from shields, scouts more reach', () => {
    const state = createGame(50)
    const base = { ...state.heroes[0], weapon: 'blade' as const, armour: 'mail' as const, helm: 'visor' as const, offhand: 'kite' as const }
    const striker = kitStats({ ...base, classId: 'striker' })
    const warden = kitStats({ ...base, classId: 'warden' })
    const scout = kitStats({ ...base, classId: 'scout' })
    expect(striker.strike).toBeGreaterThan(scout.strike)
    expect(warden.guard).toBeGreaterThan(scout.guard)
    expect(partyReach([{ ...base, classId: 'scout' }])).toBeGreaterThan(partyReach([{ ...base, classId: 'warden' }]))
  })
})

it('keeps a chosen school through a save and uses physical attacks while unarmed', () => {
  const state=createGame(3)
  const hero=state.heroes[0]
  for (const school of ['physical','ranged','magic'] as const) {
    hero.attackSchool=school
    expect(attackSchool(hero)).toBe(school)
    expect(attackSchool({...hero,weapon:null})).toBe('physical')
  }
  const restored=parseSave(serialize(state,1000),1000)
  expect(attackSchool(restored!.state.heroes[0])).toBe('magic')
})

describe('paired equipment', () => {
  it('accepts only matching gear and returns incompatible gear exactly once', () => {
    const state = createGame(3)
    const hero = state.heroes[0]
    const sides = ['arrows1', 'bolts1', 'coating1', 'book1', 'orb1', 'lid', 'dagger1'] as const
    for (const id of sides) state.stock[id] = 1
    for (const [weapon, compatible] of [
      ['bow1', ['arrows1']], ['crossbow1', ['bolts1']], ['knives1', ['coating1']],
      ['staff1', ['orb1', 'book1']], ['wand1', ['orb1', 'book1']],
      ['knife', ['lid', 'dagger1']], ['greatsword1', []],
    ] as const) {
      state.stock[weapon] = 1
      expect(equip(state, hero.id, weapon).ok).toBe(true)
      for (const id of sides) {
        const fits = compatible.some((option) => option === id)
        expect(equip(state, hero.id, id).ok).toBe(fits)
        for (const side of sides) expect(state.stock[side]).toBe(hero.offhand === side ? 0 : 1)
      }
    }
    kitOut(state)
    expect(hero.offhand).toBeNull()
    expect(setTier({ ...hero, helm: 'cap', armour: 'jerkin' })).toBe(1)
  })

  it('preserves focus through auto-kit, reforging and saves', () => {
    const state = createGame(5)
    const hero = state.heroes[0]
    state.stock.staff1 = state.stock.book1 = state.stock.orb4 = state.stock.book2 = 1
    equip(state, hero.id, 'staff1')
    equip(state, hero.id, 'book1')
    kitOut(state)
    expect(hero.offhand).toBe('book2')
    expect(reforgeInto('book2')).toBe('book3')
    const loaded = parseSave(serialize(state, 1000), 1000)!.state.heroes[0]
    expect(attackSchool(loaded)).toBe('magic')
    expect(magicSchool(loaded)).toBe('Frost')
    equip(state, hero.id, 'orb4')
    expect(magicSchool(hero)).toBe('Fire')
    unequip(state, hero.id, 'weapon')
    expect(state.stock.orb4).toBe(1)
    expect(hero.offhand).toBeNull()
  })
})
