import { advice } from './scouting'
import * as g from './tribe'
import { files, distribute, drillIndex, cost, type Roll } from './roster'
import { action, btn, group, small, title, tip, face } from './markup'

export function available(s: g.Tribe, i: number) {
  return !!files[i] && files[i].pattern.every((k) => g.unlocked(s, true, k))
}
export function saveRoll(s: g.Tribe, i: number) {
  if ((i === 0 || i === 1) && g.field(s) > 1)
    s.drills.rolls[i] = { army: s.army.slice(), formation: s.formation, policy: s.policy }
}
export function muster(s: g.Tribe, i: number): Roll | null {
  if (i >= files.length) return s.drills.rolls[i - files.length] ?? null
  if (!available(s, i)) return null
  const army = g.troops.map(() => 0)
  const { left } = distribute(army, cost(s.army), files[i].pattern)
  army[0] += left
  return { army, formation: s.formation, policy: s.policy }
}
export function check(s: g.Tribe, roll: Roll | null) {
  if (!roll) return 'Empty roll'
  if (!cost(roll.army)) return 'Assign fighters first'
  if (roll.army.some((n, k) => n && !g.unlocked(s, true, k))) return 'Role unavailable'
  const shortage = cost(roll.army) - cost(s.army) - g.free(s)
  return shortage > 0 ? 'Need ' + shortage + ' more free goblins' : ''
}
export function apply(s: g.Tribe, roll: Roll | null) {
  if (!roll || check(s, roll)) return
  s.army = roll.army.slice()
  s.policy = roll.policy
  s.formation = roll.formation
  s.hp = Math.min(s.hp, g.maxHP(s))
  s.intakeCarry = Math.min(s.intakeCarry, Math.max(0, g.free(s) - s.reserveFree))
}
export function intakeFiles(s: g.Tribe) {
  return files
    .map((f, i) =>
      available(s, i)
        ? btn(
            'file' + i,
            f.name + small(f.pattern.map((k) => g.troops[k]).join(' · ')),
            s.destination === drillIndex + i,
          )
        : '',
    )
    .join('')
}
export function recovery(s: g.Tribe) {
  return btn(
    'ward',
    'Wait for wounded · ' +
      (s.drills.wait ? 'On' : 'Off') +
      small('After defeat · ' + (s.drills.wait ? 'At least 8s, until all return' : 'March again after 8s')),
    s.drills.wait,
  )
}
export function report(s: g.Tribe) {
  const l = s.drills.loss
  if (!l) return ''
  const order = l.order === 0 ? 'Guard' : l.order === 1 ? 'Counter' : l.order === 2 ? 'Heal' : 'Attack'
  const note = l.hungry
    ? 'Empty bellies cost 30% power. Check the fishers.'
    : l.heavy && l.order === 1
      ? 'Counter left us open. Brace when the warning appears.'
      : l.heavy && l.order === 2
        ? 'Balanced chose healing. A manual Brace would cover that turn.'
        : l.guard === 0
          ? 'No guard. Shields can absorb part of every blow.'
          : l.medics === 0 && l.turn >= 3
            ? 'We marched without a shaman. They heal on every third turn.'
            : 'Compare guard and staying power before the next attempt.'
  return (
    '<article class="dispatch">' +
    title(
      'Last retreat · ' + g.routes[l.zone].enemy,
      g.tactics[l.formation] +
        ' · Turn ' +
        l.turn +
        ' · ' +
        order +
        ' · ' +
        l.hit +
        ' taken · ' +
        l.left +
        ' enemy HP left',
    ) +
    (g.wounded(s)
      ? small(g.wounded(s) + ' wounded · About ' + g.wardTime(s) * 2 + 's until all return') + recovery(s)
      : '') +
    tip((s.heroes.joined[1] ? 'Fen · ' : '') + note) +
    (l.zone === s.front && l.zone > 0 && s.farm < 0 && s.contract < 0
      ? btn(
          'farm' + (l.zone - 1),
          'Train on floor ' + l.zone + small('Hold here for reinforcements until you stop farming'),
        )
      : '') +
    group([
      l.hungry
        ? btn('food', 'Fishers')
        : btn(s.rooms[5] ? 'drills' : 'formation', s.rooms[5] ? 'Review drills' : 'Formation'),
      btn('dismissLoss', 'Dismiss'),
    ]) +
    '</article>'
  )
}
const names = ['First roll', 'Second roll']
export function board(s: g.Tribe, i: number, save: number) {
  const roll = muster(s, i)
  const lock = check(s, roll)
  const after = roll ? { ...s, ...roll } : s
  const compare = (label: string, a: number, b: number) =>
    '<div>' + label + small(a === b ? String(a) : a + ' → ' + b) + '</div>'
  const changed =
    roll &&
    (s.policy !== roll.policy || s.formation !== roll.formation || roll.army.some((n, k) => n !== s.army[k]))
  return (
    '<div class="drillBook">' +
    title('Drill yard', 'Refit marching slots. Workers, patients and boat crews keep their places.') +
    '<div class="waterway">' +
    files
      .map((f, k) =>
        btn(
          'drill' + k,
          f.name + small(available(s, k) ? f.pattern.length + ' fighters' : 'Locked'),
          i === k,
        ),
      )
      .join('') +
    '</div>' +
    group(
      names.map((name, j) =>
        btn(
          'drill' + (j + files.length),
          name + small(s.drills.rolls[j] ? 'Recall' : 'Empty'),
          i === j + files.length,
        ),
      ),
    ) +
    (i < files.length
      ? tip(
          files[i].note +
            ' ' +
            [
              'Thin cover against heavy blows.',
              'Slow against deep reserves of HP.',
              'Each hob paired with a bugbear adds 1 guard. Fewer archers per slot.',
              'A hard charge with few healers.',
            ][i],
        ) + advice(s, s.front, i)
      : title(names[i - files.length], 'Exact counts, formation and standing tactic')) +
    (roll
      ? title(
          changed ? 'Proposed line' : 'Current line',
          changed ? 'Marching now → after refit' : 'No changes to apply',
        ) +
        '<div class="lineup">' +
        roll.army.map((n, k) => (n ? '<span>' + face(k) + g.troops[k] + ' ×' + n + '</span>' : '')).join('') +
        '</div>' +
        '<div class="comparison">' +
        compare('Power', g.power(s), g.power(after)) +
        compare('Guard', g.guard(s), g.guard(after)) +
        compare('Max HP', g.maxHP(s), g.maxHP(after)) +
        compare('Fighters', g.field(s), g.field(after)) +
        compare('Slots', g.strength(s), g.strength(after)) +
        compare('Free', g.free(s), g.free(after)) +
        '</div>' +
        small(
          g.tactics[g.active(after)] +
            ' · ' +
            ['', 'Guard', 'Balanced', 'Bold'][after.policy] +
            ' · HP after change ' +
            Math.min(s.hp, g.maxHP(after)),
        ) +
        (g.active(after) !== after.formation
          ? tip('Too few fighters. Loose ranks until reinforcements arrive.')
          : '') +
        btn(
          'applyDrill',
          lock || (changed ? 'Apply this line' : 'Already in use'),
          false,
          !!lock || !changed,
        ) +
        (i < files.length
          ? btn(
              'follow' + i,
              s.destination === drillIndex + i ? 'Intake follows this file' : 'Use for new arrivals',
              s.destination === drillIndex + i,
            ) +
            small(
              s.intake
                ? 'Auto jobs fills workers first.'
                : 'Auto jobs is off. Enable in Intake to assign arrivals.',
            )
          : '')
      : i < files.length
        ? action(
            files[i].pattern.some((k) => !s.rooms[g.required(k, true)]) ? 'buildings' : 'kinhall',
            'Missing roles',
            files[i].pattern
              .filter((k) => !g.unlocked(s, true, k))
              .map((k) => g.troops[k])
              .join(' · '),
          )
        : tip('Save a marching line below to recall it here.')) +
    title('Keep the current line', 'Save the fighters marching now, before any preview changes.') +
    (save >= 0
      ? group([btn('writeRoll' + save, 'Replace ' + names[save]), btn('cancelRoll', 'Keep old roll')])
      : group(names.map((name, j) => btn('saveRoll' + j, 'Save · ' + name, false, g.field(s) < 2)))) +
    group([btn('page0', 'Warband'), btn('page3', 'Intake'), btn('tab0', 'Patrol')]) +
    '</div>'
  )
}
