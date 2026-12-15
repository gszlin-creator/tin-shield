import { add, axis, attach, joint, pose, rad, sub, type Action, type Point, type Pose } from './poses'
import { frames, type Wear } from '../rig'
type C = CanvasRenderingContext2D
const ink = '#211321'
function polygon(c: C, coords: number[], color: string) {
  c.beginPath()
  for (let k = 0; k < coords.length; k += 2) c.lineTo(coords[k], coords[k + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
}
function circle(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
function stroke(c: C, a: Point, b: Point, width: number, color: string) {
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
// Ash haft, bound leather grip, riveted bronze socket and cold iron faces.
// The impact point is the rightmost tooth after rotation about the lower hand.
export function pick(c: C, hand: Point, degrees: number) {
  c.save()
  c.translate(...hand)
  c.rotate(rad(degrees))
  const band = (x: number, y: number, w: number, h: number, paint: string) => {
    c.fillStyle = paint
    c.fillRect(x, y, w, h)
  }
  band(-20, -340, 40, 410, ink)
  band(-12, -332, 24, 393, '#864127')
  band(-7, -332, 10, 393, '#d68b3c')
  band(-7, -222, 6, 70, '#ffd987')
  for (const y of [-166, -76, 34]) {
    band(-19, y, 38, 28, ink)
    band(-15, y + 4, 30, 17, '#a96424')
    band(-12, y + 4, 14, 10, '#ffdb75')
  }
  for (let y = -122; y < 36; y += 17) {
    polygon(c, [-16, y, 16, y - 8, 16, y + 5, -16, y + 15], '#482330')
    stroke(c, [-14, y], [12, y - 6], 5, '#b66532')
  }
  polygon(
    c,
    [
      -171, -247, -149, -295, -109, -328, -53, -347, 51, -347, 108, -326, 146, -295, 178, -234, 116, -269, 67,
      -284, 33, -282, 20, -260, -32, -260, -46, -281, -99, -275,
    ],
    ink,
  )
  polygon(
    c,
    [
      -157, -259, -139, -291, -104, -321, -51, -338, 49, -338, 101, -319, 140, -290, 163, -252, 119, -277, 66,
      -294, -49, -293, -98, -285,
    ],
    '#546481',
  )
  polygon(
    c,
    [
      -149, -267, -112, -306, -49, -318, 49, -318, 108, -303, 151, -265, 95, -289, 40, -294, -54, -294, -101,
      -284,
    ],
    '#30334d',
  )
  polygon(
    c,
    [
      -150, -267, -132, -294, -99, -318, -44, -335, 49, -334, 100, -315, 141, -285, 96, -302, 43, -316, -51,
      -316, -104, -301,
    ],
    '#a3c3c5',
  )
  polygon(c, [45, -336, 99, -316, 144, -286, 164, -250, 135, -281, 99, -307, 58, -319], '#fff2c5')
  polygon(c, [-146, -273, -112, -312, -72, -324, -112, -302], '#ffde9d')
  for (const x of [-63, 68, 90, -100]) stroke(c, [x, -314], [x - 8, -303], 5, '#424260')
  band(-43, -355, 86, 84, ink)
  band(-33, -346, 66, 65, '#934325')
  band(-33, -346, 58, 11, '#f9bf53')
  band(-30, -339, 14, 52, '#e38f2c')
  band(-26, -293, 57, 9, '#cc7329')
  circle(c, 0, -315, 17, ink)
  circle(c, 0, -316, 11, '#f5ad40')
  circle(c, -4, -321, 5, '#fff0ab')
  c.restore()
}

export function drawHero(
  c: C,
  art: CanvasImageSource,
  action: Action,
  frame: number,
  p = pose(action, frame),
  job = 0,
  grade = 0,
  [hat, coat, shield]: Wear = [0, 0, 0],
  role = 0,
  detached = false,
  [glove, boots, charm]: Wear = [0, 0, 0],
  body = 0,
) {
  // All atlas contours refer to the original painted, hairless trail-leather pose.
  function part(clip: number[], origin: Point, dest: Point, angle = 0, sx = 1, sy = 1) {
    c.save()
    c.translate(...dest)
    c.rotate(rad(angle))
    c.scale(sx, sy)
    c.translate(-origin[0], -origin[1])
    c.beginPath()
    for (let k = 0; k < clip.length; k += 2) c.lineTo(clip[k], clip[k + 1])
    c.closePath()
    c.clip()
    c.drawImage(art, 0, 0)
    c.restore()
  }
  function torso(clip: number[], q: Pose = p) {
    part(clip, [260, 640], q.hips, q.lean)
  }
  // Rigid, overlapping painted links cover each joint through flexion.
  function link(a: Point, b: Point, src: Point, end: Point, clip: number[], width: number) {
    const angle = ([x, y]: Point) => Math.atan2(y, x)
    const d = sub(b, a),
      s = sub(end, src)
    c.lineCap = 'round'
    stroke(c, a, b, width, ink)
    stroke(c, a, b, width - 12, '#5a3126')
    part(clip, src, a, ((angle(d) - angle(s)) * 180) / Math.PI, 1, Math.hypot(...d) / Math.hypot(...s))
  }
  function cuff(at: Point, kind: number, angle: number, r: number) {
    if (!kind) return
    c.save()
    c.translate(...at)
    c.rotate(angle)
    polygon(c, [-r, -27, r, -27, r + 6, 12, 0, 29, -r - 6, 12], ink)
    polygon(c, [-r + 6, -20, r - 6, -20, r, 7, 0, 21, -r, 7], kind === 1 ? '#23655b' : '#a85221')
    stroke(c, [-r, -17], [r, -17], 10, kind === 1 ? '#86e2b2' : '#ffca5c')
    circle(c, 0, 1, 10, '#ffe493')
    circle(c, 2, 2, 5, ink)
    c.restore()
  }
  function leg(near: boolean) {
    const hip = attach(p, near ? [222, 644] : [311, 643]),
      ankle = near ? p.near : p.far
    const knee = joint(hip, ankle, 91, 86, -1)
    link(hip, knee, [214, 666], [199, 716], [170, 673, 219, 668, 244, 683, 232, 715, 208, 738, 156, 711], 82)
    link(knee, ankle, [197, 716], [169, 778], [155, 701, 228, 727, 207, 770, 194, 787, 133, 778, 141, 738], 74)
    const raised = (near ? 780 : 774) - ankle[1]
    const tilt = raised > 5 ? Math.min(23, raised * 0.55) : 0
    if (near)
      part([130, 771, 158, 758, 195, 771, 211, 787, 241, 798, 243, 835, 121, 836], [166, 778], ankle, tilt)
    else
      part(
        [306, 768, 325, 751, 368, 754, 385, 771, 423, 773, 449, 801, 448, 823, 300, 825],
        [344, 774],
        ankle,
        tilt,
      )
    cuff(add(ankle, [0, -16]), boots, rad(tilt), 44)
  }
  function arm(near: boolean, to: Point) {
    const shoulder = attach(p, near ? [207, 461] : [324, 454])
    const elbow = joint(shoulder, to, 100, 112, near ? 1 : -1)
    link(
      shoulder,
      elbow,
      [206, 465],
      [180, 535],
      [168, 458, 226, 463, 239, 486, 214, 534, 199, 553, 171, 557, 146, 533, 157, 497],
      69,
    )
    part(
      [158, 469, 196, 430, 227, 427, 263, 448, 243, 493, 209, 475],
      [207, 462],
      shoulder,
      (Math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0]) * 180) / Math.PI - 112,
    )
    const delta = sub(to, elbow),
      a = (Math.atan2(delta[1], delta[0]) * 180) / Math.PI
    stroke(c, elbow, to, 57, ink)
    stroke(c, elbow, to, 45, '#744223')
    part(
      [150, 520, 169, 503, 205, 511, 248, 520, 272, 511, 287, 565, 227, 578, 179, 566, 148, 548],
      [178, 539],
      elbow,
      a,
      Math.hypot(...delta) / 105,
      1,
    )
    cuff(shoulder, coat, a * 0.25, 43)
    if (near) cuff(add(to, [-Math.cos(a) * 43, -Math.sin(a) * 43]), glove, a + Math.PI / 2, 33)
  }
  function fist(where: Point) {
    circle(c, ...where, 30, ink)
    part([253, 521, 276, 509, 311, 517, 317, 546, 300, 574, 267, 574, 248, 555], [281, 543], where)
  }
  c.save()
  const mining = action === 'mine'
  const farHand = mining ? add(p.hand, axis(p.angle, 78)) : add(p.shield, [-59, -5])
  leg(false)
  arm(false, farHand)
  // Rucksack and cloth trail the spine, with a loose scarf end.
  torso([70, 328, 206, 328, 229, 425, 162, 484, 147, 573, 118, 628, 68, 602])
  part(
    [0, 426, 101, 452, 181, 407, 190, 450, 128, 488, 81, 539, 0, 578],
    [164, 444],
    attach(p, [164, 444]),
    p.lean + p.flutter,
  )
  if (body >= 3) {
    // A split mantle swings behind the legs and leaves the coat sockets free.
    c.save()
    c.translate(...attach(p, [196, 424]))
    c.rotate(rad(p.lean + p.flutter))
    if (body === 4) c.scale(1.23, 1.09)
    polygon(c, [-26, -8, 68, 12, 18, 272, -90, 349, -188, 334, -107, 228], ink)
    polygon(c, [-14, 6, 52, 16, 7, 262, -92, 330, -161, 325, -91, 231], body === 4 ? '#772549' : '#383469')
    polygon(c, [-8, 30, 12, 52, -50, 265, -123, 308, -73, 230], body === 4 ? '#c43941' : '#635995')
    stroke(c, [-153, 322], [-90, 324], 15, '#e29942')
    stroke(c, [-90, 324], [8, 257], 12, '#ffd777')
    c.restore()
  }
  leg(true)
  c.save()
  c.translate(...p.hips)
  c.rotate(rad(p.lean))
  c.translate(-260, -640)
  polygon(c, [171, 430, 320, 397, 367, 471, 378, 640, 155, 651, 155, 506], ink)
  polygon(c, [181, 445, 310, 413, 355, 456, 363, 641, 162, 636, 162, 501], '#572c25')
  polygon(c, [222, 452, 316, 441, 349, 489, 332, 579, 215, 572], '#914e29')
  for (let n = 0; n < 3; n++) stroke(c, [236, 488 + n * 32], [327, 476 + n * 32], 7, '#713123')
  for (let n = 0; n < 3; n++) {
    const y = 481 + n * 34
    stroke(c, [242, y], [319, y - 12], 5, '#c37836')
    circle(c, 319, y - 12, 6, '#fac863')
  }
  stroke(c, [194, 457], [324, 585], 38, ink)
  stroke(c, [194, 457], [324, 585], 23, '#693221')
  stroke(c, [198, 450], [327, 578], 6, '#cb813f')
  polygon(c, [262, 514, 284, 493, 312, 522, 290, 544], '#d99b40')
  polygon(c, [273, 514, 284, 504, 300, 522, 290, 532], '#4c2223')
  c.restore()
  torso([
    130, 585, 241, 571, 310, 570, 319, 608, 367, 656, 366, 672, 293, 685, 270, 676, 250, 702, 144, 680, 113,
    702,
  ])
  torso([218, 452, 278, 429, 343, 462, 311, 518, 274, 505, 243, 516])
  torso([
    153, 408, 192, 369, 230, 368, 287, 389, 347, 397, 376, 394, 400, 440, 356, 469, 314, 466, 232, 431, 185,
    443, 154, 467,
  ])
  // The outfit sockets use the same offsets as the equipment rack.
  function socket(index: number, mask: number[][], pivot: Point, dest: Point, tilt: number) {
    const offset = frames[index].x
    part(
      mask.flatMap(([x, y]) => [x - offset, y + 158]),
      [pivot[0] - offset, pivot[1] + 158],
      dest,
      tilt,
    )
  }
  if (coat)
    socket(
      coat,
      [
        [158, 210],
        [269, 225],
        [342, 251],
        [358, 300],
        [332, 379],
        [345, 458],
        [372, 513],
        [154, 522],
        [118, 424],
      ],
      [284, 482],
      p.hips,
      p.lean,
    )
  if (body === 2 || body === 1) {
    c.save()
    c.translate(...attach(p, [218, 436]))
    c.rotate(rad(p.lean))
    if (body === 2) {
      // A layered, shaggy ruff and two round ears.
      for (let n = 0; n < 9; n++) {
        const x = -156 + n * 43,
          y = -38 + Math.sin(n * 0.44) * 52
        polygon(c, [x, y, x + 61, y - 42, x + 26, y + 68, x - 17, y + 109, x - 4, y + 38, x - 49, y + 62], ink)
        polygon(
          c,
          [x, y, x + 45, y - 26, x + 19, y + 56, x - 6, y + 76, x + 5, y + 16, x - 30, y + 40],
          n % 2 ? '#863825' : '#b65a29',
        )
        stroke(c, [x + 4, y + 4], [x - 10, y + 30], 11, '#edac57')
      }
    } else {
      c.translate(-35, 14)
      c.scale(1.28, 1.15)
      polygon(c, [-107, 31, -130, -34, -58, -8, -18, -72, 12, -21, 80, 12, 36, 82, -64, 65], ink)
      polygon(c, [-94, 20, -106, -9, -43, 8, -18, -45, 6, -4, 54, 12, 30, 63, -61, 51], '#973027')
      stroke(c, [-86, 32], [37, 49], 13, '#ffb54e')
    }
    c.restore()
  }
  if (hat)
    socket(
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
      [306, 218],
      attach(p, [282, 376]),
      p.lean + p.look,
    )
  else
    part(
      [66, 241, 324, 227, 433, 304, 432, 406, 372, 385, 340, 409, 301, 403, 257, 384, 216, 368, 166, 351],
      [282, 376],
      attach(p, [282, 376]),
      p.lean + p.look,
    )
  if (body) {
    c.save()
    c.translate(...attach(p, [282, 376]))
    c.rotate(rad(p.lean + p.look))
    if (body === 2) {
      for (const x of [-87, 57]) {
        const y = hat ? -126 : -100
        circle(c, x, y, 55, ink)
        circle(c, x, y, 44, '#ac552b')
        circle(c, x, y + 6, 25, '#542333')
        stroke(c, [x - 29, y - 18], [x + 11, y - 35], 11, '#f3b85b')
      }
    }
    if (body <= 2) {
      for (const x of [33, 87]) {
        polygon(c, [x, -13, x + 30, -49, x + 28, 10, x - 5, 14], ink)
        polygon(c, [x + 6, -7, x + 23, -33, x + 19, 3, x + 4, 6], '#ffe4ab')
      }
    } else {
      c.translate(-5, hat ? -119 : -96)
      c.scale(body === 4 ? 1.12 : 0.87, body === 4 ? 1.1 : 0.68)
      polygon(c, [-108, -87, -43, -41, 0, -117, 46, -45, 114, -83, 90, 28, -90, 28], ink)
      polygon(c, [-93, -63, -39, -20, 0, -96, 48, -21, 98, -60, 78, 17, -78, 17], '#be6926')
      polygon(c, [-80, -38, -44, -6, 0, -74, 34, -9, 83, -36, 76, -2, -75, 2], '#ffcd51')
      stroke(c, [-73, 8], [73, 8], 10, '#ffe796')
      polygon(c, [-22, -19, 0, -51, 23, -18, 0, 9], ink)
      circle(c, 0, -19, 14, body === 4 ? '#ff4754' : '#59efd5')
      circle(c, -4, -24, 6, '#fff1ad')
    }
    c.restore()
  }
  if (detached) fist(farHand)
  if (!mining && !detached) {
    if (shield) socket(shield, frames[shield].shield, [430, 390], p.shield, p.angle)
    else
      part(
        [
          320, 477, 347, 449, 381, 433, 419, 442, 459, 473, 479, 551, 473, 639, 434, 674, 387, 669, 352, 643,
          325, 590, 316, 541,
        ],
        [402, 552],
        p.shield,
        p.angle,
      )
  }
  if (!mining && !detached && role) circle(c, ...p.shield, 17, role === 1 ? '#9af799' : '#dfbcff')
  if (charm) {
    const gem = attach(p, [196, 616])
    circle(c, ...gem, 27, ink)
    circle(c, ...gem, 19, '#ffce68')
    circle(c, ...gem, 12, charm === 1 ? '#4be6ba' : '#da76ff')
  }
  arm(true, p.hand)
  if (mining) {
    tool(c, p.hand, p.angle, job, grade)
    fist(farHand)
  }
  fist(p.hand)
  c.restore()
}

// Tool sockets use the same ash, leather and metal ramps as the pick.
function tool(c: C, hand: Point, angle: number, job: number, grade: number) {
  const edge = ['#bcd3d7', '#f4a257', '#98ecd2', '#debaff', '#ffe896'][grade] || '#bcd3d7'
  const steel = '#53647a',
    gold = '#e9a541',
    light = '#fff0bc'
  c.save()
  c.translate(...hand)
  c.rotate(rad(angle))
  const line = (x: number, y: number, u: number, v: number, w: number, col: string) =>
    stroke(c, [x, y], [u, v], w, col)
  const bar = (y: number, end: number, width: number, col: string) => {
    line(0, y, 0, end, width + 14, ink)
    line(0, y, 0, end, width, col)
    line(-width * 0.22, y, -width * 0.22, end, width * 0.25, light)
  }
  const boss = (x: number, y: number, r: number, col: string) => {
    circle(c, x, y, r + 8, ink)
    circle(c, x, y, r, col)
    circle(c, x - r * 0.28, y - r * 0.36, r * 0.32, light)
  }
  if (grade >= 2) {
    bar(30, 70, 47, edge)
    boss(0, 64, grade === 4 ? 27 : 18, gold)
  }
  if (!job) {
    pick(c, [0, 0], 0)
    if (grade >= 3) {
      polygon(c, [-43, -330, 0, -407, 43, -330], ink)
      polygon(c, [-29, -332, 0, -386, 29, -332], edge)
    }
    if (grade) boss(0, -315, 24, edge)
  } else {
    const reach = [0, 285, 392, 250, 205, 112, 160][job]
    bar(53, -reach, job === 2 ? 14 : 26, '#98532c')
    for (let y = 40; y > -104; y -= 24) line(-17, y, 17, y - 8, 13, '#49232a')
    bar(-108, -128, 34, gold)
    if (job === 1) {
      polygon(c, [-47, -318, 42, -314, 122, -359, 140, -296, 138, -219, 104, -171, 42, -237, -47, -235], ink)
      polygon(c, [-35, -306, 49, -300, 114, -339, 125, -284, 122, -225, 103, -192, 45, -250, -35, -248], steel)
      polygon(c, [88, -321, 114, -339, 125, -284, 122, -225, 103, -192, 86, -220, 100, -274], edge)
      line(118, -311, 117, -231, 8, light)
      boss(0, -276, 23, gold)
    } else if (job === 2) {
      line(0, -387, 42, -473, 21, ink)
      line(0, -387, 42, -473, 10, gold)
      boss(21, -125, 32, edge)
      boss(42, -473, 10, edge)
      const tip = axis(angle, 473)
      const end: Point = [tip[0] + 40, 794 - hand[1]]
      c.rotate(-rad(angle))
      stroke(c, add(tip, axis(angle + 90, 42)), end, 7, light)
      boss(...end, 17, '#e26339')
    } else if (job === 3) {
      if (grade >= 3) {
        bar(-234, -350, 52, edge)
        line(-96, -244, -65, -244, 141, ink)
        line(-89, -244, -66, -244, 126, edge)
      }
      line(-83, -244, 94, -244, 118, ink)
      line(-72, -244, 83, -244, 94, steel)
      line(-72, -282, 83, -282, 16, edge)
      line(66, -290, 66, -200, 23, edge)
      boss(0, -246, 24, gold)
    } else if (job === 4) {
      for (const [r, col] of [
        [109, ink],
        [95, edge],
        [81, steel],
        [64, '#38212a'],
      ] as const) {
        c.save()
        c.translate(0, -263)
        c.scale(0.56, 1)
        circle(c, 0, 0, r, col)
        c.restore()
      }
      boss(-34, -245, 21, gold)
      boss(-23, -293, 18, '#9abe50')
    } else if (job === 5) {
      bar(-100, -184, 25, edge)
      bar(-164, -186, 52, gold)
      boss(0, -240, 68, edge)
      circle(c, 4, -238, 55, '#416382')
      circle(c, 5, -231, 42, '#43b795')
      circle(c, -19, -251, 11, light)
      bar(-131, -152, 60, gold)
    } else {
      polygon(c, [-38, -125, -32, -226, 0, -307, 33, -226, 38, -125], ink)
      polygon(c, [-21, -141, -19, -217, 0, -280, 17, -217, 21, -141], edge)
      polygon(c, [0, -270, 17, -217, 21, -141, 0, -141], steel)
      boss(0, -146, 21, gold)
    }
  }
  c.restore()
}
