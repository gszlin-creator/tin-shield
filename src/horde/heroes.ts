import type { Tribe } from './tribe'

// The roll records duties held by existing residents. It never spends a bed twice.
export const people = [
  {
    name: 'Pip',
    trade: 'Rat catcher',
    floor: 1,
    kin: -1,
    clue: 'Rescue Pip on the Wet Stairs',
    line: '“I was keeping the rat prisoner. Ask anyone who wasn’t there.”',
    arrival:
      'Pip offered to count our provisions. We now have one spoon, half a loaf and an unexplained surplus of spoons.',
    memory:
      'Pip has given his half of the fire to the newest arrival. He says the other half is warmer anyway.',
    watch: 'power',
    strength: 1,
    job: 1,
    names: ['Splinter', 'Two Spoons'],
  },
  {
    name: 'Fen',
    trade: 'Hob captain',
    floor: 5,
    kin: 0,
    clue: 'Sign Fen’s pact',
    line: '“There’s a perfectly good door here. Why are we going through the wall?”',
    arrival:
      'Fen put the old guard on the payroll. I explained about the payroll. Fen put the old guard on a list.',
    memory:
      'Fen took the guards off the cellar door. Anyone can leave now. This morning all six came back for breakfast.',
    watch: 'guard',
    strength: 2,
    job: 0,
    names: ['Iron Brow', 'Deep Pockets'],
  },
  {
    name: 'Brindle',
    trade: 'Bugbear cook',
    floor: 8,
    kin: 1,
    clue: 'Lay a second supper',
    line: '“I said I’d feed the whole tribe. Nobody said how often.”',
    arrival:
      'A bugbear came back with the bowl we left outside. He had mended the crack with honey. We shall need another bowl.',
    memory:
      'Brindle still sets a place at the edge of the fire. Yesterday a very small bear came out of the dark and sat there.',
    watch: 'HP per win',
    strength: 4,
    job: 2,
    names: ['Field Medic', 'Third Helping'],
  },
  {
    name: 'Saff',
    trade: 'Charter scribe',
    floor: 14,
    kin: 2,
    clue: 'Translate Saff’s writ',
    line: '“Technically we own the cellar. The inn is trespassing on our ceiling.”',
    arrival:
      'Saff found a clause entitling us to a share of all buried treasure. The city has asked us to stop burying things.',
    memory:
      'The charter now names every goblin in the warren. Saff left a page for the ones we haven’t met. Then she bought another book.',
    watch: 'gold per win',
    strength: 5,
    job: 1,
    names: ['Tollkeeper', 'Paper Mill'],
  },
]
export const tales = [
  {
    pair: [0, 1],
    title: 'A question of cheese',
    scene:
      'Fen’s last orders demand a wheel of cheese at the gate. Pip has found a wheel. The cart leans alarmingly.',
    choices: ['Barricade the gate', 'Take the cart home'],
    ends: [
      'Fen mounted the wheel on the gate. The first arrow lodged in the rind. Nobody has asked what became of the cheese.',
      'Pip put the wheel back. The cart brought home three loads of oak and, by pure coincidence, a sandwich.',
    ],
    stat: 'guard',
    value: 3,
    job: 1,
  },
  {
    pair: [0, 2],
    title: 'The spoon census',
    scene:
      'Brindle counted forty spoons. Pip counted forty-one. The last spoon appears to be a very small shovel.',
    choices: ['Pack a field kitchen', 'Dig a fish pond'],
    ends: [
      'Pip ladles soup into helmets. Brindle makes him wait until the owners take them off.',
      'Brindle dug the pond. Pip painted the sign. The fish have yet to observe the opening hours.',
    ],
    stat: 'HP per win',
    value: 6,
    job: 2,
  },
  {
    pair: [0, 3],
    title: 'The price of a name',
    scene:
      'Pip has signed the charter twice. Saff says a second Pip must pay tax. Pip says a second Pip must draw wages.',
    choices: ['Collect both wages', 'Hire the second Pip'],
    ends: [
      'Saff now invoices the city for both Pips. It is the first time the city has paid either of them.',
      'Pip does the first shift. A suspiciously familiar goblin with a moustache does the second.',
    ],
    stat: 'gold per win',
    value: 6,
    job: 0,
  },
  {
    pair: [1, 2],
    title: 'The night watch',
    scene:
      'The guards sleep through Fen’s whistle. Brindle can wake the entire warren by lifting a saucepan lid.',
    choices: ['Ring the lid at dawn', 'Serve a midnight meal'],
    ends: [
      'Fen has issued a saucepan to every file. Brindle is negotiating the return of the lids.',
      'The night watch is now oversubscribed. Fen has had to invent a second night.',
    ],
    stat: 'power',
    value: 5,
    job: 2,
  },
  {
    pair: [1, 3],
    title: 'Right of way',
    scene:
      'Saff found an ancient road on the map. Fen found a wall in the road. Both are quite certain of their ground.',
    choices: ['Drill beside the wall', 'Claim the old road'],
    ends: [
      'The guard practises holding the line. The wall has yet to give an inch.',
      'The road leads straight to a copper seam. Saff has sent the wall an eviction notice.',
    ],
    stat: 'guard',
    value: 6,
    job: 0,
  },
  {
    pair: [2, 3],
    title: 'The orchard clause',
    scene:
      'A seed from the Gardens is taking root in Saff’s book. Brindle suggests a pie. The seed suggests otherwise.',
    choices: ['Teach it to bite', 'Plant it by the inn'],
    ends: [
      'Saff carries the book into battle. Brindle feeds it scraps. Nobody turns a page without asking.',
      'The tree bears a crop of tiny pencils. Brindle keeps one behind each ear.',
    ],
    stat: 'power',
    value: 8,
    job: 1,
  },
]
export const thresholds = [0, 20, 60]
export const trust = 30
export const posts = ['Patrol', 'Hearth']
export function roll() {
  return {
    banner: -1,
    joined: people.map(() => false),
    gifts: people.map(() => false),
    xp: people.map(() => 0),
    titles: people.map(() => -1),
    posts: [-1, -1],
    bonds: tales.map(() => 0),
    decisions: tales.map(() => -1),
  }
}
export const rank = (s: Tribe, i: number) => thresholds.filter((n) => s.heroes.xp[i] >= n).length
export function ready(s: Tribe, i: number) {
  const h = people[i]
  return !!h && (i === 0 ? s.pop > 1 : s.front >= h.floor && !!s.kin[h.kin])
}
export function invite(s: Tribe, i: number) {
  if (ready(s, i)) s.heroes.joined[i] = true
}
export function post(s: Tribe, i: number, p: number) {
  const a = s.heroes.posts
  if (!s.heroes.joined[i] || !(p === 0 || p === 1)) return
  if (a[p] === i) {
    a[p] = -1
    return
  }
  if (a[1 - p] === i) a[1 - p] = a[p]
  a[p] = i
}
export function title(s: Tribe, i: number, p: number) {
  if (s.heroes.joined[i] && rank(s, i) >= 2 && (p === 0 || p === 1)) s.heroes.titles[i] = p
}
export function pair(s: Tribe) {
  const [a, b] = s.heroes.posts
  return a < 0 || b < 0 ? -1 : tales.findIndex((t) => t.pair.includes(a) && t.pair.includes(b))
}
export function decide(s: Tribe, k: number, n: number) {
  const h = s.heroes
  if (k === pair(s) && k >= 0 && h.bonds[k] >= trust && h.decisions[k] === -1 && (n === 0 || n === 1))
    h.decisions[k] = n
}
export function shift(s: Tribe, working: boolean) {
  const h = s.heroes
  const marching = s.patrol && !s.rest
  h.posts.forEach((i, p) => {
    if (i >= 0 && (p ? working : marching)) h.xp[i] = Math.min(thresholds[2], h.xp[i] + 1)
  })
  if (working && marching) {
    const k = pair(s)
    if (k >= 0) h.bonds[k] = Math.min(trust, h.bonds[k] + 1)
  }
}
export function boost(s: Tribe, i: number, p: number) {
  const scale = rank(s, i) + Number(s.heroes.titles[i] === p)
  return scale * (p ? 2 : people[i].strength)
}
export function watch(s: Tribe, stat: string) {
  const i = s.heroes.posts[0]
  if (i < 0) return 0
  const k = pair(s)
  return (
    (people[i].watch === stat ? boost(s, i, 0) : 0) +
    (k >= 0 && s.heroes.decisions[k] === 0 && tales[k].stat === stat ? tales[k].value : 0)
  )
}
export function hearth(s: Tribe, j: number) {
  const i = s.heroes.posts[1]
  if (i < 0 || !s.crew[j]) return 0
  const k = pair(s)
  return (
    (people[i].job === j ? boost(s, i, 1) : 0) +
    (k >= 0 && s.heroes.decisions[k] === 1 && tales[k].job === j ? 6 : 0)
  )
}
export function stories(s: Tribe) {
  const h = s.heroes
  return [
    ...people.flatMap((a, i) =>
      h.joined[i]
        ? [
            { name: a.name + ' joins the council', story: a.arrival, id: 'hero' + i },
            ...(rank(s, i) === 3 ? [{ name: a.name + ' · Old hand', story: a.memory, id: 'hero' + i }] : []),
          ]
        : [],
    ),
    ...gifts.flatMap((a, i) => (h.gifts[i] ? [{ name: a.name, story: a.story, id: 'hero' + i }] : [])),
    ...tales.flatMap((t, i) =>
      h.decisions[i] >= 0 ? [{ name: t.title, story: t.ends[h.decisions[i]], id: 'tale' + i }] : [],
    ),
  ]
}

