import { describe, expect, it } from 'vitest'
import { createGame } from './create'
import { nameInn } from './actions'
import { goalStrip } from './derive'
import { makeHero } from './heroes'

describe('goal destinations', () => {
  it('routes the current task independently of its wording', () => {
    const s=createGame(7)
    s.season.index=0
    expect(goalStrip(s).season.destination).toBe('tavern')
    s.season.index=1
    expect(goalStrip(s).season.label).toBe('Raise a building')
    s.season.index=2
    expect(goalStrip(s).season.destination).toBe('cellars')
    expect(goalStrip(s).today.destination).toBe('cellars')
    s.today.runs=1
    expect(goalStrip(s).today.destination).toBe('forge')
    s.buildings.forge.level=1
    expect(goalStrip(s).today.destination).toBe('flares')
    s.today.flares=1
    expect(goalStrip(s).today.destination).toBe('market')
  })

  it('follows unlocked dungeons', () => {
    const s=createGame(3)
    nameInn(s,'Lamp')
    s.stats.king=s.loreCrown=true
    s.stats.deepest=8
    expect(goalStrip(s).street?.destination).toBe('forge')
    s.stats.crafts=1
    expect(goalStrip(s).street?.destination).toBe('tavern')
    s.heroes.push(makeHero(s),makeHero(s))
    s.buildings.market.level=2
    s.buildings.shrine.level=s.buildings.alchemist.level=1
    expect(goalStrip(s).dungeon.destination).toBe('chapel')
    s.stats.abbess=true
    s.stats.deepest=14
    expect(goalStrip(s).dungeon.destination).toBe('gardens')
  })
})
