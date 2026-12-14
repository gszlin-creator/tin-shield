// Screenshots the built game on every target screen, and fails if the HUD,
// the tab bar or the sheet spill off-screen.
//
//   npm run build && node scripts/viewports.mjs            # all viewports
//   VIEWPORTS=duo-outer,fold8-outer node scripts/viewports.mjs
//   QUERY='&theme=slate&font=pixel' node scripts/viewports.mjs
//
// Sizes are CSS pixels. Sources and which ones are estimates are in
// docs/VIEWPORTS.md. Output: playtest/viewports/*.png and viewports.png.
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

import { VIEWPORTS } from './screens.mjs'
export { VIEWPORTS }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const outDir = path.join(root, 'playtest', 'viewports')
const port = 4174
const origin = `http://127.0.0.1:${port}/tin-shield/`
const query = `?dev=1${process.env.QUERY ?? ''}`
const only = (process.env.VIEWPORTS ?? '').split(',').filter(Boolean)
const targets = only.length ? VIEWPORTS.filter((v) => only.includes(v.id)) : VIEWPORTS

function preview() {
  return spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore' })
}

async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error(`preview did not start at ${url}`)
}

/** Anything in the HUD, sheet or tabs that leaves the screen, plus how much street shows. */
async function audit(page) {
  return page.evaluate(() => {
    const spill = []
    for (const node of document.querySelectorAll('.street-hud *, .sheet *, .tabs *, .dungeon-dock *')) {
      if (node.closest('.plot-strip') || node.closest('[hidden]')) continue
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const scrolled = node.closest('.sheet-scroll')
      if (r.right > innerWidth + 1 || r.left < -1 || (!scrolled && r.bottom > innerHeight + 1)) spill.push(`${String(node.className || node.tagName).slice(0, 40)}`)
    }
    const pane = document.querySelector('.street-pane')?.getBoundingClientRect()
    const top = Math.max(...[...document.querySelectorAll('.street-hud, .dungeon-dock:not([hidden])')].map((n) => n.getBoundingClientRect().bottom), 0)
    const sheet = document.querySelector('.sheet')?.getBoundingClientRect()
    const wide = document.querySelector('.app')?.classList.contains('wide')
    const bottom = wide || !sheet ? (pane?.bottom ?? innerHeight) : Math.min(sheet.top, pane?.bottom ?? innerHeight)
    return { spill: [...new Set(spill)].slice(0, 6), street: Math.max(0, Math.round(bottom - top)) }
  })
}

async function run(browser, vp, shots, problems) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  const snap = async (step) => {
    await page.waitForTimeout(350)
    const file = path.join(outDir, `${vp.id}-${step}.png`)
    await page.screenshot({ path: file })
    const a = await audit(page)
    if (a.spill.length) problems.push(`${vp.label} · ${step}: off-screen ${a.spill.join(', ')}`)
    shots.push({ vp, step, file, street: a.street })
  }
  await page.goto(origin + query)
  await page.locator('[data-testid="inn-name"]').fill('The Last Lantern')
  await page.locator('[data-testid="hang-sign"]').click()
  await page.waitForFunction(() => Number(document.querySelector('[data-testid="street-canvas"]')?.getAttribute('data-frames') || 0) > 3)
  await snap('street')
  await page.locator('[data-testid="tab-expeditions"]').click()
  await page.locator('[data-testid="party-hero"]').first().check()
  await page.locator('[data-testid="send-party"]').click()
  await page.locator('[data-testid="party-card"]').waitFor()
  await page.waitForTimeout(1200)
  await snap('party')
  // Give the first hero two traits so the tap-for-effect chips show up.
  await page.evaluate(() => {
    for (const ev of ['pagehide', 'beforeunload', 'visibilitychange']) window.addEventListener(ev, (e) => e.stopImmediatePropagation(), true)
    const key = Object.keys(localStorage).find((k) => k.includes('save'))
    if (!key) return
    const save = JSON.parse(localStorage.getItem(key))
    const st = save.state ?? save
    if (st.heroes?.[0]) {
      st.heroes[0].quirks = ['ratwise', 'ratshy']
      localStorage.setItem(key, JSON.stringify(save))
    }
  })
  await page.reload()
  await page.waitForFunction(() => Number(document.querySelector('[data-testid="street-canvas"]')?.getAttribute('data-frames') || 0) > 3)
  await page.locator('[data-testid="tab-heroes"]').click()
  await page.evaluate(() => document.querySelector('.sheet-scroll .list-btn')?.click())
  await snap('hero')
  const tapped = await page.evaluate(() => {
    const chip = document.querySelector('[data-testid="trait"]')
    if (!chip) return false
    chip.scrollIntoView({ block: 'center' })
    chip.click()
    return true
  })
  if (tapped) await snap('trait')
  await page.evaluate(() => document.querySelector('[data-testid="sheet-grip"]')?.click())
  await snap('lowered')
  if (errors.length) problems.push(`${vp.label}: ${errors.slice(0, 3).join(' | ')}`)
  await context.close()
}

async function sheet(browser, shots) {
  const rows = targets.map((vp) => {
    const figs = shots.filter((s) => s.vp === vp).map((s) => {
      const scale = 300 / Math.max(s.vp.height, 1)
      const w = Math.round(s.vp.width * scale)
      return `<figure><img src="${pathToFileURL(s.file)}" style="width:${w}px;height:300px"><figcaption>${s.step} · street ${s.street}px</figcaption></figure>`
    }).join('')
    return `<section><h2>${vp.label} — ${vp.width}×${vp.height}</h2><div class="row">${figs}</div></section>`
  }).join('')
  const html = `<!DOCTYPE html><meta charset="utf-8"><style>
    body{margin:0;background:#141210;color:#eee;font:13px system-ui;padding:12px}
    h2{font-size:13px;margin:10px 0 6px;color:#e2a94b}.row{display:flex;gap:10px;flex-wrap:wrap}
    figure{margin:0}img{display:block;border:1px solid #3a332c}figcaption{font-size:11px;margin-top:3px;color:#bbb}
  </style><h1 style="font-size:16px;margin:0">Guild Street viewports ${query.replace('?dev=1', '') || ''}</h1>${rows}`
  const file = path.join(outDir, 'sheet.html')
  await writeFile(file, html)
  const page = await (await browser.newContext({ viewport: { width: 1500, height: 900 } })).newPage()
  await page.goto(pathToFileURL(file).href)
  await page.screenshot({ path: path.join(outDir, 'viewports.png'), fullPage: true })
}

async function main() {
  await mkdir(outDir, { recursive: true })
  const server = preview()
  const browser = await chromium.launch({
    executablePath: process.env.PLAYTEST_CHROME || undefined,
    args: ['--use-angle=swiftshader', '--use-gl=angle', '--ignore-gpu-blocklist', '--enable-webgl'],
  })
  const shots = []
  const problems = []
  try {
    await waitFor(origin)
    for (const vp of targets) await run(browser, vp, shots, problems)
    await sheet(browser, shots)
  } finally {
    await browser.close()
    server.kill('SIGTERM')
  }
  for (const s of shots) if (s.step === 'street') console.log(`${s.vp.id.padEnd(16)} street band ${s.street}px`)
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exitCode = 1
  } else console.log('viewports passed: playtest/viewports/viewports.png')
}

await main()
