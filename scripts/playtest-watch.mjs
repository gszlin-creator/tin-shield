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
    await p.goto('https://kesh.test/')
    await p.evaluate(async () => {
      for (const selector of ['.part', '.badge']) {
        const element = document.querySelector(selector)
        const background = element && getComputedStyle(element).backgroundImage
        if (!background?.startsWith('url("data:image/')) throw Error('Missing artwork ' + selector)
        const image = new Image()
        image.src = background.slice(5, -2)
        await image.decode()
      }
    })
    const check = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      const r = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.querySelector('.actor').clientHeight,
        document.body.scrollHeight,
      ])
      assert.ok(r[0] <= width && r[1] > 80, JSON.stringify({ name, width, r }))
      if (name) await p.screenshot({ path: 'playtest/' + name + '-' + width + '.png', fullPage: true })
    }
    const go = async (id) =>
      p
        .locator('[data-id="' + id + '"]')
        .first()
        .click()
    const pick = async (list) => {
      for (const n of list) await go('pick' + n)
    }
    await check('solo')
    await go('tab1')
    await check('class')
    await go('class2')
    await go('train')
    await go('tab2')
    await go('job0')
    await check('mine')
    await go('tab0')
    await go('quest')
    await check('inn')
    await pick([0])
    await check('pip')
    await pick([0, 0, 0, 0])
    await check('fen')
    await pick([0, 0])
    await go('gear')
    for (let n = 0; n < 3; n++) {
      await go('slot' + n)
      await go('kit1')
      await go('wear')
    }
    await check('mantle')
    await go('tab0')
    await pick([0, 0, 0, 0, 0, 0, 0, 1])
    await p.reload()
    await go('tab4')
    await check('log')
    await go('tab0')
    await check('eel')
    assert.match(await p.locator('section').innerText(), /Counter/)
    await pick([0, 1, 0, 0, 0])
    await check('return')
    await go('gear')
    await go('slot2')
    await go('kit2')
    await go('wear')
    await go('slot0')
    await go('kit0')
    await go('wear')
    await check('mixed')
    await go('slot1')
    await go('kit2')
    await go('wear')
    await go('slot0')
    await go('kit2')
    await go('wear')
    await check('sun')
    await go('tab0')
    await pick([0, 0, 1])
    await check('rat')
    await pick([1, 0, 1])
    await check('mimic')
    assert.match(await p.locator('section').innerText(), /Crate mimic/)
    console.log('Both rescues, save recovery and equipment passed at', width)
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
