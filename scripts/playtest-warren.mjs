// Start from a pre-Folio save. Exercise the real menus, including the fold-out.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
try {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    offline: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  p.setDefaultTimeout(6500)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  const base = 'https://kesh.test/tin-shield/'
  await p.route(base + '**', (route) =>
    route.fulfill({ path: resolve('dist', route.request().url().slice(base.length) || 'index.html') }),
  )
  await p.clock.setFixedTime(new Date(100000))
  const key = 'goblins-tribe-v1'
  const read = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)).tribe, key)
  const tap = (id) =>
    p
      .locator('[data-id="' + id + '"]:visible')
      .first()
      .tap()
  const tab = (i) => p.locator('nav button').nth(i).tap()
  const bounds = async () =>
    assert.equal(
      await p.evaluate(
        () =>
          [...document.querySelectorAll('button')]
            .filter((b) => b.offsetWidth > 0)
            .every((b) => {
              const r = b.getBoundingClientRect()
              return r.left >= -1 && r.right <= innerWidth + 1 && r.height >= 43
            }) && document.documentElement.scrollWidth === innerWidth,
      ),
      true,
    )
  const painted = async (selector) =>
    p.waitForFunction((selector) => {
      const canvas = document.querySelector(selector)
      return canvas && canvas.getContext('2d').getImageData(382, 123, 1, 1).data[3] > 0
    }, selector)
  await p.goto(base)
  await painted('.world canvas')
  await tap('unroll')
  await painted('[data-gallery="-3"]')
  assert.equal(await p.locator('.depths canvas').count(), 0)
  await tap('unroll')
  const s = await read()
  delete s.upgrades
  delete s.depths
  delete s.leaves
  Object.assign(s, {
    front: 20,
    zone: 19,
    wins: Array(20).fill(50),
    pop: 567,
    stock: Array(7).fill(30000),
    gold: 1000000,
    rooms: [8, 1, 1, 1, 1, 1, 1, 1],
    army: [50, 60, 100, 10, 50, 50, 80, 40],
    crew: [8, 3, 4, 2, 3, 2, 2],
    studies: Array(6).fill(1),
    formation: 3,
  })
  await p.addInitScript(
    ([s, key]) => {
      if (!sessionStorage.getItem('imported')) {
        localStorage.setItem(key, JSON.stringify({ tribe: s, muted: true }))
        sessionStorage.setItem('imported', '1')
      }
    },
    [s, key],
  )
  await p.reload()
  for (let i = 0; i < 5; i++) {
    await tab(i)
    await painted('.world canvas:nth-child(' + (i + 1) + ')')
    await bounds()
  }
  await tab(2)
  await painted('canvas[data-gallery="10"]')
  assert.equal(await p.locator('.depths canvas').count(), 10)
  const getImage = (id) => p.locator(id).evaluate((el) => el.toDataURL())
  for (let i = 0; i < 11; i++) {
    const selector = i ? 'canvas[data-gallery="' + i + '"]' : '.world canvas:nth-child(3)'
    const frames = new Set()
    for (let j = 0; j < 5; j++) {
      await painted(selector)
      frames.add(await getImage(selector))
      if (j === 4) break
      if (i >= 4) await tap('page1')
      else if (i) await p.locator('.burrows button').nth(i).tap()
      await tap('improve' + i)
      assert.equal((await read()).upgrades[i], j + 1)
      await tab(2)
    }
    assert.equal(frames.size, 5, 'distinct stage art for room ' + i)
  }
  await p.reload()
  assert.deepEqual((await read()).upgrades, Array(11).fill(4))
  await tap('unroll')
  await p.locator('[data-gallery="3"]').evaluate((el) => el.parentElement.scrollIntoView({ block: 'center' }))
  await p.locator('.gallery:has([data-gallery="3"])').tap()
  await painted('[data-working] canvas[data-crew="2"]')
  await tab(4)
  assert.equal(await p.locator('[data-id="study0"],.project em').count(), 6)
  await tap('journal')
  assert.equal(await p.locator('.history button').count(), 52)
  await tap('find19')
  assert.equal(await p.locator('[aria-current]').getAttribute('data-id'), 'tab3')
  assert.deepEqual(errors, [])
  console.log('Warren passed · 55 painted stages, 52 leaves, save migration, map links')
} finally {
  await browser.close()
}
