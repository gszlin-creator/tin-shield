import * as g from './tribe'
import { ports, runs } from './river'
import { btn, group, title, small, action } from './markup'
import { places, locked } from './frontier'

// Pin coordinates follow the buildings in the painting. Each camera has fixed bounds.
const xy = [
  [51, 53],
  [21, 64],
  [18, 32],
  [24, 10],
  [64, 14],
  [60, 32],
  [81, 57],
  [82, 81],
]
const cameras = [
  { name: 'All', zoom: 1, x: 0, y: 0, sites: [0, 1, 2, 3, 4, 5, 6, 7] },
  { name: 'Peaks', zoom: 1.55, x: 9, y: 0, sites: [2, 3, 4, 5] },
  { name: 'Plains', zoom: 1.7, x: 5, y: 27, sites: [0, 1, 2] },
  { name: 'Coast', zoom: 1.6, x: 37.5, y: 37.5, sites: [0, 6, 7] },
]
const folk = ['Guilds', 'Plains tribes', 'Goblins', 'Corvids', 'Dwarves', 'Golems', 'Pilots', 'Reef clans']
export function owner(s: g.Tribe, i: number) {
  const pact = s.world.cities[i].pact
  return pact === 2 ? 'Your tribe' : i === 2 && !s.world.fate ? 'King Gormund' : places[i].folk
}
const status = ['Independent', 'Trade partner', 'Governed', 'Ally']
const roads = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [2, 5],
  [0, 6],
  [6, 7],
]
const borders = [
  'M119 165L192 161L225 196L172 222L150 243L112 238Z',
  'M0 181L42 185L119 165L112 238L84 263L33 252L0 282Z',
  'M0 110L53 77L117 90L119 165L42 185L0 181Z',
  'M0 0H125L117 90L53 77L0 110Z',
  'M125 0H295L269 85L216 98L117 90Z',
  'M117 90L216 98L252 134L192 161L119 165Z',
  'M192 161L252 134L286 145L264 161L275 202L260 229L239 212L214 237L172 222L225 196Z',
  'M209 288L246 277L274 255L309 280L302 303L240 322L211 307Z',
]
function painting(s: g.Tribe, camera: number, showReach: boolean) {
  const frame = cameras[camera]
  const { zoom, x, y, sites } = frame
  const regions = borders
    .map((d, i) => {
      const city = s.world.cities[i],
        p = city.pact
      return p || (showReach && city.clears)
        ? '<path d="' +
            d +
            '" fill="' +
            ['#77522c', '#f5a210', '#1739a2', '#476928'][p] +
            '" fill-opacity="' +
            (showReach ? '.51' : '.31') +
            '" stroke="#532b12" stroke-width="1.3" stroke-dasharray="' +
            (p === 2 ? 'none' : '4 3') +
            '"/>'
        : ''
    })
    .join('')
  const trails = roads
    .map(
      ([a, b]) =>
        '<line x1="' +
        xy[a][0] +
        '%" y1="' +
        xy[a][1] +
        '%" x2="' +
        xy[b][0] +
        '%" y2="' +
        xy[b][1] +
        '%" stroke="' +
        (locked(s, b) ? '#53351c' : '#8b230d') +
        '" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="1 4"/>',
    )
    .join('')
  const pins = places
    .map((p, i) => {
      const city = s.world.cities[i]
      const code = city.pact
      const left = (xy[i][0] - x) * zoom,
        top = (xy[i][1] - y) * zoom + 3
      const text =
        code === 2
          ? 'Your tribe'
          : (code === 1 ? '◆ ' : code === 3 ? '⚑ ' : '') + (i === 2 && !s.world.fate ? 'Gormund' : folk[i])
      return (
        '<button data-id="visit' +
        i +
        '" aria-label="' +
        p.name +
        ' · ' +
        owner(s, i) +
        ' · ' +
        status[code] +
        '" class="pin pact' +
        code +
        '" style="left:' +
        left +
        '%;top:' +
        top +
        '%" ' +
        (sites.includes(i) ? '' : 'hidden') +
        '><b>' +
        p.name +
        '</b>' +
        small(text) +
        '</button>'
      )
    })
    .join('')
  return (
    '<div class="routeChart atlasInk focus' +
    camera +
    '"><div class="cartography" style="transform:translate(' +
    -x * zoom +
    '%,' +
    -y * zoom +
    '%) scale(' +
    zoom +
    ')"><svg aria-hidden="true" viewBox="0 0 320 340" preserveAspectRatio="none">' +
    regions +
    trails +
    '</svg></div>' +
    pins +
    '</div>'
  )
}
export function dominion(s: g.Tribe) {
  return (
    '<div class="key">' +
    [2, 1, 3]
      .map(
        (k) =>
          '<b class="pact' +
          k +
          '">' +
          s.world.cities.filter((c) => c.pact === k).length +
          ' ' +
          ['', 'trade', 'held', 'allied'][k] +
          '</b>',
      )
      .join('') +
    '</div>'
  )
}
export function terrainMap(s: g.Tribe, camera: number, reach = false) {
  const placesHere = cameras[camera].sites
  return (
    '<div class="mapControls">' +
    group(cameras.map((c, i) => btn('focusMap' + i, c.name, camera === i))) +
    '</div>' +
    painting(s, camera, reach) +
    dominion(s) +
    '<div class="indexCities">' +
    placesHere
      .map((i) => {
        const city = s.world.cities[i]
        const route = locked(s, i)
        return action(
          'visit' + i,
          places[i].name + ' · ' + owner(s, i),
          status[city.pact] +
            ' · ' +
            (route || city.clears + ' / 3 cleared') +
            (city.pact === 2 ? ' · ' + places[i].folk : ''),
          city.pact === 2,
        )
      })
      .join('') +
    '</div>'
  )
}
export function reach(s: g.Tribe, level: number) {
  const visits = s.river.visits.filter(Boolean).length
  return (
    title('Tribe’s reach', g.ranks[g.rank(s)] + ' · ' + s.pop + (s.pop === 1 ? ' resident' : ' residents')) +
    small('Home · Kesh. Blue marks land we govern, gold our trading partners and green our allies.') +
    terrainMap(s, level, true) +
    title('Copper Kettle Inn', s.depths.length + ' galleries · ' + s.front + ' floors cleared') +
    title(
      'River connections',
      visits + (visits === 1 ? ' port · ' : ' ports · ') + runs(s) + (runs(s) === 1 ? ' trip' : ' trips'),
    ) +
    small(
      ports
        .filter((_, i) => s.river.visits[i])
        .map((p) => p.name)
        .join(' · '),
    ) +
    group([btn('worldMap', 'World map'), btn('map', 'Dungeon floors')])
  )
}
