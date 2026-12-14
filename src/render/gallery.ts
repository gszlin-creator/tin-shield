import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import type { ClassId } from '../data/classes'
import { GEAR_SLOTS, gearForSlot, tierOf, type ItemId } from '../data/items'
import { SPECIES_IDS } from '../data/species'
import { material } from './blocks'
import { RENDER } from './config'
import { makeFigure, type Figure, type PoseKind } from './kesh/travellers'

/**
 * A line-up of every species in one tier of kit, for checking the models.
 * Open it with `?gallery` (add `&tier=3`, `&spin=0`, `&pose=attack`).
 */
export function startGallery(root: HTMLElement): void {
  const params = new URLSearchParams(location.search)
  let tier = Number(params.get('tier') ?? '1')
  const spin = params.get('spin') !== '0'
  const pose = params.get('pose') ?? 'walk'
  root.innerHTML = ''
  root.style.cssText = 'position:fixed;inset:0;background:#141a24;'
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.95
  renderer.domElement.dataset.testid = 'gallery-canvas'
  root.append(renderer.domElement)

  const scene = new Scene()
  scene.background = new Color(0x141a24)
  const card = RENDER.portrait
  scene.add(new HemisphereLight(card.hemiSky, card.hemiGround, card.hemi))
  const sun = new DirectionalLight(card.sun, card.sunPower)
  sun.position.set(-2, 4, 3)
  scene.add(sun)
  const lamp = new PointLight(card.lamp, card.lampPower, 12, 2)
  lamp.position.set(0, 2.4, 2.5)
  scene.add(lamp)
  const floor = new Mesh(new BoxGeometry(14, 0.1, 3), material({ color: 0x3a3028, roughness: 0.9 }))
  floor.position.y = -0.05
  scene.add(floor)

  const camera = new PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.1, 60)
  const wide = window.innerWidth / window.innerHeight > 1.8
  const count = Math.min(params.get('species')?.split(',').length ?? SPECIES_IDS.length, SPECIES_IDS.length)
  const cols = Math.min(count, wide ? 6 : 3)
  const gap = 1.25
  const shown = params.get('species')?.split(',').length ?? SPECIES_IDS.length
  const rows = Math.ceil(Math.min(shown, SPECIES_IDS.length) / cols)
  camera.position.set(0, rows > 1 ? 2.6 : 1.5, wide ? 2.4 + cols * 1.1 : 7.2)
  camera.lookAt(0, rows > 1 ? 1.75 : 0.8, 0)

  let figures: Figure[] = []
  const classes: ClassId[] = ['striker', 'warden', 'scout']

  function kitAt(t: number): Record<string, ItemId | null> {
    const out: Record<string, ItemId | null> = {}
    for (const slot of GEAR_SLOTS) out[slot] = t ? gearForSlot(slot).find((id) => tierOf(id) === t) ?? null : null
    return out
  }

  function build(): void {
    for (const figure of figures) { figure.dispose(); scene.remove(figure.root) }
    figures = []
    const kit = kitAt(tier)
    const only = params.get('species')
    const list = only ? SPECIES_IDS.filter((id) => only.split(',').includes(id)) : SPECIES_IDS
    list.forEach((species, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const figure = makeFigure({
        species,
        seed: 7 + i,
        weapon: kit.weapon,
        armour: kit.armour,
        helm: kit.helm,
        offhand: kit.offhand,
        classId: classes[i % classes.length],
      })
      figure.root.position.set((col - (cols - 1) / 2) * gap, rows > 1 ? (rows - 1 - row) * 1.95 : 0, 0)
      scene.add(figure.root)
      figures.push(figure)
    })
    label.textContent = tier ? `Tier ${tier}` : 'No kit'
    root.dataset.tier = String(tier)
  }

  const bar = document.createElement('div')
  bar.style.cssText = 'position:fixed;left:0;right:0;bottom:12px;display:flex;gap:6px;justify-content:center;font:14px sans-serif;'
  const label = document.createElement('div')
  label.style.cssText = 'position:fixed;top:12px;left:0;right:0;text-align:center;color:#f3d7a4;font:600 18px sans-serif;'
  root.append(bar, label)
  for (let t = 0; t <= 5; t++) {
    const b = document.createElement('button')
    b.textContent = t ? `T${t}` : 'Bare'
    b.dataset.testid = `gallery-tier-${t}`
    b.style.cssText = 'padding:8px 12px;border-radius:4px;border:1px solid #d4b06a;background:#2a2018;color:#f3d7a4;'
    b.addEventListener('click', () => {
      tier = t
      build()
    })
    bar.append(b)
  }
  build()

  let last = performance.now()
  let phase = 0
  let frames = 0
  function frame(now: number): void {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    phase += dt * 1000 * RENDER.hero.walkRate
    for (const [i, figure] of figures.entries()) {
      figure.setStep(phase + i, pose === 'walk')
      if (pose !== 'walk') figure.setPose(pose as PoseKind, ((now / 1000 + i * 0.15) % 1.6) / 1.6)
      figure.setGlow(now / 1000)
      if (spin) figure.root.rotation.y = Math.sin(now / 1600 + i) * 0.9
      else figure.root.rotation.y = 0.45
    }
    renderer.render(scene, camera)
    frames += 1
    renderer.domElement.dataset.frames = String(frames)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight)
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
  })
}
