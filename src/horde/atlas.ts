import { terrainMap, owner } from './reach'
import { draft, grounds, routes, verbs, work } from './terrain'
import { face } from './markup'
import type { Mode } from './frontier'
import {
  witness,
  fronts,
  filesFor,
  callings,
  opens,
  tradeCost,
  places,
  relations,
  locked,
  variants,
  school,
  learned,
  episodes,
  tales,
  project,
} from './frontier'
import { contract, jobs, blocked, mode, target, intent, intents, preview } from './expeditions'
import * as g from './tribe'
import { group, btn, title, action, small, tip } from './markup'

const hints = [
  [
    'Reading the chart',
    'Those names on the painting are buttons. Tap one. Blue land is ours, yellow trades with us and green is allied. I asked for a colour for “owes me lunch”.',
  ],
  [
    'Two sorts of trouble',
    'Patrol runs by itself. A raid waits for orders. We pause the patrol while you lead. The cooks carry on. They were very firm about that.',
  ],
  [
    'Pick the moment',
    'Hold against a charge, flank a volley and push through a fortification. The numbers show what this order will do. Secure the ground first. A finishing blow prevents retaliation.',
  ],
  [
    'The Law of the Hearth',
    'A defeated tribe gets a place at our fire, chief included. I hope somebody has counted the spoons. Bring Shields to hold the front and Archers for the flanks.',
  ],
  [
    'Two signatures',
    'Trade pays gold and goods. Invading costs food and takes the city if we win. Both roads can teach us both traditions. Neither signature washes off.',
  ],
  [
    'The last line',
    'Two reserve companies. A fresh one absorbs a blow. Spend both early and nobody is left to catch the last one.',
  ],
  [
    'Learning the other half',
    'Complete three projects for our first specialist. Three more open the other tradition. A treaty leads to joint defence. An occupied school needs rebuilding.',
  ],
  [
    'Beyond Kesh',
    'Follow the river to the Outer Light. At Saltwick help the captain, pack Food and ask for passage. The way home is free.',
  ],
  [
    'Hearth lessons',
    'We learn round the fire. Teach one fighter a calling. Cinder Callers hit harder, Bell Keepers protect us and a Rogue trips the enemy. Shamans still heal.',
  ],
  [
    'Fresh trouble',
    'The contract changes after victory. Read the hazard and payment before taking the job. You can keep patrolling instead.',
  ],
  [
    'The lead line',
    'Choose a front from the troops you have assigned. Main army takes your two biggest lines. Swap to suit the ground. Only the chosen teams enter a raid. A warband or siege sends the full line. We remember your pick.',
  ],
  [
    'Footing',
    'Each unfinished turn costs resolve and cuts damage by 35%. We cannot win until the way is clear. Send four slots of the named troop to do it in one order. Otherwise repeat the order. For invasions we need both tasks. Nobody told the bridge it was neutral.',
  ],
]
export function help(s: g.Tribe, k: number) {
  const [name, text] = hints[k]
  const show = s.guide.read.includes('open:' + name) || (!s.guide.read.includes(name) && s.guide.enabled)
  return show
    ? '<aside class="pipNote"><div>' +
        '<i class="spoonPip" aria-hidden="true"></i>' +
        '<b>Pip · ' +
        name +
        '</b></div><q>' +
        text +
        '</q>' +
        btn('brief' + k, 'Got it') +
        '</aside>'
    : btn('brief' + k, 'Ask Pip · ' + name)
}
export function brief(s: g.Tribe, k: number) {
  const name = hints[k][0]
  const open = s.guide.read.includes('open:' + name) || (!s.guide.read.includes(name) && s.guide.enabled)
  s.guide.read = s.guide.read.filter((x) => x !== name && x !== 'open:' + name)
  s.guide.read.push(open ? name : 'open:' + name)
}
export function chart(s: g.Tribe, level: number) {
  return (
    title('Brackenreach', 'Tap a settlement to visit') +
    terrainMap(s, level) +
    group([btn('tab0', 'Patrol'), btn('reach', 'Tribe’s reach')]) +
    help(s, 0)
  )
}
export function schoolMenu(s: g.Tribe, i: number) {
  const t = school(s, i),
    c = s.world.cities[i]
  if (i < 3 || i > 5) return ''
  return (
    title(project[i - 3], c.progress + ' of 6 projects') +
    '<div class="rail"><i style="width:' +
    (100 * c.progress) / 6 +
    '%"></i></div>' +
    [i - 3, i].map((k) => specialist(s, k)).join('') +
    (!c.pact
      ? tip('Trade or take the city to open a workshop. Both paths can train both specialists.')
      : t
        ? tip(
            c.progress >= 3
              ? t.military
                ? 'Joint defence · Our partners have invited us to train with the guard.'
                : 'Reconciliation · Restore the school. The teachers are coming home.'
              : t.military
                ? 'Field study · Rebuild what the army found.'
                : 'Apprenticeship · Learn beside our hosts.',
          ) +
          btn(
            'cityChoice3',
            t.name + small(t.cost + ' ' + g.supplies[t.item] + ' · have ' + s.stock[t.item]),
            false,
            s.stock[t.item] < t.cost,
          ) +
          (s.stock[t.item] < t.cost ? btn('job' + t.item, 'Visit ' + g.work[t.item] + ' ›') : '') +
          help(s, 6)
        : tip(
            'Both traditions now teach in our warren.' +
              (c.pact === 2 ? ' The restored school pays 10 gold a minute.' : ''),
          ))
  )
}
function specialist(s: g.Tribe, k: number) {
  const ready = learned(s, k)
  return (
    `<div class="special"><i class="pupil ${k >= 3 ? 'seized' : ''}" style="background-position:${(k % 3) * 50}% 0"></i><div><b>${variants[k][0]}</b>${small(variants[k][1])}</div></div>` +
    (ready
      ? btn(
          'escort' + k,
          s.world.escort === k ? '✓ Leading expeditions' : 'Assign ' + variants[k][0],
          s.world.escort === k,
        )
      : '')
  )
}
export function classes(s: g.Tribe) {
  return (
    (s.world.fight ? tip('The party has left. Finish or withdraw to change its calling.') : '') +
    title('Hearth callings', 'Teach one marching fighter. Change freely between battles.') +
    callings
      .map(
        ([name, desc], k) =>
          '<div class="special"><i class="pupil tribal" style="background-position:' +
          k * 50 +
          '% 0"></i><div><b>' +
          name +
          '</b>' +
          small(desc) +
          '</div></div>' +
          btn(
            'calling' + k,
            s.front < opens[k]
              ? 'Learn on floor ' + opens[k]
              : s.world.calling === k
                ? '✓ Assigned · release'
                : !s.army.some(Boolean)
                  ? 'Assign a fighter first'
                  : 'Assign ' + name,
            s.world.calling === k,
            !!s.world.fight || s.front < opens[k] || (!s.army.some(Boolean) && s.world.calling !== k),
          ),
      )
      .join('') +
    help(s, 8) +
    btn('page0', '← Warband')
  )
}
export function muster(s: g.Tribe) {
  const known = variants.flatMap((_, k) => (learned(s, k) ? [k] : []))
  return known.length
    ? action(
        'companions',
        'Crownspine escort · ' + (s.world.escort < 0 ? 'Choose' : variants[s.world.escort][0]),
        known.length + ' / 6 available',
      )
    : ''
}
export function companions(s: g.Tribe) {
  return (
    btn('page0', '← Warband') +
    title('Crownspine escort', 'Choose one for future expeditions.') +
    variants.flatMap((_, k) => (learned(s, k) ? [specialist(s, k)] : [])).join('')
  )
}
export let editing = -1
export function edit(n: number) {
  editing = n
}
function deployment(s: g.Tribe, i: number, m: Mode) {
  const plan = draft(s, i, m)
  const { counts, picks, escort } = plan
  const raid = m === 'raid'
  const labels = raid ? ['First team', 'Second team'] : m === 'war' ? ['Centre', 'Flank'] : ['Gate', 'Walls']

  const slots = raid
    ? plan.used + '/12 slots · Chief' + (escort >= 0 ? ' + ' + variants[escort][0] : '')
    : 'Full army · ' + g.strength(s) + ' slots · two active lines'
  const job = raid && contract(s, i) >= 0
  const tasks = routes(i)
    .map(
      ([order, name, role], j) =>
        '<div><b>' +
        verbs[order] +
        ' · ' +
        name +
        '</b>' +
        small(
          (escort === routes(i)[j][3]
            ? variants[escort][0]
            : plan.speed[j] === 1
              ? 'Any crew'
              : g.troops[role]) +
            ' · ' +
            Math.ceil(3 / plan.speed[j]) +
            (plan.speed[j] === 3 ? ' turn' : ' turns') +
            (plan.speed[j] < 3
              ? ' · 1 turn with ' + Math.ceil(4 / g.slots[role]) + ' ' + g.troops[role]
              : '') +
            (job ? ' · +4 ' + g.supplies[j] : ''),
        ) +
        '</div>',
    )
    .join('')
  const canSwap = s.army.filter(Boolean).length > picks.length
  const choose = picks.map((k, j) =>
    btn(
      'swap' + j,
      face(k) +
        small(labels[j] + (canSwap ? ' · Change' : '')) +
        rosterName(k, counts) +
        (!raid && (!j ? [1, 4, 5, 7] : [0, 2, 3, 6]).includes(k)
          ? small(
              j
                ? 'Flank +' + Math.round(6 * Math.min(1, (counts[k] * g.slots[k]) / 4))
                : 'Hold blocks ' + Math.round(5 * Math.min(1, (counts[k] * g.slots[k]) / 4)),
            )
          : ''),
      editing === j,
      !canSwap,
    ),
  )
  const options =
    editing < 0
      ? ''
      : '<div id="replacements">' +
        small('Replace ' + g.troops[picks[editing]] + ' · preview after swap') +
        '<div class="recruits">' +
        s.army
          .flatMap((n, k) => {
            if (!n || picks.includes(k)) return []
            const updated = picks.slice()
            updated[editing] = k
            const after = draft({ ...s, world: { ...s.world, picks: updated } }, i, m)
            const impact = routes(i).flatMap(([, task], lane) => {
              const turns = (speed: number) => Math.ceil(3 / speed)
              const old = turns(plan.speed[lane]),
                next = turns(after.speed[lane])
              return old === next ? [] : [task + ' ' + old + ' → ' + next + (next === 1 ? ' turn' : ' turns')]
            })
            return [
              btn(
                'selectRole' + k,
                face(k) +
                  rosterName(k, after.counts) +
                  small(
                    g.slots[k] +
                      (g.slots[k] === 1 ? ' slot each' : ' slots each') +
                      (raid ? ' · ' + after.used + '/12' : '') +
                      (impact.length ? ' · ' + impact.join(' · ') : ''),
                  ),
              ),
            ]
          })
          .join('') +
        '</div>' +
        btn('swap2', 'Keep current teams') +
        '</div>'
  return (
    '<div id="fieldTeams" class="muster">' +
    title(
      grounds[i][0],
      m === 'siege' ? 'Complete both tasks to take the city' : 'Complete either task to open the way',
    ) +
    '<div class="paths">' +
    tasks +
    '</div>' +
    (job ? small('Keep 60 resolve to bring home the chosen materials.') : '') +
    small(slots + (!s.world.picks.length ? ' · Largest lines by slots' : ' · Your picks')) +
    (canSwap ? small('Tap a team to swap. Compare turns before you march.') : '') +
    ((raid ? counts : s.army)[1] * 3 > g.strength(raid ? { ...s, army: counts } : s)
      ? small(
          'Passive Shield guard stops growing at a third of the army’s slots.' +
            (counts[1] ? ' Shields still improve Hold.' : ''),
        )
      : '') +
    group(choose) +
    options +
    (!raid && picks.length === 2 ? btn('reverseTeams', 'Switch positions') : '') +
    (!canSwap ? small('Assign another troop type in Tribe to swap teams.') : '') +
    (raid && plan.used < 10 ? small('Spare slots. Swap in a larger team or assign fighters in Tribe.') : '') +
    group([
      btn('localTeams', 'Main army', !s.world.picks.length),
      btn(
        'lastTeams',
        'Use last party',
        false,
        !s.world.lastParty.length || s.world.lastParty.some((k) => !s.army[k]),
      ),
    ]) +
    '</div>'
  )
}
function rosterName(k: number, counts: number[]) {
  return counts[k] + ' ' + g.troops[k]
}
function line(s: g.Tribe, i: number, m: Mode) {
  const ready = filesFor({ ...s, army: draft(s, i, m).counts })
  const k = ready[s.world.lead] ? s.world.lead : ready.indexOf(true)
  if (k < 0) return ''
  return (
    title('Lead formation', fronts[k][1]) +
    group(fronts.flatMap(([name], n) => (ready[n] ? [btn('vanguard' + n, name, k === n)] : []))) +
    (ready.filter(Boolean).length > 1 ? help(s, 10) : '')
  )
}
export function clash(s: g.Tribe) {
  const f = s.world.fight!
  const ground = work(f, -1)
  const protectedHit = !f.turn && f.relic === 21
  const blockedHit = f.calling === 2 && f.tripped && f.last === 1
  const names =
    f.mode === 'war'
      ? ['Hold centre', 'Sweep flank', 'Push line']
      : f.mode === 'raid'
        ? ['Hold', 'Flank', 'Push']
        : ['Hold gate', 'Flank walls', 'Push breach']
  return (
    title(target(f), 'Round ' + (f.turn + 1) + ' · ' + f.count + ' deployed · patrol paused') +
    tip(
      'Enemy · ' +
        intents[intent(f)] +
        (f.escort === 0 ? ' → ' + intents[intent(f, 1)] : '') +
        ' · ' +
        verbs[intent(f)] +
        ' counters',
    ) +
    (f.mission
      ? '<div class="ground" aria-live="polite">' +
        grounds[f.at][0] +
        ' · ' +
        (ground.remaining
          ? (f.mode === 'siege' ? (ground.remaining === 2 ? 'Both tasks' : 'One left') : 'Either task') +
            ' · −' +
            ground.drain +
            ' if unfinished'
          : '✓ Secured') +
        '</div>'
      : '') +
    group(
      names.map((name, j) => {
        const v = preview(f, j)
        return btn(
          'issue' + j,
          name +
            (v.task.gain && f.mission
              ? '<span class="taskGain">' +
                routes(f.at)[v.task.lane][1] +
                ' ' +
                '<span class="taskSteps">' +
                f.mission.progress[v.task.lane] +
                ' → ' +
                (f.mission.progress[v.task.lane] + v.task.gain) +
                '/3</span></span>'
              : '') +
            small(v.dealt ? 'Deal ' + v.dealt : v.task.remaining ? 'Task needed' : 'Blocked') +
            small(
              v.hp
                ? v.dealt >= f.enemy
                  ? 'Finish'
                  : 'Resolve ' + v.hp
                : '<strong class="fatal">Defeat</strong>',
            ),
        )
      }),
    ) +
    (f.condition ? small('Splinters · +5 damage taken · ' + f.condition + ' turns') : '') +
    (f.mode === 'siege'
      ? btn(
          'issue3',
          'Rally reserves · ' +
            f.reserve +
            ' left' +
            small(
              !f.reserve
                ? 'Spent'
                : 'Deal ' +
                    preview(f, 3).dealt +
                    ' · absorb hit' +
                    (ground.remaining ? ' · no task progress' : ' · stronger when hurt'),
            ),
          false,
          !f.reserve,
        )
      : '') +
    (protectedHit || blockedHit
      ? tip(
          (protectedHit ? 'Carapace' : 'Rogue') +
            ' blocks the attack.' +
            (ground.remaining ? ' Terrain still applies.' : ''),
        )
      : '') +
    (f.mode === 'war' ? small('Repeating a move outside its counter exposes the flank · +6 taken.') : '') +
    small(f.log || 'Resolve shows what you’ll have left. At zero we retreat.') +
    (f.mission
      ? small(f.mission.counts.flatMap((n, k) => (n ? [n + ' ' + g.troops[k]] : [])).join(' · ')) +
        (!ground.remaining ? small(grounds[f.at][3]) : '') +
        help(s, 11)
      : '') +
    (f.contract >= 0 && f.mission
      ? small(
          'Finish with 60+ resolve · ' +
            routes(f.at)
              .map((r, j) => r[1] + ' +4 ' + g.supplies[j])
              .join(' or '),
        )
      : '') +
    help(s, f.mode === 'siege' ? 5 : 2) +
    (f.calling >= 0
      ? small(
          callings[f.calling][0] +
            ' · ' +
            (f.calling === 2 && f.tripped
              ? f.last === 1
                ? 'Attack blocked this round'
                : 'Trick spent'
              : callings[f.calling][1]),
        )
      : '') +
    small(
      (fronts[f.lead]?.[0] ?? 'Chief') +
        ' · field strength ' +
        f.force +
        ' · guard ' +
        f.guard +
        (f.escort >= 0 ? ' · ' + variants[f.escort][0] : ''),
    ) +
    btn(
      'withdraw',
      'Withdraw to ' +
        places[f.at].name +
        small(f.mode === 'siege' ? 'The 45 Food is spent.' : 'Local victories are safe.'),
    )
  )
}
// Positions are landmarks on the four western and four eastern town paintings.
const landmarks = [
  ['Gate', 'Guild', 'Inn'],
  ['Ferry', 'Council'],
  ['Arena', 'Palace'],
  ['Belfry', 'Aviary', 'School'],
  ['Foundry', 'Guild', 'School'],
  ['Quarry', 'Council', 'School'],
  ['Caves', 'Beacon', 'Harbour'],
  ['Temple', 'Council', 'Return'],
]
const spots = [
  [
    [17, 67],
    [52, 18],
    [82, 58],
  ],
  [
    [23, 61],
    [80, 48],
  ],
  [
    [18, 68],
    [80, 41],
  ],
  [
    [16, 41],
    [83, 50],
    [47, 19],
  ],
  [
    [17, 63],
    [83, 57],
    [49, 22],
  ],
  [
    [16, 49],
    [83, 50],
    [49, 17],
  ],
  [
    [16, 55],
    [83, 22],
    [58, 59],
  ],
  [
    [17, 40],
    [83, 47],
    [50, 70],
  ],
]
export function districtMap(s: g.Tribe, i: number, view: number, closed: boolean) {
  const x = (i % 2) * 100,
    y = Math.floor((i % 4) / 2) * 100
  const buttons = landmarks[i]
    .map((name, j) => {
      const [left, top] = spots[i][j]
      const id = j === 2 && i === 7 ? 'visit6' : 'cityTab' + j
      return (
        '<button style="left:' +
        left +
        '%;top:' +
        top +
        '%" data-id="' +
        id +
        '" aria-pressed="' +
        (j === view) +
        '">' +
        name +
        '</button>'
      )
    })
    .join('')
  const town = places[i].name
  return (
    '<div class="townVisit">' +
    '<div class="townName">' +
    btn('worldMap', '← Map') +
    '<div><b>' +
    town +
    '</b>' +
    small(
      owner(s, i) +
        ' · ' +
        (s.world.cities[i].pact === 2 ? 'Governing ' + places[i].folk : relations[s.world.cities[i].pact]),
    ) +
    '</div></div>' +
    '<div class="landmarks ' +
    (i < 4 ? 'western' : 'eastern') +
    '" style="background-position:' +
    x +
    '% ' +
    y +
    '%" role="group" aria-label="' +
    town +
    ' destinations">' +
    (closed ? '' : buttons) +
    '</div></div>'
  )
}
function outing(i: number, view: number) {
  const verb =
    view === 0
      ? mode(i) === 'war'
        ? 'Warband'
        : 'Raid'
      : view === 1
        ? i === 1 || i === 2
          ? 'Tribal council'
          : 'Agreements'
        : i === 0
          ? 'Copper Kettle Inn'
          : i === 6
            ? 'Sea passage'
            : 'Training'
  return (
    '<div class="outing">' + (view === 2 && i === 0 ? verb : landmarks[i][view] + ' · ' + verb) + '</div>'
  )
}

