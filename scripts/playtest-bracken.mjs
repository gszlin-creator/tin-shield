import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  for (const width of [320, 1280, 390]) {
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
    const checkOrders = async (expected) => {
      const controls = p.locator('button[data-id^="issue"]')
      const bounds = await controls.evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().toJSON()),
      )
      const dock = await p.locator('nav').boundingBox()
      assert.equal(bounds.length, expected)
      for (const box of bounds) {
        assert(box.height >= 44 && box.width >= 44)
        assert(box.bottom <= dock.y, 'Combat order covered by the dock at ' + width)
      }
    }
    const shot = async (name) => {
      if (!process.env.SHOTS) return
      await p.waitForFunction(
        () =>
          document.querySelector('.world canvas').getContext('2d').getImageData(230, 90, 1, 1).data[3] > 0 ||
          document.querySelector('.mapOpen'),
      )
      await p.screenshot({ path: resolve(process.env.SHOTS, width + name + '.png') })
    }
    await use('worldMap')
    await shot('world')
    const pins = await p
      .locator('.routeChart button')
      .evaluateAll((buttons) => buttons.map((el) => el.getBoundingClientRect().toJSON()))
    assert.equal(pins.length, 8)
    for (const a of pins) {
      assert(a.width >= 44 && a.height >= 44 && a.x >= 0 && a.right <= width)
      for (const b of pins)
        if (a !== b)
          assert(
            a.right <= b.x || a.x >= b.right || a.bottom <= b.y || a.y >= b.bottom,
            'Overlapping map destinations',
          )
    }
    await use('visit1')
    await use('teach')
    await use('calling2')
    await use('returnHere')
    assert.equal((await read()).world.calling, 2)
    await shot('ford')
    await use('swap0')
    await use('selectRole1')
    assert.deepEqual((await read()).world.picks, [1, 0])
    await use('reverseTeams')
    assert.deepEqual((await read()).world.picks, [0, 1])
    await use('localTeams')
    await p
      .locator('.muster')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot('teams')
    const win = async () => {
      for (let j = 0; j < 12; j++) {
        const f = (await read()).world.fight
        if (!f) return
        const intent = await p.locator('.hint').first().innerText()
        const choice = ['Charge', 'Volley', 'Fortify'].findIndex((x) => intent.includes(x))
        assert(choice >= 0, intent)
        const moves = await p.locator('button[data-id^="issue"]').allInnerTexts()
        const progress = moves.slice(0, 3).map((label) => Number(label.match(/(\d)\/3/)?.[1] ?? 0))
        const best = Math.max(...progress)
        const order =
          f.reserve && f.hp < 50 ? 3 : best && progress[choice] !== best ? progress.indexOf(best) : choice
        await use('issue' + order)
      }
      assert.fail('Unresolved encounter')
    }
    for (const i of [1, 2]) {
      if (i === 2) {
        await use('worldMap')
        await use('visit2')
      }
      for (let k = 0; k < 3; k++) {
        if (k === 1) await use('lastTeams')
        await use('raid')
        if (i === 2 && k === 2) {
          await p.reload()
          if (phone) await checkOrders(3)
          await shot('king')
        }
        await win()
        assert.equal((await read()).world.cities[i].clears, k + 1)
      }
    }
    await use('cityTab1')
    const fate = width === 390 ? 1 : 0
    await use('consider' + fate)
    await use('cityChoice' + fate)
    assert.equal((await read()).world.fate, fate + 1)
    await use('worldMap')
    await use('visit3')
    for (let k = 0; k < 3; k++) {
      await use('raid')
      await win()
    }
    await use('cityTab1')
    if (width === 320) {
      await use('consider11')
      await use('cityChoice11')
      await checkOrders(4)
      await shot('siege')
      await use('issue3')
      await use('issue1')
      const partial = (await read()).world.fight
      assert.equal(partial.mission.progress[1], 3)
      await p.reload()
      assert.deepEqual((await read()).world.fight, partial)
      await win()
      assert.equal((await read()).world.cities[3].pact, 2, (await read()).world.report)
      await use('cityTab1')
    } else {
      await use('consider2')
      await use('cityChoice2')
    }
    await use('cityTab2')
    for (let k = 0; k < 6; k++) await use('cityChoice3')
    await shot('academy')
    await p.reload()
    assert.equal((await read()).world.cities[3].progress, 6)
    assert.deepEqual(errors, [])
    console.log(width, 'Brackenreach passed')
    await p.close()
  }
} finally {
  await browser.close()
}
