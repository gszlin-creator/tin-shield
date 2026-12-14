import { describe, it, expect } from 'vitest'
import { equip, fresh, read, story, type Shift } from './shift'

function play(s: Shift, ...picks: number[]) {
  for (const i of picks) {
    const c = story(s).choices[i]
    expect(c, s.stage + ' choice ' + i).toBeDefined()
    c.run()
    expect(read(JSON.stringify(s))).toEqual(s)
    expect(Math.min(s.hp, s.light, s.oil, s.life)).toBeGreaterThanOrEqual(0)
  }
}
describe('the last shift', () => {
  it('keeps Fen safe at zero light and lights the next shortcut', () => {
    const s = fresh()
    equip(s, 1)
    expect(s.kit).toBe(0)
    play(s, 0, 0, 0, 0, 0, 0)
    expect(s.light).toBe(0)
    expect(story(s).choices.map((c) => c.label)).toEqual(['Return to the inn'])
    play(s, 0)
    expect(s.rescued).toBe(1)
    equip(s, 1)
    play(s, 0, 0, 0)
    expect(s.light).toBe(4)
    equip(s, 0)
    expect(s.kit).toBe(1)
    play(s, 0, 0, 0, 0)
    expect(s.enemy).toBe('eel')
    play(s, 1, 0, 1, 0, 0, 0)
    expect(s.stage).toBe('return')
    expect(s.rescued).toBe(2)
    equip(s, 2)
    expect(s.hp).toBe(14)
    play(s, 0, 0, 0, 0, 0, 0)
    expect(story(s).choices[0].label).toBe('Follow the glow')
  })
  it('allows a single shift rescue and keeps counters through reloads', () => {
    const s = fresh()
    play(s, 0, 0, 1, 0, 1)
    expect(s.charged).toBe(true)
    const r = read(JSON.stringify(s))
    play(r, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0)
    expect(r.rescued).toBe(2)
    expect(r.cleared).toBe(1)
  })
  it('allows a retry after a loss and consumes oil without advancing a turn', () => {
    const s = fresh()
    play(s, 0, 0, 0, 1, 0, 2)
    expect(s.hp).toBe(12)
    expect(s.turn).toBe(1)
    expect(s.oil).toBe(1)
    play(s, 0, 0, 1, 0, 0, 0)
    expect(s.stage).toBe('down')
    play(s, 0)
    expect([s.hp, s.oil, s.life]).toEqual([12, 0, 11])
  })
  it('recovers from invalid or legacy storage', () => {
    for (const v of [
      '{',
      'null',
      '{}',
      JSON.stringify({ ...fresh(), kit: 3 }),
      JSON.stringify({ ...fresh(), light: -2 }),
    ])
      expect(read(v)).toEqual(fresh())
  })
})
