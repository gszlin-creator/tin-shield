// Run against the production build in a private browser context.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5000)
  const base = 'https://kesh.test/tin-shield/'
  await p.route(base + '**', (r) =>
    r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
  )
  let time = Date.now()
  await p.clock.setFixedTime(new Date(time))
  await p.goto(base)
  const key = 'tin-shield-solo-v1'
  const fresh = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  await p.addInitScript((k) => localStorage.setItem(k, sessionStorage.fixture), key)
  await p.addInitScript(() => {
    performance.now = () => window.testTime || 0
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => raf(() => fn(performance.now()))
  })
  const seen = new Set()
  const presets = new Map()
  async function play(job, active, cast, reduced = false) {
    const idle = {
      ...fresh.idle,
      active,
      job,
      ...(active === 2 ? { wear: [2, 2, 2], form: 4 } : {}),
      time,
      hp: 122,
      zone: 4,
      front: 5,
      bag: Array(28).fill(100),
      xp: [1500, 1500, 1500],
      charge: cast < 0 ? 0 : 5,
      paths: Array(3).fill(cast >= 4 ? cast - 4 : -1),
      load: Array(3).fill([Math.max(0, cast)]),
    }
    await p.evaluate((f) => (sessionStorage.fixture = JSON.stringify(f)), { ...fresh, idle })
    await p.reload()
    await p.clock.setFixedTime(new Date((time += 2000)))
    await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).idle.time === Date.now(), key)
    await p.waitForSelector('.atlas-ready')
    const canvas = p.locator('.actor canvas')
    if (reduced) {
      assert.equal(await p.locator('.window').evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
      assert.equal(await canvas.count(), 1)
      return
    }
    const duration = job ? 2000 : !active ? 1600 : 1050
    const signature = []
    const poses = []
    for (const percent of [0, 25, 45, 60, 75]) {
      const f = Math.floor((percent * (job ? 32 : 40)) / 100)
      await p.evaluate((ms) => (window.testTime = ms), (duration * percent) / 100 + 0.1)
      await p.waitForSelector('.actor canvas[data-frame="' + f + '"]')
      if (!job && active && (percent === 45 || percent === 0)) {
        const lit = await p.locator('.channel').evaluate((c) =>
          c
            .getContext('2d')
            .getImageData(0, 0, c.width, c.height)
            .data.some((v) => v > 0),
        )
        assert.equal(lit, percent === 45)
      }
      const body = await canvas.evaluate((c) => c.toDataURL())
      const overlay = job ? '' : await p.locator('.channel').evaluate((c) => c.toDataURL())
      if (!job) {
        assert.equal(await canvas.evaluate((c) => getComputedStyle(c.parentElement).filter), 'none')
        assert.equal(await canvas.evaluate((c) => getComputedStyle(c.parentElement).translate), 'none')
        poses.push(body)
      }
      signature.push(body + overlay)
      if (percent === 60 && process.env.MOTION_SHOTS)
        await p.locator('.window').screenshot({ path: '/tmp/move' + job + '-' + active + '-' + cast + '.png' })
    }
    assert.ok(new Set(signature).size >= 4)
    if (!job) {
      if (cast === -1) presets.set(active, poses)
      else if (cast < 4)
        assert.ok(
          poses.every((v, n) => v === presets.get(active)[n]),
          'Changed base pose for ' + [active, cast],
        )
    }
    if (!job) {
      if (cast >= 4) assert.notEqual(poses[0], presets.get(active)[0], 'Missing specialist sprite')
      await p.evaluate((ms) => (window.testTime = ms), duration + 10)
      await p.waitForSelector('.actor canvas[data-motion=idle]')
      assert.equal(await p.locator('.channel').count(), 0)
      assert.equal(await p.locator('.actor .rig').isVisible(), false)
      assert.ok(
        await canvas.evaluate((c, start) => c.toDataURL() === start, poses[0]),
        'Idle differs from opening pose for ' + active,
      )
      await p.evaluate((ms) => (window.testTime = ms), duration + 2010)
      await p.waitForSelector('.actor canvas[data-frame="0"]')
      assert.ok(
        await canvas.evaluate((c, start) => c.toDataURL() === start, poses[0]),
        'Idle failed to loop for ' + active,
      )
    }
    const keyframes = signature.join()
    assert.ok(!seen.has(keyframes), 'Repeated motion for ' + [job, active, cast])
    seen.add(keyframes)
    if (job === 1) {
      await p.locator('[data-id=resume]').click()
      await p.waitForSelector('.actor canvas[data-motion=walk]')
      await p.evaluate(() => (window.testTime += 500))
      await p.waitForSelector('.actor canvas[data-frame="8"]')
      await p.evaluate(() => (window.testTime += 600))
      await p.waitForSelector('.actor canvas[data-motion=idle]')
    }
  }
  for (let j = 1; j <= 7; j++) await play(j, 0, -1)
  for (let a = 0; a < 3; a++) for (let k = -1; k < 6; k++) await play(0, a, k)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await play(1, 0, -1, true)
  await play(0, 2, 4, true)
  assert.deepEqual(errors, [])
  console.log(seen.size, 'distinct actions verified, shared poses and reduced motion passed.')
} finally {
  await browser.close()
}