export function city(s: g.Tribe, i: number, view: number, pending: number) {
  const w = s.world,
    c = w.cities[i],
    p = places[i],
    m = mode(i),
    next = Math.min(c.clears, 2),
    closed = locked(s, i)
  const back = districtMap(s, i, view, !!closed)
  if (closed)
    return (
      back +
      title('Route unavailable', p.site) +
      tip(closed) +
      action(
        i === 6
          ? s.front >= 8
            ? 'quay'
            : 'map'
          : i === 1
            ? 'tab0'
            : 'visit' + (i === 2 ? 1 : i === 7 ? 6 : 2),
        'Follow the route',
        i === 6
          ? s.front >= 8
            ? 'River quay'
            : 'Open the Old Gate first'
          : i === 1
            ? 'Kesh patrol'
            : places[i === 2 ? 1 : i === 7 ? 6 : 2].name,
      )
    )
  const top = back + outing(i, view) + (w.report && w.reportAt === i ? tip(w.report) : '')
  if (view === 2 && i === 0)
    return (
      top +
      tip(
        'The innkeeper rents us the cellar. His ledger lists us under pest control. We have decided to take it as a compliment.',
      ) +
      action('heroes', 'Meet heroes', 'Invite someone or assign a post') +
      action('cityTab1', 'Visit the guild', 'Bounties, permits and city agreements') +
      action('map', 'Go downstairs', 'Choose a floor for automatic patrol') +
      action('journal', 'Read the journal', 'Stories and decisions')
    )
  if (view === 2 && i === 6)
    return (
      top +
      action('quay', 'River voyages', 'Choose a destination and load the boat') +
      (w.crossing
        ? action('visit7', 'Sail to Ivara', 'Passage arranged')
        : c.clears < 3
          ? action('cityTab0', 'Clear the tidal caves', 'Win three local raids for passage')
          : btn(
              'cityChoice5',
              w.torch ? 'Use Otterby’s favour · sail free' : 'Book passage · 60 Food',
              false,
              !w.torch && s.stock[2] < 60,
            ))
    )
  if (view === 2) return top + schoolMenu(s, i)
  if (view === 1) return top + relationsPage(s, i, pending)
  const reason = blocked(s, i, m)
  const story =
    i === 0 && w.petition && s.front >= 8 && !w.charter
      ? action('cityTab1', 'Register the crew', 'Choose who speaks for the crew.', true)
      : i === 0 && !w.petition && s.front
        ? action('cityTab1', 'Collect the rat bounty', 'The guild has declined to pay us.', true)
        : i === 1 && c.clears === 3
          ? action('visit2', 'Follow the ferry crew', 'The road to Cragkin is open.')
          : i === 2 && c.clears === 3 && !w.fate
            ? action('cityTab1', 'Hear the king’s demand', 'Exile or execution', true)
            : i === 6 && !w.crossing && c.clears === 3
              ? btn(
                  'cityChoice5',
                  w.torch ? 'Call in the favour · sail free' : 'Sail to Veyra · 60 Food',
                  false,
                  !w.torch && s.stock[2] < 60,
                )
              : ''
  return (
    top +
    story +
    (i === 7 ? btn('visit6', '← Return to Saltwick · free') : '') +
    (i === 2 && c.clears < 3
      ? tip(
          [
            'The guard of Gormund, King under the Mountain, demands you bow.',
            'Gormund has risen. The sceptre is a warhammer.',
            'He drops the court accent. The last rush will break an unguarded line.',
          ][c.clears],
        )
      : '') +
    small(
      i === 6 && w.charter === 1
        ? 'Otterby squints. “Why is a respectable crew flying a publican’s flag?”'
        : i === 6 && w.charter === 2
          ? '“You sign for yourselves? Good.” Otterby slides the ship’s log across.'
          : p.story,
    ) +
    (i === 0
      ? small(
          'Patrol the dungeon to open raids at floors 7, 13 and 19. Each raid can clear the next boss for you.',
        )
      : '') +
    (!reason ? deployment(s, i, m) + line(s, i, m) : '') +
    title(p.site, c.clears + '/3 · ' + (m === 'raid' ? 'Raid' : 'Warband')) +
    (c.clears === 3 && m === 'war'
      ? action('cityTab1', 'Tribal council', relations[c.pact])
      : btn(
          'raid',
          (c.clears === 3
            ? jobs[contract(s, i)][0]
            : (m === 'war' ? 'Challenge · ' : 'Raid · ') + episodes[i][next]) +
            small(reason || 'Take command · patrol pauses'),
          false,
          !!reason,
        )) +
    (c.clears === 3 && m === 'raid' ? tip(jobs[contract(s, i)][1]) + help(s, 9) : '') +
    (reason && reason.startsWith('Assign') ? btn('tab1', 'Assign troops ›') : '') +
    (i === 0 ? action('map', 'Dungeon patrol', s.front + ' / 20 floors clear') : '') +
    (c.clears === 3 && m === 'raid' && !c.pact
      ? action('cityTab1', 'Choose trade or invasion', 'Decide the future of ' + p.name, true)
      : '') +
    (i === 6 && w.crossing ? btn('visit7', 'Cross the sea · Ivara ›') : '') +
    (w.escort >= 0
      ? action('companions', 'Escort · ' + variants[w.escort][0], 'Review expedition specialists')
      : '') +
    (s.front >= 3
      ? action(
          'teach',
          'Hearth calling · ' + (callings[s.world.calling]?.[0] ?? 'Open'),
          'Choose a specialist for this expedition',
        )
      : '') +
    help(s, i === 6 ? 7 : m === 'war' ? 3 : 1) +
    tales[i]
      .slice(0, c.clears)
      .map((t, k) => title('✓ ' + episodes[i][k], t))
      .join('')
  )
}
function relationsPage(s: g.Tribe, i: number, pending: number) {
  const w = s.world,
    c = w.cities[i],
    p = places[i]
  const confirm = (k: number, label: string, note: string) =>
    pending === k
      ? tip('Confirm your choice · ' + note) +
        group([btn('cityChoice' + k, 'Confirm · ' + label), btn('cancelPact', 'Cancel')])
      : action('consider' + k, label, note)
  let text = ''
  if (i === 0) {
    if (!w.petition)
      return (
        text +
        tip(
          'The guild pays for dead rats. It also pays for dead goblins. The clerk is struggling with a form that makes Pip both the claimant and the claim.',
        ) +
        (s.front
          ? group([
              btn('cityChoice6', 'Let the innkeeper collect · Gain 20 gold'),
              btn('cityChoice7', 'Claim in our own name · Gain 6 salvage'),
            ])
          : btn('tab0', 'Rescue Pip first'))
      )
    if (s.front >= 8)
      text += w.torch
        ? tip('Otterby owes the tribe passage.')
        : btn(
            'cityChoice10',
            'Help Otterby at Lock Nine · 80 Oak' + small('Mend her rudder for free passage later'),
            false,
            s.stock[1] < 80,
          )
    if (w.charter)
      text += small(
        w.charter === 1
          ? 'The innkeeper guarantees our debts. He has started counting the cutlery.'
          : 'The crew signs its own receipts.',
      )
    text += tip(w.petition === 1 ? 'The innkeeper claimed our pay.' : 'Pip has a receipt bearing his name.')
    if (!w.charter && s.front >= 8)
      text +=
        title('Register the crew', 'Who speaks for the boat crew?') +
        group([
          btn('cityChoice8', 'Inn surety · 50 gold and 50 off treaties'),
          btn('cityChoice9', 'Crew account · 35 Oak and +5 trade gold/min'),
        ])
  }
  if (i === 2 && c.clears === 3 && !w.fate)
    return (
      text +
      tip(tales[2][2]) +
      confirm(0, 'Grant exile', 'The guard follows him. More opposition in mountain sieges.') +
      confirm(1, 'Execute', 'The chiefs remember. Mountain trade costs 100 more gold.')
    )
  if (i === 1 || i === 2)
    return (
      text +
      (i === 2 && w.fate ? group([3, 4, 5].map((j) => btn('visit' + j, places[j].name))) : '') +
      (c.pact ? small('Hearth tribute · 1 ' + g.supplies[p.goods] + ' per minute') : '') +
      tip(
        !c.pact
          ? 'Win the three challenges to unite the tribe.'
          : i === 1
            ? 'The ferry crew has opened the Crownspine.'
            : w.fate === 1
              ? 'Gormund went into exile. His guard stalks the passes.'
              : 'The king is dead. Three mountain cities insist on a surety.',
      )
    )
  if (c.clears < 3) return text + action('cityTab0', 'Complete the local raids', c.clears + ' / 3 won')
  if (!c.pact) {
    text += small(
      'Trade and invasion are permanent alternatives. Only an invasion victory changes ownership.',
    )
    const cost = tradeCost(s, i),
      why = blocked(s, i, 'siege')
    text +=
      (s.gold >= cost
        ? confirm(
            2,
            'Sign trade pact',
            cost +
              ' gold · earn ' +
              (witness(s) ? 40 : 35) +
              ' gold and 1 ' +
              g.supplies[p.goods] +
              ' every minute. Permanent.',
          )
        : small('Trade requires ' + cost + ' gold')) +
      (why
        ? tip('Invasion · ' + why) +
          (why.startsWith('Assign')
            ? btn('tab1', 'Reinforce the warband')
            : why.startsWith('Pack')
              ? btn('food', 'Visit the fishers')
              : '')
        : deployment(s, i, 'siege') +
          line(s, i, 'siege') +
          confirm(
            11,
            'Invade',
            'Spend 45 Food. Victory permanently absorbs the city. Collect 3 ' +
              g.supplies[p.goods] +
              ' or 8 salvage per minute.',
          )) +
      help(s, 4)
  } else
    text +=
      tip(
        'Each minute · ' +
          (c.pact === 2 && c.progress === 6 ? '10 gold + ' : '') +
          (c.pact === 1
            ? (witness(s) ? 40 : 35) + ' gold + 1 ' + g.supplies[p.goods]
            : c.policy
              ? '8 salvage'
              : '3 ' + g.supplies[p.goods]),
      ) +
      (c.pact === 2 ? btn('cityChoice4', c.policy ? 'Restore production' : 'Collect salvage instead') : '') +
      (i >= 3 && i <= 5 ? action('cityTab2', 'Visit ' + project[i - 3], c.progress + ' / 6 projects') : '')
  return text
}
