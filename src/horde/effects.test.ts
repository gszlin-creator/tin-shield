import { it, expect } from 'vitest'
import * as g from './tribe'
import * as w from './works'
import { available, lesson, lessons } from './guide'
import { hunting, workshop } from './workbench'
import { stats } from './sheets'
function duel(zone = 4) {
  const s = g.found(0)
  s.front = 20
  s.rooms[0] = 8
  s.pop = 500
  s.army[0] = 499
  g.travel(s, zone)
  s.enemy = 100000
  s.hp = g.maxHP(s)
  s.turn = 2
  s.policy = 3
  return s
}
it.each([
  [4, 'Stun'],
  [5, 'Shock'],
  [6, 'Burn'],
  [9, 'Paralysis'],
  [15, 'Poison'],
] as const)('shows and expires the attack from floor index %i', (zone, kind) => {
  const s = duel(zone)
  const before = structuredClone(s)
  const preview = g.lookout(s)
  expect(s).toEqual(before)
  g.settle(s, 2000)
  expect(s.effects.band?.kind).toBe(kind)
  expect(stats(s)).toContain(kind)
  g.settle(s, 4000)
  expect(s.hp).toBe(preview[1].hp)
  if (kind === 'Stun') expect(s.damage).toBe(0)
  if (kind === 'Paralysis') expect(s.damage).toBe(Math.floor(g.power(s) / 2))
  g.settle(s, 6000)
  expect(s.effects.band).toBeNull()
  expect(s.damage).toBeGreaterThan(0)
})
it('blocks exposure with Brace, Tonic, or a displayed Carapace', () => {
  for (const action of ['brace', 'tonic', 'shell']) {
    const s = duel(15)
    if (action === 'brace') g.respond(s, 0, g.impact(s))
    else s.stock[5] = 1
    if (action === 'shell') {
      s.crafted[1] = 1
      g.display(s, 21)
    }
    g.settle(s, 2000)
    expect(s.effects.band).toBeNull()
    expect(s.stock[5]).toBe(Number(action === 'shell'))
    if (action !== 'tonic') expect(s.taken).toBe(0)
  }
})
it('rotates enchanted strikes, keeps the next heavy beat and clears effects on travel', () => {
  const s = duel(17)
  s.policy = 1 // Guard keeps the patrol alive for the next cycle.
  s.turn = 0
  s.shrine = [16, 1, -1]
  g.settle(s, 2000)
  expect(s.effects.foe?.kind).toBe('Stun')
  g.settle(s, 4000)
  expect(s.taken).toBe(0)
  g.settle(s, 6000)
  expect(s.taken).toBeGreaterThan(0)
  g.settle(s, 8000)
  expect(s.effects.foe?.kind).toBe('Paralysis')
  g.travel(s, 0)
  expect(s.effects).toEqual({ band: null, foe: null })
})
it('recalls one wounded fighter with the bell and scavenges on a heavy finish', () => {
  const s = duel(9)
  s.army[0] -= 2
  s.wounds[0] = 2
  s.enemy = 1
  const copy = structuredClone(s)
  s.shrine = [20, -1, 12]
  g.settle(copy, 2000)
  g.settle(s, 2000)
  expect(s.salvage - copy.salvage).toBe(3)
  expect(s.wounds[0]).toBe(1)
  expect(g.free(s)).toBe(0)
})
it('keeps the craft hidden until an actual find and counts the guaranteed win', () => {
  const s = g.found(0)
  expect(workshop(s, 0)).not.toContain(w.crafts[0])
  expect(hunting(s, 0)).not.toContain('farm1')
  s.misses[0] = 39
  expect(hunting(s, 0)).toContain('100% per win')
  w.scavenge(s, 0)
  expect(workshop(s, 0)).toContain(w.crafts[0])
  expect(workshop(s, 0)).not.toContain(w.crafts[1])
})
it('keeps completed field notes across reload and lets existing players opt in', () => {
  const s = g.found(0)
  expect(lesson(s)).toContain('Behind the rat')
  expect(available(s, 1)).toBe(false)
  s.pop = 2
  s.guide.read.push(lessons[1].name)
  expect(lesson(g.restore(s))).not.toContain('My first appointment')
  const raw = JSON.parse(JSON.stringify(s))
  delete raw.guide
  delete raw.effects
  const restored = g.restore(raw)
  expect(lesson(restored)).toBe('')
  expect(restored.effects).toEqual({ band: null, foe: null })
})
