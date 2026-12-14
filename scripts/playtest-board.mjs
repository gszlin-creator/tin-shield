// Run with node scripts/playtest-board.mjs. All saves live in an isolated browser context.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 5184 } })
let browser
try {
  await server.listen()
  await mkdir('playtest', { recursive: true })
  const base = server.resolvedUrls.local[0]
  browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined,
    args: ['--use-angle=swiftshader', '--enable-webgl'] })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(120_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  // Seed before opening the game so a live session cannot overwrite the fixture.
  await page.goto(base + '?monsters')
  await page.evaluate(async () => {
    const mod = path => import(new URL('src/sim/' + path + '.ts', location.href).href)
    const { createGame } = await mod('create')
    const { nameInn } = await mod('actions')
    const { makeHero, levelUp } = await mod('heroes')
    const { writeSave } = await mod('save')
    const s = createGame(104)
    nameInn(s, 'River House')
    s.stats.king = s.stats.abbess = s.flags.returnedOnce = s.flags.bellDismissed = true
    s.stats.deepest = 18
    s.standing.unlocked = true
    s.quay.cleared = 4
    s.buildings.guild.level = 3
    s.onboard = 'done'
    s.gold = 800
    const {tickBounties}=await mod('bounties')
    tickBounties(s)
    Object.assign(s.bounties[0], {kind:'runs',base:0,target:1})
    s.stats.runs=1
    s.stock.meal = s.stock.tonic = 0
    s.lastBattle = { party:'Lantern watch', why:'Retreated at the cistern.', floors:[
      {floor:18, members:[{name:'Fen',role:'Guard',power:100}], power:100, threat:150, margin:0.75, cleared:false}
    ] }
    const species = ['goblin', 'elf', 'stonebound', 'human', 'drake', 'dwarf', 'mirefolk', 'corvi']
    s.heroes = Array.from({ length: 16 }, (_, i) => {
      const classId = ['warden', 'scout', 'mage', 'striker'][i % 4]
      const h = makeHero(s, { classId, species: species[i % species.length] })
      while (h.level < (i ? 10 : 3)) levelUp(h)
      return h
    })
    writeSave(localStorage, s, Date.now())
  })
  await page.goto(base, { waitUntil: 'networkidle' })
  const test = id => page.getByTestId(id)
  const hit = locator => locator.evaluate(node => node.click())
  async function capture(selector, file) {
    await page.locator(selector).first().evaluate(node => node.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(600)
    const overflow = await page.locator('.sheet-scroll').first().evaluate(node => node.scrollWidth - node.clientWidth)
    assert.equal(overflow, 0, file)
    await page.screenshot({ path: 'playtest/' + file + '.png' })
  }
  // At rest the paw can overhang the sheet. The hit box must stop at its rim.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const pudding = page.locator('.pudding')
  await pudding.locator('.lounge').waitFor({ state: 'visible' })
  const aligned = () => {
    const cat = document.querySelector('.pudding')
    const rim = document.querySelector('.sheet').getBoundingClientRect().top
    return Math.abs(cat.getBoundingClientRect().bottom - rim) <= 1
      && cat.querySelector('.lounge').getBoundingClientRect().bottom > rim
  }
  await page.waitForFunction(aligned)
  await page.screenshot({ path: 'playtest/pudding.png' })
  await test('sheet-grip').click()
  await page.waitForFunction(() => document.querySelector('.sheet.collapsed'))
  // ResizeObserver can run a frame later on software-rendered phones.
  await page.waitForFunction(aligned)
  await pudding.click()
  await page.locator('.aside-cat').waitFor({ state: 'visible' })
  await page.screenshot({ path: 'playtest/pudding-advice.png' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await hit(test('tab-street'))
  const desk=page.locator('.guild-desk')
  const deskLink=name=>desk.locator('button').filter({hasText:name})
  await desk.locator('summary').click()
  await capture('.guild-desk','guild-desk')
  assert.match(await desk.innerText(),/1 reward to claim/)
  await hit(deskLink('Bounty board'))
  await hit(page.locator('.bounty button:enabled').first())
  assert.equal(await desk.locator('.due').count(),0)
  await hit(deskLink('Return reports'))
  await page.locator('.folio').last().waitFor()
  await hit(test('tab-street'))
  await hit(deskLink('Plan a run'))
  await page.locator('.dispatch').waitFor()
  await hit(test('tab-street'))
  await hit(deskLink('Repeat support'))
  const budget=page.locator('.standing button').filter({hasText:'48g'})
  await hit(budget)
  assert.equal(await budget.getAttribute('aria-pressed'),'true')
  await hit(deskLink('Ready heroes'))
  assert.equal(await page.locator('[data-group=Ready]').getAttribute('aria-pressed'),'true')
  await hit(page.getByRole('button', { name: 'Make the panel full height' }))
  await hit(page.locator('[data-group=Ready]'))
  await capture('.crew-tools', 'roster-next')
  const scroller=page.locator('.sheet-scroll')
  await scroller.evaluate(n=>{ n.scrollTop=300 })
  const offset=await scroller.evaluate(n=>n.scrollTop)
  await hit(test('hero-row').nth(5))
  assert.equal(await scroller.evaluate(n=>n.scrollTop), 0)
  await hit(test('hero-back'))
  assert.equal(await scroller.evaluate(n=>n.scrollTop), offset)
  await hit(test('hero-row').first())
  await hit(page.locator('.class-book summary'))
  await capture('.class-book', 'tutor')
  await hit(page.locator('.tuition button'))
  await page.getByText('Ready to level at dawn.').first().waitFor()
  await hit(test('hero-plan'))
  assert.equal(await page.locator('.rank.filled').count(), 1)
  await hit(page.locator('[data-board=west]'))
  await capture('.board-nav','routes')
  await hit(page.locator('.contract button'))
  assert.match(await page.locator('.contract').innerText(), /The missing leaf/)
  await hit(page.locator('[data-board=returns]'))
  await capture('.board-nav','returns')
  assert.match(await page.locator('.folio').last().innerText(), /Power 100.0 .*Threat 150.0/)
  await hit(page.getByRole('button',{name:'Plan next run'}))
  assert.equal(await page.locator('.rank.filled').count(), 1)
  await hit(page.locator('[data-zone=gardens]'))
  await hit(page.locator('[data-buy=tonic]'))
  assert.equal(await page.locator('[data-buy=tonic]').count(), 0)
  assert.equal(await page.locator('.rank.filled').count(), 1)
  const tools = page.locator('.dispatch > .crew-tools button')
  await hit(tools.first())
  assert.equal(await page.locator('.rank.filled').count(), 4)
  await capture('.dispatch', 'board-next')
  await hit(page.locator('.route-steps button').nth(3))
  await hit(page.locator('.odds summary'))
  await hit(test('tab-stock'))
  await hit(page.locator('.projects summary'))
  const project=page.locator('.project-row').filter({hasText:'Old shrine'}).locator('button')
  await hit(project)
  assert.equal(await project.textContent(),'Release')
  await hit(project)
  assert.equal(await project.textContent(),'Reserve')
  await hit(page.locator('[data-stock=Supplies]'))
  assert.equal(await page.locator('.stock-group').count(), 1)
  await capture('.stock-filters','stock-supplies')
  await hit(test('tab-expeditions'))
  await page.locator('.floor-note').filter({ hasText: 'Warm Cistern' }).waitFor()
  assert.equal(await page.locator('.odds details').evaluate(node => node.open), true)
  await page.setViewportSize({ width: 320, height: 810 })
  await capture('.dispatch', 'board320')
  assert.match(await page.locator('.outlook').innerText(), /Start on F15.*\nF18 · Power .*Threat /)
  await page.evaluate(() => document.documentElement.style.setProperty('--ui-scale', '1.2'))
  await capture('.dispatch', 'board320-large')
  assert.ok(await page.evaluate(() => {
    const fits = n => n.scrollWidth <= n.clientWidth && getComputedStyle(n).fontSize === '16.8px'
    return [...document.querySelectorAll('.tab span:not(.mark,.tab-badge)')].every(fits)
      && document.querySelector('.street-hud').getBoundingClientRect().bottom <= document.querySelector('.sheet').getBoundingClientRect().top
      && document.querySelector('.coin').clientWidth > 0
  }), 'Large navigation, goal and currency must fit')
  await page.evaluate(() => document.documentElement.style.setProperty('--ui-scale', '1'))
  await hit(tools.last())
  assert.equal(await page.locator('.rank.filled').count(), 0)
  await hit(test('party-hero').first())
  const leader = await page.locator('.rank strong').first().textContent()
  await hit(tools.first())
  assert.equal(await page.locator('.rank strong').first().textContent(), leader)
  await hit(test('send-party'))
  await test('party-card').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Roster, tutor, draft, resupply, board navigation, stock and dispatch passed.')
  await page.close()

  // A separate context exercises the untouched onboarding sequence and timed alert.
  const fresh = await browser.newPage({ viewport: { width:390, height:844 }, isMobile:true, hasTouch:true })
  fresh.setDefaultTimeout(90000)
  fresh.on('pageerror',error=>errors.push(error.message))
  await fresh.goto(base+'?dev=1')
  const byId = id=>fresh.getByTestId(id)
  await byId('inn-name').fill('The Candle')
  await byId('hang-sign').click()
  assert.equal(await fresh.locator('.guild-desk').count(),0)
  await fresh.getByRole('button',{name:'Meet them'}).click()
  await byId('hero-plan').waitFor()
  await byId('sheet-size').click()
  await fresh.waitForTimeout(700)
  await fresh.screenshot({path:'playtest/hero-actions.png'})
  await byId('sheet-size').click()
  await byId('hero-plan').click()
  assert.equal(await byId('party-hero').first().isChecked(),true)
  await byId('send-party').click()
  await byId('party-card').waitFor()
  await hit(byId('goal-chip'))
  await hit(fresh.locator('.goal-list .goal').first())
  assert.equal(await byId('plot-forge').getAttribute('aria-selected'),'true')
  await hit(byId('tab-stock'))
  await hit(byId('debug-toggle'))
  await hit(fresh.getByRole('button',{name:'Trigger a flare'}))
  await hit(byId('debug-toggle'))
  await byId('flare-banner').getByRole('button').click()
  await fresh.locator('.flare-live').waitFor()
  assert.equal(await fresh.locator('.sheet-scroll').evaluate(n=>n.scrollTop),0)
  await fresh.waitForTimeout(700)
  const response=fresh.locator('.flare-live .choices button:enabled').first()
  assert.ok(await response.evaluate(n=>n.getBoundingClientRect().bottom<=n.closest('.sheet-scroll').getBoundingClientRect().bottom))
  await fresh.screenshot({path:'playtest/flare-response.png'})
  await response.click()
  await fresh.locator('.flare-live').waitFor({state:'detached'})
  assert.deepEqual(errors,[])
  console.log('Fresh sign, hero selection, dispatch, forge goal and flare routing passed.')
} finally {
  await browser?.close()
  await server.close()
}
