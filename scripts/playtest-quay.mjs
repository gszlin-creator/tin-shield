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
    let now = 100000
    await use('tab2')
    await use('quay')
    const snap = async (name) => {
      await p.waitForTimeout(250)
      if (process.env.SHOTS) await p.screenshot({ path: resolve(process.env.SHOTS, width + name + '.png') })
    }
    await snap('landing')
    const art = new Set()
    for (let i = 0; i < 6; i++) {
      await use('port' + i)
      if (i === 0) await snap('chart')
      if (i === 2) await use('cargo1')
      if (i === 3) await use('cargo2')
      if (i === 5) await use('runs5')
      for (let j = 0; j < [1, 2, 2, 3, 1, 1][i]; j++) {
        await use('embark')
        const trip = (await read()).river.trip
        assert.equal(trip.port, i)
        if (j === 0) {
          await snap('voyage' + i)
          art.add(await p.locator('[data-crew="11"]').evaluate((c) => c.toDataURL().slice(-2500)))
        }
        if (i === 0) {
          await p.reload()
          await use('tab2')
          await use('quay')
        }
        now += trip.duration * 2000
        await p.clock.setFixedTime(new Date(now))
        await p.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).tribe.river.trip, key)
        await p.waitForSelector('[data-id="embark"]')
      }
      if (i < 4) {
        await use('riverTab2')
        await use('answer' + i * 2)
        assert.equal((await read()).river.choices[i], -1)
        if (i === 1) await snap('mail')
        await use('seal' + i * 2)
        await use('riverTab1')
        await use('pinquay' + i)
        await use('tab0')
        await use('tracked')
        await use('buildQuay')
        assert.equal((await read()).pin, null)
        if (!i) await use('nameShip2')
        assert.equal((await read()).river.level, i + 1)
        await use('riverTab0')
      }
    }
    assert.equal(art.size, 5)
    await p.reload()
    assert.deepEqual((await read()).river.visits, [1, 2, 2, 3, 1, 5])
    await use('journal')
    await use('letter3')
    assert.ok((await p.locator('.dispatch').count()) === 4)
    await use('unroll')
    await use('quay')
    assert.equal(await p.locator('.receipt').count(), 5)
    assert.equal((await read()).river.name, 2)
    await use('tab1')
    await use('page2')
    await use('ward')
    assert.ok((await read()).drills.wait)
    await use('page0')
    await use('drills')
    await snap('drills')
    const before = (await read()).army
    await use('saveRoll0')
    await use('drill0')
    await use('applyDrill')
    const reeds = (await read()).army
    assert.ok(reeds[1] && reeds[2] && !reeds[0])
    await use('follow0')
    assert.equal((await read()).destination, 8)
    await use('drill3')
    await use('applyDrill')
    await snap('court')
    await use('saveRoll0')
    await use('cancelRoll')
    await use('drill4')
    await use('applyDrill')
    assert.deepEqual((await read()).army, before)
    await use('page3')
    assert.equal(await p.locator('[data-id=file0]').getAttribute('aria-pressed'), 'true')
    await use('file1')
    await use('fill')
    assert.ok((await read()).army[3] > 0)
    await use('tab2')
    await use('quay')
    await use('volunteer1')
    await use('embark')
    assert.equal((await read()).river.trip.port, 5)
    assert.deepEqual(errors, [])
    await p.close()
    console.log(width, 'quay passed')
  }
} finally {
  await browser.close()
}
