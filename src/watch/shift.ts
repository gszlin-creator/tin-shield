export const kits = [
  {
    name: 'Trail',
    trait: 'Sturdy',
    detail: '12 HP and a battered tin shield.',
    hp: 12,
    light: 3,
    power: 0,
  },
  {
    name: 'Fen’s torch',
    trait: 'Guiding light',
    detail: 'Carry 4 light and start with oil. 10 HP.',
    hp: 10,
    light: 4,
    power: 0,
  },
  {
    name: 'Saff’s collar',
    trait: 'Sunburst',
    detail: 'Counters deal 2 extra damage. 14 HP.',
    hp: 14,
    light: 3,
    power: 2,
  },
]
export const foes = {
  rat: { name: 'Bilge rat', hp: 7, moves: [2, 4, 1], art: 0 },
  mimic: { name: 'Crate mimic', hp: 11, moves: [4, 1, 5], art: 3 },
  eel: { name: 'Sump eel', hp: 15, moves: [5, 2, 6, 1], art: 4 },
}
export type Enemy = keyof typeof foes
export type Stage =
  'inn' | 'signal' | 'fork' | 'latch' | 'fight' | 'landing' | 'fen' | 'lamp' | 'return' | 'down'
export interface Shift {
  stage: Stage
  kit: number
  hp: number
  light: number
  oil: number
  cleared: number
  rescued: number
  found: number
  enemy: Enemy
  life: number
  turn: number
  charged: boolean
  log: string[]
}
export const key = 'tin-shield-last-shift-v1'
export function fresh(): Shift {
  return {
    stage: 'inn',
    kit: 0,
    hp: 12,
    light: 3,
    oil: 0,
    cleared: 0,
    rescued: 0,
    found: 0,
    enemy: 'rat',
    life: 0,
    turn: 0,
    charged: false,
    log: [],
  }
}
export function read(raw: string | null): Shift {
  try {
    const s = JSON.parse(raw || 'null')
    if (
      s &&
      Number.isInteger(s.kit) &&
      kits[s.kit] &&
      [0, 1, 2].includes(s.rescued) &&
      [0, 1, 2].includes(s.found) &&
      Object.hasOwn(foes, s.enemy) &&
      ['inn', 'signal', 'fork', 'latch', 'fight', 'landing', 'fen', 'lamp', 'return', 'down'].includes(
        s.stage,
      ) &&
      Object.keys(fresh()).every((k) => typeof s[k] === typeof fresh()[k as keyof Shift]) &&
      ['hp', 'life', 'turn', 'light', 'oil', 'cleared'].every(
        (k) => Number.isSafeInteger(s[k]) && s[k] >= 0,
      ) &&
      Array.isArray(s.log) &&
      s.log.every((v: unknown) => typeof v === 'string')
    )
      return s
  } catch {
    /* An incomplete local save cannot resume. */
  }
  return fresh()
}
export const unlocked = (s: Shift) => s.rescued
export const atHome = (s: Shift) => s.stage === 'inn' || s.stage === 'return'
export function equip(s: Shift, n: number) {
  if (!atHome(s) || !kits[n] || n > unlocked(s)) return
  s.kit = n
  s.hp = kits[n].hp
  s.light = kits[n].light
  s.oil = n === 1 ? 1 : 0
}
function fight(s: Shift, enemy: Enemy) {
  s.enemy = enemy
  s.life = foes[enemy].hp
  s.turn = 0
  s.charged = false
  s.stage = 'fight'
}
export function damage(s: Shift) {
  const f = foes[s.enemy]
  return f.moves[s.turn % f.moves.length] + Math.min(2, Math.floor(s.cleared / 2))
}
export function strength(s: Shift) {
  return s.charged ? 6 + kits[s.kit].power : 3
}
export interface Story {
  place: string
  title: string
  text: string
  choices: Choice[]
}
type Choice = { label: string; hint: string; run: () => void }
export function story(
  s: Shift,
  bonus = { guard: 0, health: 0, counter: kits[s.kit].power },
  channelOpen = true,
): Story {
  const kit = { ...kits[s.kit], hp: kits[s.kit].hp + bonus.health, power: bonus.counter },
    enemy = foes[s.enemy]
  const choice = (label: string, hint: string, run: () => void) => ({ label, hint, run })
  const page = (place: string, title: string, text: string, ...choices: Choice[]) => ({
    place,
    title,
    text,
    choices,
  })
  function note(line: string) {
    s.log = [line, ...s.log].slice(0, 30)
  }
  function finish() {
    s.stage = 'return'
    s.cleared++
    s.rescued = Math.max(s.rescued, s.found)
    equip(s, s.kit)
    note(
      'Shift ' +
        s.cleared +
        ' · ' +
        (s.found === 2 ? 'Both lamps burn at the inn.' : 'The dry stair is lit.'),
    )
  }
  const home = choice(
    'Return to the inn',
    s.found > s.rescued ? 'Unlock ' + kits[s.found].name : 'Rest to full HP',
    finish,
  )
  const refill = () => {
    const gain = Math.min(5, kit.hp - s.hp)
    s.oil--
    s.hp += gain
    note('Warmed up by the lamp · +' + gain + ' HP')
  }
  const heal = choice('Burn oil', 'Use 1 oil · Recover ' + Math.min(5, kit.hp - s.hp) + ' HP', refill)
  const canHeal = s.oil > 0 && s.hp < kit.hp
  const leave = choice(
    s.cleared ? 'Take another shift' : 'Go below',
    s.rescued === 2
      ? 'Patrol the Cellars · Full supplies'
      : s.rescued
        ? 'Follow the second signal'
        : 'Find Fen in the Drowned Cellars',
    () => {
      s.found = 0
      s.enemy = 'rat'
      s.life = 0
      s.turn = 0
      s.charged = false
      s.stage = 'signal'
      note('Shift ' + (s.cleared + 1) + ' · Left the inn with ' + kit.name + '.')
    },
  )
  const knock = choice('Knock three times', 'Listen for an answer', () => {
    s.stage = 'fork'
    note('Three knocks echoed from the sluice.')
  })
  const safe = () => {
    s.stage = 'landing'
  }
  switch (s.stage) {
    case 'inn':
      return page(
        'The Copper Kettle',
        'The last shift',
        'Fen went down to light the cellar lamps. The evening bell rang an hour ago. His soup is still on the stove.',
        leave,
      )
    case 'signal':
      return page(
        'Cellar gate',
        'A hollow sound',
        'Pip stays by the rope. “Three knocks on your shield mean you’re here. Wait for three back.”',
        knock,
      )
    case 'fork':
      return page(
        'Wet Stairs',
        'Three knocks back',
        'The sound carries up through a broken grate. A high passage skirts the flood.',
        choice(
          'Take the dry stair',
          s.rescued ? 'Fen’s shortcut · Free · +1 oil' : 'Spend 1 light · +1 oil',
          () => {
            if (!s.rescued) s.light--
            s.oil++
            s.stage = 'latch'
            note('Found lamp oil on the dry stair.')
          },
        ),
        choice('Wade through', 'Keep your light · Face a bilge rat', () => {
          fight(s, 'rat')
          note('A rat sprang from the flood.')
        }),
      )
    case 'latch':
      return page(
        'The sluice',
        'Hold the latch',
        'Pip hooks the latch from the landing. A rat leaps from behind the oil crate.',
        choice('Cover Pip', 'Lose 2 HP · Open the latch now', () => {
          s.hp -= 2
          note('Pip slipped the latch under cover.')
          safe()
        }),
        choice('Drive it off', 'Fight the rat · Salvage 1 extra oil', () => {
          s.oil++
          fight(s, 'rat')
          note('Pulled another flask from the crate.')
        }),
      )
    case 'landing':
      return page(
        'Pump room',
        'Something in the crates',
        'There’s a lamp on the other side. One of the crates is breathing.',
        choice('Light the side door', 'Spend 2 light · Avoid the mimic', () => {
          s.light -= 2
          s.stage = 'fen'
          note('Took the side door.')
        }),
        choice('Open the crate', 'Fight a mimic · Keep your light', () => fight(s, 'mimic')),
        ...(canHeal ? [heal] : []),
      )
    case 'fight': {
      const hit = damage(s),
        power = s.charged ? 6 + bonus.counter : 3,
        loss = s.life <= power ? 0 : hit
      const guard = Math.max(0, hit - 5 - bonus.guard)
      const cost = (amount: number) => (amount >= s.hp ? 'Knocked out' : 'Lose ' + amount + ' HP')
      function resolve(block: boolean) {
        const taken = block ? guard : loss
        const dealt = block ? 0 : Math.min(power, s.life)
        s.hp = Math.max(0, s.hp - taken)
        s.life -= dealt
        s.charged = block
        s.turn++
        note(
          (block ? 'Braced' : dealt + ' damage dealt') + ' · ' + (taken ? taken + ' HP lost' : 'No HP lost'),
        )
        if (!s.hp) {
          s.stage = 'down'
          note('Pip hauled you clear. Lost the oil.')
          s.oil = 0
        } else if (!s.life) {
          note(enemy.name + ' defeated.')
          if (s.enemy === 'eel') {
            s.stage = 'lamp'
            s.found = 2
            note(s.rescued < 2 ? 'Found Saff below the lamp.' : 'Cleared the channel.')
          } else if (s.enemy === 'mimic') s.stage = 'fen'
          else safe()
        }
      }
      return page(
        s.enemy === 'rat' ? 'Wet Stairs' : s.enemy === 'eel' ? 'Lower channel' : 'Pump room',
        enemy.name,
        'Incoming · ' +
          hit +
          ' damage. ' +
          (s.charged
            ? 'Your counter is ready.'
            : 'Brace to absorb up to ' + (5 + bonus.guard) + ' and charge a counter.'),
        choice(
          s.charged ? 'Counter' : 'Strike',
          power + ' damage · ' + (loss ? cost(loss) : 'Finishing blow'),
          () => resolve(false),
        ),
        ...(s.charged
          ? []
          : [
              choice(
                'Brace',
                (guard ? cost(guard) : 'Block all damage') + ' · Charge ' + (6 + kit.power) + ' damage',
                () => resolve(true),
              ),
            ]),
        ...(canHeal ? [heal] : []),
      )
    }
    case 'down':
      return page(
        'Safe landing',
        'Back on your feet',
        'Pip has the rope. You can try again with full health. Anyone already rescued stays safe.',
        choice('Try again', 'Restart this fight · No oil', () => {
          s.hp = kit.hp
          fight(s, s.enemy)
        }),
        ...(s.found ? [home] : []),
      )
    case 'fen':
      return page(
        'Lamplighter’s nook',
        s.rescued ? 'The chalk mark' : 'Fen is safe',
        s.rescued
          ? 'Fen’s chalk arrow points down to the water.'
          : '“I gave my oil to the little one below.” Fen grips the rope. Pip pulls him up to safety.',
        choice(
          'Check the waterline',
          s.light ? 'A second light flickers below' : 'No light left · Follow the chalk home',
          () => {
            s.found = 1
            s.stage = 'lamp'
            note(s.rescued ? 'Reached Fen’s mark.' : 'Sent Fen up the rope.')
          },
        ),
      )
    case 'lamp': {
      const won = s.enemy === 'eel' && s.life === 0 && s.found === 2
      if (won)
        return page(
          'Lower channel',
          s.rescued === 2 ? 'The channel is clear' : 'A very small keeper',
          s.rescued === 2
            ? 'You leave a new lamp at the bend. Two taps from above. Time for supper.'
            : 'A soot-black kitten sits in an old watch helm. Her collar reads Saff. She rides home on your shoulder.',
          home,
        )
      return page(
        'Lower channel',
        'The second lamp',
        !channelOpen
          ? 'Take Fen home and defeat the Cellar King to open the lower gate.'
          : s.light
            ? s.rescued === 2
              ? 'A new eel has nested by the channel lamp. Clear the water for the next watch.'
              : 'An eel coils around a lantern. Something behind it scratches at the stone.'
            : 'Your lamp goes out. Fen has marked a shortcut for next time.',
        ...(s.light && channelOpen
          ? [
              choice('Follow the glow', 'Spend 1 light · Face a sump eel', () => {
                s.light--
                fight(s, 'eel')
              }),
            ]
          : []),
        home,
        ...(canHeal && s.light ? [heal] : []),
      )
    }
    case 'return':
      return page(
        'The Copper Kettle',
        s.rescued === 2 ? 'Two seats by the fire' : 'The stair stays lit',
        s.rescued === 2
          ? 'Saff is asleep in your old pack. Her little collar joins the hoard. The tribe gains 6 HP and 1 power.'
          : 'Fen lights the stair for every shift to come. His torch joins the hoard. The tribe gains 6 HP, 1 power and 1 armour.',
        ...(channelOpen ? [leave] : []),
      )
  }
}