// Gifts use ordinary Stores, and their results stay in the warren between rotations.
export const gifts = [
  {
    name: 'The spare chair',
    job: 1,
    cost: 60,
    perk: 'Save 1 Food per supper (minimum 1)',
    request: '“Put it by the fire. Just in case.”',
    story:
      'Pip is saving the seat for the next stray. Until then he sets a plate there and takes it home to share.',
  },
  {
    name: 'The stretcher bell',
    job: 3,
    cost: 12,
    perk: 'One extra fighter returns each recovery cycle',
    request: '“I can shout for a stretcher. So can the man pretending he doesn’t need one.”',
    story: 'Fen gave a bell to each stretcher crew. The wounded now know someone is coming.',
  },
  {
    name: 'A travelling pot',
    job: 4,
    cost: 30,
    perk: '+3 HP after every patrol win',
    request: '“I need thirty helpings to season it. No, I can’t explain the spoon.”',
    story:
      'A tiny pot follows the band everywhere. Brindle says the legs were his idea. The pot says otherwise.',
  },
  {
    name: 'A copy for the guild',
    job: 6,
    cost: 20,
    perk: '+1 salvage per victory',
    request: '“If we submit this in triplicate they have to give us the staples back.”',
    story:
      'The city now recognises the warren as a place of business. Saff has opened a small shop selling staples.',
  },
]
export function give(s: Tribe, i: number) {
  const a = gifts[i]
  if (!a || !s.heroes.joined[i] || rank(s, i) < 3 || s.heroes.gifts[i] || s.stock[a.job] < a.cost) return
  s.stock[a.job] -= a.cost
  s.heroes.gifts[i] = true
}

