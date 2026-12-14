import { mapFormation } from '../sim/desk'
import { available } from '../sim/economy'
import { contractCard, contractVisible, projects, supportRules } from './steward'
import { menu, openBoard, beginPage, urgent } from './navigation'
import { bountyDone } from '../sim/bounties'
import { completeParty, readyForParty } from '../sim/recommend'
import './board.css'
import { looksFor, outfitIndex } from '../render/kesh/wardrobe'
import { BUILDINGS, STREET_ORDER, type BuildingId } from '../data/buildings'
import { CLASSES } from '../data/classes'
import { DUNGEONS, DUNGEON_IDS, floorDef, type DungeonId } from '../data/dungeon'
import { ITEMS, RECIPES, TIER_NAMES, isGear, type ItemId, type Tier } from '../data/items'
import { ARCHETYPES } from '../data/personalities'
import { SPECIES } from '../data/species'
import { INJURIES, QUIRKS, SCARS } from '../data/traits'
import { epithet } from '../sim/epithet'
import { areClose, areFriends, areRivals } from '../sim/ties'
import { portrait } from '../render/actors'
import {
  buy,
  clearNotice,
  dismissBell,
  craft,
  dismissLevels,
  hire,
  nudgePrice,
  retire,
  sell,
  salvage,
  reforge,
  setRepeat,
  cancelOrder,
  sendParty,
  setStanding,
  tendHero,
  tendQuote,
  upgradeBuilding,
  type ActionResult,
} from '../sim/actions'
import { answerFlare, buyAndSend, buyAndSendCost, wanted } from '../sim/flares'
import { bellAskVisible } from '../sim/onboard'
import { activePath, pathName, veteranLevel } from '../sim/classes'
import { classBook, clearDraft, lineup, partyDraft, ranks } from './guildbook'
import { chapelTraining, MOD, PATHS, POLLEN, RUN, xpToNext } from '../data/balance'
import {
  activeSynergies,
  buyPrice,
  canCraft,
  dungeonOpen,
  forecast,
  steadyFloor,
  goalStrip,
  guildTitle,
  nextPartySlotLevel,
  partyCap,
  charterHint,
  partySlotNote,
  partyHeroes,
  recruitCost,
  rosterCap,
  rosterSize,
  rescueCost,
  recipeCost,
  sellPrice,
  upgradeQuote,
} from '../sim/derive'
import type { GameState, Hero, Order, Party } from '../sim/types'
import { btn, el } from './dom'
import { coins, describeEffects } from './format'
import { kitPanel } from './kit'
import { REFORGE_COUNT, reforgeInto } from '../sim/gear'
import { bountyBoard } from './bounties'
import { svg } from './icons'
import { look, setLook as setLookPrefs } from './look'

/** The trait chip left open on the Heroes page, kept across redraws. */
let openTrait: { hero: string; key: string } = { hero: '', key: '' }

import { wavesFor } from '../data/monsters'
import { combatNotes, battleReport, board, stats, interior, pedia } from './fieldbook'
import { points, tree } from '../sim/training'
import { kin, trades } from '../data/frontier'
export type Tab = 'street' | 'heroes' | 'expeditions' | 'stock' | 'pedia' | 'ledger'

export interface Ui {
  state: GameState
  tab: Tab
  building: BuildingId
  heroId: string | null
  error: string
  dev: boolean
  scale: number
  go(tab: Tab): void
  pickBuilding(id: BuildingId): void
  pickHero(id: string | null): void
  act(result: ActionResult | void): void
  exportSave(): void
  importSave(file: File): void
  devAction(id: string): void
  look: 'full' | 'light'
  setLook(look: 'full' | 'light'): void
}

export function paintGoals(host: HTMLElement, ui: Ui): void {
  const {state}=ui
  host.replaceChildren()
  const goals = goalStrip(state)
  const all = [goals.today, goals.season, goals.dungeon]
  if(goals.street) all.push(goals.street)
  const actionable=all.filter(goal=>goal.progress<goal.target &&
    (goal.destination!=='flares'||state.parties.some(p=>p.flare)))
  const lead = actionable[0] ?? all[0]
  const open = host.classList.contains('open')
  const chip = el('button', 'goal-chip')
  chip.type = 'button'
  chip.dataset.testid = 'goal-chip'
  chip.setAttribute('aria-expanded', String(open))
  chip.append(el('span', 'kicker', lead.kicker), el('span', 'label', lead.label), goalBar(lead), svg('chevron', 'chev'))
  chip.addEventListener('click', () => {
    host.classList.toggle('open')
    paintGoals(host, ui)
  })
  host.append(chip)
  if (!open) return
  const list = el('div', 'goal-list')
  for (const goal of all) {
    const button = el('button', goal.progress >= goal.target ? 'goal done' : 'goal')
    button.type = 'button'
    button.append(el('span', 'kicker', goal.kicker), el('span', 'label', goal.label), el('span', 'count', `${goal.progress}/${goal.target}`), goalBar(goal))
    button.addEventListener('click', () => {
      host.classList.remove('open')
      const id=goal.destination
      if (id==='flares') {
        openBoard(ui,'runs',urgent(state).length?'flare-pin':undefined)
      } else if (id==='gardens'||id==='chapel'||id==='cellars') {
        menu(state).zone=id
        openBoard(ui,'runs','dispatch')
      } else {
        menu(state).target='building-card'
        ui.pickBuilding(id)
      }
    })
    list.append(button)
  }
  host.append(list)
}

function goalBar(goal: { progress: number; target: number }): HTMLElement {
  const bar = el('span', 'goal-bar')
  const fill = el('span')
  fill.style.width = `${Math.min(100, (goal.progress / Math.max(1, goal.target)) * 100)}%`
  bar.append(fill)
  return bar
}

export function fillSheet(host: HTMLElement, ui: Ui): void {
  const restore=beginPage(host,ui)
  host.replaceChildren()
  host.append(head(ui.state, SHEET_TITLES[ui.tab]))
  if (ui.error) host.append(el('p', 'error', ui.error))
  const pin = pinnedFlares(ui)
  if (pin) host.append(pin)
  const levels = levelCard(ui)
  if (levels) host.append(levels)
  const bell = bellCard(ui)
  if (bell) host.append(bell)
  const coach = coachCard(ui)
  if (coach) host.append(coach)
  if (ui.tab === 'street') streetSheet(host, ui)
  else if (ui.tab === 'heroes') heroSheet(host, ui)
  else if (ui.tab === 'expeditions') expeditionSheet(host, ui)
  else if (ui.tab === 'stock') stockSheet(host, ui)
  else if(ui.tab==='pedia') {
    host.append(btn('Ledger · settings & saves','ghost small',()=>ui.go('ledger')))
    pedia(host,ui)
  } else {
    host.append(btn('‹ Pedia','ghost small',()=>ui.go('pedia')))
    ledgerSheet(host, ui)
  }
  foldable(host, ui.tab)
  restore()
}

/* Every card that starts with a heading can be folded to that heading, so
   short cover screens can get a long menu down to what matters. The choice
   lasts for the session. */
const folded = new Set<string>()

function foldable(host: HTMLElement, tab: Tab): void {
  for (const head of host.querySelectorAll<HTMLElement>('.card > h3:first-child')) {
    const card = head.parentElement
    if (!card || card.classList.contains('note') || card.classList.contains('flare-live')) continue
    const key = `${tab}:${head.textContent ?? ''}`
    const button = el('button', 'fold-head')
    button.type = 'button'
    button.append(...head.childNodes)
    head.append(button)
    const paint = (): void => {
      const shut = folded.has(key)
      card.classList.toggle('folded', shut)
      button.setAttribute('aria-expanded', String(!shut))
    }
    button.addEventListener('click', () => {
      if (folded.has(key)) folded.delete(key)
      else folded.add(key)
      paint()
    })
    paint()
  }
}

const SHEET_TITLES: Record<Tab, string> = {
  street: 'Street',
  heroes: 'Heroes',
  expeditions: 'Expeditions',
  stock: 'Stockroom',
  ledger: 'Ledger', pedia:'Pedia',
}

function head(_state: GameState, title: string): HTMLElement {
  const row = el('div', 'sheet-head')
  row.append(el('h1', '', title))
  return row
}

const hiddenHints = new Set<string>()
/** Hints the player opened on a very short screen, where they start shrunk. */
const openedHints = new Set<string>()

