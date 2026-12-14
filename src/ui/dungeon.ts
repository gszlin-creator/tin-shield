import { floorDef } from '../data/dungeon'
import { MONSTERS } from '../data/monsters'
import { DungeonStage } from '../render/dungeon/stage'
import type { Beat } from '../render/dungeon/script'
import type { GameState, Hero, Party } from '../sim/types'
import { el } from './dom'
import './dungeon.css'

const COLLAPSE_KEY = 'tin-shield-dungeon-collapsed'
/** How long a line stays over a hero's head. */
const SPEECH_MS = 4500
/** How close a boss is, in world units, when its name card shows. */
const INTRO_GAP = 4.5

import { grass } from './scenes'
import { miniature } from '../render/actors'
import { routes as roads } from '../data/frontier'
import { enemy, effects } from '../sim/training'
export interface DungeonDock {
  /** Draws if due; true when the panel's canvas was drawn this tick. */
  frame(state: GameState, nowMs: number): boolean
  /** True while the panel is open on screen and drawing. */
  drawing(): boolean
}

function readCollapsed(): boolean {
  try {
    const stored = localStorage.getItem(COLLAPSE_KEY)
    // Short cover screens start with the panel folded to its bar.
    return stored === null ? window.innerHeight < 760 : stored === '1'
  } catch {
    return false
  }
}

function writeCollapsed(on: boolean): void {
  try {
    localStorage.setItem(COLLAPSE_KEY, on ? '1' : '0')
  } catch {
    /* private mode */
  }
}

function floorName(n: number): string {
  return floorDef(n).name
}

