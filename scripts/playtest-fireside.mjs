import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve } from 'node:path'

const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  for (const width of [320, 1024]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 712 },
      reducedMotion: 'reduce',
      hasTouch: true,
      isMobile: width === 320,
      offline: true,
    })
    const base = 'https://kesh.test/tin-shield/'
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route(base + '**', (r) =>
      r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
    )
    p.setDefaultTimeout(4500)
    let now = 100000
    await p.clock.setFixedTime(new Date(now))
    await p.goto(base)
    const key = 'goblins-tribe-v1'
    const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).tribe, key)
    const tap = async (id) => {
      const selector = id.startsWith('.')
        ? id
        : (id.startsWith('tab') ? 'nav ' : '') + '[data-id="' + id + '"]'
      const b = p.locator(selector).first()
      await b.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await b.tap()
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    }
    const s = await read()
    delete s.heroes
    Object.assign(s, {
      front: 18,
      pop: 200,
      crew: [1, 0, 1, 1, 1, 1, 1],
      rooms: [8, 1, 1, 1, 1, 1, 1, 1],
      stock: [800, 800, 800, 800, 800, 800, 800],
      kin: [1, 1, 1, 1],
      army: [20, 20, 20, 20, 12, 12, 12, 12],
    })
    await p.addInitScript(
      ([k, s]) => {
        if (!sessionStorage.imported) {
          localStorage.setItem(k, JSON.stringify({ tribe: s, muted: true }))
          sessionStorage.imported = 'yes'
        }
      },
      [key, s],
    )
    await p.reload()
    await tap('tab1')
    await tap('.fireLink')
    for (let i = 0; i < 4; i++) {
      await tap('hero' + i)
      await tap('invite' + i)
    }
    await tap('hero1')
    await tap('appoint0')
    await tap('hero0')
    await tap('appoint1')
    await tap('staffHero0')
    assert.equal((await read()).crew[1], 1)
    for (let k = 0; k < 6; k++) {
      await tap('tale' + k)
      if (k) await tap('together' + k)
      now += 124000
      await p.clock.setFixedTime(new Date(now))
      await p.waitForSelector('[data-id="choose0"]')
      await tap('choose0')
      await tap('rethink')
      assert.equal((await read()).heroes.decisions[k], -1)
      await tap('choose' + (k % 2))
      await tap('resolve' + (k % 2))
      assert.equal((await read()).heroes.decisions[k], k % 2)
    }
    await tap('hero0')
    for (let i = 0; i < 4; i++) {
      await tap('hero' + i)
      await tap('honour' + (i % 2))
      await tap('wish')
      await tap('pingift' + i)
      await tap('tab2')
      await tap('tracked')
      await tap('give' + i)
      await tap('fly' + i)
      assert.equal((await read()).pin, null)
    }
    await p.reload()
    const r = (await read()).heroes
    assert.deepEqual(r.decisions, [0, 1, 0, 1, 0, 1])
    assert.deepEqual(r.titles, [0, 1, 0, 1])
    assert.equal(r.banner, 3)
    await tap('tab1')
    await p.waitForFunction(
      () =>
        document.querySelectorAll('.world canvas')[1]?.getContext('2d').getImageData(400, 122, 1, 1).data[3] >
        0,
    )
    await tap('journal')
    await tap('journalFilter1')
    assert.equal(await p.locator('.history button').count(), 18)
    await tap('tale5')
    assert.match(await p.locator('.anecdote').innerText(), /tiny pencils/)
    assert.deepEqual(errors, [])
    console.log(width, 'all four heroes, six stories, gifts, colours, tracker, journal and reload passed')
    await p.close()
  }
} finally {
  await browser.close()
}