function coachCard(ui: Ui): HTMLElement | null {
  const state = ui.state
  const hero = state.heroes[0]
  if (!hero || state.onboard === 'name' || state.onboard === 'done') return null
  let text = ''
  let label = ''
  let run: (() => void) | null = null
  if (state.onboard === 'meet') {
    text = `${hero.name} kept the fire going. Nobody else in Kesh would take the work.`
    label = 'Meet them'
    run = () => {
      ui.pickHero(hero.id)
    }
  } else if (state.onboard === 'send') {
    text = `The Drowned Cellars sit under the street. Send ${hero.shortName} out. One hero is enough for a first look. A full party is two to four.`
    if (ui.tab === 'expeditions') {
      text = partyDraft(state,state.heroes.filter(h=>h.status==='home' && !h.post)).ids.length ? 'Your crew is picked. Check supplies, then press Send them.' : `Tick ${hero.shortName} below and press Send them. One hero is enough for a first look.`
    } else if(ui.tab==='heroes' && ui.heroId===hero.id) {
      text='Add '+hero.shortName+' to your draft below. You’ll check supplies before sending anyone.'
    } else {
      label = 'Open the board'
      run = () => openBoard(ui,'runs','dispatch')
    }
  } else if (state.onboard === 'flare') {
    text = state.parties.some((p) => p.flare)
      ? 'A red flare is a choice with a cost. Answer it, or leave it. They cope, and the win is just smaller.'
      : `${hero.shortName} is on the stair. A flare will come. The street keeps working while you wait.`
  } else if (state.onboard === 'return') {
    text = state.flags.returnedOnce
      ? 'Sell what you do not need at the market, then light the forge.'
      : 'They come home on their own. Meals and a little coin keep arriving at the tavern.'
    label = state.flags.returnedOnce ? 'See the market' : ''
    run = state.flags.returnedOnce ? () => { menu(state).target='building-card'; ui.pickBuilding('market') } : null
  } else if (state.onboard === 'forge') {
    text = 'The forge is cold. The first tools want a little gold and the ore you already have.'
    label = 'Look at the forge'
    run = () => { menu(state).target='building-card'; ui.pickBuilding('forge') }
  }
  if (!text) return null
  const card = el('div', 'card note')
  const key = state.onboard
  const hide = el('button', 'note-hide')
  hide.type = 'button'
  hide.dataset.testid = 'hint-toggle'
  const shrunk = hiddenHints.has(key) || (!openedHints.has(key) && !!document.querySelector('.app.tiny'))
  if (shrunk) {
    card.classList.add('mini')
    hide.append(el('span', 'note-mini-label', 'Hint'), el('span', 'note-mini-text', text))
    hide.setAttribute('aria-label', 'Show the hint')
    hide.addEventListener('click', () => { hiddenHints.delete(key); openedHints.add(key); ui.act() })
    card.append(hide)
    if (label && run) card.append(btn(label, 'small', () => run?.()))
    return card
  }
  hide.textContent = 'Hide'
  hide.setAttribute('aria-label', 'Shrink the hint')
  hide.addEventListener('click', () => { hiddenHints.add(key); openedHints.delete(key); ui.act() })
  card.append(hide, el('p', '', text))
  if (label && run) card.append(btn(label, '', () => run?.()))
  return card
}

function guildDesk(ui: Ui, rewards: number): HTMLElement {
  const s=ui.state
  const nav=menu(s)
  const ready=s.heroes.filter(h=>readyForParty(s,h)).length
  const resting=s.heroes.filter(h=>h.status==='home' && h.restUntil>s.timeMs).length
  const cap=partyCap(s)
  const full=s.parties.length>=cap
  const desk=el('details','guild-desk')
  desk.open=!!nav.deskOpen
  desk.addEventListener('toggle',()=>{ if(desk.isConnected) nav.deskOpen=desk.open })
  const summary=el('summary')
  const badge=s.victories.length?'First victory':rewards ? rewards+(rewards===1?' reward':' rewards') : ready+' ready'
  summary.append(el('strong','','Guild desk'),el('span',rewards||s.victories.length?'due':'',badge))
  desk.append(summary)
  function link(title:string, detail:string, run:()=>void, kind='') {
    const row=btn('','ghost small desk-row '+kind,run)
    row.append(el('strong','',title),el('span','',detail))
    desk.append(row)
  }
  if(s.victories.length) link('First victory',s.victories.at(-1)!.party+' · Read report',()=>openBoard(ui,'returns'),'due')
  if(rewards) link('Bounty board',rewards+(rewards===1?' reward':' rewards')+' to claim',()=>{
    nav.target='bounty-list'
    ui.pickBuilding('guild')
  },'due')
  link(ready?'Ready heroes':'Review roster',ready+' ready · '+resting+' resting',()=>{
    rosterFilter.set(s,ready?'Ready':'All')
    ui.pickHero(null)
  })
  const next=s.heroes.filter(h=>h.status==='home' && h.restUntil>s.timeMs && !h.post &&
    !s.orders.some(o=>o.heroIds.includes(h.id))).sort((a,b)=>a.restUntil-b.restUntil)[0]
  if(next){
    const timer=el('span','rest-timer')
    timer.dataset.rest=String(next.restUntil)
    timer.dataset.hero=next.shortName
    desk.lastElementChild?.append(timer)
  }
  const out=s.parties.length+'/'+cap+' parties out'
  if(full) link('Track parties',out,()=>openBoard(ui,'runs','new-party'))
  else link(ready?'Plan a run':'Review party slots',out+' · '+s.stock.meal+' meals · '+s.stock.tonic+(s.stock.tonic===1?' tonic':' tonics'),
    ()=>openBoard(ui,'runs','dispatch'))
  if(!s.victories.length && (s.lastBattle || s.westReport)) {
    const latest=[s.lastBattle?.party,s.westReport && 'West Gate'].filter(Boolean).join(' · ')
    link('Return reports',latest,()=>openBoard(ui,'returns'))
  }
  if(contractVisible(ui)) link('Sluice Keeper',s.contract==='due'?'Collect supplies':'West Gate · View contract',
    ()=>openBoard(ui,'west','contract'),s.contract==='due'?'due':'')
  if(s.standing.unlocked) link('Repeat support',s.support.cap?s.support.spent+' / '+s.support.cap+'g today':'Off · Set a budget',()=>{
    nav.target='standing'
    ui.pickBuilding('guild')
  })
  if(s.journey) link('West Gate','Journey in progress',()=>openBoard(ui,'west'))
  const work=s.ledger.find(entry=>entry.tag==='street')
  link('Ledger',work ? 'Day '+(work.day+1)+' · '+work.text : 'Recent work and earnings',()=>ui.go('ledger'))
  return desk
}

function streetSheet(host: HTMLElement, ui: Ui): void {
  const rewards=ui.state.bounties.filter(b=>!b.claimed && bountyDone(ui.state,b))
  if(ui.state.flags.returnedOnce) host.append(guildDesk(ui,rewards.length))
  host.append(plotStrip(ui))
  const def = BUILDINGS[ui.building]
  const building = ui.state.buildings[ui.building]
  const card = el('div', 'card building-card')
  const title = el('div', 'title-row')
  title.append(el('h2', '', ui.building === 'guild' && ui.state.innName ? ui.state.innName : def.name))
  title.append(levelBadge(building.level, def.maxLevel, Boolean(building.upgradingTo)))
  card.append(title)
  const opened=building.level && (ui.building==='alchemist'||ui.building==='shrine')
  card.append(el('p', 'muted', opened ? (ui.building==='shrine'?'Tend injuries from the hero’s card. The acolyte keeps the candles burning.':'A steady supply of tonics for the road.') : def.blurb))
  const synergies = activeSynergies(ui.state).filter((s) => {
    if (ui.building === 'guild' || ui.building === 'tavern') return s.name === 'Shared hearth'
    if (ui.building === 'forge' || ui.building === 'market') return s.name === 'Trade heat'
    return false
  })
  for (const synergy of synergies) {
    const line = el('p', 'synergy')
    line.append(el('strong', '', synergy.name), document.createTextNode(` ${synergy.detail}`))
    card.append(line)
  }
  const quote = upgradeQuote(ui.state, ui.building)
  if (quote) card.append(upgradeBox(ui, quote))
  interior(card,ui,ui.building)
  if(ui.building==='gate') {
    interior(card,ui,'west')
    card.append(btn('West Gate requests','ghost small',()=>openBoard(ui,'west')))
  }
  if (ui.building === 'guild') guildBody(card, ui)
  else if (ui.building === 'tavern') tavernBody(card, ui)
  else if (ui.building === 'forge') forgeBody(card, ui)
  else if (ui.building === 'market') marketBody(card, ui)
  else if (ui.building === 'gate') gateBody(card, ui)
  else if(!building.level) card.append(el('p', '', def.lockNote ?? 'Locked.'))
  host.append(card)
}

/* A row of plot chips: every building, its level pips, tap to look at it. */
function plotStrip(ui: Ui): HTMLElement {
  const strip = el('div', 'plot-strip')
  strip.setAttribute('role', 'tablist')
  for (const id of STREET_ORDER) {
    const building = ui.state.buildings[id]
    const def = BUILDINGS[id]
    const chip = el('button', 'plot')
    chip.type = 'button'
    chip.dataset.testid = `plot-${id}`
    chip.setAttribute('role', 'tab')
    chip.setAttribute('aria-selected', String(id === ui.building))
    if (id === ui.building) chip.classList.add('on')
    if (!building.level && !building.upgradingTo) chip.classList.add('empty')
    if (building.upgradingTo) chip.classList.add('building')
    const quote = upgradeQuote(ui.state, id)
    if (quote?.affordable) chip.classList.add('ready')
    chip.append(el('span', 'plot-name', id === 'guild' ? 'Guild' : def.name))
    chip.append(pips(building.level, def.maxLevel))
    chip.addEventListener('click', () => ui.pickBuilding(id))
    strip.append(chip)
  }
  return strip
}

function pips(level: number, max: number): HTMLElement {
  const row = el('span', 'lvl-pips')
  for (let i = 1; i <= max; i++) row.append(el('i', i <= level ? 'on' : ''))
  return row
}

function levelBadge(level: number, max: number, scaffold: boolean): HTMLElement {
  const badge = el('span', 'lvl-badge')
  badge.append(el('span', '', scaffold ? 'Building' : level ? `Lv ${level}` : 'Empty'), pips(level, max))
  return badge
}

function upgradeBox(ui: Ui, quote: NonNullable<ReturnType<typeof upgradeQuote>>): HTMLElement {
  const box = el('div', quote.locked ? 'upgrade locked' : 'upgrade')
  box.append(el('div', 'upgrade-title', quote.locked ? 'Locked' : quote.next === 1 ? 'Build here' : `Raise to level ${quote.next}`))
  if (quote.locked && quote.note) box.append(el('p', 'dim', quote.note))
  const costs = el('div', 'costs')
  costs.append(costChip('coin', `${quote.gold}`, ui.state.gold >= quote.gold))
  for (const [id, n] of Object.entries(quote.materials)) {
    const have = available(ui.state,id as ItemId,ui.building)
    costs.append(costChip('', `${have}/${n} ${ITEMS[id as ItemId].name}`, have >= (n ?? 0)))
  }
  const action = btn(quote.locked ? 'Locked' : quote.next === 1 ? 'Build' : 'Upgrade', '', () => ui.act(upgradeBuilding(ui.state, ui.building)), quote.locked || !quote.affordable)
  action.dataset.testid = 'upgrade'
  const row = el('div', 'upgrade-row')
  row.append(costs, action)
  box.append(row)
  if(Object.keys(quote.materials).length && ui.state.flags.returnedOnce){
    const held=ui.state.projects.includes(ui.building)
    box.append(btn(held?'Reserved · Manage in Stock':'Reserve materials in Stock','small ghost',()=>{
      const nav=menu(ui.state)
      nav.projectsOpen=true
      nav.target='projects'
      nav.stock='Materials'
      ui.go('stock')
    }))
  }
  return box
}

