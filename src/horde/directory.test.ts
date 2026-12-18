import { expect, test } from 'vitest'
import { found } from './tribe'
import { directory, indexPage, matches } from './directory'
import { owner, terrainMap } from './reach'
import { inspect } from './inspect'
import { begin } from './expeditions'
import { city } from './atlas'

test('Find searches tasks across chapter boundaries, without echoing markup', () => {
  const leaves = directory(found(0))
  for (const [task, page] of [
    ['recruit', 'Warband'],
    ['reset save', 'Settings'],
    ['river quay', 'Voyages'],
    ['food', 'Stores'],
    ['shrINE', 'Collection'],
    ['send a boat', 'Voyages'],
    ['automatic jobs', 'Intake'],
  ]) {
    expect(
      leaves.some((row) => matches(row, task) && row.name === page),
      task,
    ).toBe(true)
  }
  expect(indexPage(leaves, 1, '<img>')).not.toContain('<img>')
  expect(indexPage(leaves, 2, '')).not.toContain('Hearth callings')
})
test('Unavailable shortcuts respect progression and a deployed party', () => {
  const s = found(0)
  const reason = (name: string) => directory(s).find((r) => r.name === name)?.gate
  expect(reason('Voyages')).toMatch(/8/)
  s.front = 8
  s.army[0] = 10
  expect(reason('Voyages')).toBe('')
  expect(begin(s, 0, 'raid')).toBe(true)
  expect(reason('Dungeon floors')).toMatch(/battle/)
  expect(reason('Resume battle')).toBe('')
})
test('A trade agreement never paints the partner as conquered', () => {
  const s = found(0)
  const c = s.world.cities[3]
  c.pact = 1
  expect(owner(s, 3)).toBe('Corvids')
  expect(terrainMap(s, 1, true)).toContain('Corvids · Trade partner')
  c.pact = 2
  expect(owner(s, 3)).toBe('Your tribe')
  expect(terrainMap(s, 1, false)).toContain('Your tribe · Governed')
})
test('Closed towns show their route, without actionable landmarks', () => {
  const s = found(0)
  expect(city(s, 3, 0, -1)).not.toContain('data-id="cityTab')
  s.world.fate = 1
  expect(city(s, 3, 0, -1)).toContain('data-id="cityTab2"')
})
test('Inspecting each view does not advance time, abilities or decisions', () => {
  const s = found(0)
  s.front = 7
  s.army[1] = 6
  begin(s, 0, 'raid')
  const before = structuredClone(s)
  for (let i = 0; i < 4; i++) expect(inspect(s, i)).not.toMatch(/NaN|undefined/)
  expect(s).toEqual(before)
})
