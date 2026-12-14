import { describe, expect, it } from 'vitest'
import { createGame } from '../sim/create'
import { forceFlare, nameInn, sendParty } from '../sim/actions'
import { menu, urgent } from './navigation'

describe('gameplay navigation', () => {
  it('keeps drafts local to a save', () => {
    const s=createGame(3)
    menu(s).zone='gardens'
    menu(s).board='west'
    expect(menu(structuredClone(s))).toMatchObject({zone:'cellars',board:'runs'})
  })

  it('puts the shortest flare first without reordering the simulation', () => {
    const s=createGame(7)
    nameInn(s,'Lamp')
    sendParty(s,[s.heroes[0].id],false)
    forceFlare(s)
    const next=structuredClone(s.parties[0])
    next.id='urgent'
    next.flare!.expiresAt--
    s.parties.push(next)
    expect(urgent(s)[0]).toBe(next)
    expect(s.parties[1]).toBe(next)
  })
})