function costChip(icon: string, text: string, ok: boolean): HTMLElement {
  const chip = el('span', ok ? 'cost' : 'cost short')
  if (icon) chip.append(svg(icon, 'coin'))
  chip.append(el('span', '', text))
  return chip
}

function guildBody(card: HTMLElement, ui: Ui): void {
  const state = ui.state
  card.append(el('p', '', `${guildTitle(state)}. Guild level ${state.guild.level}.`))
  if (state.guild.skills.includes('swift')) card.append(el('p', 'dim', 'Swift Errand: paid runners are a little faster.'))
  if (state.guild.skills.includes('rope')) card.append(el('p', 'dim', 'Rope and Lantern: rescues cost less.'))
  const nextSlot = nextPartySlotLevel(state)
  card.append(el('p','dim',`Roster · ${rosterSize(state)}/${rosterCap(state)} adventurers`))
  if(!nextSlot && partyCap(state)===3) card.append(el('p','dim',charterHint))
  card.append(el('p', 'dim', `Parties at once: ${state.parties.length}/${partyCap(state)}.${nextSlot ? ` Guild hall level ${nextSlot} adds another.` : ''}`))
  bountyBoard(card, ui)
  if (state.standing.unlocked) {
    supportRules(card,ui)
    card.append(el('h3', '', 'Standing orders'))
    card.append(el('p', 'dim', 'Routine supply flares can leave on a cart. Extractions still come to you.'))
    for (const key of ['food', 'potion', 'gear'] as const) {
      const label = el('label', 'check')
      const input = el('input')
      input.type = 'checkbox'
      input.checked = state.standing[key]
      input.addEventListener('change', () => setStanding(state, key, input.checked))
      label.append(input, document.createTextNode(key === 'food' ? 'Send food by cart' : key === 'potion' ? 'Send a tonic by cart' : 'Send spare gear by cart'))
      card.append(label)
    }
  }
  if (state.legacy.plaques.length) {
    card.append(el('h3', '', 'The wall'))
    const ul = el('ul', 'history')
    for (const plaque of state.legacy.plaques) {
      const li = el('li', '', `${plaque.name}. ${plaque.note}`)
      ul.append(li)
    }
    card.append(ul)
  }
}

function tavernBody(card: HTMLElement, ui: Ui): void {
  const state = ui.state
  const resting = state.heroes.filter((h) => h.status === 'home' && h.restUntil > state.timeMs)
  card.append(el('p', 'dim', resting.length ? resting.map((h) => `${h.shortName} is eating`).join('. ') + '.' : 'The stools are empty.'))
  card.append(el('p', 'dim', `Larder: ${state.stock.meal} meals.`))
  const size = rosterSize(state)
  const cap = rosterCap(state)
  const full = size >= cap
  card.append(el('p', 'dim', `Roster · ${size}/${cap}${full ? ' · Full' : ''}`))
  if (!full && !state.recruits.length) card.append(el('p', '', 'No one new is waiting.'))
  for (const recruit of state.recruits) {
    const cost = recruitCost(state)
    const row = el('div', 'card')
    row.append(stamp(recruit, false, 48))
    row.append(el('strong', '', recruit.name))
    row.append(el('p', 'dim', `${SPECIES[recruit.species].name} · ${ARCHETYPES[recruit.archetype].name} · ${CLASSES[recruit.classId].name}`))
    row.append(el('p', 'muted', recruit.voice))
    const [best,post]=kin[recruit.species]
    row.append(el('p','dim','Aptitude · '+trades[post][0]+' +20% · '+CLASSES[best].name+' +4% power'))
    row.append(btn(`Hire · ${cost}g`, '', () => ui.act(hire(state, recruit.id)), full || state.gold < cost))
    card.append(row)
  }
}

const expandedKit = new Set<number>()

function forgeBody(card: HTMLElement, ui: Ui): void {
  const state = ui.state
  if(state.projects.length) card.append(el('p','dim','Building materials set aside in Stock are excluded from crafting.'))
  if (state.buildings.forge.level < 1 && !state.buildings.forge.upgradingTo) {
    card.append(el('p', '', 'A ring of cold stone. It will make knives and leathers once it is lit.'))
    return
  }
  if (state.buildings.forge.upgradingTo && state.buildings.forge.level < 1) {
    card.append(el('p', '', 'Scaffolding is up. The first fire is on its way.'))
  }
  // Recipes come in tiers. Show every tier the forge can make, and name the next one.
  const tiers = [...new Set(RECIPES.map((r) => ITEMS[r.item].tier ?? 1))].sort((a,b)=>a-b)
  for (const tier of tiers) {
    const group = RECIPES.filter((r) => (ITEMS[r.item].tier ?? 1) === tier)
    const forgeOk = group.every((r) => state.buildings.forge.level >= r.forge)
    const crownOk = group.every((r) => !r.crown || state.loreCrown)
    card.append(el('div', 'kit-tier', `${TIER_NAMES[tier as Tier]} kit`))
    if (!forgeOk || !crownOk) {
      const need = !forgeOk ? `Needs forge level ${Math.max(...group.map((r) => r.forge))}.` : 'Needs the rusted crown in the hall.'
      card.append(el('p', 'dim', need))
      break
    }
    const other = el('details')
    other.open = expandedKit.has(tier)
    other.addEventListener('toggle', () => {
      if (other.open) expandedKit.add(tier)
      else expandedKit.delete(tier)
    })
    other.append(el('summary', 'kit-tier', tier > 5 ? 'Show recipes' : 'More weapons, ammo and off-hand kit'))
    if(tier===10) card.append(el('p','dim','Every unique recipe needs a King’s seal from floor 5 and a bell heart from floor 14.'))
    const paintRecipe=(recipe:typeof group[number])=>{
      const cost = recipeCost(state, recipe)
      const bits = Object.entries(cost).map(([id, n]) => `${n} ${ITEMS[id as ItemId].name}`)
      const row = el('div', 'row')
      row.append(el('span', '', `${ITEMS[recipe.item].name} · ${bits.join(', ')}`))
      row.append(btn('Craft', 'small', () => ui.act(craft(state, recipe.id)), !canCraft(state, recipe)))
      row.title = ITEMS[recipe.item].blurb
      const target = ITEMS[recipe.item].family || tier > 5 ? other : card
      target.append(row)
    }
    const paintVariants=()=>{
      if(other.childElementCount>1)return
      for(const recipe of group) if(ITEMS[recipe.item].family || tier>5)paintRecipe(recipe)
    }
    for(const recipe of group) if(!ITEMS[recipe.item].family && tier<=5)paintRecipe(recipe)
    if(other.open) paintVariants()
    other.addEventListener('toggle',()=>{if(other.open) paintVariants()})
    card.append(other)
  }
  if (state.stats.crafts >= 5) card.append(el('p', 'dim', 'The smith wastes less ore now.'))
}

function marketBody(card: HTMLElement, ui: Ui): void {
  const state = ui.state
  card.append(el('p', 'dim', 'Prices sit where the stall left them. Nudging is optional.'))
  if (state.marketFace) {
    const pct = Math.round(Math.abs(state.marketMod) * 100)
    card.append(el('p', 'face', state.marketFace === 'pleased'
      ? `The buyer looks pleased. Prices are ${pct}% higher until dawn.`
      : `The buyer walked off. Prices are ${pct}% lower until dawn.`))
  }
  if(state.quay.cleared>=4) card.append(el('p','synergy','Salt merchant · +1g per Cellar ore included in prices.'))
  card.append(btn('Mention the rats', 'ghost', () => ui.act(nudgePrice(state))))
  card.append(el('h3', '', 'Sell'))
  const sellable = (Object.keys(ITEMS) as ItemId[]).filter((id) => ITEMS[id].sell > 0 && state.stock[id] > 0)
  if (!sellable.length) card.append(el('p', 'muted', 'Nothing spare to sell.'))
  for (const id of sellable) {
    const row = el('div', 'row')
    row.append(el('span', '', `${ITEMS[id].name} × ${state.stock[id]} · ${sellPrice(state, id)}g`))
    row.append(btn(available(state,id)?'Sell':'Held', 'small', () => ui.act(sell(state, id, 1)),!available(state,id)))
    card.append(row)
  }
  card.append(el('h3', 'market-buy', 'Buy'))
  for (const id of ['meal', 'tonic', 'oil'] as ItemId[]) {
    const row = el('div', 'row')
    row.append(el('span', '', `${ITEMS[id].name} · ${buyPrice(state, id)}g`))
    row.append(btn('Buy', 'small', () => ui.act(buy(state, id, 1))))
    card.append(row)
  }
}

