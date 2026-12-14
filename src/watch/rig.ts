// All sockets share a 40 × 41 local space. Eyes and boot soles register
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
// One logical pixel per unit. Each layer moves around a joint in the same grid.
const palettes = [
  ['#486638', '#80ad43', '#badc59', '#f1f592'],
  ['#46526e', '#779299', '#b4d2c2', '#e2efda'],
  ['#235c4e', '#419861', '#7ad66d', '#d2ef99'],
  ['#9b392c', '#e46332', '#ffab45', '#fff19a'],
  ['#51417e', '#7864bb', '#ac9cf9', '#e5e7ff'],
]
const coats = [
  ['#692924', '#a44b2d', '#de8140'],
  ['#114446', '#227670', '#70c785'],
  ['#372857', '#643d82', '#c0699a'],
]
const ink = '#201829'
function pixels(x: number, y: number, rows: string[], colors: Record<string, string>) {
  const paths: Record<string, string> = {}
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const color = colors[row[c]]
      if (color) paths[color] = (paths[color] || '') + 'M' + (x + c) + ' ' + (y + r) + 'h1v1h-1Z'
    }
  })
  return Object.entries(paths)
    .map(([color, d]) => '<path fill="' + color + '" d="' + d + '"/>')
    .join('')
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
export function rig([hat, coat, shield]: Wear, form = 0, job = -1, grade = 0, profession = -1) {
  const [s, m, l, h] = palettes[form],
    [a, b, c] = coats[coat]
  const gold = ['#a56c43', '#c18738', '#f0af39'][coat]
  const p: Record<string, string> = {
    x: ink,
    s,
    m,
    l,
    h,
    a,
    b,
    c,
    g: gold,
    y: '#ffd05c',
    w: '#fff3b7',
    r: '#c43629',
    o: '#ff7333',
    d: '#752239',
    t: '#69819c',
    u: '#abc7cd',
  }
  const body = pixels(
    5,
    21,
    [
      '.......xxxxxxxxxxxx',
      '......xrrrooorrdddx',
      '.....xdrrrdddrrrdddx',
      '...xxddxxggggggggggx',
      '..xrrdxccxbccbbaccbx',
      '.xrooxcbabxbbbaabbbax',
      'xrrdxbbabaxgaabbggbbx',
      'xddxssxaaxcbaaabbbabx',
      'xxxmlmsxxgxxxxxxxxxgx',
      '..xmmmsxabbaagyggabbx',
      '...xxxxxaabbagwygbaax',
      '......xbbbbaaaggbbbax',
      '.....xcccbbaxxaabbcccx',
      '.....xggggax..xaggggax',
      '......xaaax....xaaaxx',
      '.....xgggbx....xgggbx',
      '.....xbccbbx...xabccbbx',
      '.....xaaaaax...xaaaaaax',
      '.....xxxxxxx...xxxxxxxx',
    ],
    p,
  )
  const head = pixels(
    1,
    3,
    [
      '.............xxxxxxxxx',
      '...........xxllhhhllllxx',
      '..........xllhlllllllmlmx',
      '.........xllhllllllmmmllmx',
      'xx......xlhlllllmmmmmmmmmx.....xx',
      'xlxxx...xllllllmmmlllllllmxxxxllx',
      '.xllmxxxllllllmmmllllllllmmmmlmx',
      '.xmlhlllllllmmmmmlmmmmmllmlsmmx',
      '..xmddmmmllmmmmsxxxmmmlxmmddmx',
      '...xmrrdsmmmmsxxwwyxxmmxxssmx',
      '....xydrdsmmmsxwwyxxxmlxxxmx',
      '....xyxssmmmmsxyyxxxsmlhlmxx',
      '.....xysxmmmmmxxxxssmmlllhllx',
      '.....xyxxssmmmmmmsmmmsxxmmmx',
      '......xx.xsmmmwmmsxxxxxxxxx',
      '..........xsmwxxxxxdrrrwwx',
      '...........xssmmlllllmmmx',
      '............xxssmmmmmssx',
      '..............xxxxxxxxx',
    ],
    p,
  )
  const hood =
    hat === 1
      ? pixels(
          8,
          1,
          [
            '......xxxxxxxxxxx',
            '....xxccccccccbbbxx',
            '..xxcccbbbbbbbbbbabx',
            '.xccbbbaaaggggggggggx',
            'xcbbbaagyygggggggggggx',
            'xbbaagggxxxxxxxxxxxxxx',
            'xaagggxx',
            'xgggxx',
            'xxx',
          ],
          { ...p, a: '#10383d', b: '#216157', c: '#4fa281' },
        )
      : hat === 2
        ? pixels(
            9,
            1,
            [
              '..........x.....x...x',
              '.........xyx...xyx.xy',
              '..xx.....xwyxxxwyxxyx',
              '..xyx...xyyyygwwwygyx',
              '...xyxxxggyyrroyyyygx',
              '...xgyyyyggyrdryggggx',
              '....xggggggyyyygxxxx',
              '.....xxxxxxxxxxx',
            ],
            { ...p, g: '#be651d' },
          )
        : ''
  const mark = [
    '',
    'M11 10h4v1h-2v2h-2ZM15 7h3v2h-3Z',
    'M12 7V3h3v3h2V2h3v3h-2v3Z',
    'M13 10V6h2V2h2v5h-2v3Z',
    'M14 7h3v1h-2v2h2v1h-3Z',
  ][form]
  const disc = pixels(
    20,
    22,
    [
      '.....xxxxxxx',
      '...xxwwyygggxx',
      '..xwyuuutttgggx',
      '.xwytuuttssstggx',
      '.xytuutsssstttgx',
      'xwytutsxgggxsttgx',
      'xytutgxgywygxsstx',
      'xytutxgywwyygxtgx',
      'xgtutxgyyygggxtgx',
      'xgtttsxgggggxstgx',
      '.xgtsssxgggxsstx',
      '.xggtsssstssstgx',
      '..xggttttttgggx',
      '...xxgggggggxx',
      '.....xxxxxxx',
    ],
    {
      ...p,
      s: ['#364053', '#164539', '#5d2643'][shield],
      t: ['#667589', '#328552', '#314080'][shield],
      u: ['#b2c7c7', '#99d850', '#638adb'][shield],
      g: ['#865139', '#ba8033', '#dd7627'][shield],
    },
  )
  const trim = [
    '',
    'M22 29h3v2h2v2h-3v-2h-2ZM29 26v2h2v-3h2v4h-2v2h-2Z',
    'M27 24h3v3h-3ZM27 32h3v3h-3ZM22 28h3v3h-3ZM32 28h3v3h-3Z',
  ][shield]
  const emblem = [
    'M26 28h3v1h1v1h-1v1h-3v-1h-1v-1h1Z',
    'M25 30h2v-2h2v-2h2v2h-2v2h-2v2h-2Z',
    'M27 26h2v2h2v2h-2v2h-2v-2h-2v-2h2Z',
  ][profession]
  const metal = ['#b4c9d4', '#ef9a57', '#8ce8ce', '#d9b1ff', '#ffe17d'][grade]
  const hand =
    job >= 0
      ? '<g class="implement"><path stroke="' +
        ink +
        '" stroke-width="4" d="M28 33l7 -12"/><path stroke="#cc8644" stroke-width="2" d="M28 33l7 -12"/><path transform="translate(35 21)" fill="' +
        (job === 2 ? 'none' : metal) +
        '" stroke="' +
        (job === 2 ? metal : ink) +
        '" d="' +
        tools[job] +
        '"/><path fill="' +
        m +
        '" stroke="' +
        ink +
        '" d="M24 26h7v5h-7Z"/></g>'
      : '<g class="shield">' +
        disc +
        '<path fill="#ffe266" d="' +
        trim +
        '"/>' +
        (emblem
          ? '<path fill="' +
            ['#b6eaff', '#97faaa', '#edbfff'][profession] +
            '" stroke="#321d33" stroke-width=".6" d="' +
            emblem +
            '"/>'
          : '') +
        '</g>'
  return (
    '<div class="rig"><svg viewBox="0 0 40 41" shape-rendering="crispEdges" aria-hidden="true">' +
    body +
    '<g class="nod">' +
    head +
    hood +
    '<path fill="' +
    (form === 2 ? l : h) +
    '" d="' +
    mark +
    '"/></g>' +
    hand +
    '</svg></div>'
  )
}
