import { openBoard } from './navigation'
import { mountSettings } from './settings'
import { familiar, pudding } from './familiar'
import { BUILDINGS as streetDefs } from '../data/buildings'
import type { BuildingId } from '../data/buildings'
import { Street, type Look } from '../render/street'
import {
  acknowledgeMeet,
  debugCrown,
  debugGold,
  debugStock,
  forceFlare,
  jumpToHour,
  nameInn,
  simulateHours,
} from '../sim/actions'
import { advance } from '../sim/advance'
import { createGame } from '../sim/create'
import { SAVE_KEY, offlinePlan, parseSave, readSave, serialize, writeSave } from '../sim/save'
import type { GameState, Recap } from '../sim/types'
import { ITEMS, type ItemId } from '../data/items'
import { isNight } from '../sim/time'
import { debugDress } from '../sim/gear'
import { bountyDone } from '../sim/bounties'
import { btn, el } from './dom'
import { mountDungeon } from './dungeon'
import { svg, weatherIcon } from './icons'
import { hoursAway, pillWhen } from './format'
import {
  fillSheet,
  paintFlareBanner,
  paintGoals,
  paintLive,
  paintTabs,
  type Tab,
  type Ui,
} from './views'

interface StreetHandle {
  destroy(): void
  setLook(look: Look): void
  lookMode(): Look
  postReport(): string
  resize(): void
  focus(id: BuildingId): void
  nudge(dir: number): void
  setPanelOpen?(open: boolean): void
  /** False when the renderer skipped the tick to pace against the dungeon panel. */
  frame(state: GameState, now: number): boolean | void
}


function mark<T extends HTMLElement>(node: T, testid: string): T {
  node.dataset.testid = testid
  return node
}

interface Session {
  state: GameState
  tab: Tab
  building: BuildingId
  heroId: string | null
  error: string
  dev: boolean
  devOpen: boolean
  scale: number
  recap: Recap | null
  capped: boolean
  toast: string
  drawn: number
  sheetOpen: boolean
  sheetFull: boolean
}