function gateBody(card: HTMLElement, ui: Ui): void {
  for (const id of DUNGEON_IDS) {
    const zone = DUNGEONS[id]
    if (!dungeonOpen(ui.state, id)) {
      card.append(el('p', 'dim', id==='gardens'?'Poison Gardens · Silence the Drowned Abbess first.':'Sunken Chapel · Defeat the Cellar King first.'))
      continue
    }
    card.append(el('h3', '', zone.name))
    card.append(el('p', '', zone.blurb))
    if(id==='gardens') {
      const lead=ui.state.quay.cleared?'The ferry crew':'The apothecary'
      card.append(el('p','quote',ui.state.stats.rue?'A note from Rue. “Roots in the sluice again. Bring your best boots.”':lead+' found a violet petal in the mouth of a silverfin. The old water has started moving.'))
    }
    for (const floor of zone.floors) {
      const reached = ui.state.stats.deepest >= floor.n
      card.append(el('p', reached ? '' : 'dim', `${floor.n}. ${floor.name}. ${floor.note}`))
    }
  }
  if (ui.state.loreCrown) {
    card.append(el('p', 'quote', 'The rusted crown shows a street that is not on any map of Kesh.'))
  }
  card.append(btn('Expedition board', 'ghost', () => ui.go('expeditions')))
}

const rosterFilter=new WeakMap<GameState,'All'|'Ready'|'Away'>()

function heroSheet(host: HTMLElement, ui: Ui): void {
  const hero = ui.state.heroes.find((h) => h.id === ui.heroId && h.status !== 'retired')
  if (hero) {
    profile(host, ui, hero)
    return
  }
  const alive = ui.state.heroes.filter((h) => h.status !== 'retired')
  if (!alive.length) host.append(el('p', 'muted', 'The book is empty.'))
  const filter=rosterFilter.get(ui.state)??'All'
  const filters=el('div','crew-tools')
  const rows=el('div','crew-list')
  const groups={All:alive,Ready:alive.filter(h=>readyForParty(ui.state,h)),Away:alive.filter(h=>h.status==='away')}
  const empty=el('p','muted','No adventurers in this group.')
  const choose=(key:keyof typeof groups)=>{
    rosterFilter.set(ui.state,key)
    Array.from(filters.children).forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-group')===key)))
    Array.from(rows.children).forEach((row,i)=>row.toggleAttribute('hidden',!groups[key].includes(alive[i])))
    empty.hidden=groups[key].length>0
  }
  for(const key of ['All','Ready','Away'] as const){
    const b=btn(key+' '+groups[key].length,'small ghost',()=>choose(key))
    b.dataset.group=key
    filters.append(b)
  }
  const showFilters=alive.length>3 || (ui.state.flags.returnedOnce && alive.length>1)
  if(showFilters) host.append(filters)
  host.append(rows,empty)
  for (const one of alive) {
    const row = el('button', 'list-btn')
    row.type = 'button'
    row.dataset.testid = 'hero-row'
    row.append(stamp(one, false, 48))
    const text = el('span')
    const where = one.post ? trades[one.post][0] : ui.state.journey?.hero===one.id?'West road':one.status === 'away' ? 'Delving' : one.status === 'dead' ? 'Remembered' : one.restUntil > ui.state.timeMs ? 'Resting' : 'At home'
    if(one.nextPath) text.append(el('span','synergy','After rest · '+pathName(one.nextPath)))
    const mood = one.status === 'away' ? 'away' : one.status === 'dead' ? 'dead' : one.restUntil > ui.state.timeMs ? 'rest' : 'home'
    text.className = 'hero-row-text'
    text.append(el('strong', '', one.name), el('span', 'dim', `${pathName(activePath(one))} ${one.level} · ${ARCHETYPES[one.archetype].name}`))
    if(one.status!=='dead'){
      const meter=el('span','crew-xp')
      const fill=el('span')
      const need=xpToNext(one.level)
      fill.style.width=(one.level===RUN.maxLevel?100:Math.min(100,100*one.xp/need))+'%'
      meter.title=one.level===RUN.maxLevel?'Mastered':one.xp+' / '+need+' XP'
      meter.append(fill)
      text.append(meter)
    }
    const reserved=ui.state.orders.some(o=>o.heroIds.includes(one.id))
    row.append(text, el('span', `status ${mood}`, reserved?'On order':where))
    row.addEventListener('click', () => ui.pickHero(one.id))
    rows.append(row)
  }
  choose(showFilters?filter:'All')
}

function profile(host: HTMLElement, ui: Ui, hero: Hero): void {
  const nav = el('div', 'profile-nav')
  const back = btn('‹ All heroes', 'ghost small', () => ui.pickHero(null))
  back.dataset.testid = 'hero-back'
  nav.append(back)
  const alive = ui.state.heroes.filter((h) => h.status !== 'retired')
  const at = alive.findIndex((h) => h.id === hero.id)
  if (alive.length > 1) {
    const prev = alive[(at - 1 + alive.length) % alive.length]
    const next = alive[(at + 1) % alive.length]
    const step = el('div', 'actions')
    const left = btn('‹', 'ghost small', () => ui.pickHero(prev.id))
    left.setAttribute('aria-label', `Previous hero, ${prev.name}`)
    const right = btn('›', 'ghost small', () => ui.pickHero(next.id))
    right.setAttribute('aria-label', `Next hero, ${next.name}`)
    step.append(left, el('span', 'dim', `${at + 1} of ${alive.length}`), right)
    nav.append(step)
  }
  host.append(nav)
  if(hero.status!=='dead') {
    const shortcuts=el('div','crew-tools')
    const jumps=[['Class','.class-book'],['Training · '+points(hero),'.training'],['Kit','.kit']]
    for(const [title,selector] of jumps) {
      shortcuts.append(btn(title,'small ghost',()=>{
        const node=host.querySelector<HTMLElement>(selector)
        if(node instanceof HTMLDetailsElement) node.open=true
        node?.scrollIntoView({block:'start'})
      }))
    }
    host.append(shortcuts)
    const state=ui.state
    if(hero.status==='home' && !hero.post) {
      const draft=partyDraft(state,state.heroes.filter(h=>h.status==='home' && !h.post))
      const add=readyForParty(state,hero) && !draft.ids.includes(hero.id) && draft.ids.length<PATHS.formationSize && state.parties.length<partyCap(state)
      const plan=btn(add?'Add '+hero.shortName+' to party draft':'View party planner','small task-link',()=>{
        if(add) draft.ids.push(hero.id)
        openBoard(ui,'runs','dispatch')
      })
      plan.dataset.testid='hero-plan'
      host.append(plan)
    } else if(hero.post) {
      const post=hero.post
      host.append(btn('On duty · '+trades[post][0]+' ›','small task-link',()=>{
        menu(state).target='building-card'
        ui.pickBuilding(post==='west'?'gate':post)
      }))
    } else if(hero.status==='away') {
      host.append(btn('View expedition','small task-link',()=>openBoard(ui,state.journey?.hero===hero.id?'west':'runs')))
    }
  }
  const stage = el('div', 'hero-stage')
  stage.append(stamp(hero, true, 220))
  host.append(stage)
  const wardrobe=el('div','actions wardrobe')
  wardrobe.setAttribute('role','group')
  wardrobe.setAttribute('aria-label','Appearance')
  looksFor(hero.species).forEach((name,index)=>{
    const choice=btn(name,'small ghost',()=>{
      hero.outfit=index
      ui.state.rev++
      ui.act()
    })
    choice.setAttribute('aria-pressed',String(index===outfitIndex(hero)))
    wardrobe.append(choice)
  })
  host.append(wardrobe)
  const card = el('div', 'card')
  const top = el('div', 'name-row')
  const left = el('div')
  left.append(el('h2', '', hero.name))
  const title = epithet(ui.state, hero)
  if (title) left.append(el('p', 'epithet', title))
  if (hero.shortName !== hero.name) left.append(el('p', 'dim', `Called ${hero.shortName} in the street.`))
  left.append(el('div', 'arch', ARCHETYPES[hero.archetype].name.toUpperCase()))
  const right = el('div')
  right.append(el('div', '', `${pathName(activePath(hero))} · Level ${hero.level}`))
  const need = xpToNext(hero.level)
  const bar = el('div', 'bar')
  const span = el('span')
  span.style.width = `${Math.min(100, (hero.xp / need) * 100)}%`
  bar.append(span)
  right.append(bar)
  top.append(left, right)
  card.append(top)
  card.append(el('p', 'dim', `${SPECIES[hero.species].name}. ${SPECIES[hero.species].about}`))
  card.append(el('p', 'dim', ARCHETYPES[hero.archetype].dungeon))

  classBook(card,ui,hero)
  stats(card,ui,hero)
  kitPanel(card, ui, hero)

  const pills = el('div', 'pills')

  const traits: { key: string; name: string; kind: string; text: string; effect: string }[] = []
  const arch=ARCHETYPES[hero.archetype]
  traits.push({key:'personality',name:arch.name,kind:'ability',text:arch.dungeon+' '+arch.request,
    effect:'Loot ×'+arch.loot+' · injury ×'+arch.injury+' · speed ×'+arch.speed+' · retreat tolerance '+Math.round(arch.retreat*100)+'%'})
  tree(hero).forEach((skill,i)=>traits.push({key:'skill'+i,name:skill.name,kind:'ability',
    text:hero.skills?.includes(i)?'Learnt':'Untrained · available from level '+skill.level,effect:skill.effect}))
  for (const id of hero.quirks) {
    const q = QUIRKS[id]
    const turning = q.becomes
    const left = turning ? turning.days - (hero.turning?.[id] ?? 0) : 0
    const note = turning ? ` Turning into ${QUIRKS[turning.to].name}: ${left} more day${left === 1 ? '' : 's'} of ${turning.boss ? 'beating the King' : 'runs'}.` : ''
    traits.push({ key: `q:${id}`, name: q.name, kind: q.flaw ? 'flaw' : '', text: `${q.text}${note}`, effect: describeEffects(q.effects) })
  }
  for (const id of hero.injuries) traits.push({ key: `i:${id}`, name: INJURIES[id].name, kind: 'hurt', text: INJURIES[id].text, effect: describeEffects(INJURIES[id].effects) })
  for (const id of hero.scars ?? []) traits.push({ key: `s:${id}`, name: `${SCARS[id].name} (scar)`, kind: 'scar', text: SCARS[id].text, effect: describeEffects(SCARS[id].effects) })
  const openKey = openTrait.hero === hero.id ? openTrait.key : ''
  const detail = el('div', 'trait-detail')
  detail.hidden = true
  const chips: HTMLButtonElement[] = []
  for (const t of traits) {
    const chip = el('button', `pill trait ${t.kind}`.trim(), t.name.toUpperCase())
    chip.type = 'button'
    chip.dataset.testid = 'trait'
    chip.title=t.text+' '+(t.effect||'Story only. No stat change.')
    const preview=()=>{
      detail.hidden=false
      detail.replaceChildren(el('strong','',t.name),el('p','',t.text),el('p','effect',t.effect||'Story only. No stat change.'))
    }
    chip.addEventListener('mouseenter',preview)
    chip.addEventListener('focus',preview)
    const show = (open: boolean): void => {
      chip.classList.toggle('on', open)
      chip.setAttribute('aria-pressed', String(open))
    }
    show(false)
    chip.addEventListener('click', () => {
      const same = openTrait.hero === hero.id && openTrait.key === t.key
      openTrait = same ? { hero: '', key: '' } : { hero: hero.id, key: t.key }
      chips.forEach((c) => c.classList.remove('on'))
      chips.forEach((c) => c.setAttribute('aria-pressed', 'false'))
      detail.hidden = same
      if (!same) {
        show(true)
        detail.replaceChildren(el('strong', '', t.name), el('p', '', t.text), ...(t.effect ? [el('p', 'effect', `Effect: ${t.effect}`)] : []))
      }
    })
    if (t.key === openKey) {
      show(true)
      detail.hidden = false
      detail.replaceChildren(el('strong', '', t.name), el('p', '', t.text), ...(t.effect ? [el('p', 'effect', `Effect: ${t.effect}`)] : []))
    }
    chips.push(chip)
    pills.append(chip)
  }
  card.append(pills)
  if (traits.length) {
    if (detail.hidden) detail.append(el('p', 'hint', 'Tap a trait to see what it does.'))
    card.append(detail)
  }
  if (hero.injuries.length && hero.status !== 'dead') {
    const quote = tendQuote(ui.state, hero)
    const label = quote.full ? `Heal at the shrine · ${quote.gold}g` : `Tend at the shrine · ${quote.gold}g`
    const tend = btn(label, 'small', () => ui.act(tendHero(ui.state, hero.id)), !quote.ok)
    tend.classList.add('care')
    tend.title = quote.note
    tend.dataset.testid = 'tend'
    card.append(tend)
    if (!quote.ok) card.append(el('p', 'dim', quote.note))
  }
  if (hero.pinned) card.append(el('p', 'pinned', hero.pinned))
  const others = ui.state.heroes.filter((h) => h.id !== hero.id && h.status !== 'retired')
  const close = others.filter((h) => areClose(hero, h)).map((h) => h.shortName)
  const friends = others.filter((h) => areFriends(hero, h) && !areClose(hero, h)).map((h) => h.shortName)
  const rivals = others.filter((h) => areRivals(hero, h)).map((h) => h.shortName)
  const ties = [
    close.length ? `Close to ${close.join(', ')}.` : '',
    friends.length ? `Friends with ${friends.join(', ')}.` : '',
    rivals.length ? `Friendly rivalry with ${rivals.join(', ')}.` : '',
  ].filter(Boolean)
  if (ties.length) card.append(el('p', 'dim', ties.join(' ')))
  card.append(el('p', 'quote', `“${hero.voice}”`))
  if (hero.history.length) {
    const ul = el('ul', 'history')
    for (const line of hero.history) ul.append(el('li', '', line))
    card.append(ul)
  } else card.append(el('p', 'dim', 'No stories yet. The Cellars will write some.'))

  if (hero.status === 'home' && !hero.post && (veteranLevel(hero) >= 4 || hero.injuries.length >= 2)) {
    card.append(btn('Retire to the hall', 'ghost', () => ui.act(retire(ui.state, hero.id))))
  }
  if (hero.status === 'dead') card.append(el('p', '', 'The lantern on the guild wall is theirs now.'))
  card.append(btn('Back to the book', 'ghost', () => ui.pickHero(null)))
  host.append(card)
}

