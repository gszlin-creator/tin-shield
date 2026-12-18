import { history } from './frontier'
import { records } from './civic'
import { leaves } from './river'
import { group, btn, tip } from './markup'
import { stories } from './heroes'
import { discoveries } from './discoveries'
import * as w from './works'
import * as g from './tribe'

const ranks = [
  'I arrived in Kesh with one dry sock just as the crier announced a newly discovered dungeon beneath the city. Rooms at the Copper Kettle Inn went up to six silver. The cellar, he said, was free.',
  'Pip has moved in. He asked which half of the fire was his. I have drawn a line through the middle of it.',
  'Six of us now. We held a vote on whether to eat the last fish. The fish abstained.',
  'We have a marching song. Those who know the words march a safe distance ahead of those who know the tune.',
  'Someone has put numbers on the doors. Pip has requested a number for the door we keep meaning to put in.',
  'At the far end of the warren a goblin asked me for directions. I had to ask a smaller goblin.',
  'Five hundred signatures on the Charter of Kesh. Article One establishes the right to one dry sock. Pip has kept the original.',
]
const floors = [
  'The rat had a little nest of stolen things. Tucked beneath a button was a list of our names. Pip has added his.',
  'We bottled the wobble. The bottle now needs a lid at both ends.',
  '“Does your mum know you’re down here?” Sedge has used this newly discovered tunnel for years. We knocked the plume off his cap. He sold us directions to the back door.',
  'The chest bit the key. By the time we got it open, both had lost interest in the money.',
  'Fen came out of the king’s cellar carrying six sets of orders. Five were for cheese. We made Fen captain.',
  'A spark jumped from the eel to my spoon. Breakfast was ready a good deal earlier than expected.',
  'We followed the little blue light for an hour. It was lost too.',
  'The warden surrendered the sluice key on condition that somebody else take the night shift.',
  'The first hymn had all its verses underwater. We hummed.',
  'The pew got up and left halfway through the sermon. A crab was doing the heavy lifting.',
  'We carried the flame home in a jam jar. It still smells faintly of plums.',
  'A dent in the breastplate fits my elbow perfectly. It is less obliging about the rest of me.',
  'The bell rang once when we took it down. Three villages sent us the time.',
  'Saff waited by the drowned abbess until the last echo died. We walked home quietly. Even Pip.',
  'The moth left orange dust on the page. In the morning the dust had grown two leaves.',
  'We marked the snail’s trail on our map. It is now the most reliable road in the Gardens.',
  'The porter kept one boot full of soil. Saff planted it beside the door.',
  'A lily asked for a volunteer. We sent the minutes of the last meeting. It is still chewing.',
  'The gardener collected a toll in old copper. We found every coin planted in neat rows.',
  'We fought the poisoned roots beside Rue. She gave us a seed wrapped in a shipping chart. Beyond Kesh there are ports, whole continents, and a small brown stain. Pip wants to go there first.',
]
const buildings = [
  'We put one bed above another. Pip calls this the discovery of upstairs.',
  'The first nail went into the bench. It is an exceptionally secure nail.',
  'The cook has acquired a ladle long enough to discourage second helpings.',
  'We labelled the bottles before tasting them this time.',
  'My first duty as keeper of records was to find out where we had left them.',
  'We have painted a line on the ground. Those on the wrong side of it are the enemy until tea.',
  'There is a warm blanket for everyone who comes back hurt. There is usually a goblin under it, warming it up.',
  'The map table wobbles. A small, strategically important hill has been folded under one leg.',
]
const studies = [
  'Pip fitted a second bottom to the baskets. I have decided against asking where the first one went.',
  'The shields now overlap. This has halved the number of noses visible from the front.',
  'Smoke means come home. Two columns mean bring bread. Three mean the bread is on fire.',
  'We learned to change feet before either of them complained.',
  'The new chorus is short enough to sing in one breath. We get the rest of the breath back afterwards.',
  'The crown pinches. I have lined it with the dry sock. It fits.',
  'Pip gave the bellows a twin. Each now blames the other for the smoke.',
  'The cook cut the stew into slices. The third slice has made it all the way to the Chapel.',
  'Fen timed the stretcher team. The patient overtook them on the second corner.',
  'The hobgoblins can reach the second rank. We have moved our second rank behind them.',
  'A bugbear lent us a winter coat. She was still in it. We slept very well.',
  'The guild pays us to take the scrap away. It buys the good bits back on Thursdays.',
  'Saff asked for a control group. The group voted against being controlled.',
  'Fen lit three candles and asked us to sing the first bar. By the third note we knew exactly when to duck.',
]
const masterworks = [
  'At the first fire we dried a sock. At this one we dry half the washing in Kesh. The other half is waiting for a peg.',
  'The deepest lift now takes so long that the shift changes on the way down.',
  'Pip built a ship. The question of how to get it out of the timber yard has gone to the next meeting.',
  'A boat came in from the far bank. We had not known there was a far bank.',
  'The smith made a tiny iron spoon for the youngest. It took all three shifts to agree on the handle.',
  'Every goblin sat down at once. For the first time since we came here the tunnels were quiet.',
  'One drop will cure anything. A second drop is how the infirmary gets its business.',
  'The old book is in a glass case. I have to ask permission to write in it.',
  'Our first graduate led a successful retreat from his own graduation dinner.',
  'We have a bell beside every bed. The patients have taught themselves a tune.',
  'The council has voted to preserve the little tent where we started. I am apparently a site of historical interest.',
]
function unlocked(s: g.Tribe) {
  return [
    ...ranks.flatMap((story, i) =>
      s.pop >= g.thresholds[i] ? [{ name: g.ranks[i], story, id: 'tab1' }] : [],
    ),
    ...buildings.flatMap((story, i) =>
      s.rooms[i] ? [{ name: g.buildings[i], story, id: 'buildings' }] : [],
    ),
    ...floors.flatMap((story, i) => (g.has(s, i) ? [{ name: g.routes[i].name, story, id: 'find' + i }] : [])),
    ...masterworks.flatMap((story, i) =>
      s.upgrades[i] === 4
        ? [{ name: g.stageNames[i][4], story, id: i < 8 ? 'job' + i + 'x' : 'site' + i }]
        : [],
    ),
    ...w.standards.slice(0, s.captain).map((p) => ({ name: p.name, story: p.story, id: 'captain' })),
    ...w.kin.flatMap((p, i) =>
      s.kin[i] ? [{ name: g.troops[p.role], story: p.result, id: 'kinhall' }] : [],
    ),
    ...w.landmarks.flatMap((name, i) =>
      s.works[i] ? [{ name, story: w.origins[i], id: 'design' + i }] : [],
    ),
    ...w.crafts.flatMap((name, i) =>
      s.crafted[i]
        ? [
            {
              name,
              story: [
                'We fitted the claw to the shrine. Pip has been using it to open tins at a respectful distance.',
                'The shield still rings faintly at evensong. Nobody has told it the chapel sank.',
                'A lamp that shows what you most desire. So far it has found six suppers and the missing sock.',
              ][i],
              id: 'relic' + i,
            },
          ]
        : [],
    ),
    ...studies.flatMap((story, i) =>
      s.studies[i] ? [{ name: discoveries[i].name, story, id: 'discovery' + i }] : [],
    ),
    ...stories(s),
    ...leaves(s),
    ...records(s),
    ...history(s),
  ]
}
// New leaves and galleries are append-only, even when a worker moves away.
export function entries(s: g.Tribe) {
  const book = unlocked(s)
  for (const leaf of book) if (!s.leaves.includes(leaf.name)) s.leaves.push(leaf.name)
  return book.sort((a, b) => s.leaves.indexOf(b.name) - s.leaves.indexOf(a.name))
}
export function chronicle(s: g.Tribe, filter = 0) {
  const book = entries(s)
  const visible = book.filter(
    (e) =>
      !filter ||
      (filter === 1
        ? /^(hero|tale|letter)/.test(e.id)
        : filter === 2
          ? /^(find|visit)/.test(e.id)
          : !/^(hero|tale|letter|find|visit)/.test(e.id)),
  )
  return (
    group(['All', 'Heroes', 'Road', 'Den'].map((name, i) => btn('journalFilter' + i, name, filter === i))) +
    '<div class="history"><h2>Notes from the Copper Kettle Inn</h2><small>' +
    visible.length +
    (visible.length === 1 ? ' entry' : ' entries') +
    ' in the Chief’s hand</small>' +
    (visible.length
      ? visible
          .map((e) => {
            const k = Number(e.id.slice(4))
            const art = e.id.startsWith('tale')
              ? `<i class="episode" style="background-position:${(k % 2) * 100}% ${Math.floor(k / 2) * 50}%"></i>`
              : e.id.startsWith('hero')
                ? `<i class="likeness" style="background-position:${(k % 2) * 100}% ${Math.floor(k / 2) * 100}%"></i>`
                : ''
            return '<button data-id="' + e.id + '">' + art + '<b>' + e.name + ' ›</b>' + e.story + '</button>'
          })
          .join('')
      : tip(
          filter === 1
            ? 'Invite Pip under Tribe → Heroes to start the first leaf.'
            : 'Clear a dungeon floor to record the tale.',
        )) +
    '</div>'
  )
}
