import { showcase } from './showcase.mjs'
/**
 * Phone-sized playtest of the built site.
 *
 * Serves `vite preview`, drives Chromium at 390×844, and writes
 * playtest/shots plus playtest/contact-sheet.png.
 *
 * A fresh game opens on the inn-name modal. The script hangs the sign
 * ("The Last Lantern") before the first screenshot so the street is visible.
 * That setup is not one of the labelled shots.
 *
 * Failures: any console error, uncaught page error, or failed network
 * request (connection failure or HTTP status >= 400). Console warnings are
 * recorded in the summary and do not fail the run.
 *
 * Allow-list: nothing. Add an entry here only with a reason, and mention it
 * in docs/STATUS.md.
 *
 * @type {{ urlIncludes: string, reason: string }[]}
 */
const ALLOW = []

import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { VIEWPORTS } from './screens.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'playtest')
const shotDir = path.join(outDir, 'shots')
const port = Number(process.env.PLAYTEST_PORT || 4173)
const viewport = { width: 390, height: 844 }
const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'

const STEPS = [
  ['loaded', 'Loaded'],
  ['drag-left', 'Drag left'],
  ['drag-right', 'Drag right'],
  ['party', 'Party sent'],
  ['night', 'Night'],
  ['noon', 'Noon'],
  ['dress', 'Dressed'],
  ['kit', 'Kit panel'],
]

function allowed(url) {
  return ALLOW.find((item) => url.includes(item.urlIncludes))
}

function readBase() {
  return readFile(path.join(root, 'vite.config.ts'), 'utf8').then((text) => {
    const match = text.match(/base:\s*'([^']+)'/)
    if (!match) throw new Error('vite.config.ts has no base')
    return match[1].endsWith('/') ? match[1] : `${match[1]}/`
  })
}