function expeditionSheet(host: HTMLElement, ui: Ui): void {
  const s=ui.state
  const nav=menu(s)
  const tools=el('div','crew-tools board-nav')
  tools.setAttribute('role','group')
  tools.setAttribute('aria-label','Expedition board')
  for(const [id,label] of [['runs','Delves'],['west','West Gate'],['returns','Returns']] as const) {
    const button=btn(label,'small ghost',()=>openBoard(ui,id))
    if((id==='west' && (s.journey||contractVisible(ui))) || (id==='runs' && s.parties.length)) {
      button.append(el('span','board-count',id==='west'?(contractVisible(ui)?'!':'1'):String(s.parties.length)))
    }
    button.dataset.board=id
    button.setAttribute('aria-pressed',String(nav.board===id))
    tools.append(button)
  }
  if(s.flags.returnedOnce || nav.board!=='runs') host.append(tools)
  if(nav.board==='west') {
    contractCard(host,ui)
    board(host,ui)
    return
  }
  if(nav.board==='returns') {
    const links=el('div','crew-tools')
    links.append(btn('Heroes','small ghost',()=>ui.pickHero(null)),
      btn('Stock','small ghost',()=>{nav.stock='All'; ui.go('stock')}),
      btn('Plan next run','small',()=>openBoard(ui,'runs','dispatch')))
    host.append(links)
    const resting=s.heroes.filter(h=>h.status==='home' && h.restUntil>s.timeMs).length
    const injured=s.heroes.filter(h=>h.status==='home' && h.injuries.length)
    const summary=el('div','card')
    summary.append(el('strong','',s.heroes.filter(h=>readyForParty(s,h)).length+' ready · '+resting+' resting'),
      el('p','dim',s.stock.meal+(s.stock.meal===1?' meal · ':' meals · ')+s.stock.tonic+(s.stock.tonic===1?' tonic · ':' tonics · ')+s.orders.length+(s.orders.length===1?' repeat order':' repeat orders')))
    for(const h of injured) summary.append(btn('Check injuries · '+h.shortName,'small ghost',()=>{
      nav.target='care'
      ui.pickHero(h.id)
    }))
    host.append(summary)
    if(!s.lastBattle && !s.westReport) host.append(el('p','muted','Reports appear when a crew comes home.'))
    battleReport(host,ui)
    if(s.westReport) host.append(el('div','card','West Gate · '+s.westReport))
    return
  }
  if(s.parties.length && s.parties.length<partyCap(s)) {
    host.append(btn('Plan another party · '+s.parties.length+'/'+partyCap(s)+' out','small task-link',()=>openBoard(ui,'runs','dispatch')))
  }
  for (const party of s.parties) {
    const card=partyCard(ui,party)
    if(party===s.parties.at(-1)) card.classList.add('new-party')
    host.append(card)
  }
  for (const order of s.orders) host.append(orderCard(ui, order))
  sendForm(host, ui)
}

function partyCard(ui: Ui, party: Party): HTMLElement {
  const card = el('div', 'card party')
  card.dataset.testid = 'party-card'
  const faces = el('div', 'portraits')
  const heroes = partyHeroes(ui.state, party)
  for (const hero of heroes) faces.append(stamp(hero, false, 48))
  const body = el('div')
  body.append(el('h3', '', party.slot+' · '+party.name),el('p','dim',lineup(heroes,party.roles)))
  const floor = floorDef(party.floor)
  const where = party.phase === 'marching' ? 'On the street' : party.phase === 'returning' ? 'Coming home' : `${floor.name} · floor ${party.floor}`
  body.append(el('p', 'muted', where))
  const bar = el('div', 'bar')
  const span = el('span')
  span.dataset.bar = party.id
  const progress = party.phase === 'delving' ? party.progress : party.travelled
  span.style.width = `${Math.max(0, Math.min(1, progress)) * 100}%`
  bar.append(span)
  body.append(bar)
  const hp = heroes.length ? Math.round((heroes.reduce((s, h) => s + h.hp / h.heart, 0) / heroes.length) * 100) : 0
  const sup = party.supplies.food + party.supplies.potions
  const loot = party.loot.reduce((s, stack) => s + stack.qty, 0)
  const pips = el('div', 'pips')
  pips.textContent=`HP ${hp}% · Supplies ${sup} · Loot ${loot}`
  body.append(pips)
  if (party.flare) {
    body.append(btn('Answer flare','small',()=>openBoard(ui,'runs','flare-pin')))
  }
  const repeat = el('label', 'check')
  const box = el('input')
  box.type = 'checkbox'
  box.checked = party.repeat
  box.addEventListener('change', () => ui.act(setRepeat(ui.state, party.id, box.checked)))
  repeat.append(box, document.createTextNode('Keep delving'))
  body.append(repeat)
  card.append(faces, body)
  return card
}

function orderCard(ui: Ui, order: Order): HTMLElement {
  const card = el('div', 'card party')
  card.dataset.testid = 'order-card'
  const heroes = order.heroIds.map((id) => ui.state.heroes.find((h) => h.id === id)).filter((h): h is Hero => Boolean(h))
  const faces = el('div', 'portraits')
  for (const hero of heroes) faces.append(stamp(hero, false, 48))
  const body = el('div')
  body.append(el('h3', '', order.name),el('p','dim',lineup(heroes,order.roles)))
  const resting = heroes.filter((h) => h.restUntil > ui.state.timeMs)
  body.append(el('p', 'muted', resting.length ? 'Resting. They go back down when everyone is fed and rested.' : 'Heading back down as soon as there is room on the board.'))
  body.append(btn('Stop the standing order', 'small ghost', () => ui.act(cancelOrder(ui.state, order.name))))
  card.append(faces, body)
  return card
}

