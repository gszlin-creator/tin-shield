import * as g from './tribe'
import { btn, group, small, title } from './markup'
import { intent, intents, preview } from './expeditions'
import { verbs, work, grounds } from './terrain'

export const topics = ['People', 'Supplies', 'Combat', 'Ground']
export function inspect(s: g.Tribe, k: number) {
  const f = s.world.fight
  const people = () =>
    title('Where everyone went', s.pop + (s.pop === 1 ? ' resident' : ' residents')) +
    small(
      g.field(s) +
        (g.field(s) === 1 ? ' fighter (Chief) · ' : ' fighters including the Chief · ') +
        (g.strength(s) - g.field(s)) +
        ' helpers',
    ) +
    small(
      s.crew.reduce((a, b) => a + b, 0) +
        ' workers · ' +
        (s.river.trip?.crew ?? 0) +
        ' sailing · ' +
        g.free(s) +
        ' free',
    ) +
    s.army
      .map((n, i) =>
        n || s.wounds[i]
          ? title(
              g.troops[i],
              n +
                ' active · ' +
                s.wounds[i] +
                ' recovering · ' +
                (n + s.wounds[i]) * g.slots[i] +
                ' slots total',
            )
          : '',
      )
      .join('') +
    small('A heavy fighter brings helpers. They keep their places while the fighter heals.')
  const pay = g.patrolPay(s)
  const supplies = () =>
    title('Treasury', s.gold + ' gold · ' + s.salvage + ' salvage') +
    small('Spend gold on construction and research. Salvage goes into relics and fittings.') +
    (s.contract >= 0
      ? small('Seal contracts replace the patrol payout.')
      : title(
          pay.left <= 0 ? 'Repeat patrol' : pay.left === 1 ? 'Floor clear' : 'Patrol win',
          pay.total + ' gold',
        ) +
        small(
          [
            pay.base + ' base',
            pay.crown ? '+' + pay.crown + ' Crown' : '',
            pay.bonus ? '+' + pay.bonus + ' bonuses' : '',
            s.charter === 0 ? '×1.3 charter' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        ) +
        (pay.left > 1
          ? small(
              pay.left +
                ' wins to clear this floor. Final win pays ' +
                g.routes[s.zone].reward +
                ' base gold.',
            )
          : '')) +
    title('Next 20 seconds', 'Made − used = change') +
    g
      .ledger(s)
      .map(
        (r, j) =>
          title(
            g.supplies[j] + ' · ' + s.stock[j],
            r.made + ' − ' + r.used + ' = ' + (r.net > 0 ? '+' : '') + r.net,
          ) +
          small(
            s.crew[j] +
              ' ' +
              g.work[j] +
              ' · ' +
              g.output(s, j) +
              ' per 2s now' +
              (r.hearth ? ' · ' + r.hearth + ' from home' : '') +
              (j >= 3
                ? ' · Per item ' +
                  g.recipes[j].flatMap((n, i) => (n ? [n + ' ' + g.supplies[i]] : [])).join(', ')
                : ''),
          ),
      )
      .join('')
  const battle = () =>
    f
      ? title('Next · ' + intents[intent(f)], 'You have ' + f.hp + ' resolve') +
        verbs
          .map((name, j) => {
            const v = preview(f, j)
            return (
              title(name + ' · deal ' + v.dealt, 'Resolve ' + v.hp) +
              small(
                'Take ' +
                  v.taken +
                  ' damage after guard and terrain' +
                  (v.heal ? ' · recover ' + v.heal : '') +
                  (v.task.gain ? ' · +' + v.task.gain + ' task progress' : '') +
                  (j === intent(f) ? ' · counters this attack' : ''),
              )
            )
          })
          .join('') +
        btn('inspect3', 'How does terrain change this? ›')
      : title('Patrol power', g.power(s) + ' power · ' + g.guard(s) + ' guard') +
        small(
          'Base power starts at 6. Add ' +
            g.chief(s) * 2 +
            ' from the Chief and ' +
            2 * s.upgrades[8] +
            ' from the drill yard before multipliers.',
        ) +
        s.army
          .map((n, j) =>
            n ? title(g.troops[j] + ' × ' + n, '+' + n * [3, 1, 5, 1, 7, 8, 14, 6][j] + ' base power') : '',
          )
          .join('') +
        small(
          'Final power includes heroes, research, formation, relics and hunger.' +
            (s.hungry ? ' Hunger cuts power by 30%.' : ''),
        ) +
        btn('inspect0', 'How many slots do they use? ›')
  const ground = () =>
    title(
      f ? grounds[f.at][0] : 'Field battles',
      f && f.mission
        ? work(f, -1).remaining === 1
          ? '1 task left'
          : work(f, -1).remaining + ' tasks left'
        : 'Raids, warbands and invasions',
    ) +
    small(
      'Each task takes three points. Two slots of the named troop earn two points per order. Four slots or the right escort earn three. Anyone else earns one.',
    ) +
    small(
      'Raids and warbands need one task. Sieges need both. Each unfinished round costs resolve and cuts ordinary damage by 35%. Each point earned blocks seven damage. You can finish the enemy as soon as the way is open.',
    ) +
    btn('inspect2', 'See combat numbers ›')
  return (
    group(topics.map((name, i) => btn('inspect' + i, name, k === i))) +
    [people, supplies, battle, ground][k]()
  )
}
