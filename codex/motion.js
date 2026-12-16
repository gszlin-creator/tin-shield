import { makeRig } from './rig.js'
const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const actions = ['Idle', 'Walk', 'Mine', 'Carry', 'Hoist']
const names = ['The Chief', 'On patrol', 'Copper strike', 'Market day', 'The ore lift']
const nav = $('nav')
const icons = ['0 100%', '50% 100%', '0 0', '50% 0', '50% 50%']
nav.innerHTML = actions
  .map((name, i) => '<button><i style="--pos:' + icons[i] + '"></i>' + name + '</button>')
  .join('')
const { sin, cos, PI, hypot, atan2 } = Math,
  TAU = 2 * PI
let part,
  kit,
  source,
  original = false,
  lastPose = -1
let n = 1,
  action = 0,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  auto = true,
  speed = 1,
  clock = 0
const load = async (file) => {
  const im = new Image()
  im.src = file + (file === 'chief' ? '.png' : '.webp')
  await im.decode()
  return im
}
// Source rectangles, then joint origins in atlas pixels.
const tools = [
  [49, 22, 349, 370, 223, 280],
  [422, 12, 403, 375, 624, 213],
  [866, 20, 348, 367, 1042, 374],
  [35, 405, 367, 373, 219, 594],
  [430, 408, 383, 372, 623, 593],
  [823, 431, 422, 339, 1040, 752],
  [20, 802, 390, 428, 210, 830],
  [412, 842, 396, 326, 605, 1150],
  [857, 804, 369, 424, 1044, 1213],
]
function push(x, y, r = 0, s = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(r)
  ctx.scale(s, s)
}
function pop() {
  ctx.restore()
}
function stamp(img, rect, x, y, angle, scale) {
  const [sx, sy, w, h, cx, cy] = rect
  push(x, y, angle, scale)
  ctx.drawImage(img, sx, sy, w, h, sx - cx, sy - cy, w, h)
  pop()
}
function tool(i, x, y, r, s) {
  stamp(kit, tools[i], x, y, r, s)
}
function smooth(x) {
  x = Math.min(1, Math.max(0, x))
  return x * x * (3 - 2 * x)
}
function flash(x, y, r) {
  push(x, y, 0, r)
  ctx.fillStyle = '#ffda42'
  ctx.strokeStyle = '#ab4b05'
  ctx.lineWidth = 0.07
  const p = new Path2D('M0 -1L.2 -.2 1 0 .2 .2 0 1 -.2 .2 -1 0 -.2 -.2Z')
  ctx.fill(p)
  ctx.stroke(p)
  pop()
}
function shadow(x, y, w) {
  ctx.fillStyle = '#72421d45'
  ctx.beginPath()
  ctx.ellipse(x, y, w, 12, 0, 0, TAU)
  ctx.fill()
}
// Local coordinates in the manuscript. Rotate a rigid painted segment
// about its joint and allow only lengthwise foreshortening.
function bone(sprite, x, y, a, b, from, to) {
  const angle = atan2(to[1] - from[1], to[0] - from[0]) - atan2(b - y, a - x)
  const ratio = hypot(to[0] - from[0], to[1] - from[1]) / hypot(a - x, b - y)
  const theta = atan2(b - y, a - x)
  push(...from, angle + theta)
  ctx.scale(ratio, 1)
  ctx.rotate(-theta)
  part(sprite, x, y, 0, 0, 0)
  pop()
}
function arm(start, hand, back) {
  const dx = hand[0] - start[0],
    dy = hand[1] - start[1]
  const d = Math.max(1, hypot(dx, dy))
  const bend = Math.sqrt(Math.max(0, 149 ** 2 - (d * d) / 4))
  const elbow = [start[0] + dx * 0.5 - (dy * bend) / d, start[1] + dy * 0.5 + (dx * bend) / d]
  bone('upper', 546, 477, 430, 548, start, elbow)
  bone('lower', 430, 548, 554, 640, elbow, hand)
  part(
    'fist',
    557,
    639,
    atan2(hand[1] - elbow[1], hand[0] - elbow[0]) - 0.64,
    ...hand,
    back ? 0.87 : 1,
    back ? 0.87 : 1,
  )
}
function leg(side, gait, walk, hip, lean) {
  const near = side < 0,
    phase = (gait + (near ? 0 : 0.5)) % 1
  const rise = phase > 0.5 && walk ? sin(TAU * (phase - 0.5)) : 0
  const stride = walk ? (phase < 0.5 ? 1 - phase * 4 : 2 * smooth(phase * 2 - 1) - 1) * 114 : 0
  const x = walk ? side * 80 + stride : near ? -236 : 103
  const angle = walk ? 0.33 * sin(TAU * (phase - 0.2)) + 0.08 : 0
  const heel = angle > 0 ? 144 : -40
  const y = -(heel * sin(angle) + 123 * cos(angle)) - rise * 77
  const ankle = [x, y]
  const root = [(near ? -124 : 92) * cos(lean) - 34 * sin(lean), hip + 34 + (near ? -124 : 92) * sin(lean)]
  const dx = x - root[0],
    dy = y - root[1],
    d = hypot(dx, dy)
  const k = walk ? Math.sqrt(Math.max(0, 145 ** 2 - (d * d) / 4)) : near ? 4 : 0
  const knee = walk
    ? [root[0] + dx * 0.5 + (dy * k) / d, root[1] + dy * 0.5 - (dx * k) / d]
    : [near ? -171 : 104, hip + (near ? 140 : 155)]
  bone(
    near ? 'thigh' : 'thighR',
    near ? 555 : 771,
    near ? 789 : 811,
    near ? 508 : 783,
    near ? 895 : 910,
    root,
    knee,
  )
  if (near) bone('calf', 508, 895, 443, 1030, knee, ankle)
  else bone('calfR', 783, 910, 782, 1035, knee, ankle)
  if (near && !walk) part('boot', 443, 1030, 0, x, -137)
  else part('bootR', 782, 1035, angle, ...ankle)
}
function actor(t, job, ox, oy, size, mirror = false) {
  const walk = job === 1 || job === 3,
    mine = job === 2,
    carry = job === 3,
    hoist = job === 4
  const sec = Math.floor(t * 16) / 16
  const gait = sec * (carry ? 0.95 : 1.15),
    p = gait * TAU,
    breath = sin(sec * 3.6)
  const phase = (sec / 1.625) % 1,
    raise = smooth(phase / 0.43) - smooth((phase - 0.43) / 0.17)
  const hit = smooth((phase - 0.43) / 0.17) - smooth((phase - 0.68) / 0.32)
  const turn = sec * 3.4
  const lean = mine
    ? 0.16 - 0.18 * raise + 0.37 * hit
    : hoist
      ? 0.29 + 0.1 * cos(turn)
      : carry
        ? -0.04
        : walk
          ? 0.14
          : 0.016 * breath
  const hip = walk
    ? -396 + 10 * cos(p * 2)
    : mine
      ? -405 - 6 * raise + 40 * hit
      : hoist
        ? -390 + 8 * cos(turn)
        : -408 + 5 * breath
  const pos = (x, y) => [cos(lean) * x - sin(lean) * y, hip + sin(lean) * x + cos(lean) * y]
  push(ox, oy, 0, size)
  if (mirror) ctx.scale(-1, 1)
  shadow(-12, 0, 141)
  if (hoist) {
    tool(5, 168, 0, 0, 0.81)
    tool(3, 262, -153, -turn * 1.45, 0.33)
    tool(4, 160, -257, turn, 0.47)
  }
  if (mine) tool(2, 313, 0, 0, 0.49)
  const scale = 0.505
  push(0, 0, 0, scale)
  const pickAngle = 0.67 - 0.19 * raise + 1.07 * hit
  const grip = [235 + 32 * raise + 117 * hit, -526 - 213 * raise + 259 * hit]
  const basket = [219, hip - 54]
  function moveArm(back) {
    const [x, y] = pos(back ? 163 : mine ? -122 + 57 * raise + 29 * hit : -122, -270)
    let u, v
    if (mine) {
      const d = back ? 84 : -23
      u = grip[0] + sin(pickAngle) * d
      v = grip[1] - cos(pickAngle) * d
    } else if (carry) {
      u = basket[0] + (back ? 102 : -104)
      v = basket[1] + 63
    } else if (hoist) {
      ;[u, v] = back ? [319, -503] : [(160 + 42 * cos(turn)) / scale, (-257 + 42 * sin(turn)) / scale]
    } else {
      u = x + 71 + (back ? -1 : 1) * 170 * cos(p)
      v = y + 222 + (back ? 1 : -1) * 42 * cos(p)
    }
    arm([x, y], [u, v], back)
  }
  push(0, hip, lean)
  ctx.translate(-679, -755)
  part('cape', 558, 385, 0.052 * sin(4 * sec) + (walk ? 0.18 : 0.02))
  if (!job) part('far')
  pop()
  leg(1, gait, walk, hip, lean)
  leg(-1, gait, walk, hip, lean)
  if (job) moveArm(true)
  push(0, hip, lean)
  ctx.translate(-679, -755)
  part('coat')
  part('bib', 719, 657, -lean * 0.74 + (walk ? 0.12 * sin(p) : 0.018 * breath))
  push(682, 371, -lean * 0.43 + 0.029 * sin(sec * 3.5) + hit * 0.22)
  ctx.translate(-682, -371)
  part('plume', 578, 196, 0.052 * sin(5 * sec) + (walk ? 0.08 * sin(p) : 0))
  part('head')
  pop()
  if (!job) {
    part('upper')
    part('lower')
    part('fist')
  }
  pop()
  if (carry) tool(1, ...basket, 0.04 * sin(p), 0.89)
  if (mine) tool(0, ...grip, pickAngle, 1.27)
  if (job) moveArm(false)
  pop()
  if (mine) {
    const q = (phase - 0.59) * 4.8
    if (q > 0 && q < 1)
      for (let i = 0; i < 6; i++)
        flash(305 + (i - 2.5) * 54 * q, -116 - q * (182 - i * 18) + 130 * q * q, (1 - q) * 18)
  }
  pop()
}
function draw() {
  const scale = canvas.width / 1000
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, 1000, 1000)
  if (original) {
    ctx.drawImage(source, 0, 0, 1000, 1000)
    return
  }
  lastPose = Math.floor(clock * 16)
  const t = lastPose / 16
  if (n === 1) {
    const moving = action === 1 || action === 3
    const distance = ((action === 3 ? 0.95 : 1.15) * 232 * Math.floor(t * 16)) / 16
    const duration = action === 3 ? 192 : 222
    const flip = moving && distance % (duration * 2) > duration
    const pan = distance % (duration * 2)
    const x = moving ? 500 + (flip ? 2 * duration - pan : pan) - duration / 2 : [544, 0, 415, 0, 409][action]
    if (action === 4) {
      const y = 774 - 312 * (0.5 - 0.5 * cos((Math.floor(t * 16) / 16) * 1.7))
      ctx.lineWidth = 10
      ctx.strokeStyle = '#83512d'
      ctx.beginPath()
      ctx.moveTo(653, 681)
      ctx.lineTo(813, 330)
      ctx.lineTo(813, y - 124)
      ctx.stroke()
      tool(3, 813, 330, (Math.floor(t * 16) / 16) * 3.4, 0.29)
      tool(8, 813, y, 0, 0.36)
    }
    actor(t, action, x, 847, 1, flip)
  } else {
    const ranks = n === 7 ? [4, 3] : [6, 7, 6, 6]
    let index = 0
    ranks.forEach((count, row) => {
      const y = 846 - (ranks.length - 1 - row) * (n === 7 ? 220 : 155)
      const space = 800 / count
      if (row !== ranks.length - 1) {
        ctx.fillStyle = '#986629'
        ctx.fillRect(100, y, 800, 6)
        ctx.fillStyle = '#e1b65d'
        ctx.fillRect(100, y + 6, 800, 4)
      }
      for (let i = 0; i < count; i++) {
        const j = index++
        actor(
          t + j * 0.167,
          action,
          100 + space * (i + 0.5) - (action >= 2 ? space * 0.12 : 0),
          y,
          space / 717,
        )
      }
    })
  }
}
function update() {
  $('#original').setAttribute('aria-pressed', original)
  $('#caption').style.display = original ? 'none' : ''

  $('#caption').textContent = names[action]
  for (const [i, b] of [...nav.children].entries()) b.setAttribute('aria-pressed', i === action)
  for (const [i, b] of [...$('#size').children].entries()) b.setAttribute('aria-pressed', n === [1, 7, 25][i])
  $('#cycle').setAttribute('aria-pressed', auto)
  $('#play').textContent = playing ? 'Pause' : 'Play'
  $('#speed').setAttribute('aria-pressed', speed === 0.5)
  draw()
}
let last = 0,
  sum = 0,
  total = 0,
  frames = 0
