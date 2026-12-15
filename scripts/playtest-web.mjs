import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
const b = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 844 }, offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const base = 'https://kesh.test/tin-shield/'
  await p.route(base + '**', (r) =>
    r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
  )
  await p.clock.setFixedTime(new Date(100000))
  await p.goto(base)
  const key = 'tin-shield-solo-v1'
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const save = await read()
  const go = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .click()
  p.setDefaultTimeout(4500)
  assert.equal(await p.title(), 'Goblins!')
  await go('tab2')
  for (const j of [0, 1]) {
    await go('select' + j)
    await go('order')
    await p.waitForSelector('[data-working] canvas[data-motion=mine]')
    await p.clock.setFixedTime(new Date(120000 + j * 20000))
    await p.waitForSelector('[data-id=pause]:disabled')
  }
  await go('expand')
  await p.waitForSelector('.worker .furnishings')
  await go('hearth')
  await p.waitForSelector('.hearth .furnishings')
  await p.reload()
  const built = (await read()).idle
  assert.equal(built.rooms[1], 1)
  assert.deepEqual(built.bag.slice(0, 2), [4, 4])
  console.log('Fresh Den orders, construction and reload passed')
  await go('tab1')
  assert.equal(await p.locator('.orb').count(), 32)
  await go('node-inspect5')
  assert.match(await p.locator('.nodeInfo').innerText(), /Clear floor 2/)
  const camera = () => p.locator('.cosmos').evaluate((n) => n.style.transform)
  for (const key of ['Left', 'Right', 'Up', 'Down', 'Out', 'In']) {
    const before = await camera()
    await p.locator('[data-pan=' + key + ']').click()
    assert.notEqual(await camera(), before)
  }
  const before = await camera()
  const box = await p.locator('.sky').boundingBox()
  await p.mouse.move(box.x + 50, box.y + 50)
  await p.mouse.down()
  await p.mouse.move(box.x + 95, box.y + 90, { steps: 6 })
  await p.mouse.up()
  assert.notEqual(await camera(), before)
  await go('jump-inspect0')
  Object.assign(save.idle, { front: 20, xp: [1800, 1800, 1800], bodyXP: Array(11).fill(400), kinXP: 1800 })
  await p.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key, save })
  await p.reload()
  await go('tab1')
  const capture = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.WEB_SHOTS) await p.screenshot({ path: '/tmp/web' + name + '.png', fullPage: true })
  }
  for (const width of [390, 320, 1200]) {
    await p.reload()
    await go('tab1')
    await p.setViewportSize({ width, height: 844 })
    if (width > 850) await go('jump-inspect0')
    await capture(width)
    for (const id of [3, 5]) {
      const frame = await p.locator(width > 850 ? '.sky' : '.pathList').boundingBox()
      const label = await p
        .locator('[data-id=' + (width > 850 ? 'node-' : 'jump-') + 'inspect' + id + '] b')
        .boundingBox()
      assert.ok(
        label.x >= frame.x && label.x + label.width <= frame.x + frame.width,
        'Clipped root label at ' + width,
      )
    }
    await go('jump-inspect5')
    await go('body5')
    await go('tab2')
    await p.waitForSelector('.hearth[data-body="5"] .actor canvas')
    for (let j = 0; j < 7; j++) {
      await go('select' + j)
      await p.waitForSelector('.worker[data-body="0"][data-job="' + j + '"] .actor canvas[data-crew]')
    }
    await go('tab1')
    if (width > 850) await go('branch-inspect5')
    await capture(width + 'stack')
    await go('jump-tower')
    await go('res-tower')
    assert.equal((await read()).idle.resonance, 'tower')
    await capture(width + 'tower')
    await go('jump-inspect8')
    await go('jump-tower')
    await go('res-tower')
    await go('hero1')
    await go('kin0')
    await go('earlier1')
    assert.deepEqual((await read()).idle.kinLoad[5], [0, 5])
    await capture(width + 'skills')
    await go('kin0')
    await go('hero0')
    await go('jump-inspect0')
    await go('jump-adventure')
    await capture(width + 'guild')
    await go('jump-class2')
    await go('become2')
    assert.equal((await read()).idle.body, 0)
    await go('jump-spec4')
    await go('advance4')
    await go('hero1')
    await go('skill4')
    await go('tab3')
    await p.waitForSelector('.altar button')
    await capture(width + 'hoard')
    await go('tab1')
    await go('jump-class2')
    await go('basic2')
    assert.equal((await read()).idle.paths[2], -1)
    await go('hero0')
    await go('jump-inspect0')
    await go('jump-adventure')
    await go('jump-class0')
    await go('become0')
    console.log('Web navigation, resonance and skills passed at', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
