// Accelerate only the clock. All decisions go through mobile controls.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
const strength = (s) => s.army.reduce((a, b, i) => a + b * [1, 1, 1, 1, 2, 2, 3, 2][i], 1)
const browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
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
  p.setDefaultTimeout(5500)
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('goblins-tribe-v1')).tribe)
  const saveShot = async (name) => {
    if (process.env.SHOTS) {
      await p.waitForTimeout(390)
      await p.screenshot({ path: resolve(process.env.SHOTS, name + '.png') })
    }
  }
  const wait = async (n) => {
    seconds += n
    await p.clock.setFixedTime(new Date(100000 + seconds * 1000))
    await p.waitForTimeout(260)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390)
  }
  async function tap(id, optional = false) {
    const button = p.locator((id.startsWith('tab') ? 'nav ' : '') + '[data-id="' + id + '"]').first()
    if (optional && (!(await button.count()) || !(await button.isEnabled()))) return false
    await button.waitFor({ timeout: 1200 }).catch(async (err) => {
      console.log(
        id,
        await p
          .locator('main')
          .innerText()
          .then((x) => x.slice(0, 420)),
      )
      throw err
    })
    await button.evaluate((b) => b.scrollIntoView({ block: 'center' }))
    await button.tap({ timeout: 2500 }).catch(async (err) => {
      console.log(
        id,
        await p
          .locator('main')
          .innerText()
          .then((x) => x.slice(0, 420)),
      )
      throw err
    })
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

  let expanded = false
  const threshold = 12

  let yardTaps = 0,
    floor20 = 0,
    dispatched = 0,
    last = 0
  const enter = async () => {
    await tap('tab4')
    await tap('quay')
  }
  const info = async (label) => {
    const s = await read()
    console.log(
      label,
      seconds,
      taps,
      s.front,
      s.pop,
      s.losses,
      'visits',
      s.river.visits.join(),
      s.river.level,
      'stock',
      s.stock.join(),
      s.gold,
      s.army.join(),
      s.studies[5],
    )
  }
  const sail = async () => {
    const s = await read(),
      r = s.river
    if (s.front < 8 || r.trip) return
    let gate = [8, 11, 14, 20][r.level]
    let min = [1, 3, 5, 8][r.level]
    const trips = r.visits.reduce((a, b) => a + b, 0)
    if (r.level < 4 && trips >= min && r.visits[r.level] && s.front < gate) return
    const t0 = taps
    await enter()
    if (trips === 0) await saveShot('quay')
    if (r.level < 4 && trips >= min && r.visits[r.level]) {
      await tap('riverTab1')
      const built = await tap('buildQuay', true)
      if (!built) {
        if (s.pin?.kind !== 'quay' || s.pin.index !== r.level) await tap('pinquay' + r.level)
        console.log('LOCK', seconds, await p.locator('[data-id=buildQuay]').innerText(), s.stock.join())
        await saveShot('locked' + r.level)
        yardTaps += taps - t0
        return
      }
      await info('Built')
      if (!r.level) await tap('nameShip2')
      await tap('riverTab0')
    }
    const v = (await read()).river
    const i = v.level === 4 && v.visits[4] ? 5 : v.level
    await tap('port' + i)
    if (i === 5 && !(await read()).studies[5]) {
      yardTaps += taps - t0
      return
    }
    const mode = 0
    if (v.mode !== mode) await tap('cargo' + mode)
    const count = [1, 1, 2, 3, 1, 1][i]
    if (v.count !== count) await tap('runs' + count)
    const send = p.locator('[data-id=embark]')
    for (const k of [2, 0, 1, 3, 4, 5, 6, 7])
      if (await tap('volunteer' + k, true)) console.log('volunteer', seconds, k)
    if (!(await send.count())) {
      await saveShot('blocked')
      throw Error('No embark ' + i)
    }
    const pos = await send.boundingBox()
    console.log(
      'Send',
      seconds,
      i,
      await send.innerText(),
      'y',
      Math.round(pos.y + (await p.evaluate(() => scrollY))),
    )
    if (i === 0 || i === 5) {
      await send.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await saveShot('cargo' + i)
    }
    if (await tap('embark', true)) {
      dispatched++
      assert.equal((await read()).river.trip.port, i)
      if (i === 5) await saveShot('outer')
    } else await saveShot('short' + i)
    yardTaps += taps - t0
  }

  let front = 0
  for (let t = 0; t < 75; t++) {
    await wait((await read()).river.trip?.port >= 4 ? (await read()).river.trip.remaining * 2 : 24)
    let s = await read()
    console.log(
      seconds,
      'seconds',
      s.front,
      'clear',
      s.pop,
      'residents',
      s.losses,
      'defeats',
      s.stock[3],
      'steel',
      s.captain,
      'captain',
      taps,
      'taps',
    )
    if (s.front >= 20) {
      if (!floor20) {
        floor20 = seconds
        await info('CLEARED')
        await saveShot('won')
      }
      if (s.river.visits[5]) break
      if (!s.studies[5]) {
        if (s.pop < 500 && s.zone !== 15) {
          await tap('tab0')
          await tap('map')
          await tap('zone15')
        }
        await tap('tab4')
        await tap('library')
        await tap('study5', true)
      }
      if (!s.river.trip) await sail()
      else await wait(s.river.trip.remaining * 2)
      continue
    }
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
      for (const [i, branch] of [0, 1, 2, 1, 1].entries()) {
        if (branch === null || (await read()).studies[i]) continue
        await tap('branch' + branch)
        await tap('study' + i, true)
      }
    }
    {
      s = await read()
      const chapel = s.front >= 8 && s.front < 14
      const region = chapel ? 1 : 0
      const hasMaterial = s.finds[region] || s.crafted[region]
      const focus = s.front >= 14 ? 1 : !hasMaterial ? 2 : chapel ? 0 : 1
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
    {
      s = await read()
      const marching = s.army.reduce((sum, n) => sum + n, 1)
      const formation = marching >= 40 ? 3 : marching >= 12 ? 2 : marching >= 3 ? 1 : 0
      const role = s.kin[3] ? 6 : s.kin[0] ? 4 : s.rooms[5] ? 2 : 0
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
        if (role !== s.destination) await tap('dest' + role)
        await tap('fill', true)
      }
      if (formation !== s.formation) {
        await tap('tab1')
        await tap('page2')
        if (formation !== s.formation) await tap('line' + formation, true)
      }
    }
    await tap('tab0')
    s = await read()
    if (s.rooms[5] && !last) {
      await tap('tab1')
      await tap('drills')
      await tap('saveRoll0')
      await tap('drill0')
      await saveShot('drill')
      await tap('applyDrill', true)
      await tap('tab0')
      last = 1
    }
    if (process.env.EARLY_RAIDS && s.front === [7, 13, 19][s.world.cities[0].clears]) {
      await tap('visit0')
      await battle(0)
      await tap('tab0')
      s = await read()
      console.log('Early raid', seconds, s.front, s.pop, s.losses)
      if (s.front === 20) {
        assert.equal(s.world.cities[0].clears, 3)
        assert.deepEqual(errors, [])
        console.log('Early raids passed')
        break
      }
    }
    if (s.front >= 8) {
      await sail()
      await tap('tab0')
      s = await read()
    }
    if (
      s.drills.loss?.zone === s.front &&
      strength(s) <
        [1, 2, 3, 4, 5, 9, 14, 24, 36, 48, 65, 85, 108, 135, 165, 195, 235, 280, 340, 420][s.front] * 1.3 &&
      s.front !== 16
    ) {
      if (s.farm < 0) await tap('farm' + (s.front - 1), true)
      continue
    } else if (s.farm >= 0 && s.front !== 16) await tap('stopFarm', true)
    if (s.front > s.zone && !s.rest) await tap('zone' + s.front, true)
    if (s.front === 19) await saveShot('orchard')
  }
  if (!process.env.EARLY_RAIDS) {
    await info('FINISH')
    console.log({ floor20, dispatched, yardTaps, taps, errors })
    assert.ok((await read()).river.visits[5])

    await p.reload()
    await enter()
    await saveShot('home')
    assert.ok((await read()).river.visits[5])
  }
  async function battle(i, siege = false) {
    const before = (await read()).world.cities[i].clears
    if (!siege) {
      if (before === 0) {
        await p
          .locator('.muster')
          .first()
          .evaluate((b) => b.scrollIntoView({ block: 'center' }))
        await saveShot('crew' + i)
      }
      await tap('raid')
    }
    let f = (await read()).world.fight
    console.log('start', i, before, f?.mode, f?.mission.counts, f?.mission.speed)
    for (let j = 0; f && j < 20; j++) {
      if (!j) await saveShot('fight' + i + (siege ? 'siege' : ''))
      if (i === 2 && before === 2 && j === 1) {
        await p.reload()
        assert.deepEqual((await read()).world.fight, f)
      }
      const moves = await p.locator('button[data-id^="issue"]').allInnerTexts()
      const scores = moves.slice(0, 3).map((label) => {
        if (label.includes('Finish')) return 1000
        if (label.includes('Defeat')) return -1000
        const gain = label.match(/(\d) → (\d)\/3/)
        return (
          Number(label.match(/(?:Keep|Resolve) (\d+)/)?.[1] ?? 0) +
          Number(label.match(/Deal (\d+)/)?.[1] ?? 0) * 0.45 +
          (gain ? (gain[2] - gain[1]) * 20 : 0)
        )
      })
      let order = scores.indexOf(Math.max(...scores))
      if (f.reserve && f.hp < 65 && scores[order] < 100) order = 3
      await tap('issue' + order)
      f = (await read()).world.fight
    }
    const s = await read()
    console.log(i, s.world.report)
    assert(!f)
    assert(siege ? s.world.cities[i].pact === 2 : s.world.cities[i].clears === before + 1)
  }
  if (process.env.EARLY_RAIDS) {
    assert.equal((await read()).world.cities[0].clears, 3)
    assert.equal((await read()).front, 20)
  } else {
    await tap('tab1')
    await tap('page0')
    await tap('amount25')
    const army = (await read()).army
    const largest = army.indexOf(Math.max(...army))
    await tap('minus' + largest)
    await tap('minus' + largest)
    await tap('amount5')
    for (const k of [1, 0, 3, 2, 5, 7, 6, 4]) if (!army[k]) await tap('plus' + k, true)
    await info('ROSTER')
    await tap('tab0')
    for (let i = 0; i < 8; i++) {
      await tap('worldMap')
      await tap('visit' + i)
      if (!i) {
        await tap('teach')
        await tap('calling2')
        await tap('returnHere')
      }
      // Pick teams for the two tasks through the same controls as a player.
      const names = [
        'Raiders',
        'Shields',
        'Archers',
        'Shamans',
        'Hobgoblins',
        'Bugbears',
        'Fomirelins',
        'Goblin Lords',
      ]
      const preferred = [
        [1, 0],
        [2, 0],
        [7, 4],
        [5, 2],
        [0, 6],
        [3, 6],
        [4, 5],
        [7, 3],
      ][i]
      for (const role of preferred) {
        const teams = await p.locator('button[data-id="swap0"],button[data-id="swap1"]').allInnerTexts()
        if (teams.some((t) => t.includes(names[role]))) continue
        const slot = teams.findIndex((t) => !preferred.some((k) => t.includes(names[k])))
        assert.ok(slot >= 0, teams.join(' '))
        await tap('swap' + slot)
        await tap('selectRole' + role)
      }
      for (let j = (await read()).world.cities[i].clears; j < 3; j++) await battle(i)
      if (i === 6) await tap('cityChoice5')
      if (i === 1) {
        await tap('tab0')
        continue
      }
      await tap('cityTab1')
      if (i === 0) {
        await tap('cityChoice7', true)
        await tap('cityChoice9', true)
      }
      const choice = i === 2 ? 1 : i === 4 ? 11 : 2
      await tap('consider' + choice)
      await tap('cityChoice' + choice)
      if (choice === 11) await battle(i, true)
      if (i >= 3 && i <= 5) {
        await tap('cityTab2')
        for (let j = 0; j < 6; j++) {
          if (!(await tap('cityChoice3', true))) {
            await info('Wait for school supplies')
            await wait(80)
            await tap('cityChoice3')
          }
        }
      }
      await tap('tab0')
    }
    await p.reload()
    const final = await read()
    console.log(final.world.cities, seconds, taps, errors)
    assert.equal(final.front, 20)
    assert(final.river.visits[5] && final.world.crossing)
    assert(final.world.cities.every((c) => c.clears === 3 && c.pact))
    assert.deepEqual(errors, [])
    if (process.env.SHOTS)
      await p.context().storageState({ path: resolve(process.env.SHOTS, 'before-seals.json') })
    for (let k = 0; k < 3; k++) {
      await tap('tab0')
      await tap('contracts')
      if (!(await tap('trial' + k, true))) {
        await wait(12)
        await tap('trial' + k)
      }
      await wait(80)
      console.log('seal', k, (await read()).seals)
      assert((await read()).seals[k])
    }
    for (let k = 0; k < 6; k++) {
      const count = 3 - (await read()).river.visits[k]
      if (count <= 0) continue
      await enter()
      await tap('port' + k)
      await tap('runs' + count)
      for (const j of [2, 0, 1, 3, 4, 5, 6, 7]) await tap('volunteer' + j, true)
      if (!(await tap('embark', true))) {
        await wait(180)
        await tap('embark')
      }
      const trip = (await read()).river.trip
      assert.equal(trip.port, k)
      await wait(trip.remaining * 2)
      console.log('voyages', (await read()).river.visits)
    }
    await enter()
    await tap('riverTab1')
    await tap('lamp')
    await saveShot('beacon')
    await p.reload()
    assert((await read()).river.beacon)
    console.log('Beacon', seconds, taps)
    assert.deepEqual(errors, [])
    console.log('PASS')
  }
} finally {
  await browser.close()
}
