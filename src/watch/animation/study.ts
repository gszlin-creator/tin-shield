import { surface, sample, shadow, flash, ore, scale, floor, sparks } from './pixels'
import { drawHero } from './actor'
import { axis, add, pose, lengths, type Action } from './poses'
const canvas = document.querySelector('canvas')!
const ctx = canvas.getContext('2d')!
const { width: w, height: h } = canvas
async function load(name: string) {
  const img = new Image()
  img.src = import.meta.env.BASE_URL + 'kesh/' + name
  await img.decode()
  return img
}
const [hero, workshop, dungeon, creatures] = await Promise.all(
  ['watch.png', 'trades.png', 'depths.webp', 'foes.webp'].map(load),
)
const backgrounds = sample(workshop, 4 * h, 4 * h),
  cellars = sample(dungeon, 420, 420),
  monsters = sample(creatures, 208, 203)
const bank = new Map<string, HTMLCanvasElement>()
export function sprite(mode: Action, frame: number) {
  const key = mode + frame
  const existing = bank.get(key)
  if (existing) return existing
  const el = surface(3 * 128, 3 * 100),
    c = el.getContext('2d')!
  c.translate(3 * 42, 3 * 92)
  c.scale(3 * scale, 3 * scale)
  c.translate(-260, -830)
  drawHero(c, hero, mode, frame)
  const result = sample(el, 128, 100)
  bank.set(key, result)
  return result
}
const foeX = [
  176, 176, 175, 172, 168, 162, 154, 148, 141, 134, 129, 124, 129, 133, 136, 139, 141, 142, 143, 144, 144, 144,
  144, 144, 145, 155, 165, 171, 177, 182, 186, 186, 185, 183, 182, 180, 179, 178, 177, 176,
]
export function draw(mode: Action, frame: number) {
  const f = frame % lengths[mode]
  ctx.imageSmoothingEnabled = false
  if (mode === 'shield') ctx.drawImage(cellars, 82, 1, w, h - 1, 0, 0, w, h)
  else if (mode === 'mine') ctx.drawImage(backgrounds, 90, 0, w, h, 0, 0, w, h)
  else {
    const start = Math.floor(frame * 24 * scale + 32)
    for (let tile = Math.floor(start / (4 * h)); tile * 4 * h < start + w; tile++) {
      ctx.save()
      ctx.translate(tile * 4 * h - start, 0)
      if (tile % 2) {
        ctx.translate(4 * h, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(backgrounds, 0, h + 1, 4 * h, h - 2, 0, 0, 4 * h, h)
      ctx.restore()
    }
  }
  ctx.fillStyle = '#10132936'
  ctx.fillRect(0, 0, w, h)
  const baseX = mode === 'mine' ? 91 : mode === 'walk' ? 105 : 81
  const p = pose(mode, f)
  const hit = pose('mine', 18)
  const tip = add(hit.hand, add(axis(hit.angle, 234), axis(hit.angle + 90, 178)))
  const rockX = Math.round(baseX + (tip[0] - 260) * scale),
    rockY = Math.round(floor + (tip[1] - 830) * scale)
  if (mode === 'mine') ore(ctx, rockX, rockY)
  if (mode === 'shield') {
    const x = foeX[f],
      jump =
        f > 23 && f < 32
          ? Math.sin(((f - 24) * Math.PI) / 8) * 14
          : f > 5 && f < 12
            ? Math.sin(((f - 5) * Math.PI) / 7) * 7
            : 0
    shadow(ctx, x, floor, 21)
    ctx.save()
    ctx.translate(x, Math.round(floor - jump))
    ctx.rotate(f >= 24 && f < 31 ? 0.26 : 0)
    if (f === 24 || f === 25) ctx.filter = 'brightness(1.8)'
    ctx.drawImage(monsters, 0, 0, 52, 48, -25, -43, 50, 44)
    ctx.restore()
  }
  shadow(ctx, Math.round(baseX + (p.hips[0] - 260) * scale), floor, 19)
  ctx.drawImage(sprite(mode, f), baseX - 42, floor - 92)
  if (mode === 'mine') flash(ctx, rockX, rockY, f - 18, sparks)
  if (mode === 'shield') {
    flash(ctx, 106, 70, f - 11, ['#cceeff', '#fffef0', '#68adfc'])
    flash(ctx, 133, 72, f - 24, sparks)
  }
}
const get = (id: string) => document.getElementById(id)!
const slider = document.querySelector('input')!
let mode: Action = 'mine',
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  slow = false,
  frame = 0,
  last = 0
const notes = {
  walk: 'Watch the boots plant as the ground moves past. The free arm swings opposite the stepping leg.',
  mine: 'Both hands share one haft. The hips sink into the strike and the pick comes free on the return.',
  shield: 'Brace against the first rush, step forward into the bash, then bring the back foot through.',
}
function paint() {
  draw(mode, frame)
  slider.max = String(lengths[mode] - 1)
  slider.value = String(frame % lengths[mode])
  document.querySelector('output')!.value = (frame % lengths[mode]) + 1 + ' / ' + lengths[mode]
  get('toggle').textContent = playing ? 'Pause' : 'Play'
  get('slow').setAttribute('aria-pressed', String(slow))
  get('notes').textContent = notes[mode]
  document
    .querySelectorAll<HTMLElement>('[data-mode]')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.mode === mode)))
}
function tick(t: number) {
  const period = slow ? 125 : 62.5
  if (playing && t - last >= period) {
    frame++
    last = t - ((t - last) % period)
    paint()
  }
  requestAnimationFrame(tick)
}
document.querySelectorAll<HTMLElement>('[data-mode]').forEach(
  (el) =>
    (el.onclick = () => {
      mode = el.dataset.mode as Action
      frame = 0
      paint()
    }),
)
get('toggle').onclick = () => {
  playing = !playing
  paint()
}
get('step').onclick = () => {
  playing = false
  frame++
  paint()
}
get('slow').onclick = () => {
  slow = !slow
  paint()
}
slider.oninput = () => {
  playing = false
  frame = frame - (frame % lengths[mode]) + Number(slider.value)
  paint()
}
paint()
requestAnimationFrame(tick)
