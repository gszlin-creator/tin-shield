import { expect, it } from 'vitest'
import { createGame } from './create'
import { makeHero } from './heroes'
import { completeParty } from './recommend'
import { formation } from './formation'

it('fills linked roles without sending, spending, disturbing orders or rerolling',()=>{
  const s=createGame(45)
  while(s.heroes.length<8) s.heroes.push(makeHero(s))
  const [a,b,c,d]=s.heroes
  a.post='forge'
  b.restUntil=s.timeMs+1
  c.hp=1
  s.orders.push({name:'Supper',heroIds:[d.id],dungeon:'cellars',bold:false})
  const before=structuredClone(s)
  const {ids,roles}=completeParty(s,'gardens',[],{})
  expect([...ids].sort()).toEqual(s.heroes.slice(4).map(h=>h.id).sort())
  expect(formation(ids.map(id=>s.heroes.find(h=>h.id===id)!),roles).every(p=>p.bonus>0)).toBe(true)
  expect(s).toEqual(before)
})

it('retains the chosen leader and fills only available seats',()=>{
  const s=createGame(8)
  const h=s.heroes[0], other=makeHero(s)
  s.heroes.push(other)
  const plan=completeParty(s,'cellars',[h],{[h.id]:'Strike'})
  expect(plan.ids).toEqual([h.id,other.id])
  expect(plan.roles).toEqual({[h.id]:'Strike',[other.id]:'Aid'})
})
