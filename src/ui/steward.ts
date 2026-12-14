import { DESK, RUN } from '../data/balance'
import { BUILDINGS, STREET_ORDER } from '../data/buildings'
import { ITEMS, type ItemId } from '../data/items'
import { acceptMap, collectMap } from '../sim/desk'
import { available, toggleProject } from '../sim/economy'
import { upgradeQuote } from '../sim/derive'
import { btn, el } from './dom'
import { menu, openBoard } from './navigation'
import type { Ui } from './views'

export function contractVisible(ui:Ui) {
  return ui.state.stats.deepest>=DESK.reliquary && ui.state.contract!=='paid'
}

export function contractCard(host: HTMLElement, ui: Ui) {
  const s=ui.state
  if(s.contract==='paid') {
    const receipt=el('details','folio')
    receipt.append(el('summary','','Sluice Keeper · Paid'),
      el('p','story-copy','A sprig of rue marks the orchard on the chart. The watch filed it with your guild seal.'),
      el('p','dim',`Delivered to Stock · ${DESK.contractReward.hinge} hinges and ${DESK.contractReward.slime} slime jelly`))
    host.append(receipt)
    return
  }
  if(!contractVisible(ui)) return
  const stage=s.contract
  const card=el('div','card contract')
  const step={
    offer:['West Gate courier','Half a map, stained violet. “Someone has been tending a sluice beneath the Chapel. Will you find the other half?”'],
    road:['1 / 3 · The missing leaf','Complete any West Gate request below. The watch will send the missing map leaf home with your traveller.'],
    map:['2 / 3 · Three hands','Clear F12, the Reliquary, with Guard → Strike → Aid in the first three slots. Pin the lid, break the seal and lift the chart.'],
    sample:['3 / 3 · Follow the stain','Clear F13, the Bell Stair, with any crew. Draw water where the tower rope dips below the steps.'],
    due:['West Gate · Payment ready',s.stats.rue?'The courier recognises Rue’s mark on the map. Her orchard channel still runs clear.':'Violet water in every channel but one. The courier traces it to an orchard. A sprig of rue lies in the fold.'],

  }[stage]
  card.append(el('strong','','The Sluice Keeper’s Contract'),el('p','synergy',step[0]),el('p','story-copy',step[1]),
    el('p','dim',`One payment · ${DESK.contractReward.hinge} hinges and ${DESK.contractReward.slime} slime jelly`))
  if(stage==='offer') card.append(btn('Take the map','small',()=>{acceptMap(s);ui.act()}))
  if(stage==='map'||stage==='sample') card.append(btn('Plan a Chapel run','small',()=>{
    menu(s).zone='chapel'
    openBoard(ui,'runs','dispatch')
  }))
  if(stage==='due') card.append(btn('Collect supplies','small',()=>{collectMap(s);ui.act()}))
  host.append(card)
}

export function projects(host: HTMLElement, ui: Ui) {
  const s=ui.state, nav=menu(s)
  const d=el('details','folio projects')
  d.open=!!nav.projectsOpen
  d.ontoggle=()=>{if(d.isConnected) nav.projectsOpen=d.open}
  d.append(el('summary','','Reserve for construction'+(s.projects.length?' · '+s.projects.length:'')),
    el('p','dim','First chosen, first supplied. Holds materials as they arrive until you build or release them. Gold stays free.'))
  for(const id of [...s.projects,...STREET_ORDER.filter(p=>!s.projects.includes(p))]){
    const q=upgradeQuote(s,id)
    if(!q || !Object.keys(q.materials).length) continue
    const held=s.projects.includes(id)
    const row=el('div','project-row')
    const costs=Object.entries(q.materials).map(([key,n])=>{
      const item=key as ItemId
      return Math.min(n!,available(s,item,id))+'/'+n+' '+ITEMS[item].name
    })
    const info=el('div')
    info.append(el('strong','',BUILDINGS[id].name+' · Lv '+q.next),el('div','dim',costs.join(' · ')))
    if(q.locked) info.append(el('div','dim',q.note))
    const toggle=btn(held?'Release':'Reserve',held?'small':'small ghost',()=>{
      nav.projectsOpen=true
      toggleProject(s,id)
      ui.act()
    })
    toggle.setAttribute('aria-label',toggle.textContent+' · '+BUILDINGS[id].name)
    row.append(info,toggle)
    d.append(row)
    if(held) d.append(btn('Visit '+BUILDINGS[id].name+' · '+q.gold+'g','small ghost',()=>{
      nav.target='building-card'
      ui.pickBuilding(id)
    }))
  }
  if(d.querySelector('.project-row'))host.append(d)
}

export function supportRules(host: HTMLElement, ui: Ui) {
  const s=ui.state, rule=s.support, nav=menu(s)
  const d=el('details','folio standing')
  d.open=!!nav.ruleOpen || nav.target==='standing'
  d.ontoggle=()=>{if(d.isConnected)nav.ruleOpen=d.open}
  d.append(el('summary','','Repeat support · '+(rule.cap?rule.spent+' / '+rule.cap+'g':'Off')),
    el('p','dim','Only repeat crews. Spend up to the daily limit across all parties, including while away. Rescue and pollen stay manual.'))
  function group<T extends string|number>(label:string,values:readonly T[],current:T,name:(v:T)=>string,change:(v:T)=>void){
    const choices=el('div','crew-tools')
    choices.setAttribute('aria-label',label)
    choices.setAttribute('role','group')
    for(const v of values){
      const b=btn(name(v),'small ghost',()=>{
        change(v)
        nav.ruleOpen=true
        nav.target='standing'
        s.rev++
        ui.act()
      })
      b.setAttribute('aria-pressed',String(v===current))
      choices.append(b)
    }
    d.append(el('strong','',label),choices)
  }
  group('Send',['scout','merc'] as const,rule.kind,v=>v==='merc'?'Mercenary · '+RUN.mercCost+'g':'Scout · '+RUN.scoutCost+'g',v=>rule.kind=v)
  group('Daily limit',DESK.supportCaps,rule.cap,v=>v?v+'g':'Off',v=>rule.cap=v)
  group('Keep in purse',DESK.reserves,rule.reserve,v=>v+'g',v=>rule.reserve=v)
  d.append(el('p','dim',rule.spent+'g spent since dawn. Unfunded requests come to you.'))
  host.append(d)
}