function reset(compare = false) {
  original = compare === true
  sum = total = last = frames = 0
  $('#fps').textContent = playing && !original ? 'Measuring…' : 'Paused'
  $('#timing').textContent = ''
  update()
}
function animate(now) {
  if (!playing || original || document.hidden) {
    last = 0
    return
  }
  const elapsed = last ? now - last : 0
  last = now
  clock += (Math.min(elapsed, 100) * speed) / 1000
  const start = performance.now()
  if (clock >= 4.875 && auto) {
    clock = 0
    action = (action + 1) % 5
    update()
  } else if (lastPose !== Math.floor(clock * 16)) draw()
  if (elapsed) {
    sum += elapsed
    frames++
    total += performance.now() - start
  }
  if (sum > 1500) {
    $('#fps').textContent = Math.round((frames * 1000) / sum) + ' fps'
    $('#timing').textContent = 'Draw ' + (total / frames).toFixed(2) + ' ms'
    frames = sum = total = 0
  }
}
function loop(now) {
  animate(now)
  requestAnimationFrame(loop)
}
function start() {
  $('#original').onclick = () => reset(!original)
  for (const [i, b] of [...nav.children].entries())
    b.onclick = () => {
      action = i
      clock = 0
      auto = false
      reset()
    }
  for (const [i, b] of [...$('#size').children].entries())
    b.onclick = () => {
      n = [1, 7, 25][i]
      reset()
    }
  $('#cycle').onclick = () => {
    auto = !auto
    clock = 0
    reset()
  }
  $('#play').onclick = () => {
    playing = !playing
    reset()
  }
  $('#step').onclick = () => {
    playing = false
    clock += 1 / 16
    reset()
  }
  $('#speed').onclick = () => {
    speed = speed === 1 ? 0.5 : 1
    reset()
  }
  document.addEventListener('visibilitychange', () => reset(original))
  const resize = () => {
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio))
    draw()
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  reset()
  loop(0)
}
Promise.all([load('chief'), load('kit'), load('vault')])
  .then(([body, tools]) => {
    source = body
    part = makeRig(body, ctx)
    kit = tools
    start()
  })
  .catch(() => {
    $('#caption').textContent = 'Reload to retry'
  })
