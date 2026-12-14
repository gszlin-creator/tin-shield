import { GEAR_SLOTS, ITEMS, TIER_NAMES, tierOf, type GearSlot, type ItemId, type Tier } from '../data/items'
import { attackSchool, magicSchool, stockOptions, twoHanded, equip, kitOut, unequip } from '../sim/gear'
import { kitStats, setTier, worn } from '../sim/gear'
import { heroPower } from '../sim/derive'
import type { GameState, Hero } from '../sim/types'
import { btn, el } from './dom'

/** The kit panel on a hero's card: four slots, a picker, and the kit-out button. */
export interface KitHost {
  state: GameState
  act(result?: { ok: boolean; error?: string } | void): void
}

const SLOT_LABEL: Record<GearSlot, string> = { weapon: 'Main hand', armour: 'Armour', helm: 'Helm', offhand: 'Off-hand' }
const SLOT_EMPTY: Record<GearSlot, string> = { weapon: 'Bare fists', armour: 'Just a tunic', helm: 'Bare head', offhand: 'Free hand' }

const AFFINITY: Record<Hero['classId'], string> = {
  mage: 'Mage: +25% weapon strike with magic.',
  striker: 'Rogue: weapons hit 30% harder.',
  warden: 'Warrior: shields guard 50% better.',
  scout: 'Ranger: helm and armour carry them deeper.',
}

let open: { heroId: string; slot: GearSlot } | null = null

function statLine(id: ItemId): string {
  const item = ITEMS[id]
  const bits: string[] = []
  if (item.strike) bits.push(`+${item.strike} strike`)
  if (item.guard) bits.push(`+${item.guard} guard`)
  if (item.heart) bits.push(`+${item.heart} heart`)
  return bits.join(' · ')
}

function pips(tier: number): HTMLElement {
  const row = el('span', 'kit-pips')
  row.dataset.tier = String(tier)
  for (let i = 1; i <= 10; i++) row.append(el('i', i <= tier ? 'on' : ''))
  return row
}

export function kitPanel(card: HTMLElement, ui: KitHost, hero: Hero): void {
  const state = ui.state
  const home = hero.status === 'home'
  const kit = kitStats(hero)
  const set = setTier(hero)
  const panel = el('div', 'kit')
  const top = el('div', 'kit-head')
  top.append(el('strong', '', `Power ${Math.round(heroPower(hero))}`))
  top.append(el('span', 'dim', `Strike ${hero.strike + kit.strike} · Guard ${hero.guard + kit.guard} · Heart ${hero.heart + kit.heart}`))
  panel.append(top)
  panel.append(el('p', 'dim', AFFINITY[hero.classId]))
  if (set) panel.append(el('p', 'kit-set', `Full ${TIER_NAMES[set as Tier].toLowerCase()} set: +8% power.`))

  const grid = el('div', 'kit-slots')
  for (const slot of GEAR_SLOTS) {
    const id = worn(hero, slot)
    const tile = el('button', 'kit-slot')
    tile.type = 'button'
    tile.dataset.testid = `kit-${slot}`
    tile.dataset.tier = String(tierOf(id))
    if(id) tile.title=ITEMS[id].blurb
    if (open?.heroId === hero.id && open.slot === slot) tile.classList.add('open')
    const locked = slot === 'offhand' && twoHanded(hero)
    const detail = slot === 'weapon' ? attackSchool(hero) : slot === 'offhand' ? magicSchool(hero) : null
    tile.append(el('span', 'kit-label', SLOT_LABEL[slot] + (detail ? ' · ' + detail : '')))
    tile.append(el('span', 'kit-name', locked ? 'Two-handed' : id ? ITEMS[id].name : SLOT_EMPTY[slot]))
    tile.append(pips(tierOf(id)))
    tile.disabled = !home || locked
    tile.addEventListener('click', () => {
      open = open?.heroId === hero.id && open.slot === slot ? null : { heroId: hero.id, slot }
      ui.act()
    })
    grid.append(tile)
  }
  panel.append(grid)

  if (open?.heroId === hero.id && home) {
    if (open.slot === 'weapon' || open.slot === 'offhand') {
      panel.append(el('p', 'dim', 'Bow · arrows / Crossbow · bolts / Throwing knives · coating. Staff or wand · fire orb or frost tome. Blade · shield or dagger. Greatswords and warhammers use both hands. A mace leaves one free.'))
      panel.append(el('p', 'dim', 'Ammo and coatings are reusable. Changing weapon returns incompatible kit to stock.'))
    }
    if (open.slot !== 'offhand' || !twoHanded(hero)) panel.append(picker(ui, hero, open.slot))
  }
  if (!home) panel.append(el('p', 'dim', 'Kit can only change at home.'))
  else {
    const row = el('div', 'kit-actions')
    row.append(
      btn('Kit out best', 'small', () => {
        const n = kitOut(state, [hero.id])
        ui.act(n ? { ok: true } : { ok: false, error: 'Nothing better on the shelves.' })
      }),
    )
    const auto = el('label', 'check kit-auto')
    const box = el('input')
    box.type = 'checkbox'
    box.checked = state.flags.autoKit
    box.addEventListener('change', () => {
      state.flags.autoKit = box.checked
      state.rev++
      ui.act()
    })
    auto.append(box, document.createTextNode('Heroes take better kit when they come home'))
    row.append(auto)
    panel.append(row)
  }
  card.append(panel)
}

function picker(ui: KitHost, hero: Hero, slot: GearSlot): HTMLElement {
  const state = ui.state
  const list = el('div', 'kit-pick')
  const current = worn(hero, slot)
  const options = stockOptions(state, slot, hero)
    .reverse()
  if (current) {
    const row = el('div', 'kit-row')
    const text = el('span')
    text.append(el('strong', '', ITEMS[current].name), el('span', 'dim', ` ${statLine(current)}`))
    row.append(text, btn('Take off', 'small ghost', () => ui.act(unequip(state, hero.id, slot))))
    list.append(row)
  }
  if (!options.length) list.append(el('p', 'dim', 'Nothing compatible with this slot on the shelves. The forge makes it, and the Cellars drop it.'))
  for (const id of options) {
    const row = el('div', 'kit-row')
    row.dataset.tier = String(tierOf(id))
    const text = el('span')
    const better = tierOf(id) > tierOf(current)
    text.append(el('strong', '', `${ITEMS[id].name} × ${state.stock[id]}`), el('span', better ? 'kit-up' : 'dim', ` ${statLine(id)}`))
    row.append(
      text,
      btn('Wear', better ? 'small' : 'small ghost', () => {
        open = null
        ui.act(equip(state, hero.id, id))
      }),
    )
    list.append(row)
  }
  return list
}