function startPreview() {
  const vite = path.join(root, 'node_modules', '.bin', 'vite')
  const child = spawn(vite, ['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  child.stdout.on('data', (chunk) => { log += chunk })
  child.stderr.on('data', (chunk) => { log += chunk })
  child.log = () => log
  return child
}

async function waitForServer(url, child) {
  const deadline = Date.now() + 30_000
  let last = 'no response'
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`vite preview exited ${child.exitCode}\n${child.log()}`)
    try {
      const response = await fetch(url)
      if (response.ok) return
      last = `HTTP ${response.status}`
    } catch (error) {
      last = error instanceof Error ? error.message : String(error)
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error(`preview did not start (${last})\n${child.log()}`)
}

function watch(page, problems, warnings) {
  page.on('console', (message) => {
    const text = `${message.type()}: ${message.text()}`
    if (message.type() === 'error') problems.push(`console ${text}`)
    else if (message.type() === 'warning') warnings.push(text)
  })
  page.on('pageerror', (error) => {
    problems.push(`page error: ${error.message}`)
  })
  page.on('requestfailed', (request) => {
    const url = request.url()
    if (allowed(url)) return
    const reason = request.failure()?.errorText ?? 'failed'
    problems.push(`request failed: ${request.method()} ${url} (${reason})`)
  })
  page.on('response', (response) => {
    if (response.status() < 400) return
    const url = response.url()
    if (allowed(url)) return
    problems.push(`HTTP ${response.status()} ${url}`)
  })
}

async function cam(page) {
  const value = await page.locator('[data-testid="street-canvas"]').getAttribute('data-cam')
  const number = Number(value)
  if (!Number.isFinite(number)) throw new Error('street camera is not ready')
  return number
}

async function settle(page, before) {
  // Damping is per frame. A slow CI frame rate coasts for longer, so accept
  // a small remaining drift after the camera has clearly moved.
  const started = Date.now()
  let previous = before
  let stable = 0
  let latest = before
  while (Date.now() - started < 5000) {
    const raw = await page.locator('[data-testid="street-canvas"]').getAttribute('data-cam')
    latest = Number(raw)
    if (!Number.isFinite(latest)) throw new Error('street camera is not ready')
    if (Math.abs(latest - previous) < 0.02) {
      stable += 1
      if (stable >= 3 && Math.abs(latest - before) >= 0.4) return latest
    } else {
      stable = 0
    }
    previous = latest
    await page.waitForTimeout(100)
  }
  if (Math.abs(latest - before) < 0.4) {
    throw new Error(`drag did not move the street (${before} -> ${latest})`)
  }
  return latest
}

async function drag(page, direction) {
  const canvas = page.locator('[data-testid="street-canvas"]')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('street canvas has no box')
  const y = box.y + box.height * 0.45
  const from = direction === 'left' ? box.x + box.width * 0.78 : box.x + box.width * 0.22
  const to = direction === 'left' ? box.x + box.width * 0.22 : box.x + box.width * 0.78
  await page.mouse.move(from, y)
  await page.mouse.down()
  await page.mouse.move(to, y, { steps: 18 })
  await page.mouse.up()
}

const SHOT_TIMEOUT = Number(process.env.PLAYTEST_SHOT_TIMEOUT ?? 60_000)
const ACTION_TIMEOUT = Number(process.env.PLAYTEST_ACTION_TIMEOUT ?? 60_000)

async function shot(page, file) {
  await mkdir(shotDir, { recursive: true })
  const target = path.join(shotDir, file)
  // CI renders WebGL in software at about one frame a second (less with the baked street), and a
  // screenshot waits on several frames, so it gets more time than the 20 s default for other steps.
  await page.screenshot({ path: target, animations: 'disabled', timeout: SHOT_TIMEOUT })
  return target
}

async function runMode(browser, origin, mode, results) {
  const label = 'HD-2D'
  // PLAYTEST_QUERY adds page flags to both runs, e.g. PLAYTEST_QUERY=figures=sculpt.
  const extra = process.env.PLAYTEST_QUERY ? `&${process.env.PLAYTEST_QUERY}` : ''
  const query = '?dev=1' + extra
  const context = await browser.newContext({
    viewport,
    userAgent,
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  })
  const page = await context.newPage()
  // CI's software GL draws the baked street at ~0.5-1 fps, so one frame can hold the main thread for seconds
  // and a click (which waits for the element to be stable across frames) needs more than 20 s now and then.
  page.setDefaultTimeout(ACTION_TIMEOUT)
  const problems = []
  const warnings = []
  watch(page, problems, warnings)
  const shots = []

  const record = async (id, title, fn) => {
    const name = `${mode}-${id}`
    try {
      const file = await fn()
      const trouble = problems.splice(0, problems.length)
      if (trouble.length) throw new Error(trouble.join('\n'))
      results.push({ mode: label, id, title, ok: true, file, warnings: warnings.splice(0, warnings.length) })
      shots.push({ title: `${label} · ${title}`, file, ok: true })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      let file
      try {
        file = await shot(page, `${mode}-${id}-fail.png`)
      } catch {
        file = undefined
      }
      results.push({ mode: label, id, title, ok: false, detail, file, warnings: warnings.splice(0, warnings.length) })
      shots.push({ title: `${label} · ${title}`, file, ok: false, detail })
      throw error
    }
  }

  try {
    await page.goto(`${origin}${query}`, { waitUntil: 'networkidle' })
    await page.locator('.welcome-cat').waitFor({state:'visible'})
    await shot(page, 'welcome.png')
    await page.locator('[data-testid="inn-name"]').fill('The Last Lantern')
    await page.locator('[data-testid="hang-sign"]').click()
    await page.locator('[data-testid="inn-name"]').waitFor({ state: 'hidden' })
    await page.waitForFunction(() => {
      const canvas = document.querySelector('[data-testid="street-canvas"]')
      if (!canvas) return false
      const frames = Number(canvas.getAttribute('data-frames') || '0')
      return frames >= 3 && canvas.getAttribute('data-art') === 'ready'
    })

    // Diagnostics for slow runners (CI): frame rate and baked-model loading as the first shot is taken.
    if (mode !== '2d') {
      const t0 = Date.now()
      const frames = async () => Number(await page.locator('[data-testid="street-canvas"]').getAttribute('data-frames', { timeout: 15_000 }))
      try {
        for (let i = 0; i < 4; i++) {
          const a = await frames()
          await page.waitForTimeout(2000)
          const b = await frames()
          const art = await page.evaluate(() => document.documentElement.dataset.streetArt ?? 'none', undefined).catch(() => 'no answer')
          console.log(`[diag] ${mode} t+${((Date.now() - t0) / 1000).toFixed(1)}s fps ${((b - a) / 2).toFixed(2)} art ${art}`)
        }
      } catch (error) {
        console.log(`[diag] ${mode} page stopped answering after ${((Date.now() - t0) / 1000).toFixed(1)}s: ${error instanceof Error ? error.message.split('\n')[0] : error}`)
      }
    }

    await record('loaded', 'Loaded', async () => {
      const box = await page.locator('[data-testid="street-canvas"]').boundingBox()
      if (!box || box.width < 100 || box.height < 100) throw new Error('street canvas is not on screen')
      // The UI fonts are bundled; if an import goes missing the page silently falls back to Times.
      const fonts = await page.evaluate(async () => {
        await document.fonts.load('570 16px "Bitter Variable"')
        await document.fonts.ready
        return ['570 16px "Bitter Variable"', '650 16px "Nunito Variable"', '700 16px "Pixelify Sans"'].filter((f) => !document.fonts.check(f) || ![...document.fonts].some((face) => f.includes(face.family.replace(/"/g, '')) && face.status === 'loaded'))
      })
      if (fonts.length) throw new Error(`UI fonts not loaded: ${fonts.join(', ')} (check the @fontsource imports in src/main.ts)`)
      if (mode === 'hd2d') {
        // Rotate and unfold the same session. Keep the original contact-sheet
        // dimensions and save additional crops in the downloadable shots.
        const before = await cam(page)
        await page.waitForFunction(()=>document.querySelector('.pudding canvas')?.dataset.frame !== undefined)
        const cat=page.locator('.pudding')
        if(!await cat.evaluate(el=>el.clientWidth>=85 && el.querySelector('canvas').width===48 && getComputedStyle(el.querySelector('canvas')).imageRendering==='pixelated'))
          throw Error('Pudding is too small at phone scale')
        await cat.click()
        await page.locator('[data-testid="settings"]').click()
        const settings=page.locator('dialog.preferences')
        await settings.getByLabel('Increase UI scale').click()
        if(await settings.locator('output').textContent()!=='105%') throw Error('Scale did not increase')
        await shot(page,'settings.png')
        await settings.getByRole('button',{name:'Reset UI scale',exact:true}).click()
        await settings.getByRole('button',{name:'Done',exact:true}).click()
        if(await page.evaluate(()=>localStorage.getItem('tin-shield-ui-scale'))!=='100') throw Error('UI scale did not reset')
        const phones = VIEWPORTS.filter(v => /^(iphone18|duo-|fold8)/.test(v.id))
        const sizes = [...phones, { id: 'narrow', width: 320, height: 810 },
          { id: 'landscape', width: 844, height: 390 }, { id: 'reset', ...viewport }]
        for (const { id, width, height } of sizes) {
          await page.setViewportSize({ width, height })
          await page.waitForFunction(() => {
            const el = document.querySelector('[data-testid="street-canvas"]')
            if (!el?.clientHeight || !el.height) return false
            return Math.abs(el.width / el.height - el.clientWidth / el.clientHeight) < 0.025
          }, undefined, { timeout: ACTION_TIMEOUT })
          if (await cam(page) !== before) throw new Error('Camera moved on resize')
          const overflow = await page.evaluate(() => {
            const visible = [...document.querySelectorAll('.street-hud > *, .tabs .tab, .street-pane')]
            return visible.filter(n => {
              const r = n.getBoundingClientRect()
              return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
            }).map(n => n.className)
          })
          if (overflow.length) throw new Error(`${id} outside viewport: ${overflow.join(', ')}`)
          const locked=await page.evaluate(()=>{
            const s=document.querySelector('.sheet-scroll')
            return getComputedStyle(s).overflowX==='hidden' && getComputedStyle(s.closest('.sheet')).touchAction.includes('pan-y') &&
              [...document.querySelectorAll('.plot-strip')].every(row=>row.scrollWidth<=row.clientWidth+1)
          })
          if(!locked) throw Error(id+' horizontal menu overflow')
          if (id !== 'reset') await shot(page, `hd2d-${id}-${width}x${height}.png`)
        }
      }
      return shot(page, `${mode}-01-loaded.png`)
    })

    await record('drag-left', 'Drag left', async () => {
      const before = await cam(page)
      await drag(page, 'left')
      await settle(page, before)
      if (mode === 'hd2d') {
        const scene = await page.locator('[data-testid="street-canvas"]').getAttribute('data-scene')
        const expected = (await cam(page)) > before ? 'tavern' : 'guild'
        if (scene !== expected) throw new Error(`Expected ${expected}, got ${scene}`)
      }
      return shot(page, `${mode}-02-drag-left.png`)
    })

    await record('drag-right', 'Drag right', async () => {
      const before = await cam(page)
      await drag(page, 'right')
      await settle(page, before)
      if (mode === 'hd2d') {
        const scene = await page.locator('[data-testid="street-canvas"]').getAttribute('data-scene')
        const expected = (await cam(page)) > before ? 'tavern' : 'guild'
        if (scene !== expected) throw new Error(`Expected ${expected}, got ${scene}`)
      }
      return shot(page, `${mode}-03-drag-right.png`)
    })

    await record('party', 'Party sent', async () => {
      await page.locator('[data-testid="tab-expeditions"]').click()
      await page.locator('[data-testid="party-hero"]').first().check()
      await page.locator('[data-testid="send-party"]').click()
      await page.locator('[data-testid="party-card"]').waitFor()
      // The live dungeon window opens in the street dock and draws on its own canvas.
      await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="dungeon-canvas"]')
        const pages = (document.documentElement.dataset.streetArt ?? '').split(' ')
        return Number(canvas?.getAttribute('data-frames') || '0') >= 3 &&
          ['pair','folk','foes','depths'].every(id=>pages.includes(id))
      })
      if(await page.evaluate(()=>{
        const cat=document.querySelector('.pudding').getBoundingClientRect()
        const arrow=document.querySelector('.pan.right').getBoundingClientRect()
        return cat.right>arrow.left && cat.bottom>arrow.top && cat.top<arrow.bottom
      })) throw Error('Pudding covers the right street arrow')
      return shot(page, `${mode}-04-party.png`)
    })

    await record('night', 'Night', async () => {
      await page.locator('[data-testid="debug-toggle"]').click()
      await page.locator('[data-testid="debug-night"]').click()
      await page.locator('[data-testid="clock"]').filter({ hasText: '20:' }).waitFor()
      return shot(page, `${mode}-05-night.png`)
    })

    await record('noon', 'Noon', async () => {
      await page.locator('[data-testid="debug-noon"]').click()
      await page.locator('[data-testid="clock"]').filter({ hasText: '12:' }).waitFor()
      return shot(page, `${mode}-06-noon.png`)
    })

    await record('dress', 'Dressed', async () => {
      await page.locator('[data-testid="debug-dress"]').scrollIntoViewIfNeeded()
      await page.locator('[data-testid="debug-dress"]').click()
      await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="street-canvas"]')
        return Number(canvas?.getAttribute('data-frames') || '0') > 0
      })
      return shot(page, `${mode}-07-dress.png`)
    })

    await record('kit', 'Kit panel', async () => {
      await page.locator('[data-testid="tab-heroes"]').click()
      await page.locator('[data-testid="hero-row"]').first().click()
      const portraits=new Set()
      const names=await page.locator('.wardrobe button').allTextContents()
      for(const name of [...names.slice(1),names[0]]) {
        const outfit=page.locator('.wardrobe').getByRole('button',{name,exact:true})
        await outfit.click()
        if(await outfit.getAttribute('aria-pressed')!=='true') throw Error('Outfit selection failed: '+name)
        portraits.add(await page.locator('.hero-stage canvas').evaluate(c=>c.toDataURL()))
      }
      if(portraits.size!==4) throw Error('Expected four distinct hero outfits')
      await page.locator('[data-testid="kit-weapon"]').waitFor()
      await page.locator('[data-testid="kit-weapon"]').scrollIntoViewIfNeeded()
      return shot(page, `${mode}-08-kit.png`)
    })
    if (mode === 'hd2d') {
      await page.goto(origin + '?showcase', { waitUntil: 'networkidle' })
      const beforeSave = await page.evaluate(() => localStorage.getItem('tin-shield-save-v1'))
      const surface = page.locator('[data-testid="street-canvas"]')
      for (const id of ['guild', 'square', 'west', 'square', 'guild', 'tavern', 'alchemist', 'canal', 'forge', 'market', 'shrine', 'gate', 'east']) {
        const from = await surface.getAttribute('data-scene')
        if (from !== id && (id !== 'guild' || from === 'square')) {
          await drag(page, id === 'west' || id === 'square' && from === 'guild' ? 'right' : 'left')
        }
        await page.waitForFunction(scene => {
          const el = document.querySelector('[data-testid="street-canvas"]')
          return el?.dataset.scene === scene && el.dataset.glide === 'still' && Number(el.dataset.frames) >= 4
        }, id, { timeout: ACTION_TIMEOUT })
        await shot(page, `hd2d-tour-${id}${id === 'guild' && from === 'square' ? '-return' : ''}.png`)
        console.log('[tour]', id, await surface.getAttribute('data-tris'))
      }
      await page.locator('[data-testid="tab-street"]').click()
      const smith = page.locator('[data-testid="plot-forge"]')
      await smith.click()
      await page.locator('summary.kit-tier').first().click()
      const bow = page.getByText('Scrap bow ·', { exact: false }).first()
      await bow.waitFor({ state: 'visible' })
      await smith.click()
      await bow.waitFor({ state: 'visible' })
      await bow.scrollIntoViewIfNeeded()
      await shot(page, 'hd2d-forge-weapons.png')
      await page.locator('[data-testid="tab-pedia"]').click()
      await page.getByText('Field notes', {exact:false}).first().waitFor()
      await page.locator('[data-testid="tab-street"]').click()
      await page.locator('[data-testid="plot-guild"]').click()
      const inside=page.locator('summary').filter({hasText:'Steward'}).first()
      await inside.click()
      await page.locator('.room canvas[data-art=ready]').first().waitFor({state:'visible'})
      await page.getByRole('button',{name:/Station .*rank/}).first().click()
      const release=page.getByRole('button',{name:/Release /}).first()
      await inside.evaluate(node => node.scrollIntoView({block:'start'}))
      await shot(page,'steward.png')
      await release.click()
      await page.locator('[data-testid="tab-heroes"]').click()
      await page.locator('[data-testid="hero-row"]').first().click()
      await page.locator('summary').filter({hasText:'Training'}).first().click()
      await page.getByText('Evade',{exact:true}).first().evaluate(node => node.scrollIntoView({block:'start'}))
      await shot(page,'training.png')
      if (beforeSave !== await page.evaluate(() => localStorage.getItem('tin-shield-save-v1'))) {
        throw new Error('Showcase changed the stored game')
      }
      // A disposable save exercises the actual West Gate entry and encounter journal.
      await page.evaluate(()=>{
        const key='tin-shield-save-v1'
        const blob=JSON.parse(localStorage.getItem(key))
        const s=blob.state
        s.onboard='done'
        s.heroes[0].species='drake'
        s.heroes[0].status='home'
        s.heroes[0].restUntil=0
        s.heroes.push({...s.heroes[0],id:'tour-scout',species:'elf',name:'Fen',shortName:'Fen',outfit:1})
        s.parties=[]
        s.orders=[]
        s.flags.returnedOnce=true
        s.flags.bellDismissed=true
        blob.savedAt=Date.now()
        localStorage.setItem(key,JSON.stringify(blob))
      })
      await page.goto(origin,{waitUntil:'networkidle'})
      await page.locator('[data-testid="tab-expeditions"]').click()
      await page.locator('[data-board=west]').click()
      await page.locator('summary').filter({hasText:'Clover Downs'}).click()
      const clover = page.locator('details').filter({has:page.locator('summary').filter({hasText:'Clover Downs'})})
      await clover.getByRole('button',{name:/Send .* · /}).first().click()
      await page.locator('.west-travel').waitFor({state:'visible'})
      await page.locator('[data-testid=west-quest] .foe').waitFor({state:'visible'})
      await page.locator('[data-testid=west-quest] canvas[data-art=ready]').waitFor({state:'visible'})
      await shot(page,'west-request.png')
      // Keep the road quest running while a different hero enters the Cellars.
      await page.locator('[data-board=runs]').click()
      await page.getByTestId('party-hero').first().check()
      await page.getByTestId('send-party').click()
      const tabs=page.getByTestId('dungeon-tab')
      await tabs.first().click()
      await page.locator('.dungeon-view').waitFor({state:'visible'})
      await page.getByRole('tab',{name:/Watch West Gate/}).click()
      await page.getByTestId('west-quest').waitFor({state:'visible'})
      await page.waitForFunction(()=>{
        const cat=document.querySelector('.pudding').getBoundingClientRect()
        const dock=document.querySelector('.dungeon-panel').getBoundingClientRect()
        return cat.top>=dock.bottom
      })
      await shot(page,'west-and-party.png')
      await page.locator('[data-testid="tab-pedia"]').click()
      await page.locator('summary').filter({hasText:'Thistle hare'}).first().click()
      await page.locator('.folio .pasture .foe').first().waitFor({state:'visible'})

      if (problems.length) throw new Error(problems.join('\n'))
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    if (!results.some((item) => item.mode === label && !item.ok)) {
      results.push({ mode: label, id: 'aborted', title: 'Aborted', ok: false, detail })
    }
  } finally {
    await context.close()
  }
  return shots
}

function escapeHtml(value) {
  return value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char)
}

