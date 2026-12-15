import { routes, unlockedZone, type Idle } from './idle'
import { clanOf, clans, found, matching, sockets, treasures } from './hoard'

const art = (id: number) =>
  `<i class="relic" aria-hidden="true" style="background-position:${(id % 5) * 25}% ${(Math.floor(id / 5) * 100) / 3}%"></i>`
export function shrine(i: Idle, slot: number) {
  return `<div class="altar">${sockets
    .map((label, k) => {
      const id = i.shrine[k],
        item = treasures[id]
      return `<button data-id="slot${k}" aria-pressed="${slot === k}"><b>${label}</b>${item ? art(id) : '<i class="vacant">+</i>'}<small>${item ? clans[item.clan] : 'Empty'}</small></button>`
    })
    .join('')}</div>`
}
export const affinity = (count: number) =>
  count === 3
    ? 'Extra charge every 5th auto · Heal 4 per cast'
    : count === 2
      ? 'Extra charge every 5th auto'
      : 'Match two for extra charge'
export function collection(i: Idle, selected: number, filter: number, slot: number, home: boolean) {
  const item = treasures[selected],
    held = found(i, selected),
    active = clanOf(i)
  const old = i.shrine[item.slot],
    placed = old === selected
  const after = { ...i, shrine: [...i.shrine] }
  after.shrine[item.slot] = placed ? -1 : selected
  const count = matching(i),
    next = matching(after)
  const huntable = selected <= unlockedZone(i)
  const options = treasures.filter(
    (t) => (filter === -1 || t.clan === filter) && (slot === -1 || t.slot === slot),
  )
  const available = options.filter((t) => found(i, t.id)).length
  const button = (id: string, label: string, disabled = false) =>
    `<button class="pill" data-id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`
  const action = held
    ? button(
        'display' + selected,
        placed
          ? 'Take down'
          : old >= 0
            ? 'Replace ' + treasures[old].name
            : 'Display on ' + sockets[item.slot],
        !home,
      )
    : button(
        'hunt' + selected,
        huntable ? 'Hunt on floor ' + (selected + 1) : 'Clear floor ' + selected + ' first',
        !home || !huntable,
      )
  return `<div class="accord"><b>${clans[active]} · ${count}/3</b> ${affinity(count)}</div>
 <div class="tribes">${['All', ...clans].map((label, k) => `<button data-id="filter${k}" aria-pressed="${filter === k - 1}">${label}</button>`).join('')}</div>
 <div class="spread"><b>${slot < 0 ? 'All shelves' : sockets[slot] + ' shelf'} · ${available}/${options.length}</b>${slot >= 0 ? button('allslots', 'All shelves') : '<small>Tap a shelf to filter</small>'}</div>
 <div class="relics">${options.map((t) => `<button data-id="find${t.id}" class="${found(i, t.id) ? 'owned' : ''}" aria-pressed="${selected === t.id}" aria-label="${t.name}, floor ${t.id + 1}, ${found(i, t.id) ? 'found' : 'missing'}">${art(t.id)}<small>${i.shrine.includes(t.id) ? '★ ' : found(i, t.id) ? '✓ ' : ''}F${t.id + 1}</small></button>`).join('')}</div>
 <article class="trophy">
 <div class="spread"><strong>${item.name}</strong><small>${sockets[item.slot]} · ${placed ? 'Displayed' : held ? 'Found' : 'Missing'}</small></div>
 <div>Tribe · +${item.value} ${item.stat} once found</div>
 <div>${clans[item.clan]} · +${item.bonus} ${item.perk} on display${placed ? (active === item.clan ? ' · Active' : ' · Dormant') : ''}</div>
 <small>F${selected + 1} · ${routes[selected].name} · ${Math.min(i.progress[selected], item.need)}/${item.need} wins</small>
 ${held ? `<small>${clans[active]} ${count} → ${next} · ${affinity(next)}</small>` : ''}
 ${held && !placed && old >= 0 ? `<small>Replaces ${clans[treasures[old].clan]} +${treasures[old].bonus} ${treasures[old].perk}</small>` : ''}
 ${action}
 ${!home ? '<small>Finish the rescue first.</small>' : !held && huntable && i.job > 0 ? '<small>Hunting stops Den work.</small>' : ''}</article>`
}
