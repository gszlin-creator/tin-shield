// Sample the real renderer on a fixed animation clock. No writes to a player's save.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const b = await chromium.launch({ executablePath: process.env.PLAYTEST_CHROME || undefined })
try {
  const p = await b.newPage({ viewport: { width: 1068, height: 884 } })
  await p.addInitScript(() => {
    window.setInterval = () => 0
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('.actor canvas')
  const count = await p.evaluate(async () => {
    const { animatePanel } = await import('/tin-shield/src/watch/motion.ts')
    const { prepareAtlas } = await import('/tin-shield/src/watch/rig.ts')
    const { forms, styleOf, makeIdle, classes, abilities } = await import('/tin-shield/src/watch/idle.ts')
    const atlas = await prepareAtlas()
    const { loadForm } = await import('/tin-shield/src/watch/animation/formation.ts')
    await Promise.all([1, 3, 11].map(loadForm))
    const template = document.querySelector('.window').cloneNode(true)
    template.querySelector('.actor').replaceChildren()
    template.querySelectorAll('.spark,.hit,.hurt,.healing').forEach((e) => e.remove())
    document.body.replaceChildren()
    const style = document.createElement('style')
    style.textContent =
      'body{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px;background:#0a101d} body:before{display:none}article{border:1px solid #a0784d;border-radius:10px;overflow:hidden;width:100%;background:#1c293f}article .window{width:100%;height:174px;min-height:0}article b{display:block;padding:3px 10px;font:700 23px/1.15 var(--pixel);color:#ffda87}article small{float:right;font:800 14px/26px var(--body);color:#9bdac8} .paint,.enemy i{animation:none!important}'
    document.head.append(style)
    let clock = 0,
      queue = []
    performance.now = () => clock
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.step = (ms) => {
      clock = ms
      const q = queue
      queue = []
      q.forEach((f) => f(ms))
    }
    function panel(body, action, job = -1, grade = 0, special = true) {
      const i = makeIdle()
      const path = body - 11,
        base = body >= 17
      if (path >= 0) i.active = base ? body - 17 : Math.floor(path / 2)
      else i.body = body
      const role = styleOf(i)
      const card = document.createElement('article')
      const name = base
        ? classes[i.active].name
        : path >= 0
          ? classes[i.active].paths[path % 2]
          : forms[body].name
      const sub =
        action === 'enter'
          ? 'Walk'
          : job >= 0
            ? 'Mining'
            : base
              ? abilities[i.active][0]
              : path >= 0
                ? abilities[i.active][4 + (path % 2)]
                : special
                  ? forms[body].active
                  : 'Shield bash'
      card.innerHTML = '<b><small>' + sub + '</small>' + name + '</b>'
      const el = template.cloneNode(true)
      el.dataset.body = base ? 0 : body
      el.dataset.job = job
      el.dataset.throws = special ? forms[body]?.throws || 0 : 0
      el.className = 'window wet role' + role + ' ' + (job < 0 ? 'battle ' : '') + action
      if (job >= 0) {
        el.className = 'window mine work0'
        el.querySelector('.paint').removeAttribute('style')
        el.setAttribute('data-working', '')
        el.querySelector('.enemy')?.remove()
      }
      card.append(el)
      document.body.append(card)
      animatePanel(
        el,
        atlas,
        [grade, grade, grade],
        0,
        grade,
        role,
        special ? (base ? 0 : path >= 0 ? 4 + (path % 2) : forms[body].effect) : -1,
        0,
        [grade, grade, grade],
      )
      return card
    }
    let tested = 0
    for (let id = 1; id < 20; id++)
      for (const [act, job] of [
        ['enter', -1],
        ['strike', -1],
        ['guard', -1],
        ...Array.from({ length: 7 }, (_, j) => ['', j]),
      ]) {
        clock = 0
        queue = []
        const card = panel(id, act, job, (id + job + 1) % 3, act === 'strike')
        const actor = card.querySelector('.actor canvas')
        const frame = actor.toDataURL()
        for (const ms of [300, 510, 680]) {
          window.step(ms)
          if (frame === actor.toDataURL()) throw Error('Frozen ' + [id, act, job, ms])
          const data = actor.getContext('2d').getImageData(0, 0, 160, 112).data
          if (data.filter((v, k) => k % 4 === 3 && v > 128).length < 500) throw Error('Missing sprite ' + id)
        }
        if (job < 0) {
          window.step(2000)
          if (actor.dataset.motion !== 'idle') throw Error('Missing recovery ' + id)
        }
        card.remove()
        tested++
      }
    clock = 0
    queue = []
    window.show = (adv) => {
      document.body.replaceChildren()
      clock = 0
      queue = []
      const ids = adv ? [17, 18, 19, 11, 13, 15, 12, 14, 16, 9, 6, 10] : [5, 6, 7, 1, 8, 9, 2, 10, 0, 3, 4, 5]
      ids.forEach((id, k) =>
        panel(id, k === 11 && !adv ? 'enter' : 'strike', adv && k >= 9 ? 0 : -1, 0, id !== 0),
      )
    }
    window.show(false)
    await document.fonts.ready
    return tested
  })
  console.log(count, 'rig and action combinations passed')
  if (process.env.RIG_FRAMES) {
    const path = process.env.RIG_FRAMES
    mkdirSync(path, { recursive: true })
    for (const adv of [false, true]) {
      await p.evaluate((a) => window.show(a), adv)
      for (let n = 0; n < 40; n++) {
        await p.evaluate((ms) => window.step(ms), n * 50)
        await p.screenshot({ path: path + '/' + String(n + (adv ? 40 : 0)).padStart(2, '0') + '.png' })
      }
    }
  }
} finally {
  await b.close()
  await server.close()
}