function pinnedFlares(ui: Ui): HTMLElement | null {
  const onBoard = ui.tab === 'expeditions'
  const active = [...(onBoard ? urgent(ui.state) : []), ...ui.state.parties.filter(p=>p.notice && !p.flare)]
  if (!active.length) return null
  const pin = el('div', 'flare-pin')
  for (const party of active) {
    if (party.flare) pin.append(flareBlock(ui, party, true))
    else if (party.notice) pin.append(resultCard(ui, party))
  }
  return pin
}

/* Off the Parties tab a flare is a slim banner on the sheet's edge, so it
   never buries the menu the player opened. Answer jumps to the full card. */
export function paintFlareBanner(host: HTMLElement, state: GameState, tab: Tab, open: boolean, answer: () => void): void {
  host.replaceChildren()
  host.classList.toggle('on-board',tab === 'expeditions' && open)
  const pending=urgent(state)
  const party=pending[0]
  if(party) {
    const flare = party.flare
    if (!flare) return
    const row = el('div', 'flare-banner')
    row.dataset.testid = 'flare-banner'
    row.append(el('span', 'flag', flare.pollen?'Pollen':flareLabel(flare.kind)))
    const text = el('span', 'flare-banner-text')
    text.append(el('strong', '', party.name))
    const timer = el('span', 'flare-time', '')
    timer.dataset.live = `flare:${party.id}`
    text.append(timer)
    row.append(text)
    row.append(btn(pending.length>1?'Answer · '+pending.length:'Answer', 'small', answer))
    host.append(row)
  }
}

function flareLabel(kind: string): string {
  return kind === 'supply' ? 'Needs supplies' : kind === 'extraction' ? 'Cornered' : 'Wants support'
}

function resultCard(ui: Ui, party: Party): HTMLElement {
  const card = el('div', 'card result-card')
  card.append(el('h3', '', party.name))
  card.append(el('p', '', party.notice ?? ''))
  card.append(btn('Noted', 'ghost small', () => { clearNotice(ui.state, party.id); ui.act() }))
  return card
}

function levelCard(ui: Ui): HTMLElement | null {
  if (!ui.state.pendingLevels.length) return null
  const card = el('div', 'card level-card')
  const levels=el('details','folio')
  levels.append(el('summary','','Morning report · '+ui.state.pendingLevels.length+' notices'))
  for (const line of ui.state.pendingLevels) levels.append(el('p', '', line))
  card.append(levels)
  card.append(btn('Well earned', 'small', () => { dismissLevels(ui.state); ui.act() }))
  return card
}

function bellCard(ui: Ui): HTMLElement | null {
  if (!bellAskVisible(ui.state)) return null
  const card = el('div', 'card')
  card.append(el('h3', '', 'The lantern asks'))
  card.append(el('p', '', 'It can remember that you want to be rung when a party sends a flare. This only stores the answer. You can keep playing either way.'))
  const row = el('div', 'actions')
  row.append(btn('Ring me', 'small', () => ui.act(dismissBell(ui.state, true))))
  row.append(btn('Not now', 'ghost small', () => ui.act(dismissBell(ui.state, false))))
  card.append(row)
  return card
}

function flareBlock(ui: Ui, party: Party, pinned: boolean): HTMLElement {
  const flare = party.flare
  const card = el('div', pinned ? 'card flare-live' : 'stack')
  if (!flare) return card
  const row = el('div', 'flare-row')
  row.append(el('span', 'flag', flare.pollen?'Pollen':flareLabel(flare.kind)))
  const timer = el('span', 'dim', '')
  timer.dataset.live = `flare:${party.id}`
  row.append(el('strong','',party.name),timer)
  card.append(row,flareActions(ui, party))
  if(!flare.pollen && flare.bark) {
    const message=el('details','folio')
    message.append(el('summary','','Party message'),el('p','bark',`“${flare.bark}”`))
    card.append(message)
  }
  return card
}

function flareActions(ui: Ui, party: Party): HTMLElement {
  const flare = party.flare
  const box = el('div', 'stack')
  if (!flare) return box
  const state = ui.state
  if(flare.pollen) {
    box.className='pollen-actions'
    box.append(btn('Wash · 1 tonic','small',()=>ui.act(answerFlare(state,party.id,{kind:'wash'})),!party.supplies.potions),
      btn(`Detour · +${POLLEN.detourMs/1000}s`,'ghost small',()=>ui.act(answerFlare(state,party.id,{kind:'cope'}))),
      el('span','dim','Packed tonics · '+party.supplies.potions+'. No reply takes the safe detour.'))
    return box
  }
  if (flare.kind === 'supply') {
    const asked = wanted(state, flare.want)
    const have = Boolean(asked.id)
    box.append(el('p','dim',`Send ${asked.label} · ${asked.stock} in stock`))
    const row = el('div', 'actions choices')
    const slow = buyAndSendCost(state, flare, false)
    const quick = buyAndSendCost(state, flare, true)
    if (!have && slow !== null && quick !== null) {
      row.append(btn(`Buy & send cart · ${slow}g`, '', () => ui.act(buyAndSend(state, party.id, false)), state.gold < slow))
      row.append(btn(`Buy & send runner · ${quick}g`, '', () => ui.act(buyAndSend(state, party.id, true)), state.gold < quick))
    } else {
      row.append(btn('Send a cart · free, slow', '', () => ui.act(answerFlare(state, party.id, { kind: 'supply', fast: false })), !have))
      row.append(btn(`Send a runner · ${RUN.runnerCost}g, fast`, '', () => ui.act(answerFlare(state, party.id, { kind: 'supply', fast: true })), !have || state.gold < RUN.runnerCost))
    }
    box.append(row)
    box.append(el('p', 'dim', 'No reply costs 30% of the haul. Runners are safer in bad weather.'))
  } else if (flare.kind === 'extraction') {
    const cost = rescueCost(state, party)
    box.append(el('p', 'dim', flare.shield
      ? 'First call · Rescue keeps the haul. Trust leaves one hero shaken.'
      : 'Rescue keeps the haul. Trust hurts one hero for two floors.'))
    const row = el('div', 'actions choices')
    row.append(btn(`Rescue · ${cost}g, safe`, '', () => ui.act(answerFlare(state, party.id, { kind: 'rescue' })), state.gold < cost))
    row.append(btn('Retreat · free, lose 45%', 'ghost', () => ui.act(answerFlare(state, party.id, { kind: 'retreat' }))))
    row.append(btn('Trust them · +40% loot', '', () => ui.act(answerFlare(state, party.id, { kind: 'push' }))))
    box.append(row)
  } else {
    const row = el('div', 'actions choices')
    box.append(el('p', 'dim', 'Choose support or lose 15% of the haul.'))
    row.append(btn(`Mercenary · ${RUN.mercCost}g, +power`, '', () => ui.act(answerFlare(state, party.id, { kind: 'merc' })), state.gold < RUN.mercCost))
    row.append(btn(`Healer · ${RUN.healerGold}g + tonic`, '', () => ui.act(answerFlare(state, party.id, { kind: 'healer' })), state.gold < RUN.healerGold || state.stock.tonic < 1))
    row.append(btn(`Scout · ${RUN.scoutCost}g, +loot`, 'ghost', () => ui.act(answerFlare(state, party.id, { kind: 'scout' })), state.gold < RUN.scoutCost))
    box.append(row)
  }
  box.append(btn('Leave it', 'ghost', () => ui.act(answerFlare(state, party.id, { kind: 'cope' }))))
  for (const node of box.querySelectorAll<HTMLButtonElement>('.btn')) twoLine(node)
  return box
}

/* "Send a runner · 12g, fast" becomes a bold action over a small cost line. */
function twoLine(node: HTMLButtonElement): void {
  const text = node.textContent ?? ''
  const cut = text.indexOf(' · ')
  if (cut < 0) return
  node.classList.add('choice')
  node.replaceChildren(el('span', 'btn-main', text.slice(0, cut)), el('span', 'btn-sub', text.slice(cut + 3)))
}

/** The zone last picked on the send form, kept across re-renders. */


