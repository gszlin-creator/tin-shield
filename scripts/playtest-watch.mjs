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
    await p.waitForSelector('.atlas-ready .actor canvas')
    await p.evaluate(async () => {
      for (const selector of ['.paint', '.badge', '.enemy i']) {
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
        document.querySelector('.actor,.altar').clientHeight,
        document.body.scrollHeight,
      ])
      assert.ok(r[0] <= width && r[1] > 36, JSON.stringify({ name, width, r }))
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
    const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('tin-shield-solo-v1')))
    await check('solo')
    assert.equal(await p.locator('[data-id=quest]').count(), 0)
    await advance(38)
    await go('quest')
    await pick([0, 0, 0, 0, 0, 0, 0])
    await check('fen')
    assert.equal((await state()).shift.rescued, 1)
    await go('gear')
    await go('find0')
    await go('display0')
    assert.deepEqual((await state()).idle.shrine, [0, -1, -1])
    await go('slot0')
    await go('display0')
    assert.deepEqual((await state()).idle.shrine, [-1, -1, -1])
    await go('tab0')
    await go('back')
    await go('zone1')
    await advance(70)
    await go('zone2')
    await advance(60)
    await go('zone3')
    await advance(70)
    await go('zone4')
    await advance(25)
    assert.equal((await state()).idle.front, 5)
    await go('quest')
    await pick([0, 0, 0, 0, 0, 0, 0, 1])
    await p.reload()
    await check('eel')
    assert.match(await p.locator('section').innerText(), /Counter/)
    for (const n of [0, 1, 0, 0, 0]) {
      if ((await state()).shift.stage === 'return') break
      await go('pick' + n)
    }
    assert.equal((await state()).shift.rescued, 2)
    await go('gear')
    await go('slot2')
    await go('find4')
    await go('display4')
    assert.deepEqual((await state()).idle.shrine, [-1, -1, 4])
    await check('mixed')
    await go('tab0')
    await go('back')
    await go('zone5')
    await advance(100)
    await go('tab1')
    await go('jump-current')
    await go('jump-spec1')
    await go('advance1')
    await go('hero1')
    await go('skill5')
    await check('skills')
    await go('hero0')
    await go('jump-inspect0')
    await go('jump-adventure')
    await go('jump-class2')
    await go('become2')
    await go('tab2')
    await go('select3')
    await go('order')
    await advance(4)
    await check('mine')
    assert.match(await p.locator('.currentOrder').innerText(), /Mining · Worn Pick/)
    await p.waitForSelector('.mine[data-job="0"] .actor canvas[data-motion="mine"]')
    await advance(38)
    await p.waitForSelector('.timber[data-job="1"] .actor canvas[data-motion="mine"]')
    await advance(20)
    await p.waitForSelector('.forge[data-job="3"] .actor canvas[data-motion="mine"]')
    await advance(22)
    assert.ok((await state()).idle.bag[3] >= 10)
    await go('select0')
    await go('tools')
    await p.waitForSelector('.mine[data-job="0"] .actor canvas[data-motion="mine"]')
    await go('improve')
    await go('returntrade')
    await check('trades')
    assert.equal((await state()).idle.tools[0], 1)
    await go('select6')
    await go('amount1')
    await go('order')
    await advance(10)
    assert.ok((await state()).idle.bag[6] >= 1)
    await go('tab4')
    await go('guild1')
    await check('bag')
    console.log('Rescues, boss, reload, class, queue and profession gear passed at', width)
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
