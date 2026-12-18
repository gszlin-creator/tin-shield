import * as g from './tribe'
import * as fx from './effects'
import * as w from './works'
import { small, title, group, btn, face } from './markup'
export const bar = (n: number, total: number) =>
  '<div class="rail"><i style="width:' + Math.min(100, (100 * n) / total) + '%"></i></div>'
export function census(s: g.Tribe) {
  const i = g.rank(s),
    next = g.thresholds[i + 1],
    level = g.chief(s)
  const groups = [
    g.strength(s),
    s.crew.reduce((a, b) => a + b, 0),
    s.river.trip?.crew ?? 0,
    g.wounded(s) ? s.wounds.reduce((a, n, k) => a + n * g.slots[k], 0) : 0,
    g.free(s),
  ]
  return (
    '<article class="census">' +
    title(
      g.ranks[i],
      next ? s.pop + ' / ' + next + ' · Next ' + g.ranks[i + 1] : s.pop + ' residents · Highest rank',
    ) +
    bar(s.pop, next ?? s.pop) +
    '<div class="distribution">' +
    groups.map((n, k) => '<i class="ink' + k + '" style="width:' + (100 * n) / s.pop + '%"></i>').join('') +
    '</div><div class="legend">' +
    groups
      .map((n, k) =>
        n || k === 4
          ? '<span><i class="ink' +
            k +
            '"></i>' +
            ['Marching', 'Working', 'Sailing', 'Wounded', 'Free'][k] +
            ' ' +
            n +
            '</span>'
          : '',
      )
      .join('') +
    '</div>' +
    small(
      'Includes helpers · Chief Lv ' +
        level +
        (level < 50 ? ' · ' + (16 * level * level - s.xp) + ' XP to next level' : ' · Highest level'),
    ) +
    group([btn('bandSheet', 'Warband stats'), btn('inspect0', 'Explain slots')]) +
    '</article>'
  )
}
export function stats(s: g.Tribe, foe = true) {
  const r = g.routes[s.zone],
    threat = fx.threats[s.zone],
    region = w.region(s.zone)
  const row = (a: string, b: string | number) => '<div><span>' + a + '</span><b>' + b + '</b></div>'
  const status = (x: typeof s.effects.foe) => (x ? fx.tag(x) + small(fx.ailments[x.kind]) : '')
  return (
    '<div class="statBook">' +
    title('Warband', g.tactics[g.active(s)] + ' · ' + g.field(s) + ' fighters') +
    row('Health', s.hp + ' / ' + g.maxHP(s)) +
    row('Power', g.power(s)) +
    row('Guard', g.guard(s)) +
    row('Shaman healing', 3 * s.army[3] + ' every third turn') +
    row('Hob and bear pairs', g.pairs(s)) +
    row('Tonic', s.stock[5]) +
    status(s.effects.band) +
    '<div class="lineup">' +
    s.army.map((n, k) => (n ? '<span>' + face(k) + g.troops[k] + ' ×' + n + '</span>' : '')).join('') +
    '</div>' +
    s.shrine
      .flatMap((i) =>
        i >= 0
          ? [small('★ ' + g.treasures[i].name + ' · ' + (fx.enchantment(i) || g.treasures[i].perk))]
          : [],
      )
      .join('') +
    (foe
      ? title(r.enemy, 'Floor ' + (s.zone + 1) + (r.boss ? ' · Boss' : '')) +
        row('Health', s.enemy + ' / ' + g.targetHP(s.zone, s.contract >= 0)) +
        row('Normal after guard', g.incoming({ ...s, turn: 0 })) +
        row('Heavy after guard', g.incoming({ ...s, turn: 2 })) +
        small('Before tactics, Tonic, terrain or other effects.') +
        row('Every third turn', r.signature || 'Heavy strike') +
        status(s.effects.foe) +
        (threat ? small(threat + ' on an unblocked heavy without Tonic. ' + fx.ailments[threat]) : '') +
        row(w.known(s, region) ? w.rare[region] : 'Unknown find', w.chance(s, s.zone) + '% per win') +
        small(g.hazard(s))
      : '') +
    '</div>'
  )
}
