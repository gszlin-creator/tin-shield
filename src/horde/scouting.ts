import { discoveries } from './discoveries'
import * as g from './tribe'
import { people } from './heroes'
import { portrait } from './fireside'
import { btn, group, action } from './markup'

// Reports use only things visible before entering the room. No trial combat.
function fieldNote(s: g.Tribe) {
  const note =
    s.policy === 3
      ? 'Auto Counter doubles power. Call it yourself for triple power and the same risk.'
      : s.policy === 2
        ? 'Below 45% HP, Balanced heals and leaves the blow unblocked.'
        : 'Guard blocks 80%. Call Brace yourself to block the rest.'
  return 'Every third turn · ' + note
}
export function assessment(s: g.Tribe, n: number, i: number) {
  const short = g.strength(s) < g.suggested[n]
  const hurt = s.hp < g.maxHP(s) * 0.65
  const line = g.active(s)
  const signature = g.routes[n].signature
  switch (i) {
    case 0:
      if (s.hungry) return 'Half the band’s chewing the straps. Hard to bite anybody else like that.'
      if (short)
        return g.free(s) > 0
          ? 'We’re a little thin. There are still people at home arguing over who gets the axe.'
          : 'We’re a little thin. Another lap downstairs might turn up some volunteers.'
      if (line === 3)
        return 'Our third swing lands hard. So does theirs. Who gets up afterwards is the interesting bit.'
      if (line === 2)
        return 'Plenty of elbows in a Swarm. Lovely for hitting things. Less lovely for getting behind a shield.'
      return 'I counted noses twice. We’ve got the numbers. I’d still keep an eye on that third swing.'
    case 1:
      if (hurt)
        return 'We’re carrying old bruises into a fresh fight. A spell at the hearth would mend a few.'
      if (n === 7 && line !== 1)
        return 'There’s room for three abreast if two stand on the third. Less room for the gate to hit us.'
      if (s.policy === 3)
        return 'Bold puts our weight behind the charge. If they stay upright, we take the whole reply.'
      if (s.policy === 2)
        return 'Balanced lets us heal when we’re low. Trouble is, the one doing the bandaging isn’t blocking.'
      return 'Guard takes the sting out of a heavy blow. A proper Brace stops it cold, if you’re watching.'
    case 2:
      if (s.hungry || s.stock[2] < g.feast(s))
        return 'We’re short a supper. I can stretch a fish. I can’t stretch an empty hook.'
      if (n >= 14 && s.stock[5] === 0)
        return 'No Tonic. I’d keep a shield handy unless you fancy coughing up a small garden.'
      if (n >= 14 && !s.studies[12])
        return 'They’ve got flowers growing out of their lungs, Chief. A Brace saves a bottle. Have we tried asking the apothecary?'
      if (n >= 14) return 'A good Brace saves a bottle. I brewed that lot for the blows you don’t see coming.'
      if (hurt) return 'I’ve seen healthier leftovers. Rest up, or trust the bandages to hold.'
      return s.stock[4]
        ? 'Stew helps after a fight. I doubt they’ll let us stop halfway for a bowl.'
        : 'No stew for the walk home. Mind how many bruises you collect on the way in.'
    default:
      if (n >= 8 && n < 14)
        return g.synergy(s)
          ? 'Two matching relics. Even the echoes have taken the hint.'
          : 'A second relic of the same family buys us silence. It may cost us a favourite trinket.'
      if (n >= 14 && s.policy === 2)
        return 'The small print on Balanced says healing replaces a block. Check the Tonic before signing.'
      if (n >= 14)
        return s.stock[5]
          ? 'A Brace saves a bottle. A short fight is considerably cheaper.'
          : 'Without Tonic, charging into pollen attracts a rather steep surcharge.'
      return signature + ' is due every third turn. Their accounts, at least, are in order.'
  }
}
export function advice(s: g.Tribe, n: number, drill = -1) {
  const choices =
    drill >= 0
      ? [
          [1, 3],
          [4, 8],
          [10, 9],
          [3, 8],
        ][drill]
      : [...(n >= 14 ? [12] : []), ...(s.army[5] ? [10] : []), ...(s.army[4] ? [9] : []), 3, 1, 4]
  const k = choices.find((j) => !s.studies[j])
  if (k === undefined) return ''
  const d = discoveries[k]
  return action('discovery' + k, d.name, d.effect)
}
export function scouting(s: g.Tribe, n: number, asked: number) {
  if (!g.routes[n]?.boss || n !== s.front) return ''
  const roster = people.map((_, i) => i).filter((i) => s.heroes.joined[i])
  if (!roster.length) return ''
  const speaker = [asked, s.heroes.posts[0], s.heroes.posts[1]].find((i) => roster.includes(i)) ?? roster[0]
  const next = roster[(roster.indexOf(speaker) + 1) % roster.length]
  const options = [btn('formation', 'Review tactics')]
  if (roster.length > 1) options.unshift(btn('askScout' + next, 'Ask ' + people[next].name))
  return `<aside class="scout"><div>${portrait(speaker)}<div><b>${people[speaker].name} on ${g.routes[n].signature}</b><q>${assessment(s, n, speaker)}</q></div></div><small>${fieldNote(s)}</small>${group(options)}${advice(s, n)}</aside>`
}
