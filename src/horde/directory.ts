import type { Tribe } from './tribe'
import { learned, places } from './frontier'
import { small } from './markup'

export const sections = ['Adventure', 'Tribe', 'Den', 'Hoard', 'Council']
export type Leaf = {
  group: number
  name: string
  detail: string
  tab: number
  page: number
  sub: number
  gate: string
}
export function directory(s: Tribe) {
  const rows: Leaf[] = []
  const add = (group: number, name: string, detail: string, tab: number, page: number, sub = 0, gate = '') =>
    rows.push({ group, name, detail, tab, page, sub, gate })
  const busy = s.world.fight ? 'Finish or withdraw from battle' : ''
  const quay = s.front < 8 ? 'Clear floor 8' : ''
  add(0, busy ? 'Resume battle' : 'Patrol', 'Combat, health and standing orders', 0, 0)
  add(0, 'Dungeon floors', 'Choose a dungeon floor or farm loot', 0, 0, 1, busy)
  add(0, 'World map', 'Cities, raids, warbands and invasions', 0, 4, 0, busy)
  add(0, 'Kesh', 'Local story and dungeon raids', 0, 5, 0, busy)
  add(0, 'Contracts', 'Replay Kesh bosses', 0, 3, 0, busy || (s.front < 8 ? 'Clear floor 8' : ''))
  add(1, 'Warband', 'Recruit and assign fighters', 1, 0)
  add(1, 'Workers', 'Assign jobs and gather supplies', 1, 1)
  add(1, 'Heroes', 'Invite, post and follow stories', 1, 5)
  add(1, 'Captain', 'Upgrade the Chief and banner', 1, 4)
  add(1, 'Tactics', 'Formation and automatic battles', 1, 2)
  add(
    1,
    'Hearth callings',
    'Rogue, Cinder Caller and Bell Keeper',
    1,
    9,
    0,
    s.front < 3 ? 'Clear floor 3' : '',
  )
  add(
    1,
    'Escort',
    'Bring a school specialist',
    1,
    8,
    0,
    Array.from({ length: 6 }, (_, i) => learned(s, i)).some(Boolean) ? '' : 'Learn a Crownspine tradition',
  )
  add(1, 'Drill yard', 'Save or recall a lineup', 1, 6, 0, s.rooms[5] ? '' : 'Build the drill yard')
  add(1, 'Intake', 'Set automatic jobs for new recruits', 1, 3)
  add(1, 'Tribe’s reach', 'See your territory and trade partners', 1, 7)
  add(2, 'Rooms', 'Visit production and the hearth', 2, 0)
  add(2, 'Build', 'Add rooms, expand beds and upgrade buildings', 2, 1)
  add(2, 'Warren plan', 'Specialise rooms and raise landmarks', 2, 0, 1)
  add(2, 'Stores', 'Check food and resource output', 2, 2)
  add(2, 'Kin Hall', 'Discover new goblin types', 2, 3)
  add(2, 'Command tent', 'Set boss retries and reinforcement targets', 2, 4)
  add(3, 'Collection', 'Equip treasures at the shrine', 3, 2)
  add(3, 'Hunt', 'Find rare drops and their sources', 3, 1)
  add(3, 'Craft', 'Make relics from recipes', 3, 0)
  add(4, 'Desk', 'Review decisions and requests', 2, 6)
  add(4, 'Society', 'Choose customs and policy', 2, 6, 1)
  add(4, 'Research', 'Spend gold and Sigils on discoveries', 4, 0)
  add(4, 'Trade orders', 'Set recurring river deals', 2, 6, 2, quay)
  add(4, 'Buyers', 'Sell surplus goods', 2, 6, 3, quay)
  add(4, 'Fittings', 'Outfit the boat', 2, 6, 4, quay)
  add(4, 'Voyages', 'Send a boat from the river quay', 2, 5, 0, quay)
  add(4, 'Shipyard', 'Upgrade the quay', 2, 5, 1, quay)
  add(4, 'Letters', 'Read news from the river', 2, 5, 2, quay)
  add(4, 'Chronicle', 'Read the tribe’s history and ranks', 4, 1)
  add(4, 'Settings', 'Pip tutorials, sound and reset save', 4, 2)
  // Keep the named route list searchable without revealing undiscovered cities.
  for (let i = 1; i < places.length; i++) {
    const city = s.world.cities[i]
    if (city.clears || city.pact) add(0, places[i].name, places[i].site, 0, 5, i, busy)
  }
  return rows
}

export function matches(leaf: Leaf, query: string) {
  const words = (sections[leaf.group] + ' ' + leaf.name + ' ' + leaf.detail + ' ' + leaf.gate).toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => words.includes(word))
}
export function indexPage(rows: Leaf[], current: number, query: string) {
  const groups = query ? [current, ...sections.map((_, n) => n).filter((n) => n !== current)] : [current]
  return (
    groups
      .map((group) => {
        const links = rows
          .flatMap((r, i) =>
            r.group === group && matches(r, query)
              ? [
                  '<button data-id="jump' +
                    i +
                    '" ' +
                    (r.gate ? 'disabled' : '') +
                    '><span><b>' +
                    r.name +
                    '</b>' +
                    small(r.gate || r.detail) +
                    '</span>' +
                    (r.gate ? '' : '›') +
                    '</button>',
                ]
              : [],
          )
          .join('')
        return links ? '<h2>' + sections[group] + '</h2>' + links : ''
      })
      .join('') || '<p>Pip found nothing under that name. Try “food”, “heroes” or “trade”.</p>'
  )
}
