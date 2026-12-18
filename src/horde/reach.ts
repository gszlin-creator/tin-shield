import * as g from './tribe'
import { ports, runs } from './river'
import { btn, group, title, small, tip } from './markup'

// Schematic map. No pixels are used for hit testing or for calculating ownership.
const sea =
  'M296 -8q-33 36 2 51l-12 14 23 18 43 4-13 24-33 7 19 21 43-4 4 16-30 17-28-8-23 26-22 2 7 14-43 1-6 30 29 16-5 28-30 7-7 27H435V-8Z'
const river = 'M-9 44Q58 48 72 83T145 134Q179 113 212 133T270 148L316 157'
const road = 'M122 144Q159 158 137 192T183 238L207 264'
const berths = [
  [145, 134],
  [180, 125],
  [216, 135],
  [256, 149],
  [291, 152],
  [332, 164],
]
const districts = [
  'M107 127l11-10 16 5 6 17-20 6-14-6Z',
  'M106 139l14 6-6 18-25-4-3-16Z',
  'M107 127l-1 12-20 4-8-23 13-10Z',
  'M91 110l16 17 11-10-2-23-12-4Z',
  'M116 94l2 23 16 5 17-21-12-14Z',
  'M134 122l6 17 19-6 6-21-14-11Z',
  'M120 145l20-6 7 18-15 18-18-12Z',
]
function atlas(s: g.Tribe, level: number) {
  const held = 1 + Math.min(6, Math.floor((s.depths.length + s.upgrades[0]) / 2))
  const routes = s.river.visits.filter(Boolean).length
  const trees = Array.from({ length: 42 }, (_, j) => {
    const x = [13, 178, 212, 30, 165, 65][j % 6] + ((j * 29) % 38),
      y = [121, 36, 153, 218, 75, 181][j % 6] + ((j * 31) % 32)
    return (
      '<path transform="translate(' +
      x +
      ' ' +
      y +
      ')" d="M0 5V1m-4 0 4-10 4 10Z" fill="#65703c" stroke="#583717" stroke-width=".9"/>'
    )
  }).join('')
  const dots = Array.from({ length: s.pop }, (_, j) => {
    const radius = Math.sqrt(j) * 1.35,
      angle = j * 2.39996
    return (
      'M' +
      (122 + radius * Math.cos(angle)).toFixed(1) +
      ' ' +
      (131 + radius * Math.sin(angle)).toFixed(1) +
      'h.1'
    )
  }).join('')
  return `<svg viewBox="0 0 420 282" class="atlasInk focus${level}" role="img" aria-label="Kesh, one home, ${s.front} floors explored and ${routes} trade partners">
 <defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".17" numOctaves="3" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="5"/></filter></defs>
 <g class="camera">
 <g filter="url(#grain)" stroke="#864723" stroke-width="1.3" stroke-linejoin="round">
 <path fill="#bc944833" d="M-5 -6H430V290H-5Z"/>
 <path fill="#82925240" d="M-5 49L66 63 103 93 84 139 41 148 12 187-4 175ZM259 120l-12-51 24-47 69 33Z"/>
 <path fill="none" stroke-dasharray="5 2" d="M-8 186l42-11 16 8 37-32 49 22 51-25 26-27 1-41 27-28-1-61M50 183l34 27-15 27 22 56M187 148l35 51 51 41M103 93l-2-37 32-16 32-48"/>
 <path d="${sea}" fill="#669eac88"/>
 <path d="${river}" stroke="#477488" stroke-width="6" fill="none"/>
 <path d="${river}" stroke="#cae3cf" stroke-width="2" fill="none"/>
 ${trees}
 ${[22, 43, 58, 78, 98, 126, 167, 240, 262].map((x, j) => '<path transform="translate(' + x + ' ' + (25 + ((j * 47) % 34)) + ')" fill="#b67f49" d="M-17 5 0-21 6-7 11-11 21 7 0 3Z M0-21l-5 14 5-3 4 6Z"/>').join('')}
 ${districts.map((d, j) => '<path d="' + d + '" stroke="' + (j < held ? '#182e64' : '#95582f') + '" fill="' + (j < held ? '#254998' : '#a97e4d39') + '"/>').join('')}
 </g>
 <path d="${dots}" stroke="#ffe19d" stroke-width="1.5" stroke-linecap="round" class="residents"/>
 ${s.front ? `<path d="${road}" stroke="#962615" stroke-width="3" stroke-linecap="round" fill="none" pathLength="200" stroke-dasharray="${'1 9 '.repeat(s.front)}0 201"/>` : ''}
 ${berths.map(([x, y], j) => (s.river.visits[j] ? '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#ffbf29" stroke="#60330c" stroke-width="2"/>' : '')).join('')}
 <path d="M123 131V101l20 4-5 5 4 6-19-4" fill="#be3526" stroke="#572613" stroke-width="1.8"/>
 <g class="mapNames"><text x="6" y="97">Plains</text><text x="79" y="78">Kesh</text>${routes ? '<text x="202" y="113">River trade</text>' : ''}${s.front ? '<text x="136" y="215">Below Kesh</text>' : ''}<text x="297" y="236">Beyond</text></g>
 <g transform="translate(379 39)" fill="#8c391d" stroke="#79311a"><circle r="16" fill="none"/><path d="M0-26 4-4 21 0 4 4 0 22-4 4-21 0-4-4Z"/></g>
 </g></svg>`
}
export function reach(s: g.Tribe, level: number) {
  const visits = s.river.visits.filter(Boolean).length
  return (
    title('Tribe’s reach', g.ranks[g.rank(s)] + ' · ' + s.pop + ' residents') +
    group(['Warren', 'Kesh', 'World'].map((x, k) => btn('focusMap' + k, x, k === level))) +
    atlas(s, level) +
    '<div class="legend"><span><i class="ink0"></i>Home</span><span><i class="ink3"></i>Explored</span><span><i class="tradeDot"></i>Trade</span></div>' +
    (level === 0
      ? tip('One fleck of gold per goblin. Pip has counted himself twice. We have taken one off.')
      : small(
          'Blue marks the warren. Open Brackenreach for borders · ' +
            s.world.cities.filter((c) => c.pact === 2).length +
            ' territories held.',
        )) +
    title('Copper Kettle Inn', s.depths.length + ' galleries · ' + s.front + ' floors cleared') +
    title('River connections', visits + ' ports · ' + runs(s) + ' trips') +
    small(
      ports
        .filter((_, i) => s.river.visits[i])
        .map((p) => p.name)
        .join(' · '),
    ) +
    group([btn('worldMap', 'Brackenreach'), btn('map', 'Dungeon map')])
  )
}
