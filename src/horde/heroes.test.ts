import { expect, it } from 'vitest'
import * as g from './tribe'
import * as h from './heroes'
import { entries } from './chronicle'
import { lead } from './fireside'

function village() {
  const s = g.found(0)
  s.pop = 21
  s.front = 14
  s.kin = [1, 1, 1, 0]
  s.crew[0] = s.crew[1] = s.crew[2] = 1
  s.enemy = 1e6
  s.hp = 1e6
  h.people.forEach((_, i) => h.invite(s, i))
  return s
}
it('keeps invitations tied to Pip’s rescue and actual Kin Hall decisions', () => {
  const s = g.found(0)
  h.invite(s, 0)
  expect(s.heroes.joined[0]).toBe(false)
  g.settle(s, 6000)
  expect(lead(s).id).toBe('hero0')
  h.invite(s, 0)
  expect(s.pop).toBe(2)
  s.front = 20
  h.invite(s, 1)
  expect(s.heroes.joined[1]).toBe(false)
  s.kin[0] = 1
  h.invite(s, 1)
  expect(s.heroes.joined[1]).toBe(true)
})
it('keeps the two posts exclusive and lets heroes move, swap or rest', () => {
  const s = village()
  h.post(s, 0, 0)
  h.post(s, 1, 1)
  h.post(s, 0, 1)
  expect(s.heroes.posts).toEqual([1, 0])
  h.post(s, 0, 1)
  expect(s.heroes.posts).toEqual([1, -1])
  h.post(s, 1, 1)
  expect(s.heroes.posts).toEqual([-1, 1])
})
it('ignores idle posts and lets titles specialise working heroes', () => {
  const s = village()
  h.post(s, 0, 0)
  h.post(s, 1, 1)
  s.patrol = false
  s.crew[0] = 0
  g.settle(s, 50000)
  expect(s.heroes.xp).toEqual([0, 0, 0, 0])
  h.title(s, 0, 0)
  expect(s.heroes.titles[0]).toBe(-1)
  s.patrol = true
  s.crew[0] = 1
  g.settle(s, 92000)
  expect(s.heroes.xp.slice(0, 2)).toEqual([21, 21])
  h.title(s, 0, 0)
  expect(h.watch(s, 'power')).toBe(3)
  h.title(s, 0, 1)
  expect(h.watch(s, 'power')).toBe(2)
  expect(h.hearth(s, 0)).toBe(4)
})
it('forecasts real payroll and shared shifts without levelling live heroes in the preview', () => {
  const s = village()
  h.post(s, 1, 0)
  h.post(s, 0, 1)
  s.heroes.xp[0] = 19
  const { net, hearth } = g.ledger(s)[1]
  expect(hearth).toBe(4)
  const before = s.stock[1]
  expect(s.heroes.xp[0]).toBe(19)
  g.settle(s, 20000)
  expect(s.stock[1] - before).toBe(net)
  expect(net).toBe(14)
  expect(s.heroes.bonds[0]).toBe(10)
})
it('requires thirty shared turns, remembers a choice and ties its effect to that pair', () => {
  for (const [k, t] of h.tales.entries())
    for (const d of [0, 1]) {
      const s = village()
      s.heroes.posts = [...t.pair]
      h.decide(s, k, d)
      expect(s.heroes.decisions[k]).toBe(-1)
      for (let i = 0; i < h.trust; i++) h.shift(s, true)
      expect(lead(s).id).toBe('tale' + k)
      const read = () => (d ? h.hearth(s, t.job) : h.watch(s, t.stat))
      const before = read()
      h.decide(s, k, d)
      h.decide(s, k, 1 - d)
      expect(read() - before).toBe(d ? 6 : t.value)
      s.heroes.posts.reverse()
      expect(h.pair(s)).toBe(k)
      s.heroes.posts = [-1, -1]
      expect(read()).toBe(0)
      const restored = g.restore(JSON.parse(JSON.stringify(s)))
      expect(
        entries(restored)
          .filter((e) => e.name === t.title)
          .map((e) => e.story),
      ).toEqual([t.ends[d]])
    }
})
it('scouts a boss without spending supplies and matches the real outcome', () => {
  for (const n of [4, 7, 10, 13, 16, 19]) {
    const s = village()
    s.zone = n - 1
    s.front = n
    s.army[0] = n * 3
    s.hp = g.maxHP(s)
    s.stock[5] = 2
    const before = structuredClone(s)
    const prediction = g.scout(s, n)
    expect(s).toEqual(before)
    g.travel(s, n)
    g.settle(s, 2000 * prediction.turn)
    expect(s.hp).toBe(prediction.hp)
    expect(s.losses > 0).toBe(prediction.result === 'loss')
    expect(s.wins[n] > 0).toBe(prediction.result === 'win')
  }
})
it('charges for each personal request once, with persistent benefits after rotation', () => {
  const s = village()
  for (const [i, a] of h.gifts.entries()) {
    s.stock[a.job] = a.cost
    h.give(s, i)
    expect(s.heroes.gifts[i]).toBe(false)
    s.heroes.xp[i] = 60
    h.give(s, i)
    expect(s.stock[a.job]).toBe(0)
    s.stock[a.job] = a.cost
    h.give(s, i)
    expect(s.stock[a.job]).toBe(a.cost)
    expect(entries(s).some((e) => e.name === a.name)).toBe(true)
  }
  expect(g.feast(s)).toBe(3)
  s.wounds[1] = 4
  s.patrol = false
  g.settle(s, 20000)
  expect(s.wounds[1]).toBe(1)
})
it('retains standard bonuses when wearing a friend’s colours', () => {
  const s = village()
  s.captain = 3
  h.fly(s, 1)
  expect(s.heroes.banner).toBe(-1)
  s.heroes.gifts[1] = true
  h.fly(s, 1)
  expect(g.restore(s).heroes.banner).toBe(1)
  h.fly(s, -1)
  expect(s.captain).toBe(3)
})
it('changes the fireside conversation with shared shifts and campaign events', () => {
  const s = village()
  const line = h.saying(s, 0)
  s.front = 20
  expect(h.saying(s, 0)).not.toBe(line)
  s.hungry = true
  expect(h.saying(s, 0)).toContain('crumb')
  for (const [k, t] of h.tales.entries()) {
    s.heroes.posts = [...t.pair]
    expect(h.introduction(s, k)).toBe('')
    for (let i = 0; i < 15; i++) h.shift(s, true)
    expect(h.introduction(s, k).length).toBeGreaterThan(40)
  }
})
