// All sockets share a 540 × 680 local space. Eyes and boot soles register
// across sets. Each part owns its contour so mixing sets needs no new art.
export const slots = ['Head', 'Coat', 'Shield']
export const pieces = [
  ['Bare head', 'Reed hood', 'Sun diadem'],
  ['Trail leather', 'River mantle', 'Gilded plate'],
  ['Tin round', 'Leaf guard', 'Sun shield'],
]
export const effects = [
  ['Uncovered', '+1 starting oil', '+2 combat XP per win'],
  ['12 HP · 3 light', '10 HP · 4 light', '14 HP · 3 light'],
  ['Reliable guard', '+1 damage on every third hit', '+2 counter damage'],
]
export type Wear = [number, number, number]
const frames = [
  {
    x: 24,
    left: 24,
    right: 505,
    shield: [
      [343, 367],
      [352, 337],
      [376, 303],
      [412, 279],
      [436, 278],
      [475, 302],
      [501, 368],
      [500, 471],
      [462, 509],
      [424, 512],
      [380, 491],
      [350, 451],
    ],
  },
  {
    x: -466,
    left: 19,
    right: 525,
    shield: [
      [353, 319],
      [407, 275],
      [434, 242],
      [519, 312],
      [522, 428],
      [490, 504],
      [449, 567],
      [428, 533],
      [393, 487],
      [361, 421],
    ],
  },
  {
    x: -987,
    left: 8,
    right: 540,
    shield: [
      [350, 299],
      [409, 264],
      [441, 237],
      [467, 269],
      [532, 299],
      [533, 411],
      [513, 481],
      [443, 588],
      [404, 532],
      [366, 451],
    ],
  },
]
function polygon(coords: number[][]) {
  return 'polygon(' + coords.map(([x, y]) => x / 5.4 + '% ' + y / 6.8 + '%').join(',') + ')'
}
export function rig([hat, coat, shield]: Wear) {
  const layer = (index: number, mask: number[][], part: string) => {
    const f = frames[index]
    return (
      '<i class="part ' +
      part +
      '" style="background-position:' +
      -f.x / 9.96 +
      '% 45.93%;clip-path:' +
      polygon(mask) +
      '"></i>'
    )
  }
  const { left: l, right: r } = frames[coat]
  const body = layer(
    coat,
    [
      [l, 182],
      [183, 182],
      [231, 208],
      [277, 214],
      [331, 238],
      [368, 245],
      [398, 234],
      [429, 265],
      [420, 283],
      [360, 315],
      [351, 382],
      [362, 444],
      [391, 503],
      [415, 543],
      [r, 635],
      [r, 680],
      [l, 680],
    ],
    'body',
  )
  const head = layer(
    hat,
    [
      [20, 0],
      [527, 0],
      [527, 250],
      [400, 250],
      [375, 262],
      [330, 249],
      [270, 222],
      [220, 216],
      [192, 193],
      [20, 188],
    ],
    'head',
  )
  return '<div class="rig">' + body + head + layer(shield, frames[shield].shield, 'shield') + '</div>'
}
