import { MONSTERS, type MonsterId } from '../../data/monsters'
import { hasSculpt } from './creatures'
import { describe, expect, it } from 'vitest'
import { strikeEnvelope } from './monsters'

describe('strikeEnvelope', () => {
  it('is still before and after the strike', () => {
    expect(strikeEnvelope(0)).toEqual({ w: 0, l: 0 })
    expect(strikeEnvelope(1).l).toBeCloseTo(0, 5)
  })
  it('winds up first, then lands at the hero strike window', () => {
    const wind = strikeEnvelope(0.37)
    expect(wind.w).toBeGreaterThan(0.95)
    expect(wind.l).toBe(0)
    const contact = strikeEnvelope(0.5)
    expect(contact.l).toBeCloseTo(1, 5)
    expect(Math.abs(contact.w)).toBeLessThan(0.01)
  })
  it('overshoots slightly on the way back', () => {
    expect(strikeEnvelope(0.55).w).toBeLessThan(0)
  })
})

it('has a sculpt for every enemy without voxel fallbacks', () => {
  for (const id of Object.keys(MONSTERS) as MonsterId[]) expect(hasSculpt(id)).toBe(true)
})
