import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  offline: true,
})
const base = 'https://kesh.test/tin-shield/den-lab/'
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.route(base + '**', (r) =>
    r.fulfill({
      path: resolve(
        process.env.DEN_DIR || 'dist/den-lab',
        r.request().url().slice(base.length) || 'index.html',
      ),
    }),
  )
  await p.goto(base)
  await p.waitForSelector('main[data-mode="0"]')
  for (const [width, height] of [
    [320, 568],
    [430, 932],
    [932, 430],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(120)
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight &&
          [...document.querySelectorAll('button')].every((b) => b.offsetHeight >= 44),
      ),
      width + ' layout',
    )
  }
  await p.tap('#build')
  await p.waitForTimeout(2800)
  await p.tap('#pause')
  assert.equal(await p.textContent('#pause'), 'Play')
  const snapshot = () => p.evaluate(() => document.querySelector('canvas').toDataURL().slice(-25000))
  const still = await snapshot()
  await p.waitForTimeout(150)
  assert.equal(await snapshot(), still)
  await p.tap('#pause')
  await p.waitForTimeout(500)
  assert.notEqual(await snapshot(), still)
  for (const crowd of [false, true]) {
    if (crowd) await p.tap('#crowd')
    for (let k = 0; k < 3; k++) {
      await p.locator('nav button').nth(k).tap()
      assert.equal(await p.getAttribute('main', 'data-mode'), String(k))
      assert.equal(await p.textContent('#count'), (crowd ? 25 : 7) + ' goblins')
      await p.waitForTimeout(500)
      const stats = await p.evaluate(async () => {
        const times = []
        await new Promise((done) => {
          function sample(now) {
            times.push(now)
            if (now - times[0] < 4000) requestAnimationFrame(sample)
            else done()
          }
          requestAnimationFrame(sample)
        })
        const diffs = times
          .slice(1)
          .map((v, i) => v - times[i])
          .sort((a, b) => a - b)
        return {
          fps: Math.round((1000 * diffs.length) / (times.at(-1) - times[0])),
          p95: diffs[Math.floor(diffs.length * 0.95)].toFixed(1),
          hud: document.querySelector('footer').innerText,
        }
      })
      console.log(k, stats)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
