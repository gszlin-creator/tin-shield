const $ = (s) => document.querySelector(s)
const panels = [...$('#triptych').children]
const atlas = new Image()
atlas.src = 'poses.webp'
const counts = [1, 25, 100]
let mode = -1,
  action = 2,
  count = 1,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  slow = false
let time = 0,
  prev = 0,
  last = -1,
  elapsed = 0,
  frames = 0,
  cost = 0
const sin = Math.sin,
  tau = 2 * Math.PI
// Coordinates in each 400 by 410 cell. Keep the boot soles on the same baseline.
const ground = [389, 390, 386, 386, 385, 390, 390, 390, 397, 389]
const offset = [0, 6, 0, -19, 45, 22, -3, 5, -3, 4]
const walk = [6, 5, 8, 7]
const scene = panels.map((b) => b.querySelector('canvas').getContext('2d'))
function gleam(g, x, y, r) {
  g.save()
  g.translate(x, y)
  g.scale(r, r)
  g.beginPath()
  g.moveTo(0, -1)
  for (let i = 0; i < 4; i++) {
    g.lineTo(0.19, -0.21)
    g.lineTo(1, 0)
    g.rotate(Math.PI / 2)
  }
  g.closePath()
  g.fillStyle = '#ffca35'
  g.strokeStyle = '#985018'
  g.lineWidth = 0.09
  g.fill()
  g.stroke()
  g.restore()
}
function draw(g, style, t) {
  const a = style === 0,
    c = style === 2
  const cycle = t % 48,
    stride = t % 16,
    strike = t % 32
  const beat = strike - 16
  let pose = 0,
    dy = 0
  if (action === 0) {
    if (!a && ((cycle >= 31 && cycle < 36) || (cycle >= 38 && cycle < 42))) pose = 1
  } else if (action === 1) {
    pose = a ? 6 : walk[Math.floor(stride / 4)]
    if (a || c) dy = -12 * Math.abs(sin((Math.PI * stride) / 8))
  } else {
    pose = a ? 4 : strike < 9 ? 2 : strike < 16 ? 3 : strike < 24 ? 4 : 2
    if (a) dy = -6 * (1 + Math.cos((strike * tau) / 32))
    if (c && beat < 0 && beat >= -5) dy = -8
    if (c && beat >= 6 && beat < 8) pose = 2
  }
  if (action === 2 && (a || c) && beat >= -2 && beat < 5) {
    // Broken ochre strokes follow the tip of the pick.
    g.save()
    g.strokeStyle = '#a05320'
    g.lineCap = 'round'
    g.globalAlpha = (5 - beat) / 8
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 4 - i
      g.beginPath()
      g.moveTo(282 + i * 31, 70 + i * 27)
      g.quadraticCurveTo(385 + i * 8, 144, 386 - i * 7, beat < 0 ? 224 : 328 - i * 26)
      g.stroke()
    }
    g.restore()
  }
  const x = offset[pose],
    y = 394 - ground[pose] + dy
  g.drawImage(atlas, (pose % 5) * 400, Math.floor(pose / 5) * 410, 400, 410, x, y, 400, 410)
  if (action === 0) {
    // A small umber glance tucked under the existing lid, like the Den marginalia.
    if (pose === 0 && cycle >= 10 && cycle < 20) {
      g.fillStyle = '#3f250e'
      g.beginPath()
      g.ellipse(250, y + 82, 3.1, 4.2, -0.18, 0, tau)
      g.fill()
    }
    if ((a || c) && cycle < 15) gleam(g, 270, 169, 12 * sin((Math.PI * cycle) / 15))
    if ((a || c) && cycle >= 31 && cycle < 42) gleam(g, 314, 63, 14 * sin((Math.PI * (cycle - 31)) / 11))
  } else if (action === 1 && (a || c)) {
    const u = (stride % 8) / 8
    g.fillStyle = '#9c602e'
    for (let i = 0; i < 3; i++) {
      g.beginPath()
      g.arc(111 - u * (65 - i * 19), 392 - 32 * u * (1 - u) * (i + 1), 5 * (1 - u), 0, tau)
      g.fill()
    }
  } else if (action === 2 && (a || c) && beat >= 0 && beat < 8) {
    const q = beat / 8
    for (let i = 0; i < 4; i++)
      gleam(g, 357 - (21 + i * 34) * q, 381 - (148 - i * 22) * q + 46 * q * q, (1 - q) * (i % 2 ? 11 : 17))
  }
}
function render() {
  last = Math.floor(time)
  scene.forEach((g, i) => {
    if (mode !== -1 && mode !== i) return
    const side = Math.sqrt(count),
      w = g.canvas.width
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, w, w)
    const cell = (w * 0.84) / side,
      scale = cell / 480
    for (let j = 0; j < count; j++) {
      g.setTransform(
        scale,
        0,
        0,
        scale,
        w * 0.08 + cell * (j % side) + 35 * scale,
        w * 0.155 + cell * 0.84 * Math.floor(j / side),
      )
      draw(g, i, last + ((j * 13) % 48))
    }
  })
}
function sync() {
  panels.forEach((b, i) => {
    b.hidden = mode !== -1 && i !== mode
    b.setAttribute('aria-pressed', mode === i)
    if (!b.hidden) {
      const canvas = scene[i].canvas
      canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2))
    }
  })
  $('#note').textContent =
    mode === -1
      ? 'Tap a scene to enlarge it. Crowd sizes apply to each scene.'
      : [
          'One illustration with small ink accents. Tap to compare all.',
          'Whole painted poses with timed holds. Tap to compare all.',
          'Painted poses with extra lift and effects. Tap to compare all.',
        ][mode]
  for (const [selector, value] of [
    ['nav', action],
    ['#crowd', counts.indexOf(count)],
  ]) {
    Array.from($(selector).children).forEach((b, i) => b.setAttribute('aria-pressed', i === value))
  }
  $('#play').textContent = playing ? 'Pause' : 'Play'
  $('#slow').setAttribute('aria-pressed', slow)
  $('output').textContent = playing ? 'Measuring…' : 'Paused'
  cost = frames = elapsed = prev = 0
  render()
}
function tick(now) {
  if (!playing || document.hidden) {
    prev = 0
    return
  }
  const dt = prev ? now - prev : 0
  prev = now
  time += Math.min(dt, 100) * (slow ? 0.008 : 0.016)
  const start = performance.now()
  if (Math.floor(time) !== last) render()
  cost += performance.now() - start
  if (dt) {
    frames++
    elapsed += dt
  }
  if (elapsed >= 1500) {
    $('output').textContent =
      Math.round((frames * 1000) / elapsed) + ' fps · ' + (cost / frames).toFixed(2) + ' ms'
    frames = elapsed = cost = 0
  }
}
function loop(now) {
  tick(now)
  requestAnimationFrame(loop)
}
async function start() {
  await atlas.decode()
  await document.fonts.ready
  panels.forEach(
    (b, i) =>
      (b.onclick = () => {
        mode = mode === i ? -1 : i
        sync()
      }),
  )
  Array.from($('nav').children).forEach(
    (b, i) =>
      (b.onclick = () => {
        action = i
        time = 0
        sync()
      }),
  )
  Array.from($('#crowd').children).forEach(
    (b, i) =>
      (b.onclick = () => {
        count = counts[i]
        sync()
      }),
  )
  $('#play').onclick = () => {
    playing = !playing
    sync()
  }
  $('#slow').onclick = () => {
    slow = !slow
    sync()
  }
  $('#step').onclick = () => {
    playing = false
    time = Math.floor(time) + 1
    sync()
  }
  window.addEventListener('resize', sync)
  sync()
  requestAnimationFrame(loop)
}
start().catch(() => ($('#note').textContent = 'The illustrations failed to load. Reload to retry.'))
