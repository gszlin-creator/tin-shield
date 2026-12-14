import { approach, enemyRanks, heroRank } from './formation'
import { describe, expect, it } from 'vitest'
import { FLOOR_WAVES, MONSTERS } from '../../data/monsters'
import { BEAT, beatFor } from './script'

const delving = (floor: number, progress: number) => ({ phase: 'delving' as const, floor, progress, travelled: 0 })

describe('dungeon beat', () => {
  it('walks, fights, then loots each wave', () => {
    const waves = FLOOR_WAVES[1].length
    const span = 1 / waves
    expect(beatFor(delving(1, span * 0.1)).mode).toBe('walk')
    expect(beatFor(delving(1, span * 0.6)).mode).toBe('fight')
    expect(beatFor(delving(1, span * 0.95)).mode).toBe('loot')
    expect(beatFor(delving(1, span * 1.1)).waveIndex).toBe(1)
  })

  it('closes the gap while walking', () => {
    const start = beatFor(delving(2, 0))
    const later = beatFor(delving(2, (BEAT.walk / FLOOR_WAVES[2].length) * 0.99))
    expect(start.gap).toBeCloseTo(BEAT.waveLength)
    expect(later.gap).toBeLessThan(0.1)
    expect(later.scroll).toBeGreaterThan(start.scroll)
  })

  it('drops foes one at a time and all are down by the loot', () => {
    const span = 1 / FLOOR_WAVES[1].length
    const mid = beatFor(delving(1, span * 2 + span * 0.55))
    expect(mid.foes.length).toBe(3)
    expect(mid.foes[0].hp).toBeLessThan(mid.foes[2].hp)
    expect(mid.foes.filter((f) => f.engaged).length).toBe(1)
    const end = beatFor(delving(1, span * 2 + span * 0.95))
    expect(end.foes.every((f) => f.hp === 0 && f.fallen > 0)).toBe(true)
  })

  it('puts the king on floor five', () => {
    const beat = beatFor(delving(5, 0.8))
    expect(beat.boss).toBe(true)
    expect(beat.foes.map((f) => f.id)).toContain('king')
  })

  it('walks home facing the street', () => {
    const beat = beatFor({ phase: 'returning', floor: 3, progress: 0, travelled: 0.5 })
    expect(beat.homeward).toBe(true)
    expect(beat.foes).toEqual([])
  })

  it('fades in at the top of each floor', () => {
    expect(beatFor(delving(3, 0)).arrive).toBe(0)
    expect(beatFor(delving(3, 0.5)).arrive).toBe(1)
  })

  it('puts the Abbess at the bottom of the chapel', () => {
    const beat = beatFor(delving(14, 0.8))
    expect(beat.zone).toBe('chapel')
    expect(beat.boss).toBe(true)
    expect(beat.foes.map((f) => f.id)).toContain('abbess')
  })

  it('names every monster on some floor', () => {
    const used = new Set(Object.values(FLOOR_WAVES).flat(2))
    for (const id of Object.keys(MONSTERS)) expect(used.has(id as keyof typeof MONSTERS)).toBe(true)
  })
})


it('advances the next attacker as the previous foe falls, without a jump on removal',()=>{
  const foes=beatFor(delving(14,.74)).foes
  expect(foes).toHaveLength(3)
  foes[0].fallen=0
  const full=enemyRanks(foes,200,120)
  foes[0].fallen=.5
  const half=enemyRanks(foes,200,120)
  expect(half[1]).toBe((full[0]+full[1])/2)
  foes[0].fallen=1
  expect(enemyRanks(foes,200,120).slice(1)).toEqual(enemyRanks(foes.slice(1),200,120))
})

it('leaves space on both edges and a central lane for four heroes and three enemies',()=>{
  for(const width of [152,220,252]){
    const heroes=Array.from({length:4},(_,i)=>heroRank(i,4,width,width*.4))
    const enemies=enemyRanks(beatFor(delving(1,.79)).foes,width,width*.6)
    expect(heroes[3]).toBeGreaterThan(width*.07)
    expect(heroes[0]+width*.18).toBeLessThan(enemies[0])
    expect(enemies[2]).toBeLessThan(width*.91)
  }
})

it('brings a rear fighter forward through wind-up and back after contact',()=>{
  const contact=.5/1.68
  expect(approach(0,contact)).toBe(0)
  expect(approach(.2,contact)).toBeGreaterThan(0)
  expect(approach(contact,contact)).toBe(1)
  expect(approach(.4,contact)).toBeLessThan(1)
  expect(approach(.55,contact)).toBe(0)
})
