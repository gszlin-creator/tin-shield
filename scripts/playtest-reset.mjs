// Run after npm run build. The save and downloaded copy live in an isolated context.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 5191 } })
let browser
try {
  await mkdir('playtest', { recursive: true })
  browser = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined,
    args: ['--use-angle=swiftshader', '--enable-webgl'] })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(110000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const button = name => page.getByRole('button', { name, exact: true })
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('tin-shield-save-v1')).state)
  await page.goto(server.resolvedUrls.local[0])
  await page.getByTestId('inn-name').fill('Amber Bell')
  await page.getByTestId('hang-sign').click()
  await page.getByTestId('settings').click()
  await button('Increase UI scale').click()
  const download = page.waitForEvent('download')
  await button('Export save').click()
  assert.equal(JSON.parse(await readFile(await (await download).path(), 'utf8')).state.innName, 'Amber Bell')
  await button('Reset save').click()
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Keep playing')
  await page.screenshot({ path: 'playtest/reset-save.png' })
  await button('Keep playing').click()
  assert.equal((await saved()).innName, 'Amber Bell')
  await page.setViewportSize({ width: 320, height: 680 })
  await button('Reset save').click()
  assert.ok(await page.locator('.reset-confirm').evaluate(n=>n.scrollWidth<=n.clientWidth))
  await Promise.all([page.waitForEvent('load'),button('Erase and start over').click()])
  await page.getByTestId('inn-name').waitFor()
  assert.equal((await saved()).onboard, 'name')
  await page.reload()
  await page.getByTestId('inn-name').waitFor()
  assert.equal((await saved()).innName, '')
  assert.equal(await page.evaluate(()=>localStorage.getItem('tin-shield-ui-scale')), '105')
  assert.deepEqual(errors, [])
  console.log('Export, cancellation, confirmed reset, reload and display preferences passed.')
} finally {
  await browser?.close()
  server.httpServer.close()
}
