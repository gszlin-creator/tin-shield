import type { Tribe } from './tribe'

export const places = [
  {
    name: 'Kesh',
    folk: 'Human guilds',
    site: 'The buried waterworks',
    host: 14,
    goods: 2,
    story:
      'On the border of Brackenreach, goblins appear twice on the bounty sheet. Neither entry is under “Pay to”.',
  },
  {
    name: 'The Plains',
    folk: 'Three rival tribes',
    site: 'The stolen ferry',
    host: 0,
    goods: 1,
    story:
      'You followed a grain cart out of these grasslands. It was the first food you’d seen travelling without anyone chasing it.',
  },
  {
    name: 'Cragkin',
    folk: 'Mountain goblins',
    site: 'Court of the Crownspine',
    host: 3,
    goods: 0,
    story:
      'Gormund, King under the Mountain, has banned eating with your hands. His subjects would like to know which end of a spoon tastes best.',
  },
  {
    name: 'Highrook',
    folk: 'Corvids',
    site: 'The frozen belfry',
    host: 4,
    goods: 1,
    story:
      'Three hundred rope bridges and one post office. A letter travels faster than a scream. The couriers have tested this.',
  },
  {
    name: 'Khazdrum',
    folk: 'Dwarven guilds',
    site: 'The runaway foundry',
    host: 6,
    goods: 3,
    story:
      'The mine owners call Stillwake a case of stolen equipment. Their equipment has filed a rather good counterclaim.',
  },
  {
    name: 'Stillwake',
    folk: 'Awakened golems',
    site: 'The first mould',
    host: 8,
    goods: 6,
    story:
      'The first miners escaped a dwarven experiment. They taught each other to cast children from quarry clay. Their eldest still sleeps with a little wooden pick.',
  },
  {
    name: 'Saltwick',
    folk: 'Tide pilots',
    site: 'The drowned fleet',
    host: 10,
    goods: 4,
    story:
      'Saltwick’s beacon guides ships past the tidal caves. A goblin can sign for cargo here. An innkeeper needs two witnesses. There was an incident with a barrel.',
  },
  {
    name: 'Ivara',
    folk: 'Reef clans · Veyra',
    site: 'The rain temple',
    host: 12,
    goods: 5,
    story:
      'The first port on another continent. Nobody knows your name. A small lizard is selling maps of Kesh with the river on the wrong side.',
  },
]
export const episodes = [
  ['The night watch', 'The fourth voice', 'The root flood'],
  ['Reed Teeth', 'Long Pots', 'The missing ferry'],
  ['Royal audience', 'A breach of etiquette', 'The Goblin King'],
  ['The bell knight', 'Rime owl', 'The white gryphon'],
  ['The flying boiler', 'Furnace newt', 'The bore queen'],
  ['Luminous cap', 'Walking scree', 'The crystal eater'],
  ['The claw at five fathoms', 'The bottled wreck', 'The eighth arm'],
  ['The sun coil', 'The nest robber', 'The temple basilisk'],
]
export const tales = [
  [
    'The warden surrendered the key after we stood his watch. Fen found an order for repairs signed by a plains chief. Someone had paid the bill in cheese.',
    'The Keeper split at the seams. Saff read goblin names from the wet rolls. Three villages answered the bell. A fourth knocked on a pipe below our feet.',
    'We held the roots back while Rue drained the cistern. The poison was coming out of the river. The garden was keeping Kesh alive.',
  ],
  [
    'The Reed Teeth built this ford. We let them keep the toll box. They let us keep the ford.',
    'The Long Pots have accepted our fire. Tonight the whole river smells of onions.',
    'Our old neighbours stole the ferry to dodge a grain debt. Sedge knew where. We’ve given them a job running it. The mountain road is open.',
  ],
  [
    'The guard surrendered when Pip provided a signed order for lunch. The throne creaked.',
    'The ceremonial sceptre took a pillar clean off. Gormund pulled off the wig. “You think I don’t know what I am? I spent eighty years making them forget.”',
    'The king knelt. Under the Law of the Hearth, even a fallen chief has a seat at our fire. Gormund spat into it. “Kings do not serve. I demand exile.”',
  ],
  [
    'A feather on the rope pointed uphill. The courier was still attached.',
    'We lowered the mailbags first, at the courier’s insistence.',
    'The gryphon wanted the bell to stop. Pip stuffed it with the post. Highrook slept.',
  ],
  [
    'The lever labelled STOP had been fitted to the lunch whistle.',
    'A small brass larva ate the whistle. The entire shift downed tools.',
    'We unscrewed the queen’s left wheel. She now mines in a very productive circle.',
  ],
  [
    'Somebody had chiselled a family tree into the quarry face. It began with a thumbprint.',
    'The crystals were growing inside the nursery moulds. We heard singing.',
    'Stillwake’s newest child stepped out of the mould and asked for the hammer. Its name is Tuesday.',
  ],
  [
    'Captain Otterby found her lost rudder in a lobster pot.',
    'The wreck was wrapped in eight arms. The captain shook one.',
    'The last tentacle let go. Otterby promised us passage to Veyra. She made us promise to wash.',
  ],
  [
    'A bronze lizard spat water at Pip. He took this for a local greeting.',
    'The eggs were warm. We returned them to the sunny side.',
    'The basilisk watched her clutch hatch. Ivara’s ferrymen have offered us a return ticket.',
  ],
]
export const fronts = [
  ['Vanguard', 'Raiders and Hobs add 5 to a push.'],
  ['Shelter', 'Shields and Bugbears absorb 5 more on hold.'],
  ['High ground', 'Archers and Shamans add 5 on a flank.'],
  ['Siegebreakers', 'Fomirelins and Lords deal 6 more to fortifications.'],
]
export const frontRoles = [
  [0, 4],
  [1, 5],
  [2, 3],
  [6, 7],
]
export function filesFor(s: Tribe) {
  return frontRoles.map((ids) => ids.some((k) => s.army[k] > 0))
}
export const teachers = [
  [
    'Carry the winter post',
    'Repair the rookery',
    'Fly the pass together',
    'Restore the signal tower',
    'Copy the sling',
    'Test a clay bomb',
  ],
  [
    'Pump the lower shaft',
    'Mend a lift',
    'Serve an apprenticeship',
    'Survey the siege shed',
    'Salvage a drill',
    'Bore through granite',
  ],
  [
    'Gather nursery clay',
    'Tend a new mould',
    'Learn the walking song',
    'Read the quarry marks',
    'Rebuild the old kiln',
    'Cast basalt fists',
  ],
]
export const variants = [
  ['Twigwing', 'Twig spars and goose feathers. Reveals the following move and softens volleys.'],
  ['Falsebeard', 'Copper tools and a beard on a string. Repairs 8 resolve after holding.'],
  ['Mossback', 'A borrowed stone suit catches six damage each round.'],
  ['Divebomber', 'A clay pot from above adds 20 damage to the opening attack.'],
  ['Breacher', 'A stolen drill adds 18 damage against fortified foes.'],
  ['Cragfist', 'Basalt knuckles add 10 damage to every push.'],
]
export const callings = [
  [
    'Cinder Caller',
    'Throw hearth fire. +12% patrol power on heavy turns, +9 damage on every second field order.',
  ],
  ['Bell Keeper', 'Ring the ward. Cut heavy damage by 20% before rounding and soften charges by 10.'],
  [
    'Rogue',
    'Trip a foe once on patrol unless a striking relic takes priority. A flanking strike disrupts the next field attack once per battle.',
  ],
]
export const opens = [5, 7, 3]
export function activeCalling(s: Tribe) {
  const k = s.world.calling
  return s.front >= opens[k] && s.army.some(Boolean) ? k : -1
}
export const relations = ['Independent', 'Trading partner', 'Held territory', 'Hearth ally']
export const graduates = [
  'The postmaster gave Pip a licence to land. Taking off remains under review.',
  'The guild has inspected the beard. A little left of centre but otherwise regulation.',
  'Tuesday brought us flowers. We wore the pot as well.',
  'The first signal was for lunch. The second was an apology to the cook.',
  'The drill met a vein of cheese. Khazdrum has sent a second surveyor.',
  'We tried knocking. Stillwake has offered to mend the door.',
]
export const project = ['Courier loft', 'Guild school', 'Mould nursery']
export const emptyWorld = () => ({
  cities: places.map(() => ({ clears: 0, pact: 0, progress: 0, policy: 0, raids: 0 })),
  fate: 0,
  petition: 0,
  charter: 0,
  crossing: false,
  torch: false,
  calling: -1,
  picks: [] as number[],
  lastParty: [] as number[],
  lead: 0,
  escort: -1,
  report: '',
  reportAt: -1,
  fight: null as Battle | null,
})
export type Mode = 'raid' | 'war' | 'siege'
export type Battle = {
  at: number
  mode: Mode
  stage: number
  turn: number
  hp: number
  enemy: number
  max: number
  reserve: number
  last: number
  log: string
  contract: number
  condition: number
  relic: number
  tripped: boolean
  calling: number
  lead: number
  force: number
  escort: number
  count: number
  guard: number
  mission?: import('./terrain').Mission
  team: number[]
}
export function locked(s: Tribe, i: number) {
  const w = s.world
  if (i === 0) return ''
  if (i === 1) return s.front < 8 ? 'Clear the Old Gate on patrol' : s.pop < 21 ? 'Raise a warband of 21' : ''
  if (i === 2) return w.cities[1].clears < 3 ? 'Unite the three plains tribes' : ''
  if (i >= 3 && i <= 5) return !w.fate ? 'Resolve Gormund’s fate' : ''
  if (i === 6) return !s.river.visits[5] ? 'Send a boat to the Outer Light' : ''
  return !w.crossing ? 'Arrange passage from Saltwick' : ''
}
export function learned(s: Tribe, k: number) {
  if (k < 0 || k >= 6) return false
  const city = s.world.cities[3 + (k % 3)]
  return city.progress >= (k >= 3 === (city.pact === 2) ? 3 : 6)
}
export function school(s: Tribe, i: number) {
  const c = s.world.cities[i],
    step = c.progress
  if (i < 3 || i > 5 || !c.pact || step >= 6) return null
  const military = (c.pact === 2) !== step >= 3
  const index = (step % 3) + (military ? 3 : 0)
  const item = [1, 4, 5, 0, 3, 6][index],
    cost = [60, 12, 8, 80, 18, 6][index] * (step >= 3 ? 2 : 1)
  return { military, index, item, cost, k: i - 3 + (military ? 3 : 0), name: teachers[i - 3][index] }
}
export function witness(s: Tribe) {
  return s.world.charter === 2
}
export function tribute(s: Tribe) {
  if (s.ticks % 30) return
  for (const [i, c] of s.world.cities.entries()) {
    if (!c.pact) continue
    if (c.pact === 1) s.gold += 35 + (witness(s) ? 5 : 0)
    const yields = c.pact === 2 ? (c.policy ? 0 : 3) : 1
    s.stock[places[i].goods] += yields
    if (c.pact === 2 && c.policy) s.salvage += 8
    if (c.pact === 2 && c.progress === 6) s.gold += 10
  }
}
export function decide(s: Tribe, i: number, choice: number) {
  const w = s.world,
    c = w.cities[i]
  if (!c || locked(s, i) || w.fight) return false
  if (choice === 0 || choice === 1) {
    if (i !== 2 || c.clears !== 3 || w.fate) return false
    w.fate = choice + 1
    c.pact = 3
  } else if (choice === 2) {
    const price = tradeCost(s, i)
    if (c.pact || i === 1 || i === 2 || c.clears < 3 || s.gold < price || (!i && !w.petition)) return false
    s.gold -= price
    c.pact = 1
  } else if (choice === 3) {
    const t = school(s, i)
    if (!t || s.stock[t.item] < t.cost) return false
    s.stock[t.item] -= t.cost
    c.progress++
    if (c.progress % 3 === 0) w.escort = t.k
  } else if (choice === 4) {
    if (c.pact !== 2) return false
    c.policy = 1 - c.policy
  } else if (choice === 5) {
    if (i !== 6 || w.crossing || c.clears < 3 || (!w.torch && s.stock[2] < 60)) return false
    if (!w.torch) s.stock[2] -= 60
    w.crossing = true
  } else if (choice === 6 || choice === 7) {
    if (i !== 0 || !s.front || w.petition) return false
    w.petition = choice - 5
    if (choice === 6) s.gold += 20
    else s.salvage += 6
  } else if (choice === 8 || choice === 9) {
    if (i !== 0 || !w.petition || w.charter || s.front < 8) return false
    w.charter = choice - 7
    if (choice === 8) s.gold += 50
    else s.stock[1] += 35
  } else if (choice === 10) {
    if (i !== 0 || w.torch || s.front < 8 || s.stock[1] < 80) return false
    w.torch = true
    s.stock[1] -= 80
  } else return false
  w.report = ''
  return true
}
export function history(s: Tribe) {
  const w = s.world
  const book: { name: string; story: string; id: string }[] = []
  const add = (i: number, name: string, story: string) => book.push({ name, story, id: 'visit' + i })
  if (w.petition)
    add(
      0,
      'Both sides of the counter',
      w.petition === 1
        ? 'The innkeeper collected the bounty. Pip put his cross beside “pest”.'
        : 'Pip asked for a receipt in his own name. The clerk shut the counter.',
    )
  if (w.charter)
    add(
      0,
      'The second copy',
      w.charter === 1
        ? 'The inn stands surety. Our crew sails under a publican’s flag.'
        : 'The boat crew filed its own account. A laundress stood witness.',
    )
  for (const [i, c] of w.cities.entries()) {
    for (let j = 0; j < c.clears; j++) add(i, episodes[i][j], tales[i][j])
    if (i === 5 && c.clears === 3 && w.cities[4].clears === 3)
      add(
        5,
        'A birth certificate',
        'The guild came to claim a missing tool. Tuesday offered to sign for the hammer. The dwarf drew a little flower beside the name.',
      )
    if (c.pact)
      add(
        i,
        places[i].name + ' · ' + relations[c.pact],
        c.pact === 2
          ? 'Our banner flies over the town. The keys are ours. Trust takes longer.'
          : c.pact === 1
            ? 'Both sides signed the trade agreement. We kept a copy. Kesh has taught us the value of keeping a copy.'
            : 'Their chief has a place at our fire.',
      )
    if (i >= 3 && i <= 5) for (const k of [i - 3, i]) if (learned(s, k)) add(i, variants[k][0], graduates[k])
  }
  if (w.fate)
    add(
      2,
      'The empty throne',
      w.fate === 1
        ? 'Gormund walked into exile. His old guard still haunts the passes.'
        : 'We executed Gormund. The mountain chiefs sent their children away before they came to sign.',
    )
  if (w.torch)
    add(
      0,
      'The borrowed rudder',
      'Otterby signed for eighty lengths of oak. I hope the first seventy-nine were practice.',
    )
  if (w.crossing) add(6, 'Across the salt sea', 'Captain Otterby kept her word. We saw Veyra at first light.')
  return book
}
export function tradeCost(s: Tribe, i: number) {
  return (s.world.fate === 2 && i >= 3 && i <= 5 ? 300 : 200) - (s.world.charter === 1 ? 50 : 0)
}
