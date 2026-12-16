import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    offline: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const root = 'https://study.test/'
  await page.route(root + '**', (r) =>
    r.fulfill({ path: resolve(process.env.FOLIO_DIR || 'dist', r.request().url().slice(root.length)) }),
  )
  await page.goto(root + 'folio/index.html')
  await page.waitForSelector('nav [aria-pressed=true]')
  const panels = page.locator('#triptych button')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [844, 390],
    [932, 430],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    for (let j = 0; j < 2; j++) {
      await page.waitForTimeout(130)
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight &&
            [...document.querySelectorAll('button:not([hidden])')].every((b) => b.offsetHeight >= 44),
        ),
        width + ' layout ' + j,
      )
      await panels.first().tap()
    }
  }
  for (let i = 0; i < 3; i++) {
    await page.locator('nav button').nth(i).tap()
    const before = await page.evaluate(() =>
      [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()),
    )
    await page.evaluate(() => {
      for (let j = 0; j < 12; j++) document.querySelector('#step').click()
    })
    assert.ok(
      await page.evaluate(
        (before) => [...document.querySelectorAll('canvas')].every((c, j) => before[j] !== c.toDataURL()),
        before,
      ),
    )
  }
  await page.tap('#slow')
  assert.equal(await page.getAttribute('#slow', 'aria-pressed'), 'true')
  await page.tap('#slow')
  await page.tap('#play')
  for (let j = 0; j < 3; j++) {
    await page.locator('#crowd button').nth(j).tap()
    assert.equal(await page.locator('#crowd [aria-pressed=true]').innerText(), ['1 Chief', '25', '100'][j])
  }
  assert.deepEqual(errors, [])
  console.log('Folio touch passed')
  if (process.env.FOLIO_BENCH) {
    const dev = await page.context().newCDPSession(page)
    for (const rate of [1, 4]) {
      await dev.send('Emulation.setCPUThrottlingRate', { rate })
      for (let i = 0; i < 3; i++) {
        await panels.nth(i).tap()
        for (let j = 0; j < 3; j++) {
          await page.locator('#crowd button').nth(j).tap()
          await page.waitForTimeout(300)
          const results = await page.evaluate(async () => {
            const times = [],
              draws = []
            const proto = CanvasRenderingContext2D.prototype,
              clear = proto.clearRect
            proto.clearRect = function (...args) {
              draws.push(performance.now())
              return clear.apply(this, args)
            }
            await new Promise((resolve) => {
              function frame(t) {
                times.push(t)
                if (t - times[0] < 3000) requestAnimationFrame(frame)
                else resolve()
              }
              requestAnimationFrame(frame)
            })
            proto.clearRect = clear
            const seconds = (times.at(-1) - times[0]) / 1000
            return [
              ((times.length - 1) / seconds).toFixed(1),
              (draws.length / seconds).toFixed(1),
              document.querySelector('output').innerText,
            ]
          })
          console.log(rate, 'ABC'[i], [1, 25, 100][j], ...results)
        }
        await panels.nth(i).tap()
      }
    }
  }
} finally {
  await browser.close()
}
