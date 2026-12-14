import { expect, it } from 'vitest'
import { advance } from './advance'
import { nameInn } from './actions'
import { createGame } from './create'
import { switchClass } from './classes'
import { bookLesson, lessonQuote } from './lessons'
import { serialize, parseSave } from './save'

function school() {
  const s = createGame(54)
  nameInn(s, 'The Lamp')
  s.flags.returnedOnce = s.stats.king = true
  s.buildings.guild.level = 3
  s.gold = 1000
  return s
}

it('charges only missing XP and settles the original class after switching and reloading', () => {
  const s = school(), h = s.heroes[0]
  h.xp = 31
  expect(lessonQuote(s,h)?.gold).toBe(49)
  expect(bookLesson(s,h).ok).toBe(true)
  expect(bookLesson(s,h).ok).toBe(false)
  expect([h.level,h.xp,s.gold]).toEqual([1,80,951])
  expect(switchClass(s,h,'mage').ok).toBe(true)
  const restored = parseSave(serialize(s,0),0)!.state
  advance(restored,7200000,{offline:true})
  expect(restored.heroes[0].classes?.scout?.level).toBe(2)
  expect(restored.heroes[0].level).toBe(1)
})

it('requires a free, rested student and an unlocked hall and stops at promotion', () => {
  const s = school(), h = s.heroes[0]
  for (const change of [
    () => { s.stats.king=false }, () => { s.buildings.guild.level=2 },
    () => { h.level=6 }, () => { h.restUntil=s.timeMs+1 },
    () => { s.gold=79 }, () => { h.status='away' },
    () => { s.orders=[{heroIds:[h.id],name:'Watch',bold:false,dungeon:'cellars'}] },
  ]) {
    const before = structuredClone(s)
    change()
    const gold=s.gold
    expect(bookLesson(s,h).ok).toBe(false)
    expect([s.gold,h.xp]).toEqual([gold,0])
    Object.assign(h,before.heroes[0])
    Object.assign(s,before,{heroes:[h]})
  }
})