export const colours = ['Red Spoons', 'Pot Guard', 'Honey Paws', 'Quill Court']
export function fly(s: Tribe, i: number) {
  if (i === -1 || s.heroes.gifts[i]) s.heroes.banner = i
}

const talk = [
  [
    '“The cellar’s ours now. I checked under it. There’s more cellar.”',
    '“I’ve put my name on a bunk. Only fair. The bunk got its teeth into me first.”',
    '“Fen says I can keep the spoon if I salute with the other hand.”',
    '“There’s a ship taking passengers. How many of us fit in a passenger?”',
  ],
  [
    '“Six guards and a door to put them in. Best pay I’ve had in years.”',
    '“We took the Old Gate. Anyone remember where we left the hinges?”',
    '“I told the recruits to keep their heads down. The flowers can hear.”',
    '“We won. What do you mean, the watch still starts at six?”',
  ],
  [
    '“We need a bigger fire. Failing that, a narrower pig.”',
    '“I heard a hymn coming out of the stew. Needs another onion.”',
    '“A mushroom offered to taste the soup. I let it go home instead.”',
    '“I packed a lunch for the voyage. We’ll need a second ship.”',
  ],
  [
    '“I’ve dried the charter. We seem to have lost a Tuesday.”',
    '“The charter says nothing about edible ink. I checked twice.”',
    '“There’s a plant here signing its own export papers.”',
    '“One free port, six tolls. I should like to meet their accountant.”',
  ],
]
const whispers = [
  'Pip is teaching Fen to tell a cheese order from a military one. Progress is slow.',
  'Brindle has counted all the spoons except the one Pip is using to count with.',
  'Saff wants a witness. Pip has offered to go round the back and come in again.',
  'Fen has asked Brindle for a quieter breakfast. Brindle has asked Fen for a louder night.',
  'Saff put a cross on the map. Fen put a cross on the wall. They have yet to coincide.',
  'Something in Saff’s book is rustling. Brindle has brought a plate, just in case.',
]
export function saying(s: Tribe, i: number) {
  const h = s.heroes
  if (!h.joined[i]) return people[i].line
  if (s.hungry)
    return [
      '“Does the last crumb count as a loaf if we cut it thin?”',
      '“No supper, no march worth speaking of.”',
      '“Give me a fisher and ten minutes. Two fishers and five will also do.”',
      '“We appear to be eating into our reserves. Literally.”',
    ][i]
  if (h.posts[0] === i && s.rest)
    return [
      '“Everybody back? I counted the hats.”',
      '“The next drill is coming home in one piece.”',
      '“Sit down. Drink this. No questions.”',
      '“I’ve filed that under reconnaissance.”',
    ][i]
  return talk[i][s.front === 20 ? 3 : s.front >= 15 ? 2 : s.front >= 8 ? 1 : 0]
}
export function introduction(s: Tribe, k: number) {
  return s.heroes.bonds[k] >= trust / 2 ? whispers[k] : ''
}
