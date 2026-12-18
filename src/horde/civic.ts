import type { Tribe } from './tribe'

export const petitions = [
  {
    at: 6,
    title: 'The damp end',
    note: 'Six signatures on a complaint about the damp end of the bed. There are five beds. Pip requests an inquiry.',
    answers: ['Hang drying lines', 'Move closer to the soup'],
    effects: ['+1 comfort', '+3 Food each supper with fishers'],
    ends: [
      'By dawn we had a dry sock for every foot and a fairly good idea who owned the sixth one.',
      'The cook has taken to counting heads before he puts the lid on.',
    ],
  },
  {
    at: 21,
    title: 'The night shift',
    note: 'The miners object to working by moonlight. The moon, some twenty feet above the ceiling, has failed to attend.',
    answers: ['Issue pit lamps', 'Buy city candles'],
    effects: ['+4 Copper each supper with miners', '+2 standing in Kesh'],
    ends: [
      'For the first time in living memory we could see the end of the shift.',
      'We are now in the Kesh directory under Places to Avoid with a Naked Flame.',
    ],
  },
  {
    at: 151,
    title: 'A place at table',
    note: 'The innkeeper wants a table back. A hundred and fifty of us are eating off it. He could have mentioned the legs were his too.',
    answers: ['Build a long hall', 'Set a place for visitors'],
    effects: ['+2 comfort', '+2 standing and +1 recruit on boss wins'],
    ends: [
      'There are two sittings. One for those who eat and one for those who pass the salt.',
      'Word has spread. The first guest arrived with a chair and a forwarding address.',
    ],
  },
]
export const town = () => ({ votes: petitions.map(() => -1), home: 0, remaining: 0, festival: 0, feasts: 0 })
export const matters = (s: Tribe) => petitions.findIndex((p, i) => s.pop >= p.at && s.civic.votes[i] < 0)
export function ratify(s: Tribe, n: number) {
  const i = matters(s)
  if (i >= 0 && Math.floor(n / 2) === i && Number.isInteger(n)) s.civic.votes[i] = n % 2
}
export const comfort = (s: Tribe) =>
  s.upgrades[0] + s.civic.home + Number(s.civic.votes[0] === 0) + 2 * Number(s.civic.votes[2] === 0)
export const festival = (s: Tribe) => (s.civic.remaining ? s.civic.festival : 0)
export const morale = (s: Tribe) =>
  s.hungry ? 0 : Math.min(3, Math.floor(comfort(s) / 2) + Number(!!festival(s)))
export const standing = (s: Tribe) =>
  s.river.stamps.reduce((a, b) => a + b, 0) +
  2 * Number(s.civic.votes[1] === 1) +
  2 * Number(s.civic.votes[2] === 1)
export const arrivals = (s: Tribe) =>
  Number(morale(s) >= 2) + Number(s.civic.votes[2] === 1) + 2 * Number(festival(s) === 2)
export function bonus(s: Tribe, k: number) {
  if (!s.crew[k]) return 0
  return (
    morale(s) +
    (festival(s) === 1 ? 5 : 0) +
    (k === 0 && s.civic.votes[1] === 0 ? 4 : 0) +
    (k === 2 && s.civic.votes[0] === 1 ? 3 : 0)
  )
}
export const homes = ['Straw mattresses', 'Dry cupboards', 'Chimney pots', 'A bath with a plug']
export function furnishing(s: Tribe) {
  const i = s.civic.home,
    oak = [12, 48, 144, 320][i],
    gold = oak * 3
  return { oak, gold, name: homes[i], ready: !!oak && s.rooms[0] > i && s.stock[1] >= oak && s.gold >= gold }
}
export function furnish(s: Tribe) {
  const p = furnishing(s)
  if (!p.ready) return
  s.stock[1] -= p.oak
  s.gold -= p.gold
  s.civic.home++
}
export function celebrate(s: Tribe, n: number) {
  if (s.pop < 21 || s.civic.remaining || ![1, 2].includes(n) || s.stock[4] < 20 || s.gold < 300) return
  s.stock[4] -= 20
  s.gold -= 300
  s.civic.remaining = 60
  s.civic.festival = n
  s.civic.feasts++
}
export function records(s: Tribe) {
  return petitions.flatMap((p, i) =>
    s.civic.votes[i] < 0 ? [] : [{ name: p.title, story: p.ends[s.civic.votes[i]], id: 'desk1' }],
  )
}
