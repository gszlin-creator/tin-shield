import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve } from 'node:path'

const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
try {
  for (const [width, height] of [
    [390, 740],
    [320, 568],
    [430, 932],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      offline: true,
    })
    p.setDefaultTimeout(4000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const base = 'https://kesh.test/tin-shield/'
    await p.route(base + '**', (r) =>
      r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
    )
    await p.clock.setFixedTime(new Date(100000))
    await p.goto(base)
    await p.evaluate(() => document.fonts.ready)
    const client = await p.context().newCDPSession(p)
    const send = (type, x, y) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
    const swipe = async (x, y, dx, dy) => {
      await send('touchStart', x, y)
      for (let n = 1; n <= 12; n++) {
        await send('touchMove', x + (dx * n) / 12, y + (dy * n) / 12)
        await p.waitForTimeout(18)
      }
      await p.waitForTimeout(100)
      await send('touchEnd')
      await p.waitForTimeout(240)
    }
    const tap = (id) =>
      p
        .locator('[data-id="' + id + '"]')
        .first()
        .tap()
    const scroll = () => p.evaluate(() => scrollY)
    const locked = async () => {
      assert.ok(
        await p.evaluate(
          () =>
            scrollX === 0 &&
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('main button,nav button,header button')].every((el) => {
              const rect = el.getBoundingClientRect()
              return rect.width === 0 || (rect.left >= -1 && rect.right <= innerWidth + 1)
            }),
        ),
        'A control escaped the screen at ' + width,
      )
    }
    await locked()
    await tap('explain0')
    assert.equal(await p.locator('nav [aria-current]').getAttribute('data-id'),'tab1')
    await tap('returnHere')
    await tap('settings')
    await tap('quietPip')
    await p.reload()
    await p.evaluate(()=>document.fonts.ready)
    assert.equal(await p.locator('.pipNote').count(),0)
    await tap('settings')
    await tap('quietPip')
    p.once('dialog',d=>d.dismiss())
    await tap('reset')
    assert.equal(await p.locator('.pipNote').count(),1)
    p.once('dialog',d=>d.accept())
    await tap('reset')
    await p.waitForSelector('[data-id=explain0]')
    const plan = await p.locator(".unroll small").boundingBox()
    assert.ok(plan.width >= 130 && plan.height >= 33, "Warren plan too small")
    const block = p.locator('[data-id="details"]')
    const original = await block.elementHandle()
    const before = await block.boundingBox()
    assert.ok(before.y + before.height <= (await p.locator('nav').boundingBox()).y, 'Orders behind dock')
    await p.clock.setFixedTime(new Date(102000))
    await p.waitForFunction(() => document.querySelector('[role=meter]')?.getAttribute('aria-valuenow') === '39')
    assert.equal(await p.locator('[role="meter"]').first().getAttribute('aria-valuenow'), '39')
    assert.ok(await original.evaluate((button) => button.isConnected))
    assert.equal((await block.boundingBox()).y, before.y)
    await tap('details')
    await tap('policy1')
    await tap('policy3')
    await tap('policy2')
    assert.equal(await p.locator('[data-id="policy2"]').getAttribute('aria-pressed'), 'true')
    assert.equal(await p.locator('.turn').count(), 3)
    await tap('details')
    await tap('unroll')
    await swipe(width / 2, height * 0.68, 15, -155)
    assert.ok((await scroll()) > 40)
    await locked()
    await tap('tab0')
    await tap('map')
    await swipe(width / 2, height * 0.7, -30, -170)
    const pos = await scroll()
    assert.ok(pos > 50)
    await p.clock.setFixedTime(new Date(118000))
    await p.waitForTimeout(450)
    assert.equal(await scroll(), pos)
    await locked()
    await tap('tab1')
    assert.equal(await scroll(), 0)
    await tap('hero0')
    await tap('invite0')
    await tap('appoint0')
    await locked()
    await tap('tale0')
    const council = await scroll()
    const available = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    if (available > 40) assert.ok(council > 40, 'The council should be brought into view')
    await swipe(width / 2, height * 0.38, -8, 145)
    if (available > 40)
      assert.ok((await scroll()) < council - 15, 'Fireside should scroll back to the gathering')
    else assert.ok((await p.locator('.anecdote').boundingBox()).y > 0 && (await scroll()) <= council)
    const afterSwipe = await scroll()
    await p.clock.setFixedTime(new Date(120000))
    await p.waitForTimeout(430)
    assert.equal(await scroll(), afterSwipe)
    await locked()
    await tap('tab1')
    await tap('recruit')
    await tap('plus0')
    await tap('page1')
    await tap('plus0')
    await tap('plus1')
    await tap('tab2')
    await tap('page2')
    await swipe(width / 2, height * 0.65, 12, -160)
    assert.ok((await scroll()) > 20, 'Stores should scroll vertically')
    await tap('tab2')
    await tap('job1x')
    await p.waitForSelector('[data-working] canvas[data-crew="0"]')
    await p.evaluate(() => window.scrollTo(0, 50))
    const y = await scroll()
    await tap('job2x')
    assert.equal(await scroll(), y)
    await p.clock.setFixedTime(new Date(132000))
    await p.waitForTimeout(430)
    await tap('page1')
    await tap('build0')
    await tap('existing')
    assert.ok((await scroll()) > 50)
    const pair = p.locator('.compare').first().locator('canvas')
    await p.waitForFunction(
      () =>
        document.querySelector('.compare canvas')?.getContext('2d').getImageData(150, 80, 1, 1).data[3] > 0,
    )
    assert.equal(await pair.count(), 2)
    assert.notEqual(
      await pair.first().evaluate((c) => c.toDataURL()),
      await pair.last().evaluate((c) => c.toDataURL()),
    )
    await swipe(width / 2, height * 0.58, 0, -138)
    await locked()
    await p.locator('nav [data-id="tab4"]').tap()
    assert.equal(await p.locator('.desk').count(),1)
    await p.locator('.councilTabs [data-id=library]').tap()
    assert.equal(await p.locator('[data-id="study0"]').count(), 1)
    await tap('journal')
    assert.ok(await p.locator('.history button').count())
    await tap('page0')
    for (const i of [1, 2, 0]) {
      await tap('branch' + i)
      assert.equal(await p.locator('.schools [aria-pressed=true]').getAttribute('data-id'), 'branch' + i)
      await locked()
    }
    await swipe(width / 2, height * 0.67, 0, -205)
    await locked()
    for (const tab of [3, 4, 1, 2, 0]) {
      await tap('tab' + tab)
      await locked()
      assert.equal(await scroll(), 0)
    }
    if (width === 390) {
      // Rotate across the desktop breakpoint, then resize like folding and
      // expanding a device or hiding the browser toolbar during a swipe.
      const checkBar = async () => {
        const { width: w, height: h } = p.viewportSize()
        const box = await p.locator('nav').boundingBox()
        assert.ok(
          Math.abs(box.y + box.height - (h - 6)) < 1,
          'Bottom bar detached at ' + w + '×' + h + ' ' + JSON.stringify(box),
        )
        assert.ok(Math.abs(box.x + box.width / 2 - w / 2) < 1)
        assert.ok(
          await p.locator('nav button').evaluateAll(
            (buttons) =>
              buttons.length === 5 &&
              buttons.every((b) => {
                const r = b.getBoundingClientRect()
                return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
              }),
          ),
        )
      }
      await tap('tab2')
      await tap('page1')
      for (const [w, h] of [
        [844, 390],
        [932, 430],
        [1114, 720],
        [932, 370],
        [390, 740],
      ]) {
        await p.setViewportSize({ width: w, height: h })
        await p.waitForFunction((w) => innerWidth === w, w)
        await p.evaluate(() => window.scrollTo(0, 0))
        await checkBar()
        await locked()
        const panel = await p.locator('section').boundingBox()
        await swipe(panel.x + panel.width / 2, h * 0.65, 0, -140)
        assert.ok((await scroll()) > 40, 'Menu trapped the swipe at ' + w)
        await checkBar()
        await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        await checkBar()
        const last = await p.locator('section').boundingBox()
        assert.ok(
          last.y + last.height <= (await p.locator('nav').boundingBox()).y,
          'Menu obscured by nav at ' + w,
        )
      }
      await p.setViewportSize({ width: 932, height: 430 })
      for (const tab of [1, 3, 4, 0]) {
        await tap('tab' + tab)
        await checkBar()
        assert.equal(await p.locator('nav [aria-current]').getAttribute('data-id'), 'tab' + tab)
      }
    }
    assert.deepEqual(errors, [])
    console.log(width, 'touch passed')
    await p.close()
  }
} finally {
  await browser.close()
}

// The standalone Den study also has touch controls and a landscape layout.
await import('./playtest-den.mjs')
await import('./playtest-codex.mjs')
await import('./playtest-folio.mjs')
await import('./playtest-warren.mjs')
await import('./playtest-orders.mjs')

await import('./playtest-fireside.mjs')

await import('./playtest-quay.mjs')
await import('./playtest-desk.mjs')
await import('./playtest-bracken.mjs')
await import('./playtest-wayfinding.mjs')