function sendForm(host: HTMLElement, ui: Ui): void {
  const home = ui.state.heroes.filter((h) => h.status === 'home' && !h.post && !h.nextPath)
  const card = el('div', 'card')
  const draft=partyDraft(ui.state,home)
  const count=ui.state.parties.length, cap=partyCap(ui.state)
  card.classList.add('dispatch')
  card.append(el('h3', '', 'Send a party'))
  const berths=el('div','berths')
  for(let i=0;i<cap;i++) {
    const p=ui.state.parties.find(p=>p.slot===i+1)
    const mark=el('span',p?'occupied':'',(i+1)+' '+(p?'Out':'Free'))
    mark.title=p?.name??'Available'
    berths.append(mark)
  }
  if(ui.state.flags.returnedOnce) card.append(berths)
  if(count>=cap) card.append(el('p','dim',partySlotNote(ui.state)))
  else if(cap===3) card.append(el('p','dim',charterHint))
  if (!home.length) {
    card.append(el('p', 'muted', 'No one is free. Check duties in Heroes or hire at the Tavern.'))
    const actions=el('div','crew-tools')
    actions.append(btn('Heroes','small ghost',()=>ui.go('heroes')),btn('Tavern','small',()=>ui.pickBuilding('tavern')))
    card.append(actions)
    host.append(card)
    return
  }
  const slots=el('div','formation')
  const boxes=new Map<string,HTMLInputElement>()
  const ready=home.filter(h=>readyForParty(ui.state,h))
  const roster=el('details','dispatch-roster')
  const summary=el('summary')
  roster.open=!draft.folded
  roster.ontoggle=()=>{if(roster.isConnected) draft.folded=!roster.open}
  const tools=el('div','crew-tools')
  const picked=()=>draft.ids.map(id=>home.find(h=>h.id===id)!)
  const fill=btn('Fill party','small',()=>{
    Object.assign(draft,completeParty(ui.state,zone,picked(),draft.roles))
    roster.open=false
    draft.folded=true
    showOdds()
  })
  fill.title='Add ready adventurers by first-floor power and assign linked roles.'
  const clear=btn('Clear','small ghost',()=>{
    Object.assign(draft,{ids:[],roles:{},edit:false,folded:false,inspect:undefined,breakdown:false})
    roster.open=true
    showOdds()
  })
  tools.append(fill,clear)
  const helper=el('p','dim','Fill adds ready heroes by first-floor power. Your picks stay in order.')
  const zoneFloors=()=>DUNGEONS[zone].floors
  const nav=menu(ui.state)
  let zone: DungeonId = dungeonOpen(ui.state, nav.zone) ? nav.zone : 'cellars'
  if(!zoneFloors().some(f=>f.n===draft.inspect)) draft.inspect=undefined
  const odds = el('div', 'odds')
  odds.dataset.testid = 'party-odds'
  const pollenTip=`Pollen on ${POLLEN.floors.join(', ')}. Frost settles one cloud. Use a packed tonic or detour for ${POLLEN.detourMs/1000}s.`
  const chapelTip=`Training · +${chapelTraining.bonus} XP per hero for clearing each floor from ${chapelTraining.start} to ${chapelTraining.end}.`
  const showOdds = () => {
    const stage=ui.state.contract
    const task=stage==='map'?'F12 contract · Lead with Guard → Strike → Aid. ':stage==='sample'?'F13 contract · Collect a water sample. ':''
    const tip=zone==='gardens'?pollenTip:zone==='chapel'?task+chapelTip:''
    const heroes=picked()
    summary.textContent=`Roster · ${heroes.length}/${PATHS.formationSize} picked · ${ready.length} ready`
    clear.disabled=!heroes.length
    helper.hidden=heroes.length>0
    fill.disabled=heroes.length>=PATHS.formationSize || !ready.some(h=>!heroes.includes(h))
    fill.textContent=heroes.length?'Fill open slots':'Fill party'
    for(const [id,input] of boxes) {
      input.checked=draft.ids.includes(id)
      input.disabled=!input.checked && heroes.length>=PATHS.formationSize
    }
    ranks(slots,heroes,draft,showOdds)
    send.disabled=!heroes.length || count>=cap
    send.textContent=count>=cap?'All parties out':heroes.length && ui.state.flags.returnedOnce?'Send party ('+heroes.length+'/4)':'Send them'
    if (!heroes.length) {
      odds.textContent = ('Pick who goes. '+tip).trim()
      return
    }
    const floor = steadyFloor(ui.state, heroes, zone,draft.roles)
    const first = zoneFloors()[0]
    const selected=zoneFloors().find(f=>f.n===draft.inspect)??first
    const {members,power,threat}=forecast(ui.state,heroes,selected.n,undefined,draft.roles)
    const outlook=el('div','outlook')
    if (zone==='chapel' && stage==='map') {
      const linked=mapFormation(members)
      outlook.append(el('span',linked?'synergy':'order-alert',linked?'F12 · Contract formation ready':'F12 · Set Guard → Strike → Aid for the contract'))
    }
    const entry = floor ? 'Steady to F'+floor : 'Risky'
    const format = (n:number) => Math.round(n).toLocaleString('en-GB')
    outlook.append(el('strong','',`Start on F${first.n} · ${entry}`),
      el('span','dim',`F${selected.n} · Power ${format(power)} / Threat ${format(threat)}`))
    const steps=el('div','route-steps')
    for(const f of zoneFloors()) {
      const step=btn(String(f.n),f.n<=floor?'steady':'',()=>{
        draft.inspect=f.n
        showOdds()
        odds.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
      })
      step.title=f.name
      step.setAttribute('aria-label','Forecast floor '+f.n+' · '+f.name)
      step.setAttribute('aria-pressed',String(selected===f))
      if(f.boss) step.classList.add('boss')
      steps.append(step)
    }
    const bag=ui.state.stock
    odds.replaceChildren(outlook,steps,el('p','dim',`${Math.min(2,bag.meal)} meals · ${Math.min(1,bag.tonic)} tonic · Rolls vary`))
    if(draft.inspect) odds.append(el('p','floor-note',selected.name+' · '+selected.note))
    if(ui.state.flags.returnedOnce && count<cap && (bag.meal<2 || !bag.tonic)) {
      const supplies=el('div','crew-tools restock')
      for(const id of ['meal','tonic'] as const) {
        if(bag[id]>=(id==='meal'?2:1)) continue
        const price=buyPrice(ui.state,id)
        const purchase=btn('Buy 1 '+id+' · '+price+'g','small ghost',()=>ui.act(buy(ui.state,id,1)),ui.state.gold<price)
        purchase.dataset.buy=id
        supplies.append(purchase)
      }
      odds.append(supplies)
      if(!bag.meal) odds.append(el('p','order-alert','No meals · −'+Math.round(100*(1-MOD.noFoodPower))+'% party power'))
    }
    const orders=ui.state.orders.filter(o=>o.heroIds.some(id=>draft.ids.includes(id)))
    if(orders.length) odds.append(el('p','order-alert','Sending cancels orders for '+orders.map(o=>o.name).join(', ')+'.'))
    const detail=el('details','folio')
    detail.open=draft.breakdown??false
    detail.ontoggle=()=>{if(detail.isConnected) draft.breakdown=detail.open}
    detail.append(el('summary','','Party breakdown'+(!ui.state.stock.meal?' · No meals, −'+Math.round(100*(1-MOD.noFoodPower))+'% power':'')))
    detail.append(el('p','dim',selected.name+' · '+power.toFixed(1)+' power vs '+threat.toFixed(1)+' threat with current supplies.'+(floor?' Steady to '+floorDef(floor).name+'.':'')))
    heroes.forEach((h,i)=>detail.append(el('strong','',h.shortName+' · '+members[i].power.toFixed(1)+' before team effects'),combatNotes(h,wavesFor(selected.n).flat(),ui.state.seen,selected.n)))
    if(tip) odds.append(el('p','dim',zone==='chapel' && stage==='map'?chapelTip:tip))
    odds.append(detail)
  }
  if (dungeonOpen(ui.state, 'chapel')) {
    const pickZone = el('div', 'row zone-pick')
    pickZone.dataset.testid = 'party-zone'
    const choices=DUNGEON_IDS.filter(id=>dungeonOpen(ui.state,id))
    const buttons = choices.map((id) => {
      const label=DUNGEONS[id].name.replace(/^The /, '')
      const node = btn(choices.length===3 ? label.split(' ').at(-1)! : label, id === zone ? 'small' : 'small ghost', () => {
        zone = id
        draft.inspect=undefined
        nav.zone = id
        for (const [i, other] of buttons.entries()) {
          other.className = `btn small${choices[i] === zone ? '' : ' ghost'}`
          other.setAttribute('aria-pressed',String(choices[i]===zone))
        }
        showOdds()
      })
      node.setAttribute('aria-label',label)
      node.setAttribute('aria-pressed',String(id===zone))
      node.dataset.zone = id
      return node
    })
    pickZone.append(...buttons)
    card.append(pickZone)
  }
  const list = el('div', 'pick-list')
  for (const hero of home) {
    const label = el('label', 'check')
    const input = el('input')
    input.type = 'checkbox'
    input.dataset.testid = 'party-hero'
    boxes.set(hero.id,input)
    input.addEventListener('change', () => {
      if (input.checked) draft.ids.push(hero.id)
      else draft.ids=draft.ids.filter(id=>id!==hero.id)
      showOdds()
    })
    const held=ui.state.orders.some(o=>o.heroIds.includes(hero.id))
    const resting = held?' · On order':hero.restUntil > ui.state.timeMs ? ' · Resting' : ''
    label.className = 'check pick-hero'
    const text = el('span', 'pick-text')
    text.append(el('strong', '', hero.name), el('span', 'dim', `${pathName(activePath(hero))} ${hero.level} · ${ARCHETYPES[hero.archetype].name}${resting}`))
    label.append(stamp(hero, false, 40), text, input)
    list.append(label)
  }
  roster.append(summary,el('p','dim','Pick in attack order. The first hero leads.'),list)
  if(home.length>1 && ui.state.flags.returnedOnce) {
    card.append(tools,helper)
  } else roster.open=true
  card.append(roster,slots,odds)
  const bold = el('input')
  bold.type = 'checkbox'
  bold.disabled = ui.state.safeMode
  bold.checked = draft.bold && !bold.disabled
  bold.onchange=()=>{draft.bold=bold.checked}
  const boldLabel = el('label', 'check')
  boldLabel.append(bold, document.createTextNode('Bold run'))
  const again = el('input')
  again.type = 'checkbox'
  again.dataset.testid = 'party-repeat'
  again.checked = draft.repeat
  again.onchange=()=>{draft.repeat=again.checked}
  const againLabel = el('label', 'check')
  againLabel.append(again, document.createTextNode('Repeat'))
  const choices=el('div','run-options')
  const risk=el('p','dim')
  const explain=()=>{
    risk.className=bold.checked?'order-alert':'dim'
    risk.textContent=(bold.checked?'Bold runs risk death while away. ':bold.disabled?'Light the forge to unlock bold runs. ':'')+
      (again.checked?'Repeat sends this party back after resting.':'One trip only.')
  }
  bold.addEventListener('change',explain)
  again.addEventListener('change',explain)
  explain()
  choices.append(againLabel,boldLabel)
  card.append(choices,risk)

  const send = btn('Send them', '', () => {
    const result = sendParty(ui.state, draft.ids, bold.checked, again.checked, zone,draft.roles)
    if(result.ok) {
      clearDraft(ui.state)
      nav.target='new-party'
    }
    ui.act(result)
  }, ui.state.parties.length >= partyCap(ui.state))
  send.dataset.testid = 'send-party'
  showOdds()
  card.append(send)
  host.append(card)
}

