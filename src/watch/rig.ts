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
export const frames = [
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
const tools = [
  'M-7 1Q0 -5 7 1L2 0H-3Z',
  'M-2 -2H3L7 -4V4L3 2H-2Z',
  'M0 0L2 -6L6 -9L10 -8L12 -5L12 5',
  'M-5 -3H6V3H-5Z',
  'M-5 -3H4V3H-5Z',
  'M-2 -6H2V-2L5 2V5H-5V2L-2 -2Z',
  'M-2 1V-4L0 -8L2 -4V1Z',
]

// Sample the painted Guild Street-style atlas once. All moving parts share the
// same texel grid so changing outfit never changes the face or pose.
export const palettes = [
  [0, 0, 0],
  [157, 186, 197],
  [91, 205, 134],
  [255, 123, 58],
  [183, 149, 248],
]

export async function prepareAtlas() {
  const height = 64
  const probe = document.createElement('i')
  probe.className = 'part'
  probe.hidden = true
  document.body.append(probe)
  const image = new Image()
  image.src = getComputedStyle(probe).backgroundImage.slice(5, -2)
  probe.remove()
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((image.width * height) / 680)
  canvas.height = Math.round((image.height * height) / 680)
  const ctx = canvas.getContext('2d')!
  // Keep the crisp centre sample for eyes, clasps and trim, with an
  // averaged sample underneath to tame speckling in the leather and cloth.
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = false
  ctx.globalAlpha = 0.42
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const base = ctx.getImageData(0, 0, canvas.width, canvas.height)
  palettes.forEach(([r, g, b], form) => {
    const frame = ctx.createImageData(base.width, base.height)
    frame.data.set(base.data)
    const d = frame.data
    for (let k = 0; k < d.length; k += 4) {
      if (d[k + 3] < 70) {
        d[k + 3] = 0
        continue
      }
      if (!form || Math.floor(k / 4 / canvas.width) > canvas.height * 0.41) continue
      const strength = Math.min(
        1,
        Math.max(0, (d[k + 1] - d[k] + 55) / 20),
        Math.max(0, (d[k + 1] - d[k + 2] - 6) / 35),
      )
      const light = d[k + 1] / 174
      for (const [n, c] of [r, g, b].entries()) d[k + n] = d[k + n] * (1 - strength) + strength * light * c
    }
    ctx.putImageData(frame, 0, 0)
    document.documentElement.style.setProperty('--watch' + form, 'url(' + canvas.toDataURL() + ')')
  })
  document.documentElement.classList.add('atlas-ready')
  return image
}
export function rig([hat, coat, shield]: Wear, form = 0, job = -1, grade = 0, profession = -1) {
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
    'head nod',
  )
  const metal = ['#adc6d9', '#f4a257', '#98ecd2', '#debaff', '#ffe896'][grade]
  const tool =
    '<svg viewBox="0 0 40 50" aria-hidden="true"><g class="implement" stroke="#251520" stroke-linejoin="round"><path stroke-width="3" d="M27 33l9 -13"/><path stroke="#b26f37" stroke-width="1.6" d="M27 33l9 -13"/><path transform="translate(36 20)" fill="' +
    (job === 2 ? 'none' : metal) +
    '" stroke="' +
    (job === 2 ? metal : '#201724') +
    '" d="' +
    tools[job] +
    '"/><path fill="#733923" d="M23 24h6l2 2-1 4h-6z"/><path stroke="#df9451" d="M25 25h4m-3 2h4"/></g></svg>'
  const guard = layer(shield, frames[shield].shield, 'shield')
  return (
    '<div class="rig form' +
    form +
    ' crest' +
    profession +
    '" style="--sheet:var(--watch' +
    form +
    ')">' +
    body +
    head +
    (job >= 0 ? tool : guard) +
    '</div>'
  )
}
