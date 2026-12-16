const el = (s) => document.querySelector(s)
const canvas = el('canvas'),
  c = canvas.getContext('2d')
const modes = ['ink', 'book', 'stage'],
  tabs = [...document.querySelectorAll('nav button')]
let mode = 0,
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
  crowd = false
let time = paused ? 4 : 0,
  last = 0,
  frames = [],
  costs = []
const load = async (name) => {
  const im = new Image()
  im.src = name + '.webp'
  await im.decode()
  return im
}
const { sin, cos, PI } = Math,
  tau = PI * 2
const clamp = (x) => Math.max(0, Math.min(1, x))
function ease(x) {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
function at(x, y, r = 0, s = 1, flip = false) {
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(flip ? -s : s, s)
}
function end() {
  c.restore()
}
let ink, skin, gold, cloth, red, wood, edge
function path(d, fill, stroke = ink, w = edge) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke(p)
  }
}
function disc(x, y, r, col, border = ink, w = edge) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (col) {
    c.fillStyle = col
    c.fill()
  }
  if (border) {
    c.strokeStyle = border
    c.lineWidth = w
    c.stroke()
  }
}
function line(x, y, a, b, color, w, outline = 0) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(a, b)
  if (outline) {
    c.lineWidth = w + outline * 2
    c.strokeStyle = ink
    c.stroke()
  }
  c.lineWidth = w
  c.strokeStyle = color
  c.stroke()
}
function rivet(x, y, r = 3) {
  disc(x, y, r, gold, ink, 1)
  disc(x - r * 0.25, y - r * 0.35, r * 0.35, '#ffeab0', null)
}
function shade(top, bottom, y, h) {
  if (!mode) return top
  const g = c.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  return g
}
function ore(x, y, k = 1) {
  at(x, y, 0, k)
  path('M-11 0L-8 -12 2 -17 11 -10 9 0Z', '#ed5322')
  path('M-8 -12L1 -8 2 -17ZM1 -8L9 0 11 -10Z', '#ffba39', null)
  line(-7, -12, 1, -15, '#fff1bc', 1.7)
  end()
}
function spark(x, y, r, color = '#fff3ad') {
  at(x, y, 0, r)
  path('M0 -1L.23 -.18 1 0 .22 .19 0 1 -.22 .18 -1 0 -.22 -.2Z', color, null)
  end()
}
// Skeleton coordinates are relative to the floor under each goblin.
function gob(x, y, size, role, t, flip = false, angle = 0) {
  const run = role === 'run',
    mine = role === 'mine',
    chief = role === 'chief',
    cook = role === 'cook'
  const hz = [12, 16, 10][mode],
    sec = Math.floor(t * hz) / hz
  const p = sec * tau * (run ? 1.55 : 0.86)
  const hit = (sec / 1.5) % 1,
    swing = ease((hit - 0.34) / 0.22) * (1 - ease((hit - 0.62) / 0.38)) * ease(hit / 0.09)
  const lift = mine ? swing : 0
  const lean = run ? 0.29 : mine ? -0.12 + 0.52 * lift : sin(p) * 0.065
  const hop = run ? 5 * Math.abs(sin(p)) : 1.6 * sin(p)
  const head = mine ? 2 : chief || cook ? 0 : 1
  if (mode === 2 && (chief || cook || mine)) {
    const top = mine ? -104 : -133
    line(-5, top, -8, -28 - hop, '#f6d088aa', 0.85)
    line(18, top, 7, -40 - hop, '#ffe59a88', 0.8)
  }
  const shirt = chief ? '#14528c' : cook ? '#fff1cb' : mine ? '#a6592c' : cloth
  at(x, y, angle, size, flip)
  for (let j of [-1, 1]) {
    const stride = run ? cos(p) * j : 0
    const footX = run ? stride * 17 : j * 10,
      footY = -4 - (run ? Math.max(0, sin(p) * j) * 11 : 0)
    const kneeX = footX * 0.55 + 5,
      kneeY = -13 - hop * 0.5
    line(j * 4, -20 - hop, kneeX, kneeY, '#493329', 8, edge)
    line(kneeX, kneeY, footX, footY, skin, 6, edge)
    line(footX - 1, footY, footX + 6, footY, mode ? '#703b23' : red, 7, edge)
    if (mode === 2) rivet(kneeX, kneeY, 2.6)
  }
  at(0, -20 - hop, lean)
  const arm = (a, b, handX, handY, back) => {
    line(back ? 5 : -6, -12, a, b, shirt, 7, edge)
    line(a, b, handX, handY, skin, 5.4, edge)
    if (mode === 2) rivet(a, b, 2.8)
    disc(handX, handY, 4.4, skin)
  }
  let ax = 18,
    ay = -13
  if (mine) {
    // Swing the tool around the shoulder, with both hands on the haft.
    const phase = -0.96 + 1.11 * lift
    ax = 5 + 17 * cos(phase)
    ay = -13 + 17 * sin(phase)
    at(ax, ay, -1.55 + 1.52 * lift)
    line(-12, 0, 27, 0, wood, 4, edge)
    path('M22 -4 Q26 -14 34 -17 Q27 -3 34 15 Q25 10 22 3L19 2 19 -4Z', '#c5d2cb')
    end()
    arm(13, -7, ax, ay, true)
  } else if (cook) {
    ax = 18 + 6 * cos(p)
    ay = -10 + 5 * sin(p)
    line(ax - 4, ay - 8, ax + 12, ay + 19, wood, 4, edge)
    disc(ax + 12, ay + 19, 6, wood)
    arm(14, -5, ax, ay, true)
  } else if (chief) arm(14, -9, 25, -21 - 7 * sin(p), true)
  else arm(7 + 10 * cos(p), -3, 10 + 16 * cos(p), -7 + 6 * sin(p), true)
  path('M-8 -17Q0 -21 8 -17L13 3 4 1 0 5 -13 2Z', shade(shirt, '#55261c', -16, 23))
  line(-10, -2, 10, -2, '#452422', 4, 1)
  rivet(4, -2)
  if (chief) {
    path(
      'M-4 -15 Q-22 ' + (-30 + 6 * sin(p)) + ' -38 -18 L-54 -22 -47 -14 -54 -8 Q-32 -16 -26 -13 T-6 -8Z',
      red,
    )
    line(-10, -16, 10, -14, red, 7, edge)
  }
  line(1, -15, 2, -26, skin, 8, edge)
  if (!chief) line(-7, -16, 7, -16, mine ? wood : red, 4, 1)
  at(1, -16, 0.1 * sin(p) - lean * 0.42)
  c.drawImage(faces, head * 418, mode * 418, 418, 418, -34, -41, 51, 46)
  if (cook) {
    path('M-15 -29L-17 -35C-29 -39 -19 -52 -12 -48 Q-6 -61 2 -50 C14 -54 17 -39 8 -38L9 -32Z', '#fff5da')
    line(-14, -34, 8, -37, '#bb9680', 1.4)
  }
  end()
  if (mine) arm(0, -3, ax - 6, ay + 3, false)
  else if (chief) arm(-17, -4, -9, 0, false)
  else if (cook) arm(-5, -3, ax - 5, ay - 3, false)
  else arm(-8 - 11 * cos(p), -2, -4 - 17 * cos(p), -7 - 6 * sin(p), false)
  end()
  end()
}
function cog(x, y, r, a) {
  at(x, y, a, r / 24)
  for (let i = 0; i < 10; i++) {
    c.rotate(tau / 10)
    line(0, -16, 0, -24, gold, 6, 1.5)
  }
  disc(0, 0, 20, shade(gold, '#b4521e', -19, 40))
  disc(0, 0, 13, wood)
  rivet(0, 0, 7)
  end()
}
function rope(x, y, xx, yy) {
  line(x, y, xx, yy, gold, 4, 1.5)
  c.setLineDash([2, 5])
  line(x, y, xx, yy, '#815420', 2)
  c.setLineDash([])
}
function plan(a) {
  c.save()
  c.globalAlpha = a
  const pen = mode ? '#fff3cb' : '#146da0'
  c.setLineDash(mode === 2 ? [3, 4] : [9, 4])
  for (const r of [118, 101, 20]) disc(138, 306, r, null, pen, 2)
  for (let n = 0; n < 8; n++)
    line(138, 306, 138 + 101 * cos((n * PI) / 4), 306 + 101 * sin((n * PI) / 4), pen, 1.5)
  path(
    'M12 306H263M138 168V441 M215 216L330 180V540 M283 489H377V559H283Z M283 489L330 445 377 489',
    null,
    pen,
    2,
  )
  c.restore()
}
function cabin(y, t, full) {
  at(331, y)
  rope(-43, -82, 0, -106)
  rope(43, -82, 0, -106)
  if (full) {
    gob(-10, -19, 0.81, 'rider', t, true)
    ore(14, -22, 1.2)
    ore(25, -22, 0.75)
  }
  // Draw open rails individually to leave the car transparent.
  const sx = [42, 768, 1487][mode],
    sw = [648, 636, 650][mode]
  function panel(x, y, w, h) {
    c.drawImage(cages, sx + (x * sw) / 100, 32 + y * 7.8, (w * sw) / 100, h * 7.8, x - 50, y - 86, w, h)
  }
  panel(0, 0, 100, 10)
  panel(0, 9, 10, 48)
  panel(90, 9, 10, 48)
  panel(0, 56, 100, 30)
  end()
}
function machine(t) {
  const build = ease(t / 2.3)
  if (build < 1) plan(1 - build)
  const spin = Math.max(0, t - 2.15) * 1.19
  const y = 563 - 255 * ease((1 - cos(spin * 0.86)) * 0.65)
  if (t > 0.25) {
    at(138, 306, 0, Math.max(0.001, ease((t - 0.25) / 1.1)))
    const foot = [149, 147, 135][mode]
    for (let j of [-1, 1]) {
      line(j * 69, foot, 0, 0, wood, 11, edge)
      line(j * 69, foot, j * 49, foot, gold, 8, edge)
      rivet(j * 69, foot, 3)
    }
    end()
  }
  if (t > 0.6) {
    at(138, 306, spin, Math.max(0.001, ease((t - 0.6) / 0.97)))
    const left = [0, 724, 1448][mode],
      center = [354, 361, 363][mode]
    c.drawImage(wheels, left, 0, 724, 724, -center * 0.343, -360 * 0.343, 248.33, 248.33)
    end()
  }
  if (t > 1.2) {
    c.save()
    c.globalAlpha = ease((t - 1.2) / 0.53)
    rope(228, 228, 331, 181)
    rope(241, 242, 344, 195)
    rope(331, 184, 331, y - 106)
    cog(331, 185, 17, -spin * 3.2)
    cog(236, 230, 23, -spin * 2.6)
    cog(264, 259, 17, spin * 3.5)
    if (t > 1.6) {
      c.globalAlpha = ease((t - 1.6) / 0.55)
      cabin(y, t, build > 0.97)
    }
    c.restore()
  }
  if (t > 1.8) {
    for (let j = -1; j <= 1; j++) {
      const r = j * 0.69 + 0.028 * sin(4 * t + j)
      at(138, 306, r)
      gob(0, 100, 0.76 * ease((t - 1.8 - 0.12 * j) / 0.45), 'run', t + j * 0.21)
      end()
    }
    if (t < 2.9 && t > 2.1)
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10,
          rad = 120 + (t - 2.1) * 34
        spark(138 + rad * cos(a), 306 + rad * sin(a), 9 * (2.9 - t), mode ? '#ffda68' : '#ff3817')
      }
  }
}
function draw(t) {
  const count = (crowd ? 18 : 0) + (t <= 1.8 ? 3 : ease(t / 2.3) > 0.97 ? 7 : 6)
  if (el('#count').textContent !== count + ' goblins') el('#count').textContent = count + ' goblins'

  c.setTransform(canvas.width / 400, 0, 0, canvas.height / 600, 0, 0)
  c.clearRect(0, 0, 400, 600)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if (mode === 1) {
    c.save()
    c.globalAlpha = 0.7
    c.setLineDash([3, 5])
    disc(138, 306, 132, null, '#e6efd8', 1)
    line(6, 306, 272, 306, '#d6deff', 0.8)
    line(138, 168, 138, 442, '#d6deff', 0.8)
    c.restore()
  }
  const floor = [145, 131, 153][mode],
    bottom = [578, 571, 568][mode]
  const pot = [166, 174, 139][mode]
  for (let j = 0; j < 7; j++) {
    const k = (t * 0.63 + j / 7) % 1
    disc(
      pot + 9 * sin(j * 3 + k * 4),
      floor - 42 - 47 * k,
      1 + 4 * k,
      'rgba(255,246,207,' + 0.58 * (1 - k) + ')',
      null,
    )
  }
  if (crowd)
    for (let j = 0; j < 6; j++) gob(35 + ((t * 52 + j * 60) % 348), floor - 2, 0.54, 'run', t + j * 0.13)
  gob(pot - 36, floor, 1.01, 'cook', t)
  gob(262, floor, 1.22, 'chief', t, true)
  machine(t)
  if (mode === 0 && t > 2.2 && sin(t * 5) > 0.1) {
    for (let j = -1; j <= 1; j++) {
      line(29, 218 + 12 * j, 10, 205 + 19 * j, red, 4)
      line(211, 83 + 10 * j, 195, 78 + 16 * j, ink, 3)
    }
  }
  if (crowd)
    for (let i = 0; i < 12; i++) {
      const lane = i % 2
      gob(19 + ((i * 31 + t * 68) % 369), lane ? bottom : 450, 0.55, 'run', t + i * 0.11)
    }
  gob(139, bottom, 1.08, 'mine', t, true)
  const strike = (Math.floor(t * [12, 16, 10][mode]) / [12, 16, 10][mode] / 1.5) % 1
  if (strike > 0.51 && strike < 0.83) {
    const q = (strike - 0.51) / 0.32
    for (let i = 0; i < 6; i++)
      spark(
        78 + q * (i - 2.5) * 14,
        bottom - 16 - q * (105 - i * 10) + 70 * q * q,
        (1 - q) * 8,
        i % 2 ? '#ffbb20' : '#fffbe0',
      )
  }
  const cart = 217 + 26 * sin(t * 1.15)
  at(cart, bottom)
  for (let i = -1; i <= 1; i++) ore(i * 16, -22, 1 + cos(i * 3) * 0.21)
  path('M-33 -27H33L25 -8H-25Z', shade(wood, '#70361b', -29, 22))
  line(-33, -27, 33, -27, gold, 3, 1)
  for (let j of [-1, 1]) {
    at(19 * j, -7, cart / 7)
    disc(0, 0, 8, ink)
    line(-5, 0, 5, 0, gold, 2)
    rivet(0, 0, 2)
    end()
  }
  end()
}
function resetStats() {
  frames = []
  costs = []
  last = 0
  el('#fps').textContent = paused ? 'Paused' : 'Sampling…'
  el('#timing').textContent = ''
}
function select(i) {
  mode = i
  el('main').dataset.mode = i
  ;[ink, skin, gold, cloth, red, wood, edge] = [
    ['#100f12', '#d9f900', '#ffcb21', '#00c7eb', '#ff321b', '#ee9d50', 2.4],
    ['#39232a', '#aec631', '#fdc154', '#2363ab', '#d93621', '#c97c39', 1.65],
    ['#47251d', '#b0b766', '#f5ba56', '#176166', '#be2131', '#d69550', 1.55],
  ][i]
  tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
  canvas.style.backgroundImage = 'url(' + backs[i].src + ')'
  history.replaceState(null, '', '#' + modes[i])
  resetStats()
  draw(time)
}
function pause(state) {
  paused = state
  el('#pause').textContent = state ? 'Play' : 'Pause'
  resetStats()
}
function frame(now) {
  if (!paused && !document.hidden) {
    if (last) {
      const dt = now - last
      time += Math.min(dt, 120) / 1000
      frames.push(dt)
    }
    last = now
    const start = performance.now()
    draw(time)
    costs.push(performance.now() - start)
    const span = frames.reduce((x, y) => x + y, 0)
    if (span >= 1500) {
      el('#fps').textContent = Math.round((frames.length * 1000) / span) + ' fps'
      el('#timing').textContent =
        'Draw ' + (costs.reduce((x, y) => x + y, 0) / costs.length).toFixed(1) + ' ms'
      frames = []
      costs = []
    }
  }
  requestAnimationFrame(frame)
}
function start() {
  const density = Math.min(2, devicePixelRatio)
  const resize = () => {
    canvas.width = Math.round(canvas.clientWidth * density)
    canvas.height = Math.round(canvas.width * 1.5)
    draw(time)
  }
  tabs.forEach((b, k) => (b.onclick = () => select(k)))
  el('#build').onclick = () => {
    time = 0
    pause(false)
    draw(time)
  }
  el('#pause').onclick = () => pause(!paused)
  el('#crowd').onclick = () => {
    crowd = !crowd
    el('#crowd').setAttribute('aria-pressed', crowd)
    resetStats()
    draw(time)
  }
  document.addEventListener('visibilitychange', resetStats)
  el('#count').textContent = '7 goblins'
  select(Math.max(0, modes.indexOf(location.hash.slice(1))))
  pause(paused)
  resize()
  new ResizeObserver(resize).observe(canvas)
  requestAnimationFrame(frame)
}
let faces, wheels, cages, backs
Promise.all(['faces', 'wheels', 'cages', ...modes].map(load))
  .then((assets) => {
    ;[faces, wheels, cages, ...backs] = assets
    start()
  })
  .catch(() => {
    el('#fps').textContent = 'Art unavailable · reload to retry'
  })