const STOCK_GROUPS: { title: string; kinds: string[] }[] = [
  { title: 'Supplies', kinds: ['food', 'potion', 'supply'] },
  { title: 'Materials', kinds: ['material'] },
  { title: 'Loot', kinds: ['loot', 'relic'] },
  { title: 'Kit', kinds: ['weapon', 'armour', 'helm', 'offhand'] },
]

function stockSheet(host: HTMLElement, ui: Ui): void {
  const nav=menu(ui.state)
  const filters=el('div','crew-tools stock-filters')
  const groups=STOCK_GROUPS.map(group=>({
    title:group.title,
    ids:(Object.keys(ITEMS) as ItemId[]).filter(id=>ui.state.stock[id]>0 && group.kinds.includes(ITEMS[id].kind))
  }))
  for(const key of ['All',...groups.map(g=>g.title)]) {
    const button=btn(key,'small ghost',()=>{nav.stock=key;ui.act()})
    button.dataset.stock=key
    button.setAttribute('aria-pressed',String(nav.stock===key))
    filters.append(button)
  }
  host.append(filters)
  const links=el('div','crew-tools')
  const trade=nav.stock==='Kit'||nav.stock==='Materials'?'forge':'market'
  links.append(btn(trade==='forge'?'Open forge':'Visit market','small ghost',()=>{
    nav.target=nav.stock==='Supplies'?'market-buy':'building-card'
    ui.pickBuilding(trade)
  }),btn('Plan a party','small ghost',()=>openBoard(ui,'runs','dispatch')))
  host.append(links)
  if(ui.state.flags.returnedOnce && (nav.stock==='All'||nav.stock==='Materials')) projects(host,ui)
  let any = false
  for (const group of groups) {
    if(nav.stock!=='All' && nav.stock!==group.title) continue
    const ids=group.ids
    if (!ids.length) continue
    any = true
    const card = el('div', 'card stock-group')
    card.append(el('h3', '', group.title))
    for (const id of ids) {
      const item = ITEMS[id]
      const row = el('div', 'stock-row')
      const text = el('div', 'stock-text')
      const name = el('div', 'stock-name')
      name.append(el('span', 'qty', `×${ui.state.stock[id]}`), el('strong', '', item.name))
      text.append(name, el('div', 'stock-blurb', item.blurb))
      const acts = el('div', 'stock-acts')
      const free=available(ui.state,id)
      if(free<ui.state.stock[id]) text.append(el('div','synergy',(ui.state.stock[id]-free)+' held · '+free+' free'))
      if (item.sell) acts.append(btn(`Sell · ${sellPrice(ui.state, id)}g`, 'small ghost', () => ui.act(sell(ui.state, id, 1)),!free))
      if (isGear(id) && ui.state.buildings.forge.level >= 1) acts.append(btn('Break down', 'small ghost', () => ui.act(salvage(ui.state, id))))
      const into = reforgeInto(id)
      if (into && ui.state.stock[id] >= REFORGE_COUNT && ui.state.buildings.forge.level >= 1) {
        acts.append(btn(`Reforge ${REFORGE_COUNT} · ${ITEMS[into].name}`, 'small', () => ui.act(reforge(ui.state, id))))
      }
      for (const node of acts.querySelectorAll<HTMLButtonElement>('.btn')) twoLine(node)
      row.append(text, acts)
      card.append(row)
    }
    host.append(card)
  }
  if (!any) {
    const card = el('div', 'card')
    card.append(el('p', 'muted', nav.stock==='All'?'The shelves are bare.':'No '+nav.stock.toLowerCase()+' in stock.'))
    host.append(card)
  }
}

export function displaySettings(ui: Ui): HTMLElement {
  const settings = el('div', 'card')
  settings.append(el('h3', '', 'Graphics'))
  const seg = el('div', 'segmented')
  seg.setAttribute('role', 'group')
  for (const [id, label, note] of [['full', 'Detail', 'Shadows and bloom'], ['light', 'Simple', 'Faster, cooler phone']] as const) {
    const option = el('button', ui.look === id ? 'seg on' : 'seg')
    option.type = 'button'
    option.dataset.testid = `look-${id}`
    option.setAttribute('aria-pressed', String(ui.look === id))
    option.append(el('span', 'btn-main', label), el('span', 'btn-sub', note))
    option.addEventListener('click', () => ui.setLook(id))
    seg.append(option)
  }
  settings.append(seg)
  settings.append(el('h3', 'gap-top', 'Colours'))
  settings.append(choiceRow([
    ['tavern', 'Tavern', 'Wood and brass'],
    ['slate', 'Slate', 'Grey, colour by job'],
  ], look().theme, (id) => { setLookPrefs({ theme: id }); ui.act() }, 'theme'))
  return settings
}

function ledgerSheet(host: HTMLElement, ui: Ui): void {
  const settings=displaySettings(ui)
  settings.append(el('h3', 'gap-top', 'Save'))
  const row = el('div', 'actions')
  row.append(btn('Export save', 'ghost small', () => ui.exportSave()))
  const input = el('input')
  input.type = 'file'
  input.accept = 'application/json'
  input.hidden = true
  input.addEventListener('change', () => {
    const file = input.files?.[0]
    if (file) ui.importSave(file)
  })
  row.append(btn('Import save', 'ghost small', () => input.click()), input)
  settings.append(row)

  const card = el('div', 'card')
  card.append(el('h3', '', 'The book'))
  if (!ui.state.ledger.length) card.append(el('p', 'muted', 'Nothing written yet.'))
  const list = el('ul', 'ledger')
  for (const entry of ui.state.ledger.slice(0, 40)) {
    const times = entry.count > 1 ? ` × ${entry.count}` : ''
    list.append(el('li', '', `${entry.text}${times}`))
  }
  card.append(list)
  host.append(card, settings)
}

function choiceRow<T extends string>(options: [T, string, string][], current: T, choose: (id: T) => void, testid: string): HTMLElement {
  const seg = el('div', options.length > 2 ? 'segmented three' : 'segmented')
  seg.setAttribute('role', 'group')
  for (const [id, label, note] of options) {
    const option = el('button', current === id ? 'seg on' : 'seg')
    option.type = 'button'
    option.dataset.testid = `${testid}-${id}`
    option.setAttribute('aria-pressed', String(current === id))
    option.append(el('span', 'btn-main', label), el('span', 'btn-sub', note))
    option.addEventListener('click', () => choose(id))
    seg.append(option)
  }
  return seg
}

function stamp(hero: Hero, full: boolean, width: number): HTMLCanvasElement {
  const canvas = portrait(hero, full)
  canvas.className = full ? 'full' : 'bust'
  canvas.style.width = `${width}px`
  canvas.style.height = 'auto'
  return canvas
}

export function paintTabs(host: HTMLElement, tab: Tab, go: (tab: Tab) => void, state?: GameState): void {
  host.replaceChildren()
  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'street', label: 'Street', icon: 'street' },
    { id: 'heroes', label: 'Heroes', icon: 'heroes' },
    { id: 'expeditions', label: 'Parties', icon: 'expeditions' },
    { id: 'stock', label: 'Stock', icon: 'stock' },
    { id: 'pedia', label: 'Pedia', icon: 'ledger' },
  ]
  for (const item of tabs) {
    const selected=tab===item.id || (tab==='ledger' && item.id==='pedia')
    const button = el('button', selected ? 'tab on' : 'tab')
    if(selected) button.setAttribute('aria-current','page')
    button.type = 'button'
    button.dataset.testid = `tab-${item.id}`
    button.append(svg(item.icon, 'mark'), el('span', '', item.label))
    if (item.id === 'expeditions' && state?.parties.some((party) => party.flare)) {
      const badge = el('span', 'tab-badge', '')
      badge.dataset.flareBadge = ''
      button.append(badge)
    }
    button.addEventListener('click', () => go(item.id))
    host.append(button)
  }
}

export function paintLive(state: GameState): void {
  for(const timer of document.querySelectorAll<HTMLElement>('[data-rest]')){
    const t=Math.max(0,Math.ceil((Number(timer.dataset.rest)-state.timeMs)/1000))
    const label=timer.dataset.hero+' ready in '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
    if(timer.textContent!==label) timer.textContent=label
  }
  const journey=document.querySelector<HTMLProgressElement>('[data-journey]')
  if(journey&&state.journey) journey.value=state.journey.elapsed
  for(const bar of document.querySelectorAll<HTMLProgressElement>('[data-worker]')) {
    const hero=state.heroes.find(h=>h.id===bar.dataset.worker)
    if(hero?.post) bar.value=hero.practice?.[hero.post]?.progress??0
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-gold]')) node.textContent = coins(state.gold)
  for (const party of state.parties) {
    const bar = document.querySelector<HTMLElement>(`[data-bar="${party.id}"]`)
    if (bar) {
      const progress = party.phase === 'delving' ? party.progress : party.travelled
      bar.style.width = `${Math.max(0, Math.min(1, progress)) * 100}%`
    }
    if (party.flare) {
      const left = `${Math.ceil(Math.max(0, party.flare.expiresAt - state.timeMs) / 1000)}s`
      for (const live of document.querySelectorAll<HTMLElement>(`[data-live="flare:${party.id}"]`)) live.textContent = left
    }
  }
  const badge = document.querySelector<HTMLElement>('[data-flare-badge]')
  const soonest = urgent(state)[0]
  if (badge) badge.textContent = soonest?.flare ? `${Math.max(1, Math.ceil((soonest.flare.expiresAt - state.timeMs) / 1000))}s` : ''
}
