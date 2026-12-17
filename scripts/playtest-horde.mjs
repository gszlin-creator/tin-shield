import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
const errors = []
try {
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [320, 690],
    [860, 540],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, offline: true, reducedMotion: 'reduce' })
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.route('https://kesh.test/', (route) =>
      route.fulfill({ path: resolve('playtest/Tin-Shield.html'), contentType: 'text/html' }),
    )
    await p.clock.setFixedTime(new Date('2026-01-01T00:00:00Z'))
    let seconds = 0
    async function advance(n) {
      seconds += n
      await p.clock.setFixedTime(new Date(Date.UTC(2026, 0, 1) + seconds * 1000))
      await p.waitForTimeout(320)
    }
    await p.goto('https://kesh.test/')
    const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('goblins-tribe-v1')).tribe)
    const tap = async (id) =>
      p
        .locator((id.startsWith('tab') ? 'nav ' : '') + '[data-id="' + id + '"]')
        .first()
        .click()
    await p.waitForSelector('.window.articulated canvas')
    assert.equal((await read()).pop, 1)
    await advance(6)
    assert.equal((await read()).pop, 2)
    await tap('tab1')
    await tap('plus0')
    await advance(16)
    await tap('recruit')
    await tap('amount600')
    await tap('plus0')
    await tap('page2')
    await tap('line1')
    await tap('tab0')
    await p.waitForSelector('[data-body="5"] canvas')
    await tap('zone1')
    assert.equal((await read()).zone, 1)
    await tap('tab3')
    await tap('page2')
    await tap('display0')
    assert.equal((await read()).shrine[0], 0)
    await p.reload()
    assert.equal((await read()).formation, 1)
    await advance(7200)
    assert.ok((await read()).gold > 100)
    await tap('dismiss')
    await tap('tab4')
    await tap('page2')
    p.once('dialog', (d) => d.accept())
    await tap('reset')
    assert.equal((await read()).pop, 1)
    assert.deepEqual(errors, [])
    console.log(width, 'offline campaign passed')
    await p.close()
  }
} finally {
  await browser.close()
}