function listNames(ids: string[]): string {
  const distinct = new Set(ids)
  if (distinct.size > 2 || (distinct.size === 2 && ids.length > 2)) {
    const lead = [...ids].sort((a, b) => MONSTERS[b as keyof typeof MONSTERS].toughness - MONSTERS[a as keyof typeof MONSTERS].toughness)[0]
    const name = MONSTERS[lead as keyof typeof MONSTERS].name
    return `${name.startsWith('The ') ? name : `the ${name.toLowerCase()}`} and ${ids.length - 1} more`
  }
  if (ids.length > 3) return `${ids.length} ${MONSTERS[ids[0] as keyof typeof MONSTERS].name.toLowerCase()}s`
  const counts = new Map<string, number>()
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1)
  const parts = [...counts].map(([id, n]) => {
    const name = MONSTERS[id as keyof typeof MONSTERS].name
    if (id === 'rue') return name
    return n > 1 ? `${n} ${name.toLowerCase()}s` : name.toLowerCase().startsWith('the ') ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`
  })
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

/** A mark per kind of line. Kinds grow over time; unknown ones get the plain bark mark. */
const CHATTER_ICON: Record<string, string> = {
  flare: '!',
  cope: '…',
  retreat: '↩',
  home: '⌂',
  quirk: '✦',
  injury: '✚',
  death: '☠',
  boss: '♛',
  clear: '✓',
  mourn: '☾',
  story: '✎',
  bond: '♥',
  rivalry: '⚔',
}

export function chatterIcon(kind: string): string {
  return CHATTER_ICON[kind] ?? '❝'
}

/** A few characters on a party's switch button: where it is, or that it needs you. */
export function partyHint(party: Party): string {
  if (party.flare) return 'Flare!'
  if (party.phase === 'marching') return party.dungeon==='gardens'?'Gardens':party.dungeon==='chapel'?'Chapel':'Cellars'
  if (party.phase === 'returning') return 'Home'
  return `F${party.floor}`
}

/** What the caption under the window says. */
export function caption(party: Party, beat: Beat | null): string {
  if(party.detourMs) return 'Sheltered path · '+Math.ceil(party.detourMs/1000)+'s'
  if(party.flare?.pollen) return 'Pollen · wash or detour'
  if (party.flare) return `Flare up: ${party.flare.reason || 'they need you'}`
  if (party.phase === 'marching') return 'Travelling to the '+partyHint(party)
  if (party.phase === 'returning') return party.gold > 0 ? `Heading home with ${party.gold} gold` : 'Heading home'
  if (!beat) return floorName(party.floor)
  if (beat.arrive < 1 && beat.waveIndex === 0) return `Floor ${party.floor}: ${floorName(party.floor)}`
  const alive = beat.foes.filter((f) => f.hp > 0).map((f) => f.id)
  if (beat.boss && beat.mode === 'walk' && beat.gap < 4) return `${MONSTERS[beat.foes[beat.foes.length - 1].id].name} blocks the way`
  if (beat.mode === 'walk') return beat.gap < 3 ? `Something moves: ${listNames(beat.foes.map((f) => f.id))}` : `Pressing on through ${floorName(party.floor)}`
  if (beat.mode === 'fight') return alive.length ? `Fighting ${listNames(alive)}` : 'The last one falls'
  return 'Picking up the haul'
}

function title(party: Party): string {
  if (party.phase === 'marching') return party.name+' · '+(party.dungeon==='gardens'?'to the Gardens':party.dungeon==='chapel'?'to the Chapel':'to the Cellars')
  if (party.phase === 'returning') return `${party.name} · coming home`
  return `F${party.floor} · ${floorName(party.floor)} · ${party.name}`
}

/**
 * The live dungeon window. Lives in the street dock, hides when nobody is
 * out, and folds to the title and tabs. West Gate requests share the dock.
 */
export function mountDungeon(dock: HTMLElement): DungeonDock {
  const panel = el('div', 'dungeon-panel')
  panel.dataset.testid = 'dungeon-panel'
  const bar = el('button', 'dungeon-bar')
  bar.type = 'button'
  bar.dataset.testid = 'dungeon-bar'
  const barText = el('span', 'dungeon-title')
  const barWave = el('span', 'dungeon-wave')
  const chevron = el('span', 'dungeon-chevron', '▾')
  bar.append(barText, barWave, chevron)
  const view = el('div', 'dungeon-view')
  const canvas = el('canvas', 'dungeon-canvas')
  canvas.dataset.testid = 'dungeon-canvas'
  const cap = el('div', 'dungeon-caption')
  const hp = el('div', 'dungeon-hp')
  const pick = el('div', 'dungeon-pick')
  pick.dataset.testid = 'dungeon-pick'
  pick.setAttribute('role', 'tablist')
  pick.hidden = true
  const fade = el('div', 'dungeon-fade')
  const intro = el('div', 'dungeon-intro')
  intro.dataset.testid = 'dungeon-intro'
  const introName = el('strong', 'dungeon-intro-name')
  const introLine = el('span', 'dungeon-intro-line')
  intro.append(introName, introLine)
  const bubble = el('div', 'dungeon-bubble')
  bubble.dataset.testid = 'dungeon-bubble'
  bubble.hidden = true
  view.append(canvas, fade, intro, bubble, cap, hp)
  panel.append(bar, pick, view)
  const landscape=el('div','west-view')
  landscape.dataset.testid='west-quest'
  const progress=el('progress')
  progress.setAttribute('aria-label','Quest progress')
  panel.append(landscape)
  dock.append(panel)
  let lastEncounter=''

  let collapsed = readCollapsed()
  let open = false
  let chosen = ''
  let stage: DungeonStage | null = null
  let failed = false
  let shown = ''
  // Speech: the last line each hero said, and the line on screen now.
  const heardChatter = new Map<string, number>()
  let speech: { heroId: string; text: string; until: number } | null = null
  const hpRows = new Map<string, { row: HTMLElement; fill: HTMLElement }>()

  bar.addEventListener('click', () => {
    collapsed = !collapsed
    writeCollapsed(collapsed)
    shown = ''
  })

  function choose(parties: Party[]): Party | null {
    if (!parties.length) return null
    const flared = parties.find((p) => p.flare)
    const current = parties.find((p) => p.id === chosen)
    const party = current ?? flared ?? parties.find((p) => p.phase === 'delving') ?? parties[0]
    chosen = party.id
    return party
  }

  function paintPick(state:GameState): void {
    const tabs = state.parties.map(p=>({id:p.id,slot:p.slot,name:p.name,hint:partyHint(p),travel:p.phase==='marching'&&!p.flare?'→F'+p.floor:'',flare:!!p.flare})).sort((a,b)=>a.slot-b.slot)
    const trip=state.journey
    if(trip) tabs.push({id:'west',slot:0,name:'West Gate',travel:'',hint:`${trip.stage+1}/${roads[trip.index].foes.length}`,flare:false})
    const key = tabs.map(p=>p.id+p.name+p.hint).join(',')+'|'+chosen
    if (pick.dataset.key === key) return
    pick.dataset.key = key
    pick.replaceChildren()
    const compact=tabs.length>2
    pick.classList.toggle('numbered',compact)
    pick.hidden = tabs.length < 2
    panel.classList.toggle('multi', !pick.hidden)
    for (const p of tabs) {
      const on = p.id === chosen
      const tab = el('button', `dungeon-tab${on ? ' on' : ''}${p.flare ? ' flare' : ''}`)
      tab.type = 'button'
      tab.dataset.testid = 'dungeon-tab'
      tab.setAttribute('role', 'tab')
      tab.setAttribute('aria-selected', String(on))
      tab.setAttribute('aria-label', `Watch ${p.name}: ${p.hint}`)
      tab.title=p.name
      const label=compact?(p.slot?(tabs.length===5?'#':'Party ')+p.slot:'West'):p.name
      tab.append(el('span', 'dungeon-tab-name', label), el('span', 'dungeon-tab-hint', compact && p.travel ? p.travel : p.hint))
      tab.addEventListener('click', (event) => {
        event.stopPropagation()
        chosen = p.id
        shown = ''
        if (collapsed) {
          collapsed = false
          writeCollapsed(false)
        }
      })
      pick.append(tab)
    }
  }

  /**
   * The newest line in the party's chatter log becomes a bubble over the
   * speaker for a few seconds. On first sight of a party, a line only shows
   * if it is still fresh in sim time. A live flare shows its bark otherwise.
   */
  function listen(state: GameState, party: Party, nowMs: number): void {
    const last = party.chatter?.[party.chatter.length - 1]
    const seen = heardChatter.get(party.id)
    heardChatter.set(party.id, last?.id ?? -1)
    const fresh = last && (seen === undefined ? state.timeMs - last.at < SPEECH_MS : seen !== last.id)
    if (last && fresh && last.text) {
      speech = { heroId: last.heroId, text: `${chatterIcon(last.kind)} ${last.text}`, until: nowMs + SPEECH_MS }
    }
    if (party.flare && (!speech || speech.until < nowMs)) {
      speech = { heroId: party.flare.heroId, text: `${chatterIcon('flare')} ${party.flare.bark}`, until: nowMs + SPEECH_MS }
    }
    if (speech && !party.heroIds.includes(speech.heroId)) speech = null
  }

  /** A boss walking into view gets a name card and letterbox bars. */
  function paintIntro(beat: Beat | null): void {
    const boss = beat?.boss ? beat.foes.find((f) => MONSTERS[f.id].toughness >= 3) : undefined
    const on = Boolean(boss && beat && beat.mode === 'walk' && beat.gap < INTRO_GAP)
    panel.classList.toggle('intro', on)
    if (!on || !boss) return
    const def = MONSTERS[boss.id]
    if (introName.textContent !== def.name) {
      introName.textContent = def.name
      introLine.textContent = def.blurb
    }
  }

  function paintBubble(nowMs: number): void {
    const at = speech && speech.until > nowMs ? stage?.headAt(speech.heroId) : null
    if (!speech || !at || !speech.text) {
      bubble.hidden = true
      return
    }
    bubble.hidden = false
    if (bubble.textContent !== speech.text) bubble.textContent = speech.text
    const x = Math.min(0.68, Math.max(0.32, at.x))
    bubble.style.left = `${(x * 100).toFixed(1)}%`
    bubble.style.top = `${(Math.max(0.05, at.y) * 100).toFixed(1)}%`
  }

  function paintHp(heroes: Hero[]): void {
    const ids = heroes.map((h) => h.id).join(',')
    if (hp.dataset.ids !== ids) {
      hp.dataset.ids = ids
      hp.replaceChildren()
      hpRows.clear()
      for (const hero of heroes) {
        const row = el('div', 'dungeon-hero')
        const name = el('span', 'dungeon-name', hero.shortName)
        const track = el('span', 'dungeon-track')
        const fill = el('span', 'dungeon-fill')
        track.append(fill)
        row.append(name, track)
        hp.append(row)
        hpRows.set(hero.id, { row, fill })
      }
    }
    for (const hero of heroes) {
      const ref = hpRows.get(hero.id)
      if (!ref) continue
      const pct = Math.max(0, Math.min(1, hero.hp / Math.max(1, hero.heart)))
      ref.fill.style.width = `${Math.round(pct * 100)}%`
      ref.row.classList.toggle('low', pct < 0.35)
      ref.row.classList.toggle('down', hero.status === 'dead')
    }
  }

  return {
    frame(state, nowMs) {
      const trip=state.journey
      if(!trip && !state.parties.length) {
        if(!dock.hidden) dock.hidden=true
        chosen=shown=lastEncounter=''
        open=false
        return false
      }
      if(dock.hidden) dock.hidden=false
      const showRoad=!!trip && (chosen==='west' || !state.parties.length)
      panel.classList.toggle('west-travel',showRoad)
      const party=showRoad ? null : choose(state.parties)
      if(showRoad) chosen='west'
      if(view.hidden!==!party) view.hidden=!party
      if(landscape.hidden!==!showRoad) landscape.hidden=!showRoad
      panel.classList.toggle('collapsed',collapsed)
      paintPick(state)
      if(!party) {
        open=false
        shown=''
        if(!trip) return false
        if(!lastEncounter) panel.classList.remove('boss','intro','flare')
        const road=roads[trip.index], foe=road.foes[trip.stage]
        const hero=state.heroes.find(h=>h.id===trip.hero)
        if(!hero) return false
        const key=[trip.index,trip.stage,trip.hero,hero.outfit,foe,collapsed].join(':')
        if(key!==lastEncounter) {
          lastEncounter=key
          barText.textContent=road.place+' · '+enemy(foe).name
          barWave.textContent=`${trip.stage+1}/${road.foes.length}`
          chevron.textContent=collapsed?'▸':'▾'
          bar.setAttribute('aria-expanded',String(!collapsed))
          const scene=grass(trip.index,foe,hero)
          scene.append(miniature(hero))
          progress.max=road.seconds*1000
          landscape.replaceChildren(scene,progress)
        }
        if(progress.value!==trip.elapsed) progress.value=trip.elapsed
        return false
      }
      lastEncounter=''
      panel.classList.toggle('flare', Boolean(party.flare))
      const beat = stage?.beat() ?? null
      const head = party.slot+' · '+title(party)
      const wave = party.phase === 'delving' && beat && beat.waveCount ? `${beat.waveIndex + 1}/${beat.waveCount}` : ''
      const line = `${head}|${wave}|${collapsed ? 1 : 0}`
      if (line !== shown) {
        shown = line
        barText.textContent = collapsed ? `${head}${party.flare ? ' · flare!' : ''}` : head
        barWave.textContent = wave
        chevron.textContent = collapsed ? '▸' : '▾'
        bar.setAttribute('aria-expanded', String(!collapsed))
      }
      open = !collapsed && !document.hidden
      if (!open) return false
      if (!stage && !failed) {
        try {
          stage = new DungeonStage(canvas)
        } catch {
          failed = true
          view.classList.add('no-gl')
        }
      }
      const drew = Boolean(stage && stage.frame(state, party, nowMs))
      if (!drew && stage) return false
      const heroes = party.heroIds
        .map((id) => state.heroes.find((h) => h.id === id))
        .filter((h): h is Hero => Boolean(h))
      paintHp(heroes)
      if (drew) canvas.dataset.frames = String(Number(canvas.dataset.frames || '0') + 1)
      listen(state, party, nowMs)
      if (party.flare) bubble.hidden = true
      else paintBubble(nowMs)
      const now = stage?.beat() ?? null
      let text = caption(party, now)
      const foe=now?.foes.find(f=>f.engaged)
      if(foe && now?.mode==='fight') {
        const tags=new Set<string>()
        for(const h of heroes) {
          const fx=effects(h,foe.id,party.floor)
          if(fx.active) tags.add(fx.active)
          if(fx.tired) tags.add('Fatigue')
          if(fx.ailment) tags.add(fx.ailment)
          if(fx.weak) tags.add('Weakness')
        }
        if(tags.size) text+=' · '+[...tags].join(' / ')
      }
      if (cap.textContent !== text) cap.textContent = text
      const dark = now ? 1 - now.arrive : 0
      const opacity = dark.toFixed(2)
      if (fade.style.opacity !== opacity) fade.style.opacity = opacity
      panel.classList.toggle('boss', Boolean(now?.boss && now.mode !== 'loot'))
      paintIntro(now)
      return drew
    },
    drawing: () => open && !failed,
  }
}
