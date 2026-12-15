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
    await tap('tab1')
    assert.equal(await p.locator('.sky').count(), 0)
    assert.equal(await p.locator('.pathList .pathRow').count(), 10)
    const shot = async (name) => {
      if (process.env.PATH_SHOTS)
        await p.screenshot({ path: '/tmp/paths' + width + name + '.png', fullPage: true })
    }
    await shot('home')
    await locked()
    const y = height * 0.58
    const card = p.locator('[data-id=jump-inspect5]')
    const start = await card.boundingBox()
    await swipe(width * 0.76, y, -width * 0.56, 4)
    assert.deepEqual(await card.boundingBox(), start)
    await locked()
    await swipe(width * 0.65, y, -32, -150)
    assert.ok((await scroll()) > 50, 'Diagonal swipe should scroll Paths vertically')
    await locked()
    await tap('jump-inspect5')
    assert.match(await p.locator('.nodeInfo').innerText(), /Clear floor 2/)
    await shot('kin')
    await tap('jump-inspect7')
    await locked()
    await tap('jump-coven')
    await shot('coven')
    await tap('jump-class2')
    await tap('jump-coven')
    await locked()
    await tap('jump-inspect0')
    await tap('jump-adventure')
    await tap('jump-class0')
    await tap('jump-spec1')
    await tap('jump-art1')
    await locked()
    await tap('jump-inspect0')
    await tap('tab2')
    await tap('select0')
    const room = p.locator('[data-id=select1]')
    await p.evaluate(() => window.scrollTo(0, 60))
    const box = await room.boundingBox()
    const target = await room.elementHandle()
    const nav = await p.locator('nav').boundingBox()
    const offset = await scroll()
    assert.ok(offset > 0)
    await send('touchStart', box.x + box.width / 2, box.y + box.height / 2)
    await p.clock.setFixedTime(new Date(103000))
    await p.waitForTimeout(350)
    assert.ok(await target.evaluate((el) => el.isConnected), 'Tick interrupted a held touch')
    assert.ok(
      await p.evaluate(() => JSON.parse(localStorage.getItem('tin-shield-solo-v1')).idle.time >= 102000),
      'Simulation stalled during touch',
    )
    await send('touchEnd')
    await p.waitForSelector('[data-id=order]')
    assert.equal(await scroll(), offset, 'Changing rooms jumped to the top')
    await swipe(width / 2, height * 0.62, 4, -125)
    const pos = await scroll()
    assert.ok(pos > offset + 40, 'Long menu did not scroll')
    await p.clock.setFixedTime(new Date(105000))
    await p.waitForTimeout(450)
    assert.equal(await scroll(), pos, 'Menu shifted after a tick')
    assert.deepEqual(await p.locator('nav').boundingBox(), nav)
    for (const n of [0, 1, 2, 3, 4]) {
      await tap('tab' + n)
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Overflow in tab ' + n,
      )
      assert.equal(await scroll(), 0)
      await swipe(width * 0.7, height * 0.44, -width * 0.48, 3)
      await locked()
      assert.equal(await scroll(), 0)
    }
    // Freeze the Cellar King just before his first signature attack.
    await p.evaluate(() => {
      const key = 'tin-shield-solo-v1'
      const save = JSON.parse(localStorage.getItem(key))
      Object.assign(save.idle, {
        zone: 4,
        front: 4,
        hp: 122,
        job: 0,
        time: Date.now(),
        turn: 2,
        guard: false,
        charge: 0,
        life: 36,
      })
      sessionStorage.boss = JSON.stringify(save)
    })
    await p.addInitScript(() => localStorage.setItem('tin-shield-solo-v1', sessionStorage.boss))
    await p.reload()
    await p.evaluate(() => document.fonts.ready)
    const intent = p.locator('.intent')
    assert.match(await intent.innerText(), /Royal crush/)
    const damage = (await intent.innerText()).match(/(\d+) damage → (\d+) braced/)
    assert.ok(damage && Number(damage[1]) > Number(damage[2]))
    const lane = await p.locator('.window').boundingBox()
    if (process.env.BRACE_SHOTS) await p.screenshot({ path: '/tmp/brace' + width + '.png', fullPage: true })
    await tap('brace')
    assert.equal(await p.locator('[data-id=brace]').isDisabled(), true)
    assert.deepEqual(await p.locator('.window').boundingBox(), lane)
    await p.clock.setFixedTime(new Date(107000))
    await p.waitForSelector('[data-id=brace]:enabled')
    assert.equal(await p.locator('.vital-hero').getAttribute('aria-valuenow'), String(36 - Number(damage[2])))
    await tap('rotation')
    await p.getByText('Global skill queue').waitFor()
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
      await tap('select0')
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
