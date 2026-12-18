import type { Tribe } from './tribe'
import { btn, group, small, title } from './markup'

type Lesson = {
  name: string
  ready: (s: Tribe) => boolean
  text: string
  destination: string
  tab: number
  page: number
}
export const lessons: Lesson[] = [
  {
    name: 'Behind the rat',
    ready: () => true,
    text: 'I’m Pip. Yes, the one behind the rat. Your goblins attack automatically. Before a heavy hit, tap Brace to stop the blow or Counter to hit harder and risk the reply. You can leave the timing to the band.',
    destination: 'Tribe · Tactics',
    tab: 1,
    page: 2,
  },
  {
    name: 'My first appointment',
    ready: (s) => s.pop >= 2,
    text: 'Pip, rat catcher. Currently between rats. Put a free goblin on the Raider line with +. That adds power, but leaves one fewer pair of hands at home.',
    destination: 'Tribe · Warband',
    tab: 1,
    page: 0,
  },
  {
    name: 'The supper queue',
    ready: (s) => s.waiting > 0 || s.pop >= 3,
    text: 'Two Food gets a new face through the door. Then we feed the lot every twenty seconds. Put a free goblin on fishing. Hungry fighters swing 30% softer.',
    destination: 'Tribe · Workers',
    tab: 1,
    page: 1,
  },
  {
    name: 'A spoon on the mantel',
    ready: (s) => s.front >= 1,
    text: 'Clearing a floor earns a trophy. Pick it and put it on the shrine. The whole band gets the blessing. Even those of us who did all the work from behind a rat.',
    destination: 'Hoard · Shrine',
    tab: 3,
    page: 2,
  },
  {
    name: 'The discovery of upstairs',
    ready: (s) => s.pop >= 5,
    text: 'Five beds seemed plenty on Monday. Miners bring Copper, woodcutters bring Oak and patrols bring gold. Spend all three on bunks to welcome more hands.',
    destination: 'Den · Build',
    tab: 2,
    page: 1,
  },
  {
    name: 'Complaints in writing',
    ready: (s) => s.pop >= 6,
    text: 'Someone has invented a petition. Hear both sides before you sign. Customs stick. Comfort lifts morale, which helps the workers bring in more each supper.',
    destination: 'Council · Society',
    tab: 2,
    page: 6,
  },
  {
    name: 'A better basket',
    ready: (s) => s.front >= 2,
    text: 'The Deep Baskets study doubles what our miners, woodcutters and fishers carry. That feeds more mouths without pulling another fighter off patrol.',
    destination: 'Research · Industry',
    tab: 4,
    page: 0,
  },
  {
    name: 'An officer of sorts',
    ready: (s) => s.front >= 3,
    text: 'Invite a friend and give them a post. Patrol helps in a fight. Hearth helps a staffed room. Give two friends different posts and listen to what they get up to.',
    destination: 'Tribe · Heroes',
    tab: 1,
    page: 5,
  },
  {
    name: 'A queue with instructions',
    ready: (s) => s.pop >= 12,
    text: 'Set worker targets and keep a few hands free. Automatic intake fills those jobs before it sends newcomers to fight. It leaves your old hands alone.',
    destination: 'Tribe · Intake',
    tab: 1,
    page: 3,
  },
  {
    name: 'Six feet and a plan',
    ready: (s) => !!s.rooms[5],
    text: 'A drill rearranges fighters. It leaves the cooks alone, on medical advice. Bigger folk take helpers. Pair a hob with a bugbear to gain a point of guard.',
    destination: 'Tribe · Drill yard',
    tab: 1,
    page: 6,
  },
  {
    name: 'A useful bit of rubbish',
    ready: (s) => s.salvage > 0 && s.front >= 4,
    text: 'Hunt a particular floor for rare finds. Mix them with salvage to make a relic, then display it on the shrine. A relic in a sack mostly helps the sack.',
    destination: 'Hoard · Craft',
    tab: 3,
    page: 0,
  },
  {
    name: 'The plug goes inside',
    ready: (s) => s.front >= 8,
    text: 'The sluice leads to a quay. Keep a goblin free to crew the boat. Send Food to the laundry dock. The crew comes back with gold, salvage and linen. Your patrol carries on.',
    destination: 'Council · River',
    tab: 2,
    page: 5,
  },
  {
    name: 'Regular customers',
    ready: (s) => s.river.visits[0] > 0,
    text: 'A repeat order sends the boat back out. Keep hands and Food ashore first. Use imports for buyers who improve our fares, or save them for permanent fittings.',
    destination: 'Council · Trade',
    tab: 2,
    page: 6,
  },
  {
    name: 'An indoor garden',
    ready: (s) => s.front >= 14,
    text: 'The gardens are poisonous. The flowers are very pretty. These facts are related. Brewers turn Oak and Food into Tonic to soften heavy blows. A well-timed Brace saves a bottle.',
    destination: 'Den · Still',
    tab: 2,
    page: 0,
  },
]