export function start(root: HTMLElement): void {
  const now = Date.now()
  const params = new URLSearchParams(location.search)
  const showcase = params.has('showcase')
  const saved = showcase ? null : readSave(localStorage, now)
  const session: Session = {
    state: saved?.state ?? createGame(now % 1_000_000_000 || 1),
    tab: 'street',
    building: 'guild',
    heroId: null,
    error: '',
    dev: new URLSearchParams(location.search).has('dev'),
    devOpen: false,
    scale: 1,
    recap: null,
    capped: false,
    toast: '',
    drawn: -1,
    sheetOpen: !showcase,
    sheetFull: false,
  }
  if (showcase) {
    nameInn(session.state, 'The Last Lantern')
    session.state.weather = 'clear'
    for (const b of Object.values(streetDefs)) session.state.buildings[b.id].level = b.maxLevel
  }
  if (saved) {
    const plan = offlinePlan(saved.gapMs)
    if (plan.ms > 0 && session.state.onboard !== 'name') {
      const recap = advance(session.state, plan.ms, { offline: true })
      if (plan.celebrate) {
        session.recap = recap
        session.capped = plan.capped
      }
    }
  }

  const app = el('div', 'app')
  app.classList.add('adaptive')
  const goals = el('div', 'goals')
  const pane = el('div', 'street-pane')
  let canvas = el('canvas')
  const hud = el('div', 'street-hud')
  const clock = el('button', 'clock')
  clock.type = 'button'
  clock.dataset.testid = 'clock'
  const clockIcon = el('span', 'clock-icon')
  const clockText = el('span', 'clock-text')
  clock.append(clockIcon, clockText)
  let skyKey = ''
  const paintClock = (): void => {
    clockText.textContent = pillWhen(session.state) + (session.scale === 1 ? '' : ` · ×${session.scale}`)
    const key = `${session.state.weather}:${isNight(session.state.timeMs)}`
    if (key !== skyKey) {
      skyKey = key
      clockIcon.replaceChildren(weatherIcon(session.state.weather, isNight(session.state.timeMs)))
    }
  }
  const gold = el('div', 'goldpill')
  gold.append(svg('coin', 'coin'))
  const goldText = el('span', '', '')
  goldText.dataset.gold = ''
  gold.append(goldText)
  let shownGold = session.state.gold
  const juiceGold = (): void => {
    const now = Math.floor(session.state.gold)
    const delta = now - Math.floor(shownGold)
    shownGold = session.state.gold
    if (!delta) return
    gold.classList.remove('bump', 'spend')
    void gold.offsetWidth
    gold.classList.add(delta > 0 ? 'bump' : 'spend')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gold.querySelector('.gold-fly')?.remove()
    const fly = el('span', delta > 0 ? 'gold-fly' : 'gold-fly spend', delta > 0 ? `+${delta}` : `${delta}`)
    fly.addEventListener('animationend', () => fly.remove())
    gold.append(fly)
  }
  const side = el('div', 'hud-side')
  const devToggle = el('button', 'icon-btn dev-toggle')
  devToggle.type = 'button'
  devToggle.hidden = true
  devToggle.dataset.testid = 'debug-toggle'
  side.append(gold, devToggle)
  hud.append(clock, goals, side)
  new ResizeObserver(([entry]) => {
    app.style.setProperty('--dock-top', Math.ceil(entry.contentRect.height + 14) + 'px')
  }).observe(hud)
  const dock = el('div', 'dungeon-dock')
  dock.dataset.testid = 'dungeon-dock'
  const panLeft = el('button', 'pan left')
  panLeft.type = 'button'
  panLeft.textContent = '‹'
  panLeft.setAttribute('aria-label', 'Scroll the street left')
  const panRight = el('button', 'pan right')
  panRight.type = 'button'
  panRight.textContent = '›'
  panRight.setAttribute('aria-label', 'Scroll the street right')
  pane.append(canvas, hud, dock, panLeft, panRight)
  if (showcase) pane.append(el('span', 'preview-status', 'Preview · progress won’t save'))
  const dungeon = mountDungeon(dock)
  // A boss, extra party tabs and scaled text can all change the dock height.
  new ResizeObserver(([entry]) => {
    pane.style.setProperty('--dock-height', Math.ceil(entry.contentRect.height) + 'px')
  }).observe(dock)
  const sheetWrap = el('div', 'sheet')
  const gripRow = el('div', 'sheet-bar')
  const grip = el('button', 'sheet-grip')
  grip.type = 'button'
  grip.dataset.testid = 'sheet-grip'
  grip.append(el('span', 'grip-bar'))
  grip.addEventListener('click', () => {
    if (session.sheetFull) session.sheetFull = false
    else session.sheetOpen = !session.sheetOpen
    render()
  })
  const sizeBtn = el('button', 'sheet-size')
  sizeBtn.type = 'button'
  sizeBtn.dataset.testid = 'sheet-size'
  sizeBtn.addEventListener('click', () => {
    session.sheetFull = !session.sheetFull
    session.sheetOpen = true
    render()
  })
  gripRow.append(grip, sizeBtn)
  const sheet = el('div', 'sheet-scroll')
  const flareHost = el('div', 'flare-host')
  sheetWrap.append(flareHost, gripRow, sheet)
  const tabs = el('nav', 'tabs')
  const toast = el('div', 'toast')
  app.append(pane, sheetWrap, tabs)
  new ResizeObserver(() => {
    app.style.setProperty('--tabs-height', tabs.offsetHeight + 'px')
  }).observe(tabs)
  const modals = el('div')
  const devHost = el('div', 'dev-overlay')
  root.replaceChildren(app, modals, devHost, toast)
  const updateAlert=()=>{
    const first=sheet.querySelector('.flare-live')
    flareHost.classList.toggle('scrolled',!!first && first.getBoundingClientRect().bottom<=sheet.getBoundingClientRect().top)
  }
  sheet.addEventListener('scroll',updateAlert)
  const guide=familiar(pane,sheetWrap,dock,()=>session.state)

  const onPick = (id: BuildingId): void => {
    session.sheetOpen = true
    session.building = id
    session.tab = 'street'
    session.error = ''
    if(id!=='gate' || !['west','east'].includes(canvas.dataset.scene??'')) street.focus(id)
    render()
  }
  function createStreet(): StreetHandle {
    const next = el('canvas')
    next.dataset.testid = 'street-canvas'
    next.dataset.frames = '0'
    next.dataset.art = 'loading'
    canvas.replaceWith(next)
    canvas = next
    const view: StreetHandle = new Street(next, onPick)
    return view
  }
  const street = createStreet()
  panLeft.addEventListener('click', () => street.nudge(-1))
  panRight.addEventListener('click', () => street.nudge(1))
  let taps = 0
  clock.addEventListener('click', () => {
    taps += 1
    if (taps >= 7) {
      session.dev = !session.dev
      taps = 0
      render()
    }
  })
  window.addEventListener('keydown', (event) => {
    if (event.key === '`') {
      session.dev = !session.dev
      render()
    }
  })

  const ui = (): Ui => ({
    state: session.state,
    tab: session.tab,
    building: session.building,
    heroId: session.heroId,
    error: session.error,
    dev: session.dev,
    scale: session.scale,
    go(tab) {
      session.sheetOpen = true
      session.tab = tab
      session.error = ''
      if (tab === 'heroes' && session.state.onboard === 'meet') acknowledgeMeet(session.state)
      render()
    },
    pickBuilding(id) {
      session.sheetOpen = true
      session.building = id
      session.tab = 'street'
      street.focus(id)
      render()
    },
    pickHero(id) {
      session.sheetOpen = true
      session.tab = 'heroes'
      session.heroId = id
      if (id && session.state.onboard === 'meet') acknowledgeMeet(session.state)
      render()
    },
    act(result) {
      session.error = result && result.ok === false ? result.error ?? 'That did not work.' : ''
      render()
      save()
    },
    exportSave() {
      const blob = new Blob([serialize(session.state, Date.now())], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'tin-shield-save.json'
      link.click()
      URL.revokeObjectURL(link.href)
    },
    importSave(file) {
      file.text().then((raw) => {
        const loaded = parseSave(raw, Date.now())
        if (!loaded) {
          session.error = 'That file is not a Guild Street save.'
          render()
          return
        }
        session.state = loaded.state
        session.heroId = null
        session.recap = null
        save()
        render()
      })
    },
    devAction(id) {
      runDev(id)
    },
    look: street.lookMode(),
    setLook(look) {
      street.setLook(look)
      render()
    },
  })

  // Stop visibilitychange and periodic saves from restoring the previous guild.
  let restarting = false
  function restart(): void {
    restarting = true
    location.reload()
  }
  function resetSave(): void {
    const now = Date.now()
    const fresh = createGame(now % 1_000_000_000 || 1)
    writeSave(localStorage, fresh, now)
    restart()
  }
  if (!showcase) {
    window.addEventListener('storage', event => {
      if (event.key !== SAVE_KEY || !event.newValue || session.state.onboard === 'name') return
      if (parseSave(event.newValue, Date.now())?.state.onboard === 'name') restart()
    })
  }
  mountSettings(side, ui, showcase ? undefined : resetSave)
  let shownReport: Recap | null = null
  let shownTab: Tab | null = null
  function render(): void {
    const view = ui()
    applyLayout()
    juiceGold()
    if (shownTab !== session.tab) {
      sheet.classList.remove('enter')
      void sheet.offsetWidth
      if (shownTab) {
        sheet.classList.add('enter')
        window.setTimeout(() => sheet.classList.remove('enter'), 320)
      }
      shownTab = session.tab
    }
    paintGoals(goals, view)
    paintTabs(tabs, session.tab, (tab) => {
      // Tapping the tab you are on lowers or raises the sheet; any other tab opens it.
      if (tab === session.tab) {
        session.sheetOpen = !session.sheetOpen
        render()
      } else view.go(tab)
    }, session.state)
    sheetWrap.classList.toggle('collapsed', !session.sheetOpen)
    sheetWrap.classList.toggle('full', session.sheetOpen && session.sheetFull)
    fillSheet(sheet, view)
    paintFlareBanner(flareHost, session.state, session.tab, session.sheetOpen, () => {
      view.go('expeditions')
      sheet.scrollTop = 0
    })
    updateAlert()
    paintLive(session.state)
    paintClock()
    sizeBtn.replaceChildren(svg(session.sheetFull ? 'shrink' : 'grow', 'mark'))
    sizeBtn.setAttribute('aria-label', session.sheetFull ? 'Make the panel smaller' : 'Make the panel full height')
    grip.setAttribute('aria-label', session.sheetOpen ? 'Lower the panel' : 'Raise the panel')
    grip.setAttribute('aria-expanded', String(session.sheetOpen))
    toast.textContent = session.toast
    if (!session.recap || session.recap!==shownReport) {
      shownReport=session.recap
      modals.replaceChildren()
      const modal = buildModal()
      if (modal) modals.append(modal)
    }
    devHost.replaceChildren()
    devToggle.hidden = !session.dev
    devToggle.replaceChildren(svg('bug', 'mark'), el('span', 'icon-label', session.devOpen ? 'Close' : 'Debug'))
    devToggle.classList.toggle('on', session.devOpen)
    devToggle.onclick = () => {
      session.devOpen = !session.devOpen
      render()
    }
    const modalOpen = session.recap !== null || session.state.onboard === 'name'
    if (session.dev && session.devOpen && !modalOpen) devHost.append(devPanel())
    guide(view,modalOpen||session.devOpen||(session.sheetFull && session.sheetOpen)||showcase)
    session.drawn = session.state.rev
  }

  function buildModal(): HTMLElement | null {
    if (session.state.onboard === 'name') return nameModal()
    if (session.recap) return recapModal(session.recap, session.capped)
    return null
  }

  function nameModal(): HTMLElement {
    const root = el('div', 'modal-root')
    const box = el('div', 'modal')
    const wizard=pudding()
    wizard.className='welcome-cat'
    box.append(wizard,el('h2', '', 'The sign is blank'),el('p','dim','“Name the inn. I’ve already reserved the warm chair.”  — Pudding'))
    box.append(el('p', '', 'You have a guild hall in Kesh, a lantern, and one goblin who stayed. What do you call the inn?'))
    const form = el('form')
    const input = el('input')
    input.name = 'inn'
    input.dataset.testid = 'inn-name'
    input.maxLength = 28
    input.required = true
    input.placeholder = 'The Last Lantern'
    input.autocomplete = 'off'
    const error = el('p', 'error', session.error)
    form.append(el('label', '', 'Inn name'), input, error)
    form.append(btn('Hang the sign', '', () => undefined))
    const submit = form.querySelector('button')
    if (submit) {
      submit.type = 'submit'
      submit.dataset.testid = 'hang-sign'
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const result = nameInn(session.state, input.value)
      session.error = result.ok ? '' : result.error ?? ''
      if (result.ok) save()
      render()
    })
    box.append(form)
    root.append(box)
    return root
  }

  function recapModal(recap: Recap, capped: boolean): HTMLElement {
    const root = el('div', 'modal-root')
    const box = el('div', 'modal')
    const dayWord = recap.days === 1 ? '1 day' : `${recap.days} days`
    box.append(el('h2', '', 'Morning report'))
    box.append(el('p','dim',hoursAway(recap.ms)+' away'+(recap.days?' · '+dayWord:'')+(capped?' · 8h limit reached':'')))
    const totals=el('div','morning-totals')
    for(const [value,label] of [[recap.homes.length,'Returns'],[recap.gold+'g','Income'],[recap.levels.length,'Notices']]){
      const stat=el('div')
      stat.append(el('strong','',String(value)),el('span','',String(label)))
      totals.append(stat)
    }
    box.append(totals)
    const s=session.state
    const ready=s.bounties.filter(b=>!b.claimed && bountyDone(s,b)).length
    if(s.victories.length) box.append(el('p','story-copy',s.victories.at(-1)!.why))
    if(ready) box.append(el('p','synergy',ready+(ready===1?' bounty':' bounties')+' to claim at the guild.'))
    if(recap.supportGold) box.append(el('p','dim','Repeat support spent '+recap.supportGold+'g.'))
    for(const death of recap.deaths) box.append(el('p','error',death))
    function group(label:string,lines:string[]){
      if(!lines.length) return
      const d=el('details','folio')
      d.append(el('summary','',label+' · '+lines.length))
      for(const line of lines) d.append(el('p','',line))
      box.append(d)
    }
    group('Injuries',recap.injuries)
    group('Levels and lessons',recap.levels)
    const goods=Object.entries(recap.items).map(([id,n])=>n+' × '+ITEMS[id as ItemId].name)
    if(recap.tavern) goods.unshift('Tavern income · '+recap.tavern+'g')
    group('Stock and takings',goods)
    const moments=recap.moments.filter(line=>!line.endsWith('went back down on its own.'))
    const repeats=recap.moments.length-moments.length
    if(repeats) moments.push('Repeat departures · '+repeats)
    group('Guild news',moments)
    group('Returns · newest first',[...recap.homes].reverse())
    group('Flare notes',[...recap.coped,...(recap.copedExtra?[recap.copedExtra+' other calls handled.']:[])])
    function closeReport(){
      session.recap=null
      s.pendingLevels=s.pendingLevels.filter(line=>!recap.levels.includes(line))
      save()
    }
    if(s.flags.returnedOnce) box.append(btn('Review returns','',()=>{closeReport();openBoard(ui(),'returns')}))
    box.append(btn('Back to the street','ghost',()=>{closeReport();ui().go('street')}))
    root.append(box)
    return root
  }

  function devPanel(): HTMLElement {
    const box = el('div', 'dev')
    box.dataset.testid = 'debug-panel'
    box.append(el('strong', '', 'Debug'))
    box.append(el('p', 'dim', street.postReport()))
    const speeds = el('div', 'actions')
    for (const speed of [1, 10, 60]) {
      speeds.append(btn(`×${speed}`, session.scale === speed ? '' : 'ghost small', () => {
        session.scale = speed
        render()
      }))
    }
    box.append(speeds)
    box.append(mark(btn('Skip to night', 'ghost small', () => runDev('night')), 'debug-night'))
    box.append(mark(btn('Noon', 'ghost small', () => runDev('noon')), 'debug-noon'))
    box.append(btn('End the day', 'ghost small', () => runDev('dawn')))
    box.append(btn('Rain', 'ghost small', () => runDev('rain')))
    box.append(btn('Snow', 'ghost small', () => runDev('snow')))
    box.append(btn('Clear sky', 'ghost small', () => runDev('clear')))
    box.append(btn('Trigger a flare', 'ghost small', () => runDev('flare')))
    const hours = el('div', 'actions')
    for (const h of [1, 4, 8]) hours.append(btn(`${h}h away`, 'ghost small', () => runDev(`away-${h}`)))
    box.append(hours)
    box.append(btn('Add 40 gold', 'ghost small', () => runDev('gold')))
    box.append(btn('Fill the larder', 'ghost small', () => runDev('stock')))
    box.append(btn('Place the crown', 'ghost small', () => runDev('crown')))
    box.append(mark(btn('Dress the goblin', 'ghost small', () => runDev('dress')), 'debug-dress'))
    return box
  }

  function runDev(id: string): void {
    if (id === 'night') note(jumpToHour(session.state, 20))
    else if (id === 'noon') note(jumpToHour(session.state, 12))
    else if (id === 'dawn') note(jumpToHour(session.state, 5))
    else if (id === 'rain' || id === 'snow' || id === 'clear') session.state.weather = id
    else if (id === 'flare') {
      if (!forceFlare(session.state)) session.error = 'No party is out.'
    } else if (id.startsWith('away-')) {
      const hours = Number(id.slice(5))
      const recap = simulateHours(session.state, hours)
      session.recap = recap
      session.capped = hours >= 8
    } else if (id === 'gold') debugGold(session.state, 40)
    else if (id === 'stock') debugStock(session.state)
    else if (id === 'crown') debugCrown(session.state)
    else if (id === 'dress') {
      debugDress(session.state)
    }
    save()
    render()
  }

  function note(recap: Recap): void {
    session.toast = recap.levels[0] || recap.homes[0] || recap.deaths[0] || ''
    if (session.toast) window.setTimeout(() => { session.toast = ''; toast.textContent = '' }, 4200)
  }

  function save(): void {
    if (!showcase && !restarting) writeSave(localStorage, session.state, Date.now())
  }

  function applyLayout(): void {
    const w = app.clientWidth
    const h = app.clientHeight
    // Reserve at least 368 CSS pixels for the street beside a 320px sheet.
    // Measure inside the safe-area padding, including when running split screen.
    const style = getComputedStyle(app)
    const usable = style ? w - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) : w
    const wide = usable >= 688
    app.style.setProperty('--menu-width', Math.min(460, Math.max(320, usable * 0.4)) + 'px')
    app.classList.toggle('wide', wide)
    // Cover screens and phones held sideways: less height than the menus want.
    app.classList.toggle('short', h < 760)
    app.classList.toggle('tiny', h < 600)
    app.classList.toggle('narrow', w < 360)
    street.resize()
  }

  let last = performance.now()
  let hiddenAt = 0
  function frame(nowMs: number): void {
    const dt = Math.min(250, nowMs - last)
    last = nowMs
    if (!document.hidden && session.state.onboard !== 'name') {
      const flareOpen = session.state.parties.some((party) => party.flare)
      const scale = flareOpen ? Math.min(session.scale, 3) : session.scale
      const recap = advance(session.state, dt * scale, { offline: false })
      if (recap.levels.length || recap.homes.length || recap.deaths.length) note(recap)
      if (session.state.rev !== session.drawn) render()
    }
    dungeon.frame(session.state, nowMs)
    street.setPanelOpen?.(dungeon.drawing())
    if (street.frame(session.state, nowMs) !== false) canvas.dataset.frames = String(Number(canvas.dataset.frames || '0') + 1)
    paintLive(session.state)
    paintClock()
    requestAnimationFrame(frame)
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now()
      save()
      return
    }
    const gap = hiddenAt ? Date.now() - hiddenAt : 0
    hiddenAt = 0
    last = performance.now()
    if (session.state.onboard !== 'name' && gap > 0) {
      const plan = offlinePlan(gap)
      if (plan.ms > 0) {
        const recap = advance(session.state, plan.ms, { offline: true })
        if (plan.celebrate) {
          session.recap = recap
          session.capped = plan.capped
          render()
        }
      }
    }
    save()
  })
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(applyLayout).observe(app)
  } else window.addEventListener('resize', applyLayout)
  window.setInterval(save, 5000)
  window.addEventListener('guild-models', () => {
    if (session.state.onboard !== 'name') render()
  })
  render()
  requestAnimationFrame(frame)
}
