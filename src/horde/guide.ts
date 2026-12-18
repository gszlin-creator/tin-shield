import type { Tribe } from './tribe'
import { portrait } from './fireside'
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
    text: 'Psst. Behind the rat. You swing on your own, Chief. When it winds up, tap Brace to stop the blow or Counter to hit harder and risk the reply. You can leave the timing to the band.',
    destination: 'Tribe · Formation',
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
    destination: 'Chief’s Desk · Society',
    tab: 2,
    page: 6,
  },
  {
    name: 'A better basket',
    ready: (s) => s.front >= 2,
    text: 'Deep baskets doubles what our miners, woodcutters and fishers carry. That feeds more mouths without pulling another fighter off patrol.',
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
    text: 'The sluice leads to a quay. Leave a hand free and pack Food for the laundry. The crew comes back with gold, salvage and linen. Your patrol carries on.',
    destination: 'Den · River quay',
    tab: 2,
    page: 5,
  },
  {
    name: 'Regular customers',
    ready: (s) => s.river.visits[0] > 0,
    text: 'A repeat order sends the boat back out. Keep hands and Food ashore first. Use imports for buyers who improve our fares, or save them for permanent fittings.',
    destination: 'Chief’s Desk · Trade',
    tab: 2,
    page: 6,
  },
  {
    name: 'An indoor garden',
    ready: (s) => s.front >= 14,
    text: 'The pollen gets into everything. Even the pollen. Brewers turn Oak and Food into Tonic to soften heavy blows. A well-timed Brace saves a bottle.',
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
    portrait(0) +
    '<b>Pip · ' +
    l.name +
    '</b></div><q>' +
    l.text +
    '</q>' +
    btn('explain' + i, 'Visit ' + l.destination + ' ›') +
    (live ? group([btn('understood' + i, 'Got it'), btn('quietPip', 'Hide tips')]) : '') +
    '</aside>'
  )
}
export function library(s: Tribe) {
  return (
    title('Pip’s field notes', 'New pages open as the warren grows') +
    btn('quietPip', 'Patrol tips · ' + (s.guide.enabled ? 'On' : 'Off'), s.guide.enabled) +
    small('Read any unlocked note here, even with tips off.') +
    lessons.map((_, i) => (available(s, i) ? card(i, false) : '')).join('')
  )
}
