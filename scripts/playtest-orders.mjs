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
    await use('details')
    assert.equal(await p.locator('.turn').count(), 3)
    await use('policy1')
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
      army: [0, 0, 1, 0, 0, 0, 183, 0],
      stock: Array(7).fill(5000),
      gold: 100000,
      finds: [9, 9, 9],
      salvage: 5000,
      upgrades: Array(11).fill(2),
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
    await use('details')
    await use('brace2')
    assert.equal((await read()).order, 0)
    await use('counter2')
    assert.equal((await read()).order, 1)
    await use('brace2')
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
    await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).tribe.seals[0] === 1, key)
    assert.equal((await read()).seals[0], 1)
    await use('contracts')
    await use('trial1')
    await use('abandon')
    assert.equal((await read()).contract, -1)
    await use('contracts')
    await use('trial2')
    await p.reload()
    assert.equal((await read()).contract, 2)
    await use('abandon')
    await use('unroll')
    for (let k = 0; k < 3; k++) {
      await use('plot' + k)
      await use('charter' + k)
      await use('construct' + k)
    }
    assert.deepEqual((await read()).works, [1, 1, 1])
    await use('tab2')
    await use('page3')
    for (let i = 0; i < 3; i++) await use('meet' + i)
    await use('tab1')
    await use('captain')
    for (let i = 0; i < 3; i++) await use('standard' + i)
    await use('page0')
    await use('minus0')
    await use('plus4')
    assert.equal((await read()).army[4], 1)
    assert.ok(await p.locator("[data-id=plus4]").isDisabled())
    await use("minus0")
    await use('tab2')
    await use('page3')
    await use('meet3')
    await use('tab3')
    await use('page0')
    for (let k = 0; k < 3; k++) {
      await use('recipe' + k)
      await use('forge' + k)
      await use('display' + (20 + k))
    }
    await use('source2')
    await use('farm15')
    await p.reload()
    const saved = await read()
    assert.equal(saved.captain, 3)
    assert.equal(saved.farm, 15)
    assert.equal(saved.charter, 2)
    assert.deepEqual(saved.shrine, [20, 21, 22])
    assert.deepEqual(saved.kin, [1, 1, 1, 1])
    await use('stopFarm')
    assert.equal((await read()).farm, -1)
    const late = {
      ...(await read()),
      front: 16,
      zone: 15,
      wins: [...Array(16).fill(40), 0, 0, 0, 0],
      studies: Array(14).fill(0),
    }
    await p.addInitScript(
      ([k, tribe]) => {
        if (sessionStorage.late) return
        sessionStorage.late = 'true'
        localStorage.setItem(k, JSON.stringify({ tribe, muted: true }))
      },
      [key, late],
    )
    await p.reload()
    await use('tab2')
    await use('command')
    await use('rally2')
    await use('more25')
    await use('less5')
    await use('attempts1')
    await use('tab4')
    await use('library')
    for (const [i, root, choice, end] of [
      [0, 0, 6, 11],
      [1, 1, 8, 4],
      [2, 2, 9, 12],
    ]) {
      await use('branch' + i)
      await use('study' + root)
      assert.ok(await p.locator('[data-id=study' + end + ']').isDisabled())
      await use('study' + choice)
      await use('study' + end)
    }
    await use('branch1')
    await use('study13')
    await use('command')
    assert.ok((await p.locator('.choir tbody tr').count()) >= 4)
    await p.reload()
    assert.deepEqual((await read()).rally, { mode: 2, margin: 20, retries: 1, failures: 0, paused: false })
    assert.equal(
      (await read()).studies.reduce((a, b) => a + b),
      10,
    )
    await use('tab4')
    await use('library')
    await use('branch1')
    await use('pinstudy3')
    await use('tab2')
    await use('page2')
    await use('job3')
    await use('limit1')
    await p.reload()
    assert.equal((await read()).limits[3],10)
    await use('tracked')
    await use('study3')
    assert.equal((await read()).pin,null)
    assert.deepEqual(errors, [])
    console.log(
      width,
      'tactics, intake, seals, standards, specialisation, construction, kin, crafting, farming and reload passed',
    )
    await p.close()
  }
} finally {
  await browser.close()
}