export function available(s: Tribe, i: number) {
  return s.guide.read.includes(lessons[i].name) || lessons[i].ready(s)
}
export function lesson(s: Tribe) {
  if (!s.guide.enabled) return ''
  const i = lessons.findIndex(
    (l, k) => l.ready(s) && !s.guide.read.includes(l.name) && (!k ? s.pop === 1 : true),
  )
  return i < 0 ? '' : card(i, true)
}
function card(i: number, live: boolean) {
  const l = lessons[i]
  return (
    '<aside class="pipNote"><div>' +
    '<i class="spoonPip" aria-hidden="true"></i>' +
    '<b>Pip · ' +
    l.name +
    '</b></div><q>' +
    l.text +
    '</q>' +
    btn('explain' + i, 'Show me · ' + l.destination + ' ›') +
    (live ? group([btn('understood' + i, 'Got it'), btn('quietPip', 'Hide tips')]) : '') +
    '</aside>'
  )
}
export function library(s: Tribe) {
  return (
    title('Replay a lesson', 'Pip will take you to the control') +
    (s.guide.enabled
      ? '<aside class="pipNote"><div><i class="spoonPip"></i><b>Pip · Your guide</b></div><q>Pick a lesson. I’ll point at the button. You do the pressing. My contract is quite specific.</q></aside>'
      : small('Replay any unlocked lesson, even with tips off.')) +
    lessons
      .map((l, i) => (available(s, i) ? btn('explain' + i, l.destination + small(l.name + ' ›')) : ''))
      .join('')
  )
}
const pointers = [
  [
    'policy2',
    'Pick how the tribe responds to a heavy hit. It answers heavy attacks while you are away. Yes, even when you close the game.',
  ],
  [
    'plus0',
    'That little + sends a free goblin out as a Raider. The − brings one home. Neither button makes more goblins.',
  ],
  ['plus2', 'Use + beside Fishers. Watch Food rise every two seconds. Try to look surprised when we eat it.'],
  ['display', 'Display a trophy here. Everyone gets its effect. The shelf has been promoted above me.'],
  [
    'build0',
    'This is where you buy beds. Grey writing lists what we still need. Six goblins in five beds is how the revolution started.',
  ],
  ['ruling', 'Read both outcomes before you sign. I have the pen. You have the consequences.'],
  [
    'study0',
    'This is research. Tap an available study to spend the listed resources. You can also pin the cost for later.',
  ],
  ['hero0', 'Choose a portrait to invite someone or change their job. That handsome fellow is me.'],
  ['intake', 'Set the targets first. Then switch on Auto jobs to put new arrivals to work.'],
  ['drill0', 'Choose a drill to preview it. Check who changes jobs before you refit.'],
  [
    'recipe',
    'Pick a recipe and compare the ingredients with your supplies. We have very high standards for rubbish.',
  ],
  ['port', 'Pick a port. Check food and crew before you launch. Leave somebody here to wave.'],
  ['desk2', 'Open Orders to arrange repeat trips. Keep enough Food ashore for the tribe.'],
  ['job6x', 'The Still makes Tonic from Oak and Food. Assign a Brewer here to keep it running.'],
]
export function point(root: DocumentFragment, i: number) {
  const [id, words] = pointers[i]
  const direct =
    root.querySelector<HTMLElement>('[data-id="' + id + '"]') ??
    root.querySelector<HTMLElement>('[data-id^="' + id + '"]')
  const fallback: Record<string, [string, string]> = {
    build0: ['#building0', 'All 600 beds are built. Any further expansion will require a longer hill.'],
    recipe: [
      '[data-id^="source"]',
      'We need a rare find before we have a recipe. Investigate this rumour to see where it drops.',
    ],
    ruling: [
      '[data-id="desk1"]',
      'There’s no petition waiting. This is where you’ll find the next one when more goblins move in.',
    ],
    study0: ['.schools', 'Pick a branch, then a study. Completed studies show a tick.'],
    display: [
      '[data-id="page1"]',
      'Choose Hunt for a lead on treasure. Return to Collection to display a find.',
    ],
  }
  const alt = fallback[id]
  const first = direct ?? (alt ? root.querySelector<HTMLElement>(alt[0]) : null)
  if (!first) return
  first.classList.add('pointed')
  const shelf =
    first.closest('.assignment,.choices,.leaf,.doors,.portraits,.project,.proposal,.picks') ?? first
  const aside = document.createElement('aside')
  aside.id = 'pointing'
  aside.className = 'lessonPointer'
  aside.innerHTML =
    '<i aria-hidden="true"></i><div><b>Pip · ' +
    lessons[i].destination +
    '</b><p>' +
    (direct ? words : alt[1]) +
    '</p>' +
    btn('endTour', 'Got it') +
    '</div>'
  shelf.after(aside)
}
