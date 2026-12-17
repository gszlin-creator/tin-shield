import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  for (const width of [320, 1280]) {
    const phone = width === 320
    const p = await browser.newPage({
      viewport: { width, height: phone ? 568 : 800 },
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
    assert.equal(await p.locator('.turn').count(), 3)
    await use('order1')
    assert.match(await p.locator('.turn').first().innerText(), /Charge/)
    await use('map')
    await use('contracts')
    assert.equal(await p.locator('.contract button:disabled').count(), 3)
    const s = await read()
    Object.assign(s, {
      front: 20,
      zone: 19,
      wins: Array(20).fill(40),
      pop: 600,
      rooms: [8, 1, 1, 1, 1, 1, 1, 1],
      army: [0, 0, 0, 0, 0, 0, 550, 0],
      hp: 5100,
      enemy: 33000,
      formation: 3,
      order: -1,
      turn: 1,
    })
    await p.addInitScript(
      ([key, s]) => {
        if (!sessionStorage.getItem('loaded')) {
          localStorage.setItem(key, JSON.stringify({ tribe: s, muted: true }))
          sessionStorage.setItem('loaded', '1')
        }
      },
      [key, s],
    )
    await p.reload()
    assert.equal(await p.locator('.turn.danger').count(), 1)
    await use('tab1')
    await use('page3')
    for (const id of ['camp', 'firstJob0', 'raise7', 'dest0', 'intake', 'fill']) await use(id)
    const staffed = await read()
    assert.equal(staffed.army[0], 43)
    assert.equal(staffed.firstJob, 0)
    assert.equal(staffed.reserveFree, 1)
    assert.deepEqual(staffed.crew, [1, 1, 2, 1, 0, 0, 0])
    await p.reload()
    assert.equal((await read()).intake, true)
    await use('contracts')
    await use('trial0')
    assert.equal((await read()).contract, 0)
    await p.clock.setFixedTime(new Date(102000))
    await p.waitForTimeout(450)
    assert.equal((await read()).seals[0], 1)
    await use('contracts')
    await use('trial1')
    await use('abandon')
    assert.equal((await read()).contract, -1)
    await use('contracts')
    await use('trial2')
    await p.reload()
    assert.equal((await read()).contract, 2)
    assert.deepEqual(errors, [])
    console.log(width, 'forecast, intake, seals and reload passed')
    await p.close()
  }
} finally {
  await browser.close()
}