async function contactSheet(browser, groups) {
  const sections = groups.map((group) => {
    const figures = group.shots.map((item) => {
      const caption = `${escapeHtml(item.title)}${item.ok ? '' : ' — fail'}`
      const image = item.file
        ? `<img src="${escapeHtml(path.relative(outDir, item.file))}" alt="${escapeHtml(item.title)}">`
        : '<div class="missing">no shot</div>'
      return `<figure class="${item.ok ? 'pass' : 'fail'}">${image}<figcaption>${caption}</figcaption></figure>`
    }).join('')
    return `<section><h2>${escapeHtml(group.label)}</h2><div class="row">${figures}</div></section>`
  }).join('')
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Guild Street playtest</title>
  <style>
    body { margin: 0; background: #100e0c; color: #f3eadf; font: 14px/1.3 "Avenir Next", "Segoe UI", sans-serif; }
    h1 { margin: 18px 18px 0; font-size: 18px; letter-spacing: 0.04em; }
    h2 { margin: 0 0 8px; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: #e4a54b; }
    section { padding: 16px 18px 4px; }
    .row { display: flex; gap: 12px; align-items: flex-start; }
    figure { margin: 0; width: 168px; }
    img, .missing { width: 168px; height: 364px; object-fit: cover; object-position: top; background: #1b1815; border: 1px solid #3d342c; display: block; }
    .missing { display: grid; place-items: center; color: #7e7366; }
    figcaption { margin-top: 6px; font-size: 12px; }
    .fail figcaption { color: #ffb4a8; }
  </style>
</head>
<body>
  <h1>Guild Street playtest</h1>
  ${sections}
</body>
</html>`
  const htmlPath = path.join(outDir, 'sheet.html')
  await writeFile(htmlPath, html)
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  await page.goto(pathToFileURL(htmlPath), { waitUntil: 'networkidle' })
  const sheet = path.join(outDir, 'contact-sheet.png')
  await page.screenshot({ path: sheet, fullPage: true })
  await context.close()
  return sheet
}

function pathToFileURL(file) {
  const href = path.resolve(file).split(path.sep).join('/')
  return `file://${href.startsWith('/') ? '' : '/'}${href}`
}

async function writeSummary(results) {
  const run = process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : ''
  const lines = [
    '## Playtest',
    '',
    run
      ? `Contact sheet: [\`playtest/contact-sheet.png\`](${run}) in the \`playtest\` artifact.`
      : 'Contact sheet: `playtest/contact-sheet.png` in the `playtest` artifact.',
    '',
    '| Renderer | Step | Result |',
    '| --- | --- | --- |',
  ]
  for (const mode of ['HD-2D']) {
    for (const [id, title] of STEPS) {
      const hit = results.find((item) => item.mode === mode && item.id === id)
      const result = !hit ? 'not run' : hit.ok ? 'pass' : 'fail'
      lines.push(`| ${mode} | ${title} | ${result} |`)
    }
  }
  const notes = results.filter((item) => !item.ok || item.id === 'aborted' || (item.warnings && item.warnings.length))
  if (notes.length) {
    lines.push('', '### Notes', '')
    for (const item of notes) {
      if (item.detail) lines.push(`- ${item.mode} ${item.title}: ${item.detail.split('\n')[0]}`)
      for (const warning of item.warnings ?? []) lines.push(`- warning (${item.mode} ${item.title}): ${warning}`)
    }
  }
  if (ALLOW.length) {
    lines.push('', '### Allow-list', '')
    for (const item of ALLOW) lines.push(`- \`${item.urlIncludes}\` — ${item.reason}`)
  } else {
    lines.push('', 'No network or console failures are allow-listed.')
  }
  const markdown = `${lines.join('\n')}\n`
  await writeFile(path.join(outDir, 'summary.md'), markdown)
  await writeFile(path.join(outDir, 'summary.json'), JSON.stringify({ results, allow: ALLOW }, null, 2))
  return markdown
}

async function main() {
  await mkdir(shotDir, { recursive: true })
  const base = await readBase()
  const origin = `http://127.0.0.1:${port}${base}`
  const preview = startPreview()
  const results = []
  const groups = []
  let browser
  try {
    await waitForServer(origin, preview)
    browser = await chromium.launch({
      // PLAYTEST_CHROME points at a local Chromium when Playwright's own download is not reachable.
      executablePath: process.env.PLAYTEST_CHROME || undefined,
      args: ['--use-angle=swiftshader', '--use-gl=angle', '--ignore-gpu-blocklist', '--enable-webgl'],
    })
    for (const mode of ['hd2d']) {
      const shots = await runMode(browser, origin, mode, results)
      groups.push({ label: 'HD-2D', shots })
    }
    if (!results.some(item => !item.ok)) {
      const frames = ['welcome', 'hd2d-tour-guild', 'hd2d-tour-canal', 'hd2d-tour-forge', 'hd2d-tour-alchemist', 'steward', 'training', 'west-request']
      groups.push({ label: 'Kesh and the west road', shots: frames.map(name => ({
        title: name, file: path.join(shotDir, name + '.png'), ok: true,
      })) })
    }
    await contactSheet(browser, groups)
    if (!results.some(item => !item.ok)) {
      const file = path.join(shotDir, 'Kesh.html')
      await showcase(file)
      const offline = await browser.newContext({ viewport, offline: true })
      const tab = await offline.newPage()
      const errors = []
      tab.on('pageerror', e => { console.error(e.message); errors.push(e.message) })
      tab.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
      try {
        await tab.goto(pathToFileURL(file))
        await tab.waitForFunction(() => {
          const c = document.querySelector('[data-testid="street-canvas"]')
          const pages = (document.documentElement.dataset.streetArt ?? '').split(' ')
          return c?.dataset.scene === 'guild' && Number(c.dataset.frames) > 4 && ['hall','chapel','wares','mill','quay','vista','pair','folk','materials'].every(id=>pages.includes(id))
        }, undefined, { timeout: ACTION_TIMEOUT })
        if (errors.length) throw new Error(errors.join('\n'))
        await shot(tab, 'Kesh-offline.png')
      } finally {
        await offline.close()
      }
    }
  } finally {
    if (browser) await browser.close()
    preview.kill('SIGTERM')
    await writeSummary(results)
  }
  const failed = results.some((item) => !item.ok) || results.length < STEPS.length
  if (failed) {
    console.error(await readFile(path.join(outDir, 'summary.md'), 'utf8'))
    process.exit(1)
  }
  console.log(`playtest passed: ${path.join('playtest', 'contact-sheet.png')}`)
}

main().catch(async (error) => {
  console.error(error)
  process.exit(1)
})
