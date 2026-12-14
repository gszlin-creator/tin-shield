import type { DungeonId } from '../data/dungeon'
import type { GameState } from '../sim/types'
import type { Ui } from './views'

type Board = 'runs' | 'west' | 'returns'
interface Navigation {
  board: Board
  zone: DungeonId
  stock: string
  target?: 'dispatch' | 'building-card' | 'bounty-list' | 'flare-pin' | 'new-party' | 'care' | 'market-buy' | 'standing' | 'contract' | 'projects'
  rosterScroll: number
  deskOpen?: boolean
  projectsOpen?: boolean
  ruleOpen?: boolean
  page?: string
}

// A save owns its menu state for this session only. An import starts fresh.
const menus = new WeakMap<GameState,Navigation>()
export function menu(state:GameState): Navigation {
  let nav=menus.get(state)
  if (!nav) {
    nav={board:'runs',zone:'cellars',stock:'All',rosterScroll:0}
    menus.set(state,nav)
  }
  return nav
}

export function openBoard(ui:Ui, board:Board, target?:Navigation['target']) {
  const nav=menu(ui.state)
  nav.board=board
  nav.target=target
  ui.go('expeditions')
}

export function beginPage(host:HTMLElement,ui:Ui) {
  const nav=menu(ui.state)
  const page=ui.tab==='heroes' && ui.heroId ? 'hero/'+ui.heroId :
    ui.tab==='street' ? 'street/'+ui.building :
    ui.tab==='expeditions' ? 'board/'+nav.board :
    ui.tab==='stock' ? 'stock/'+nav.stock : ui.tab
  if(nav.page==='heroes') nav.rosterScroll=host.scrollTop
  const scroll=nav.page===page ? host.scrollTop :
    page==='heroes' && nav.page?.startsWith('hero/') ? nav.rosterScroll : 0
  nav.page=page
  return () => {
    const target=nav.target
    nav.target=undefined
    host.scrollTop=ui.error ? 0 : scroll
    if (!target || ui.error) return
    const node=host.querySelector<HTMLElement>('.'+target)
    if (!node) return
    node.closest('.folded')?.querySelector<HTMLButtonElement>('.fold-head')?.click()
    node.scrollIntoView({block:'start'})
  }
}

export function urgent(state:GameState) {
  return state.parties.filter(p=>p.flare).sort((a,b)=>a.flare!.expiresAt-b.flare!.expiresAt)
}
