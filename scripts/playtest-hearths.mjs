import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
const base = 'https://kesh.test/tin-shield/',
  key = 'tin-shield-solo-v1'
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.route(base + '**', (r) =>
    r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
  )
  await page.clock.setFixedTime(new Date(100000))
  await page.goto(base)
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
  await page.addInitScript((key) => {
    localStorage.setItem(key, sessionStorage.seed)
    performance.now = () => window.phase || 0
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => raf(() => fn(performance.now()))
  }, key)
  const go = (id) =>
    page
      .locator('[data-id="' + id + '"]')
      .first()
      .click()
  for (const [room, body] of [0, 0, 0, 5, 9, 2, 4, 10].entries()) {
    Object.assign(save.idle, {
      active: room < 3 ? room : 0,
      body,
      front: 20,
      progress: Array(20).fill(40),
      shrine: [0, 7, 5],
    })
    await page.evaluate((save) => (sessionStorage.seed = JSON.stringify(save)), save)
    await page.reload()
    await go('tab2')
    const frame = async (n) => {
      await page.evaluate((n) => (window.phase = n * 125), n)
      const canvas = page.locator('.hearth' + room + ' .actor canvas[data-frame="' + (n % 40) + '"]')
      return canvas.evaluate((c) => c.toDataURL())
    }
    const start = await frame(0)
    assert.notEqual(await frame(11), start)
    assert.equal(await frame(40), start)
  }
  await go('tab3')
  for (const n of [19, 15, 17]) {
    await go('find' + n)
    await go('display' + n)
  }
  assert.match(await page.locator('.accord').innerText(), /Wild · 3\/3/)
  await go('filter1')
  await go('find0')
  assert.match(await page.locator('.trophy').innerText(), /3 → 2/)
  await go('display0')
  assert.match(await page.locator('.accord').innerText(), /Wild · 2\/3/)
  assert.deepEqual(errors, [])
  console.log('Eight hearth loops, branch filters, replacement preview and active synergy passed')
} finally {
  await browser.close()
}
