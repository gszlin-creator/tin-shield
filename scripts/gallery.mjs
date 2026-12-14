/**
 * Screenshots of the hero gallery (`?gallery`): every species in each tier of kit.
 * Run after `npm run build`. Writes playtest/gallery/tier-<n>.png and gallery-sheet.png.
 *
 *   node scripts/gallery.mjs            # wide, all six in a row
 *   GALLERY_PHONE=1 node scripts/gallery.mjs   # 390×844, two rows
 *
 * PLAYTEST_CHROME points at a local Chromium when Playwright's own is not installed.
 */
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'playtest', 'gallery')
const port = 4178
const phone = Boolean(process.env.GALLERY_PHONE)
const pose = process.env.GALLERY_POSE || 'walk'

async function main() {
  await mkdir(outDir, { recursive: true })
  const vite = path.join(root, 'node_modules', '.bin', 'vite')
  const child = spawn(vite, ['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore' })
  const origin = `http://127.0.0.1:${port}/tin-shield/`
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(origin)).ok) break
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  const browser = await chromium.launch({
    executablePath: process.env.PLAYTEST_CHROME || undefined,
    args: ['--use-angle=swiftshader', '--use-gl=angle', '--ignore-gpu-blocklist', '--enable-webgl'],
  })
  const errors = []
  try {
    const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1000, height: 900 } })
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`))
    for (let tier = 0; tier <= 5; tier++) {
      await page.goto(`${origin}?gallery&spin=0&tier=${tier}&pose=${pose}`, { waitUntil: 'networkidle' })
      await page.waitForFunction(() => Number(document.querySelector('[data-testid="gallery-canvas"]')?.dataset.frames || 0) > 20)
      await page.waitForTimeout(400)
      await page.screenshot({ path: path.join(outDir, `${phone ? 'phone-' : ''}tier-${tier}.png`) })
    }
  } finally {
    await browser.close()
    child.kill('SIGTERM')
  }
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exit(1)
  }
  console.log(`gallery shots in ${path.relative(root, outDir)}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
