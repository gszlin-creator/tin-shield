import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  for (const width of [320, 390, 1280]) {
    const mobile = width < 600
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      isMobile: mobile,
      hasTouch: mobile,
      offline: true,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const base = 'https://kesh.test/tin-shield/'
    await page.route(base + '**', (r) =>
      r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
    )
    page.setDefaultTimeout(4500)
    await page.clock.setFixedTime(new Date(100000))
    await page.goto(base)
    await page.evaluate(() => document.fonts.ready)
    const shot = async (label) => {
      if (process.env.SHOTS)
        await page.screenshot({ path: resolve(process.env.SHOTS, width + label + '.png') })
    }
    const use = async (id) => {
      const btn = page.locator(id[0] === '.' ? id : '[data-id="' + id + '"]').first()
      if (mobile) await btn.tap()
      else await btn.click()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }
    await shot('start')
    await use('explain0')
    await page.locator('.pointed').waitFor()
    await shot('lesson')
    await use('endTour')
    await use('returnHere')
    await use('settings')
    await shot('settings')
    await use('findPage')
    await shot('directory')
    await use('indexGroup2')
    await page.locator('input').fill('recruit')
    await use('.pages button')
    assert.match(await page.locator('.way').innerText(), /Warband/)
    await use('returnHere')
    assert.match(await page.locator('.way').innerText(), /Settings/)
    await use('inspect')
    await use('.breakdown [data-id="inspect1"]')
    await use('.breakdown [data-id="inspect3"]')
    await use('.breakdown [data-id="inspect2"]')
    await use('closeRead')
    if (!mobile) {
      await page.keyboard.press('2')
      await page.keyboard.press('/')
      assert(await page.locator('dialog.indexDialog').isVisible())
      await page.keyboard.press('Escape')
    }
    await use('.way [data-id="findPage"]')
    await page.locator('input').fill('world map')
    await use('.pages button')
    for (const i of [1, 2, 3, 0]) {
      await use('focusMap' + i)
      await page.waitForTimeout(620)
      const boxes = await page
        .locator('.pin:visible')
        .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().toJSON()))
      assert.equal(boxes.length, [8, 4, 3, 3][i])
      for (const a of boxes)
        for (const b of boxes)
          if (a !== b)
            assert(
              a.right <= b.left || a.left >= b.right || a.top >= b.bottom || a.bottom <= b.top,
              'Pins overlap at ' + width + ' lens ' + i,
            )
    }
    await use('visit0')
    await shot('town')
    await use('cityTab2')
    await shot('inn')
    await use('heroes')
    await use('returnHere')
    assert.equal(await page.locator('[data-id=cityTab2]').first().getAttribute('aria-pressed'), 'true')
    await use('worldMap')
    await use('reach')
    await shot('reach')
    assert.deepEqual(errors, [])
    console.log(width, 'navigation passed')
    await page.close()
  }
} finally {
  await browser.close()
}
