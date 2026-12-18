import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  for (const width of [320, 390, 1280]) {
    const phone = width < 500
    const p = await browser.newPage({
      viewport: { width, height: phone ? (width === 320 ? 568 : 844) : 800 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
      offline: true,
    })
    p.setDefaultTimeout(4500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const base = 'https://kesh.test/tin-shield/'
    await p.route(base + '**', (r) =>
      r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
    )
    await p.clock.setFixedTime(new Date(100000))
    await p.goto(base)
    const key = 'goblins-tribe-v1'
    const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).tribe, key)
    const use = async (id) => {
      const b = p.locator((id.startsWith('tab') ? 'nav ' : '') + '[data-id="' + id + '"]').first()
      await b.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      if (phone) await b.tap()
      else await b.click()
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    }
    await p.evaluate(() => document.fonts.ready)
    await use('tab2')
    assert.equal(await p.locator('.riverGate').count(), 0)
    const s = await read()
    Object.assign(s, {
      front: 20,
      patrol: false,
      pop: 600,
      army: [100, 100, 150, 0, 50, 0, 20, 0],
      kin: [1, 1, 1, 1],
      rooms: [8, 1, 1, 1, 1, 1, 1, 1],
      gold: 9000,
      stock: Array(7).fill(3500),
      crew: [0, 0, 5, 0, 0, 0, 0],
    })
    s.heroes.joined.fill(true)
    s.captain = 3
    s.salvage = 500
    s.river.visits.fill(3)
    s.river.level = 4
    s.river.imports.fill(5)
    s.studies[5] = 1
    await p.addInitScript(
      ([key, s]) => {
        if (sessionStorage.once) return
        localStorage.setItem(key, JSON.stringify({ tribe: s, muted: true }))
        sessionStorage.once = 'yes'
      },
      [key, s],
    )
    await p.reload()
    const shot = async (name) => {
      await p.waitForTimeout(220)
      assert.ok(
        await p.locator('.desk').evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        'Desk overflow ' + width + name,
      )
      if (process.env.SHOTS) await p.screenshot({ path: resolve(process.env.SHOTS, width + name + '.png') })
    }
    await use('unroll')
    await use('desk0')
    await shot('today')
    await use('reach')
    for(const level of [1,2,0]){
      await use('focusMap'+level)
      const frame = await p.locator('.atlasInk.focus' + level).boundingBox()
      assert(frame.height > 160 && frame.width < width, 'Map must fill the page at a readable scale')
    }
    await use('returnHere')
    if (phone) {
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
      await swipe(150, 440, 0, -240)
      const y = await p.evaluate(() => scrollY)
      assert.ok(y > 80)
      await p.clock.setFixedTime(new Date(102000))
      await p.waitForTimeout(550)
      assert.equal(await p.evaluate(() => scrollY), y)
    }
    await use('desk1')
    await use('ruling0')
    await shot('petition')
    assert.equal((await read()).civic.votes[0], -1)
    await use('ratify0')
    await use('furnish')
    await use('party1')
    assert.equal((await read()).civic.feasts, 1)
    await use('desk2')
    await shot('orders')
    await use('hands5')
    await use('recurring')
    await use('cease')
    assert.equal((await read()).river.trip.port, 0)
    await use('desk3')
    await shot('buyers')
    await use('deliver0')
    await use('desk4')
    await use('equip0')
    await shot('fittings')
    await p.reload()
    const saved = await read()
    assert.equal(saved.civic.home, 1)
    assert.equal(saved.civic.votes[0], 0)
    assert.equal(saved.river.stamps[0], 1)
    assert.equal(saved.river.fittings[0], true)
    assert.equal(saved.river.order, null)
    assert.deepEqual(errors, [])
    console.log('Desk, petitions and river orders passed at', width)
    await p.close()
  }
} finally {
  await browser.close()
}
