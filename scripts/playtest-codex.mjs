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
const base = 'https://kesh.test/tin-shield/codex/'
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.route(base + '**', (r) =>
    r.fulfill({
      path: resolve(
        process.env.CODEX_DIR || 'dist/codex',
        r.request().url().slice(base.length) || 'index.html',
      ),
    }),
  )
  await p.goto(base)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForSelector('nav [aria-pressed=true]')
  for (const [width, height] of [
    [320, 568],
    [430, 932],
    [932, 430],
    [375, 667],
    [844, 390],
    [1114, 720],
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
  await p.tap('#play')
  assert.equal(await p.textContent('#play'), 'Play')
  const snapshot = () => p.evaluate(() => document.querySelector('canvas').toDataURL())
  const still = await snapshot()
  await p.tap('#original')
  assert.equal((await snapshot()) === still, false)
  await p.tap('#original')
  assert.equal((await snapshot()) === still, true)
  await p.waitForTimeout(180)
  assert.equal((await snapshot()) === still, true)
  await p.tap('#step')
  assert.equal((await snapshot()) === still, false)
  await p.tap('#speed')
  assert.equal(await p.getAttribute('#speed', 'aria-pressed'), 'true')
  await p.tap('#speed')
  await p.tap('#play')
  for (let i = 0; i < 5; i++) {
    await p.locator('nav button').nth(i).tap()
    assert.equal(
      await p.textContent('nav [aria-pressed=true]'),
      ['Idle', 'Walk', 'Mine', 'Carry', 'Hoist'][i],
    )
    assert.equal(await p.getAttribute('#cycle', 'aria-pressed'), 'false')
  }
  await p.tap('#cycle')
  assert.equal(await p.getAttribute('#cycle', 'aria-pressed'), 'true')
  await p.locator('nav button').nth(2).tap()
  for (let k = 0; k < 3; k++) {
    await p.locator('#size button').nth(k).tap()
    await p.waitForTimeout(400)
    const stats = await p.evaluate(async () => {
      const times = []
      await new Promise((done) => {
        function sample(now) {
          times.push(now)
          if (now - times[0] < 5000) requestAnimationFrame(sample)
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
    console.log('Codex', [1, 7, 25][k], stats)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
