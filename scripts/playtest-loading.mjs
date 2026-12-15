import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
const base = 'https://kesh.test/tin-shield/'
const key = 'tin-shield-solo-v1'
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true })
  p.setDefaultTimeout(4000)
  const errors = []
  const blocked = new Set(['kin-paths'])
  const bundled = (name) =>
    'data:image/webp;base64,' + readFileSync('src/watch/sheets/' + name + '.webp').toString('base64')
  const attempts = new Set()
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route(base + '**', (r) => {
    const path = new URL(r.request().url()).pathname.slice('/tin-shield/'.length)
    // Break the specialist sheet and force Stack through its PNG fallback.
    if (path.endsWith('.js')) {
      const code = readFileSync(resolve('dist', path), 'utf8')
      const body = code
        .replace(bundled('kin-paths'), 'data:image/webp;base64,AAAA')
        .replace(bundled('kin-bands'), 'data:image/webp;base64,AAAA')
      return r.fulfill({ body, contentType: 'application/javascript' })
    }
    if (path.endsWith('.png')) {
      const name = path.slice(5, -4)
      attempts.add(name)
      if (blocked.has(name)) return r.abort()
    }
    return r.fulfill({ path: resolve('dist', path || 'index.html') })
  })
  await p.clock.setFixedTime(new Date(100000))
  await p.goto(base)
  const save = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  save.idle.front = 2
  await p.addInitScript(
    ({ key, save }) => {
      if (!sessionStorage.seeded) {
        localStorage.setItem(key, JSON.stringify(save))
        sessionStorage.seeded = 'yes'
      }
    },
    { key, save },
  )
  await p.reload()
  const actor = p.locator('.actor canvas')
  const snapshot = () => actor.evaluate((c) => c.toDataURL())
  const go = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .click()
  await actor.waitFor()
  const baseSprite = await snapshot()
  await go('tab1')
  // Paths only requests specialist portraits when their class is opened.
  await go('jump-current')
  await p.waitForSelector('[data-id=jump-spec0]')
  await go('jump-inspect0')
  await go('jump-inspect5')
  await go('body5')
  await go('tab0')
  await p.waitForSelector('.window[data-body="5"] .actor canvas')
  const stack = await snapshot()
  assert.notEqual(stack, baseSprite)
  assert.equal(await p.locator('.actor .rig').isVisible(), false)
  await p.waitForFunction((img) => document.querySelector('.actor canvas').toDataURL() !== img, stack)
  await p.clock.setFixedTime(new Date(102000))
  await p.waitForSelector('.actor canvas[data-motion="shield"]')
  await p.reload()
  await p.waitForSelector('.window[data-body="5"] .actor canvas[data-motion="idle"]')
  assert.deepEqual(errors, [])
  assert.ok(attempts.has('kin-paths') && attempts.has('kin-bands'))
  blocked.add('kin-bands')
  await p.reload()
  await p.waitForSelector('.retryArt')
  blocked.delete('kin-bands')
  await p.locator('.retryArt').click()
  await p.waitForSelector('.window[data-body="5"] .actor canvas')
  assert.equal(await p.locator('.retryArt').count(), 0)
  console.log('Warden, switch to Stack, idle motion, combat and reload passed with a missing path sheet')
} finally {
  await browser.close()
}
