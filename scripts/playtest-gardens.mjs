// Accelerate only the clock. All decisions go through mobile controls.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
const strength = s => s.army.reduce((a,b,i) => a + b * [1,1,1,1,2,2,3,2][i], 1)
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const base = 'https://kesh.test/tin-shield/'
  await p.route(base + '**', (r) =>
    r.fulfill({ path: resolve('dist', r.request().url().slice(base.length) || 'index.html') }),
  )
  let seconds = 0,
    taps = 0
  await p.clock.setFixedTime(new Date(100000))
  await p.goto(base)
  await p.evaluate(() => document.fonts.ready)
  p.setDefaultTimeout(3000)
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('goblins-tribe-v1')).tribe)
  const saveShot = async (name) => {
    if (process.env.SHOTS) {
      await p.waitForTimeout(900)
      await p.screenshot({ path: resolve(process.env.SHOTS, name + '.png') })
    }
  }
  const wait = async (n) => {
    seconds += n
    await p.clock.setFixedTime(new Date(100000 + seconds * 1000))
    await p.waitForTimeout(370)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390)
  }
  async function tap(id, optional = false) {
    const button = p.locator((id.startsWith('tab') ? 'nav ' : '') + '[data-id="' + id + '"]').first()
    if (optional && (!(await button.count()) || !(await button.isEnabled()))) return false
    await button.evaluate((b) => b.scrollIntoView({ block: 'center' }))
    await button.tap()
    taps++
    return true
  }
  assert.equal((await read()).pop, 1)
  await saveShot('arrival')
  assert.equal((await read()).policy, 2)
  await wait(18)
  await tap('tab1')
  await tap('recruit')
  await tap('welcome')
  await tap('page1')
  for (const k of [0, 1, 2]) await tap('plus' + k, true)
  await tap('tab0')
  await tap('map')
  await tap('auto')
  await tap('map')
  const investment = !!process.env.INVEST
  const automation = !!process.env.AUTO_JOBS
  let expanded = false
  const threshold = process.env.EARLY_INDUSTRY ? 12 : 24
  let front = 0
  for (let t = 0; t < 65; t++) {
    await wait(24)
    let s = await read()
    console.log(
      seconds + 's',
      s.front + ' clear',
      s.zone + 1 + ' patrol',
      s.pop + ' pop',
      s.losses + ' defeats',
      s.rooms.join(''),
      s.upgrades.join('') + ' improvements',
      s.gold + ' gold',
      s.crew.join(','),
      s.stock.slice(0, 4).join(','),
      s.hungry ? 'hungry' : '',
      taps + ' taps',
      ...(investment
        ? [
            'captain',
            s.captain,
            'focus',
            s.charter,
            'crafted',
            s.crafted.join(','),
            'rare',
            s.finds.join(','),
            'salvage',
            s.salvage,
          ]
        : []),
    )
    if (s.front >= 20) break
    if (s.zone >= 14 && front < 14) await saveShot('gardens')
    front = s.zone
    await tap('tab2')
    await tap('page1')
    for (const i of [0, 1, 5, 7, 4, 6, 3, 2]) await tap('build' + i, true)
    await tap('improve0', true)
    if (s.front >= 5) {
      await tap('page3')
      for (let i = 0; i < 4; i++) await tap('meet' + i, true)
    }
    if (t === 4) {
      await tap('page0')
      await saveShot('warren')
    }
    if (t % 3 === 1) {
      await tap('tab4')
      await tap('library')
      for (const [i, branch] of (process.env.COMMAND_TENT
        ? [0, 1, 2, 1, 1, null, 0, 0, 1, 2, 2, 0, 2, 1]
        : [0, 1, 2, 1, 1]
      ).entries()) {
        if (branch === null || (await read()).studies[i]) continue
        await tap('branch' + branch)
        await tap('study' + i, true)
      }
    }
    if (process.env.HEROES) {
      const v = await read()
      const r = v.heroes
      const fresh = [v.pop > 1, ...v.kin.slice(0, 3)].findIndex((ready, i) => ready && !r.joined[i])
      const title = r.xp.findIndex((x, i) => x >= 20 && r.titles[i] < 0)
      const rotating = !!process.env.ROTATE
      const story = r.bonds.findIndex((b, i) => b >= 30 && r.decisions[i] === -1)
      if (fresh >= 0 || title >= 0 || story >= 0) {
        await tap('tab1')
        await p.locator('.fireLink').tap()
        taps++
        if (await tap(rotating ? 'choose1' : 'choose0', true)) await tap(rotating ? 'resolve1' : 'resolve0')
        else if (fresh >= 0) {
          await tap('hero' + fresh)
          await tap('invite' + fresh)
          if (fresh < 2 || rotating) await tap('appoint' + (1 - (fresh % 2)))
        } else {
          await tap('hero' + title)
          await tap('honour' + (1 - (title % 2)))
        }
      }
    }
    if (investment) {
      s = await read()
      const chapel = s.front >= 8 && s.front < 14
      const region = chapel ? 1 : 0
      const hasMaterial = s.finds[region] || s.crafted[region]
      const focus =
        s.front >= 14 || (chapel && process.env.HOLD_GUARD) ? 1 : !hasMaterial ? 2 : chapel ? 0 : 1
      if (s.front && s.charter !== focus) {
        await tap('unroll')
        await tap('plot' + focus)
        await tap('charter' + focus)
        await tap('unroll')
      }
      const k = s.captain
      if (s.front >= [2, 8, 14][k] && s.gold >= [35, 320, 1250][k] && s.salvage >= [8, 40, 100][k]) {
        await tap('tab1')
        await tap('captain')
        if (await tap('standard' + k, true)) console.log('Standard', k + 1, seconds)
      }
      for (let i = 0; i < 3; i++) {
        s = await read()
        if (
          !s.crafted[i] &&
          s.finds[i] &&
          s.salvage >= 25 &&
          s.gold >= [40, 180, 420][i] &&
          s.stock[3] >= [2, 5, 9][i]
        ) {
          await tap('tab3')
          await tap('page0')
          await tap('recipe' + i)
          if (await tap('forge' + i, true)) {
            await tap('display' + (20 + i))
            console.log('Displayed', i, seconds)
          }
        }
      }
    }
    if (automation) {
      s = await read()
      const marching = s.army.reduce((sum, n) => sum + n, 1)
      const formation = marching >= 40 ? 3 : marching >= 12 ? 2 : marching >= 3 ? 1 : 0
      const role = process.env.REEDS && s.rooms[5] ? 8 : s.kin[3] ? 6 : s.kin[0] ? 4 : s.rooms[5] ? 2 : 0
      if (!s.intake || (!expanded && s.pop >= threshold) || role !== s.destination) {
        await tap('tab1')
        await tap('page3')
        if (!s.intake) {
          await tap('camp')
          await tap('intake')
        }
        if (!expanded && s.pop >= threshold) {
          await tap('warren')
          expanded = true
        }
        if (role !== s.destination) await tap(role === 8 ? 'file0' : 'dest' + role)
        await tap('fill', true)
      }
      if (formation !== s.formation) {
        await tap('tab1')
        await tap('page2')
        if (formation !== s.formation) await tap('line' + formation, true)
      }
    } else {
      await tap('tab1')
      await tap('page1')
      await tap('amount1')
      s = await read()
      for (const k of [0, 1, 2, 3, 6, 4, 5]) {
        const desired = [
          s.pop >= threshold ? 4 : 1,
          s.pop >= threshold ? 4 : 1,
          Math.ceil(s.pop / 100) + 1,
          1,
          1,
          1,
          1,
        ][k]
        for (let i = s.crew[k]; i < desired; i++) if (!(await tap('plus' + k, true))) break
      }
      await tap('page0')
      await tap('amount600')
      for (const i of [6, 4, 2, 0]) if (await tap('plus' + i, true)) break
      await tap('page2')
      for (const i of [3, 2, 1]) if (await tap('line' + i, true)) break
      await tap('policy2', true)
    }
    await tap('tab0')
    s = await read()
    // On the defensive route, give the previous patrol time to recruit before retrying the Porter.
    const delegate = process.env.COMMAND_TENT && s.front === 16 && s.rooms[7] && !s.rally.paused
    if (delegate && !s.rally.mode) {
      await tap('tab2')
      await tap('command')
      await tap('rally2')
      for (let j = 0; j < 3; j++) await tap('more5')
      await tap('attempts1')
      await tap('tab0')
    }
    const training =
      !delegate && process.env.HOLD_GUARD && s.front === 16 && strength(s) < 250
    if (training && s.farm < 0) await tap('farm15')
    if (!training && s.farm === 15) await tap('stopFarm')
    if (s.front > s.zone && !s.rest && !training && !delegate) {
      if (process.env.SCOUT && (await p.locator('.scout').count())) {
        const report = p.locator('.scout')
        assert.doesNotMatch(await report.innerText(), /defeat|win in|forecast|switch to/i)
        if (await report.locator('[data-id^=askScout]').count()) {
          const quote = await report.locator('q').innerText()
          await report.locator('[data-id^=askScout]').tap()
          taps++
          assert.notEqual(await report.locator('q').innerText(), quote)
        }
        // A cautious player waits for the visible suggested slot count.
        const advice = await p
          .locator('[data-id="zone' + s.front + '"]')
          .first()
          .innerText()
        const target = Number(advice.match(/(\d+) slots recommended/)?.[1])
        assert.ok(target)
        if (strength(s) < target) {
          console.log('Training before', s.front + 1)
          continue
        }
      }
      await tap('zone' + s.front, true)
    }
    if (s.front === 19) await saveShot('orchard')
  }
  assert.equal((await read()).front, 20)
  if (investment) {
    const end = await read()
    if (process.env.COMMAND_TENT) {
      assert.equal(end.rally.mode, 2)
      console.log('Final studies and orders', end.studies, end.rally)
    }
    assert.equal(end.captain, 3)
    assert.deepEqual(end.shrine, [20, 21, 22])
  }
  if (process.env.HEROES) {
    const r = (await read()).heroes
    console.log('Council', r)
    assert.ok(r.decisions.includes(process.env.ROTATE ? 1 : 0))
    assert.deepEqual(r.joined, [true, true, true, true])
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
