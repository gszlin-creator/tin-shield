import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  for (const width of [320, 1280]) {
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
    s.world.fate = 1
    s.world.crossing = true
    s.salvage = 300
    s.wins.fill(100)
    s.world.cities.forEach((c, i) => {
      c.pact = [1, 3, 3, 1, 2, 0, 2, 1][i]
      c.clears = 3
      c.raids = 3
      c.progress = 6
    })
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

    const click = async (id) =>
      p
        .locator('[data-id="' + id + '"]')
        .first()
        .evaluate((el) => el.click())
    const shot = async (n) => {
      if (process.env.SHOTS) await p.screenshot({ path: resolve(process.env.SHOTS, width + n + '.png') })
    }
    const targets = [
      'policy2',
      'plus0',
      'plus2',
      'display0',
      'building0',
      'ruling0',
      'study0',
      'hero0',
      'intake',
      'drill0',
      'source0',
      'port0',
      'desk2',
      'job6x',
    ]
    let checked = 0
    for (const [pos, text] of [
      [0, 'Where everyone went'],
      [1, 'Next 20 seconds'],
      [2, 'Treasury'],
    ]) {
      const before = await p.locator('.way').innerText()
      const b = p.locator('header button').nth(pos)
      if (phone) await b.tap()
      else await b.click()
      assert((await p.locator('.numbers').innerText()).includes(text))
      await click('closeRead')
      assert.equal(await p.locator('.way').innerText(), before)
    }
    await click('settings')
    for (const name of await p
      .locator('section [data-id^="explain"]')
      .evaluateAll((bs) => bs.map((b) => b.dataset.id))) {
      await click(name)
      assert.equal(
        await p
          .locator('.pointed')
          .first()
          .evaluate((el) => el.id || el.dataset.id),
        targets[Number(name.slice(7))],
      )
      assert(await p.locator('#pointing').isVisible())
      checked++
      await click('returnHere')
    }

    assert.equal(checked, 14)
    await p.locator('nav [data-id=tab0]').evaluate((b) => b.click())
    await click('worldMap')
    await p.waitForTimeout(400)
    await shot('held')
    for (let j = 0; j < 8; j++) {
      await click('visit' + j)
      const boxes = await p
        .locator('.landmarks button')
        .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().toJSON()))
      assert.equal(boxes.length, [3, 2, 2, 3, 3, 3, 3, 3][j])
      const owners = [
        'Human guilds',
        'Three rival tribes',
        'Mountain goblins',
        'Corvids',
        'Your tribe',
        'Awakened golems',
        'Your tribe',
        'Reef clans',
      ]
      assert((await p.locator('.townName').innerText()).includes(owners[j]))
      for (const box of boxes)
        assert(
          box.width >= 44 && box.height >= 44 && box.left >= 0 && box.right <= width,
          JSON.stringify([width, j, box]),
        )

      for (const a of boxes)
        for (const b of boxes)
          if (a !== b)
            assert(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)
      if (j === 4) await shot('mines')
      await click('worldMap')
    }
    assert.deepEqual(errors, [])
    await p.keyboard.press('1')
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('dialog[open]').count(), 0)
    console.log(width, 'all lessons, ownership, landmark targets and resource inspections passed')
    await p.close()
  }
} finally {
  await browser.close()
}
