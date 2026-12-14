import type { ClassId } from './classes'
import type { ArchetypeId } from './personalities'
import type { SpeciesId } from './species'
import type { WeatherId } from './weather'

/**
 * Traits are data. A quirk or injury is a list of effects on named channels,
 * with optional conditions. The sim reads channels through `src/sim/traits.ts`
 * and never checks a trait id by name. See docs/HERO-STORIES.md.
 */
export type Channel =
  /** Multiplies this hero's power (self) or the party's (party). */
  | 'power'
  /** Flat strike or guard on the hero. */
  | 'strike'
  | 'guard'
  /** Multiplies strike that comes from kit. */
  | 'kitStrike'
  /** Flat grit. Grit lowers the chance of a lasting hurt and sets a morale floor. */
  | 'grit'
  | 'threat'
  | 'loot'
  /** Chance of a kit drop on a cleared floor. */
  | 'kitDrop'
  /** Chance (added) of one extra pile from the floor's drop table. */
  | 'extraPile'
  | 'floorTime'
  | 'returnTime'
  | 'courierTime'
  /** Damage taken. Scope 'others' protects partymates, not the holder. */
  | 'injuryTaken'
  | 'lastingChance'
  /** Added to the hero's retreat tolerance. Higher stays longer. */
  | 'tolerance'
  | 'moraleLoss'
  /** Morale added to the party when they get home. */
  | 'homeMorale'
  /** Above zero, this hero takes the floor's first bruise instead of the frailest. */
  | 'bruiseFirst'
  /** Rest time at home. */
  | 'rest'
  /** Experience from floors. */
  | 'xp'
  /** Chance (added) that a cleared floor uses no food. */
  | 'foodSave'
  /** Share of the haul kept on a retreat. */
  | 'retreatKeep'

export interface Condition {
  floorMin?: number
  floorMax?: number
  floors?: number[]
  night?: boolean
  weather?: WeatherId[]
  /** The hurt hero's hp share is below this. Only for injuryTaken. */
  victimHpBelow?: number
}

export interface Effect {
  channel: Channel
  /** Multiplier, 1.08 is +8%. */
  mul?: number
  /** Flat amount, for flat channels. */
  add?: number
  /** self: the holder. party: the whole party, once however many hold it. others: partymates, not the holder. */
  scope: 'self' | 'party' | 'others'
  when?: Condition
}

export type Rarity = 'common' | 'uncommon' | 'rare'

/** hero.record counters an earn rule can ask for. */
export type RecordKey =
  | 'clears'
  | 'retreats'
  | 'firstDoor'
  | 'shallow'
  | 'traps'
  | 'hungry'
  | 'kit'
  | 'kings'
  /** Floors cleared at night. */
  | 'night'
  /** Floors cleared in rain, fog, snow or storm. */
  | 'storm'
  /** Floors cleared below the King. */
  | 'under'
  /** Runs home. */
  | 'runs'
  /** Runners that reached their party. */
  | 'runners'
  /** Times they survived under a tenth of their heart. */
  | 'close'
  /** Flares they spoke for that went unanswered. */
  | 'copes'

/** When an earn rule is checked. */
export type EarnOn = 'clear' | 'retreat' | 'injury' | 'home' | 'death'

/**
 * Checked on the event in `on` (a floor clear when left out). archetype,
 * species and classId are alternatives: matching any one of the lists that
 * are given is enough. `hungry` and `lowMorale` look at the moment itself.
 */
export interface EarnRule {
  on?: EarnOn
  need?: Partial<Record<RecordKey, number>>
  archetype?: ArchetypeId[]
  species?: SpeciesId[]
  classId?: ClassId[]
  /** Only on these floors. */
  floors?: number[]
  boss?: boolean
  /** Only when the party came home without a meal. */
  unfed?: boolean
  /** Only when the hero's morale is below this. */
  moraleBelow?: number
  /** Much likelier (×1 rather than ×0.3) when the one who died was a friend. */
  bonded?: boolean
  p: number
}

/**
 * How a flaw turns into a virtue: after this many game days on which the hero
 * came home from a run (a run that beat the King, if boss is set). Paced by
 * days, not floors, so it does not race when parties delve faster.
 */
export interface Turning {
  to: QuirkId
  days: number
  boss?: boolean
}

export type QuirkId =
  | 'ratwise'
  | 'packrat'
  | 'lockear'
  | 'kinguard'
  | 'brightkettle'
  | 'shinyeye'
  | 'crownbitter'
  | 'doorfirst'
  | 'nighteyed'
  | 'weatherworn'
  | 'sloweater'
  | 'stairsure'
  | 'ledgerminded'
  | 'quickmend'
  | 'nosefordamp'
  | 'stonepatient'
  | 'cooksfriend'
  | 'runnersfav'
  | 'steadyhands'
  | 'lampkeeper'
  | 'wallatback'
  | 'scavenger'
  | 'lanternsworn'
  | 'kingbreaker'
  | 'understreet'
  // Flaws.
  | 'ratshy'
  | 'stairsick'
  | 'lightsleeper'
  | 'hoarder'
  | 'glorysick'
  | 'grieving'
  | 'jumpy'
  | 'bittertongue'
  | 'haunted'

export interface QuirkDef {
  id: QuirkId
  name: string
  text: string
  rarity: Rarity
  /** A flaw costs the hero; most turn into a virtue in time. */
  flaw?: boolean
  effects: Effect[]
  /** Left out for a quirk that only comes from a flaw turning. */
  earn?: EarnRule
  becomes?: Turning
}

const SHALLOW = [1, 2, 3, 4]
const TRAP_FLOORS = [3, 7, 8]
const DEEP = { floorMin: 5 }
const UNDER = { floorMin: 6 }
const BAD_WEATHER: WeatherId[] = ['rain', 'fog', 'snow', 'storm']

export const QUIRKS: Record<QuirkId, QuirkDef> = {
  ratwise: {
    id: 'ratwise',
    name: 'Rat-wise',
    text: 'Reads vermin the way others read weather. A little more loot on the first four floors.',
    rarity: 'common',
    effects: [{ channel: 'loot', mul: 1.12, scope: 'party', when: { floors: SHALLOW } }],
    earn: { need: { shallow: 20 }, floors: [1, 2], p: 0.08 },
  },
  packrat: {
    id: 'packrat',
    name: 'Pack-rat',
    text: 'Pockets an extra trinket, and sometimes the trap it sat on.',
    rarity: 'common',
    effects: [{ channel: 'extraPile', add: 0.15, scope: 'party' }],
    earn: { need: { clears: 10 }, archetype: ['greedy'], species: ['corvi'], p: 0.25 },
  },
  lockear: {
    id: 'lockear',
    name: 'Lock-ear',
    text: 'Hears mechanisms in the walls. Fewer nasty surprises where the traps are, and a slower step there.',
    rarity: 'uncommon',
    effects: [
      { channel: 'threat', mul: 0.88, scope: 'party', when: { floors: TRAP_FLOORS } },
      { channel: 'floorTime', mul: 1.05, scope: 'party', when: { floors: TRAP_FLOORS } },
    ],
    earn: { need: { traps: 4 }, archetype: ['tinkerer'], classId: ['scout'], p: 0.3 },
  },
  kinguard: {
    id: 'kinguard',
    name: 'Kin-guard',
    text: 'Steps in front of a hurt friend without making a speech about it.',
    rarity: 'uncommon',
    effects: [{ channel: 'injuryTaken', mul: 0.75, scope: 'others', when: { victimHpBelow: 0.5 } }],
    earn: { need: { clears: 6 }, archetype: ['loyal'], classId: ['warden'], p: 0.15 },
  },
  brightkettle: {
    id: 'brightkettle',
    name: 'Bright kettle',
    text: 'Keeps the party talking. Morale sags more slowly, and the walk home is warmer.',
    rarity: 'common',
    effects: [
      { channel: 'moraleLoss', mul: 0.85, scope: 'party' },
      { channel: 'homeMorale', add: 2, scope: 'party' },
    ],
    earn: { need: { hungry: 3 }, archetype: ['sunny'], species: ['burrowkin'], p: 0.35 },
  },
  shinyeye: {
    id: 'shinyeye',
    name: 'Shiny-eye',
    text: 'Notices glints, so more kit turns up. Wanders toward them, and gets bitten for it.',
    rarity: 'uncommon',
    effects: [
      { channel: 'kitDrop', mul: 1.5, scope: 'party' },
      { channel: 'injuryTaken', mul: 1.1, scope: 'self' },
    ],
    earn: { need: { kit: 2 }, archetype: ['greedy'], species: ['corvi'], p: 0.3 },
  },
  crownbitter: {
    id: 'crownbitter',
    name: 'Crown-bitter',
    text: 'Has seen the thing in the crown. Fights harder below it, and calls the turn sooner there.',
    rarity: 'rare',
    effects: [
      { channel: 'power', mul: 1.12, scope: 'self', when: DEEP },
      { channel: 'tolerance', add: -0.03, scope: 'self', when: DEEP },
    ],
    earn: { boss: true, p: 0.05 },
  },
  doorfirst: {
    id: 'doorfirst',
    name: 'Door-first',
    text: 'Is through the doorway before the plan is finished. Takes the first knock, and the party moves faster.',
    rarity: 'common',
    effects: [
      { channel: 'bruiseFirst', add: 1, scope: 'self' },
      { channel: 'floorTime', mul: 0.97, scope: 'party' },
    ],
    earn: { need: { firstDoor: 12 }, p: 0.12 },
  },
  nighteyed: {
    id: 'nighteyed',
    name: 'Night-eyed',
    text: 'The dark after sundown does not bother them. The party feels it less too.',
    rarity: 'common',
    effects: [{ channel: 'threat', mul: 0.93, scope: 'party', when: { night: true } }],
    earn: { need: { night: 8 }, p: 0.15 },
  },
  weatherworn: {
    id: 'weatherworn',
    name: 'Weatherworn',
    text: 'Rain, fog, snow, storm: all the same once you are under the street.',
    rarity: 'common',
    effects: [{ channel: 'threat', mul: 0.95, scope: 'party', when: { weather: BAD_WEATHER } }],
    earn: { need: { storm: 6 }, p: 0.15 },
  },
  sloweater: {
    id: 'sloweater',
    name: 'Slow eater',
    text: 'Makes a meal last two floors. Teaches the others, grudgingly.',
    rarity: 'common',
    effects: [{ channel: 'foodSave', add: 0.2, scope: 'party' }],
    earn: { need: { hungry: 4 }, p: 0.12 },
  },
  stairsure: {
    id: 'stairsure',
    name: 'Stair-sure',
    text: 'Knows every step home by feel. The walk back is quicker.',
    rarity: 'common',
    effects: [{ channel: 'returnTime', mul: 0.85, scope: 'party' }],
    earn: { on: 'home', need: { runs: 20 }, p: 0.06 },
  },
  ledgerminded: {
    id: 'ledgerminded',
    name: 'Ledger-minded',
    text: 'Counts the purse twice and somehow it is fuller the second time.',
    rarity: 'common',
    effects: [{ channel: 'loot', mul: 1.04, scope: 'party' }],
    earn: { on: 'home', need: { runs: 10 }, species: ['human'], archetype: ['greedy'], p: 0.25 },
  },
  quickmend: {
    id: 'quickmend',
    name: 'Quick to mend',
    text: 'Sleeps like a stone and wakes up healed.',
    rarity: 'common',
    effects: [{ channel: 'rest', mul: 0.85, scope: 'self' }],
    earn: { on: 'home', need: { runs: 15 }, p: 0.2 },
  },
  nosefordamp: {
    id: 'nosefordamp',
    name: 'Nose for damp',
    text: 'Smells the slime and the flooded stacks before they arrive.',
    rarity: 'common',
    effects: [{ channel: 'threat', mul: 0.95, scope: 'party', when: { floors: [2, 4] } }],
    earn: { need: { clears: 8 }, species: ['mirefolk'], p: 0.35 },
  },
  stonepatient: {
    id: 'stonepatient',
    name: 'Stone-patient',
    text: 'Will wait out anything. Holds the line longer when a floor turns ugly.',
    rarity: 'common',
    effects: [
      { channel: 'tolerance', add: 0.05, scope: 'self' },
    ],
    earn: { need: { clears: 8 }, species: ['stonebound'], p: 0.35 },
  },
  cooksfriend: {
    id: 'cooksfriend',
    name: 'Cook’s friend',
    text: 'Knows the tavern cook by name. The party comes home to a warmer welcome.',
    rarity: 'common',
    effects: [{ channel: 'homeMorale', add: 4, scope: 'party' }],
    earn: { on: 'home', need: { runs: 8 }, species: ['burrowkin'], archetype: ['sunny'], p: 0.3 },
  },
  runnersfav: {
    id: 'runnersfav',
    name: 'Runner’s favourite',
    text: 'The runners like them. Carts and runners find this party faster.',
    rarity: 'common',
    effects: [{ channel: 'courierTime', mul: 0.85, scope: 'party' }],
    earn: { need: { runners: 4 }, p: 0.3 },
  },
  steadyhands: {
    id: 'steadyhands',
    name: 'Steady hands',
    text: 'Has been close to the end and kept their head. Lasting hurts come rarely; night shakes them a little.',
    rarity: 'uncommon',
    effects: [
      { channel: 'lastingChance', mul: 0.6, scope: 'self' },
      { channel: 'strike', add: -1, scope: 'self', when: { night: true } },
    ],
    earn: { need: { close: 3 }, p: 0.35 },
  },
  lampkeeper: {
    id: 'lampkeeper',
    name: 'Lamp-keeper',
    text: 'Trims the wick when nobody comes. Spirits hold; the pace slows.',
    rarity: 'uncommon',
    effects: [
      { channel: 'moraleLoss', mul: 0.7, scope: 'party' },
      { channel: 'floorTime', mul: 1.04, scope: 'party' },
    ],
    earn: { need: { copes: 4 }, p: 0.35 },
  },
  wallatback: {
    id: 'wallatback',
    name: 'Wall-at-back',
    text: 'Fights with a wall behind them, and gets hurt less for it.',
    rarity: 'uncommon',
    effects: [
      { channel: 'injuryTaken', mul: 0.8, scope: 'self' },
    ],
    earn: { need: { clears: 15 }, classId: ['warden'], p: 0.2 },
  },
  scavenger: {
    id: 'scavenger',
    name: 'Scavenger’s eye',
    text: 'Grabs the best of it on the way out. A retreat keeps more of the haul.',
    rarity: 'uncommon',
    effects: [{ channel: 'retreatKeep', mul: 1.2, scope: 'party' }],
    earn: { on: 'retreat', need: { retreats: 4 }, p: 0.35 },
  },
  lanternsworn: {
    id: 'lanternsworn',
    name: 'Lantern-sworn',
    text: 'Carries a lantern for someone who did not come home. Fights a little harder for it.',
    rarity: 'rare',
    effects: [
      { channel: 'power', mul: 1.06, scope: 'self' },
      { channel: 'moraleLoss', mul: 0.6, scope: 'self' },
    ],
  },
  kingbreaker: {
    id: 'kingbreaker',
    name: 'Kingbreaker',
    text: 'Has stood over the King. Stronger on the throne floor, and learns faster for it.',
    rarity: 'rare',
    effects: [
      { channel: 'power', mul: 1.12, scope: 'self', when: { floors: [5] } },
      { channel: 'xp', mul: 1.1, scope: 'self' },
    ],
    earn: { boss: true, need: { kings: 2 }, p: 0.04 },
  },
  understreet: {
    id: 'understreet',
    name: 'Understreet-born',
    text: 'More at home below the King than above. Bored, and careless, on the shallow stairs.',
    rarity: 'rare',
    effects: [
      { channel: 'threat', mul: 0.92, scope: 'party', when: UNDER },
      { channel: 'threat', mul: 1.06, scope: 'party', when: { floors: [1, 2] } },
    ],
    earn: { need: { under: 15 }, floors: [6, 7, 8], p: 0.3 },
  },

  ratshy: {
    id: 'ratshy',
    name: 'Rat-shy',
    text: 'Got bitten badly on the shallow stairs and flinches there now. A few days of runs will cure it.',
    rarity: 'common',
    flaw: true,
    effects: [{ channel: 'power', mul: 0.94, scope: 'self', when: { floors: [1, 2] } }],
    earn: { on: 'injury', floors: [1, 2], p: 0.5 },
    becomes: { to: 'ratwise', days: 3 },
  },
  stairsick: {
    id: 'stairsick',
    name: 'Stair-sick',
    text: 'Has turned back too often and expects to again. Time on the stairs will settle it.',
    rarity: 'common',
    flaw: true,
    effects: [{ channel: 'tolerance', add: -0.08, scope: 'self' }],
    earn: { on: 'retreat', need: { retreats: 3 }, p: 0.08 },
    becomes: { to: 'stairsure', days: 4 },
  },
  lightsleeper: {
    id: 'lightsleeper',
    name: 'Light sleeper',
    text: 'Came home hungry too often and sleeps badly now. Rest takes longer, for a while.',
    rarity: 'common',
    flaw: true,
    effects: [{ channel: 'rest', mul: 1.2, scope: 'self' }],
    earn: { on: 'home', unfed: true, need: { runs: 4 }, p: 0.2 },
    becomes: { to: 'quickmend', days: 3 },
  },
  hoarder: {
    id: 'hoarder',
    name: 'Hoarder',
    text: 'A little of every haul goes missing. It turns up later, mostly.',
    rarity: 'common',
    flaw: true,
    effects: [
      { channel: 'loot', mul: 0.95, scope: 'party' },
      { channel: 'extraPile', add: 0.05, scope: 'party' },
    ],
    earn: { on: 'home', need: { runs: 20 }, archetype: ['greedy'], p: 0.15 },
  },
  glorysick: {
    id: 'glorysick',
    name: 'Glory-sick',
    text: 'Wants the King badly. Stays too long below it. Beating the King on two different days would cure it.',
    rarity: 'uncommon',
    flaw: true,
    effects: [{ channel: 'tolerance', add: 0.1, scope: 'self', when: DEEP }],
    earn: { on: 'retreat', archetype: ['glory'], floors: [4, 5], p: 0.4 },
    becomes: { to: 'kingbreaker', days: 2, boss: true },
  },
  grieving: {
    id: 'grieving',
    name: 'Grieving',
    text: 'Lost a friend in the Cellars. Heavier in the step. In time, they will carry a lantern for them.',
    rarity: 'uncommon',
    flaw: true,
    effects: [
      { channel: 'power', mul: 0.95, scope: 'self' },
      { channel: 'moraleLoss', mul: 1.3, scope: 'self' },
    ],
    earn: { on: 'death', bonded: true, p: 1 },
    becomes: { to: 'lanternsworn', days: 5 },
  },
  jumpy: {
    id: 'jumpy',
    name: 'Jumpy',
    text: 'Moves first and thinks later since that last hurt. A touch quicker, much easier to hit, and drops things.',
    rarity: 'common',
    flaw: true,
    effects: [
      { channel: 'floorTime', mul: 0.98, scope: 'party' },
      { channel: 'injuryTaken', mul: 1.25, scope: 'self' },
      { channel: 'lastingChance', mul: 1.2, scope: 'self' },
      { channel: 'loot', mul: 0.97, scope: 'party' },
    ],
    earn: { on: 'injury', archetype: ['hothead', 'bold'], p: 0.4 },
    becomes: { to: 'doorfirst', days: 3 },
  },
  bittertongue: {
    id: 'bittertongue',
    name: 'Bitter tongue',
    text: 'Has had a rough stretch and says so. The walk home is gloomier, until it passes.',
    rarity: 'common',
    flaw: true,
    effects: [{ channel: 'homeMorale', add: -3, scope: 'party' }],
    earn: { on: 'home', moraleBelow: 20, p: 0.3 },
    becomes: { to: 'brightkettle', days: 3 },
  },
  haunted: {
    id: 'haunted',
    name: 'Haunted',
    text: 'Saw the empty armour at the Old Gate move. Turns back sooner at night.',
    rarity: 'uncommon',
    flaw: true,
    effects: [{ channel: 'tolerance', add: -0.1, scope: 'self', when: { night: true } }],
    earn: { on: 'retreat', floors: [8], p: 0.08 },
  },
}

export const QUIRK_IDS = Object.keys(QUIRKS) as QuirkId[]

export type InjuryId = 'limp' | 'cough' | 'grip' | 'ear' | 'ribs' | 'eye' | 'burn' | 'terrors'

export interface InjuryDef {
  id: InjuryId
  name: string
  text: string
  effects: Effect[]
}

/** Every lasting hurt also costs a point of grit, so the next hurt comes easier. */
const HURT_GRIT: Effect = { channel: 'grit', add: -1, scope: 'self' }

export const INJURIES: Record<InjuryId, InjuryDef> = {
  limp: {
    id: 'limp',
    name: 'Limping',
    text: 'The wet stairs took a knee. The march home takes longer.',
    effects: [HURT_GRIT, { channel: 'returnTime', mul: 1.3, scope: 'party' }, { channel: 'floorTime', mul: 1.04, scope: 'party' }],
  },
  cough: {
    id: 'cough',
    name: 'Damp cough',
    text: 'The lungs remember the cellars. Spirits sink faster, and wet days are worse.',
    effects: [
      HURT_GRIT,
      { channel: 'moraleLoss', mul: 1.4, scope: 'self' },
      { channel: 'power', mul: 0.95, scope: 'self', when: { weather: ['rain', 'fog'] } },
    ],
  },
  grip: {
    id: 'grip',
    name: 'Shaky grip',
    text: 'A bite through the glove. The blade sits a little wrong.',
    effects: [HURT_GRIT, { channel: 'kitStrike', mul: 0.8, scope: 'self' }, { channel: 'strike', add: -1, scope: 'self' }],
  },
  ear: {
    id: 'ear',
    name: 'Torn ear',
    text: 'It healed crooked. They hear rats early, and bells late.',
    effects: [
      HURT_GRIT,
      { channel: 'strike', add: -1, scope: 'self' },
      { channel: 'threat', mul: 0.96, scope: 'party', when: { floors: [1, 2] } },
      { channel: 'courierTime', mul: 1.15, scope: 'party' },
    ],
  },
  ribs: {
    id: 'ribs',
    name: 'Cracked ribs',
    text: 'Something heavy sat on them. Every swing reminds them.',
    effects: [HURT_GRIT, { channel: 'guard', add: -2, scope: 'self' }],
  },
  eye: {
    id: 'eye',
    name: 'Bad eye',
    text: 'Slime in the eye, and it never quite cleared. Misses the glints now.',
    effects: [HURT_GRIT, { channel: 'strike', add: -1, scope: 'self' }, { channel: 'kitDrop', mul: 0.9, scope: 'party' }],
  },
  burn: {
    id: 'burn',
    name: 'Burned hand',
    text: 'Grabbed a lamp that was falling. The shield sits badly on it now.',
    effects: [HURT_GRIT, { channel: 'guard', add: -1, scope: 'self' }, { channel: 'kitStrike', mul: 0.9, scope: 'self' }],
  },
  terrors: {
    id: 'terrors',
    name: 'Night terrors',
    text: 'Wakes shouting about the dark. Turns back sooner at night, and sleeps poorly.',
    effects: [
      HURT_GRIT,
      { channel: 'tolerance', add: -0.08, scope: 'self', when: { night: true } },
      { channel: 'rest', mul: 1.2, scope: 'self' },
    ],
  },
}

export const INJURY_IDS = Object.keys(INJURIES) as InjuryId[]

export type ScarId = 'crookedknee' | 'rasp' | 'glovedhand' | 'notchedear' | 'oldribs' | 'squint' | 'shinypalm' | 'lamphabit'

export interface ScarDef {
  id: ScarId
  name: string
  text: string
  effects: Effect[]
}

/** What a lasting injury leaves behind when the shrine tends it. Mostly cosmetic, sometimes a small upside. */
export const SCARS: Record<ScarId, ScarDef> = {
  crookedknee: { id: 'crookedknee', name: 'Crooked knee', text: 'Healed, mostly. Heroes nod at it.', effects: [] },
  rasp: { id: 'rasp', name: 'Rasp', text: 'A voice like a gravel path. Strangely cheering on wet days.', effects: [{ channel: 'homeMorale', add: 2, scope: 'party' }] },
  glovedhand: { id: 'glovedhand', name: 'Gloved hand', text: 'Wears a glove on one hand, always. Nobody asks.', effects: [] },
  notchedear: { id: 'notchedear', name: 'Notched ear', text: 'Still hears rats early.', effects: [{ channel: 'threat', mul: 0.98, scope: 'party', when: { floors: [1, 2] } }] },
  oldribs: { id: 'oldribs', name: 'Old ribs', text: 'Aches when the weather turns.', effects: [] },
  squint: { id: 'squint', name: 'Squint', text: 'Looks suspicious of everything. Usually right to.', effects: [] },
  shinypalm: { id: 'shinypalm', name: 'Shiny palm', text: 'The burn healed smooth and pale.', effects: [] },
  lamphabit: { id: 'lamphabit', name: 'Lamp habit', text: 'Always carries a lamp now. Quicker through the dark.', effects: [{ channel: 'floorTime', mul: 0.97, scope: 'party', when: { night: true } }] },
}

export const SCAR_OF: Record<InjuryId, ScarId> = {
  limp: 'crookedknee',
  cough: 'rasp',
  grip: 'glovedhand',
  ear: 'notchedear',
  ribs: 'oldribs',
  eye: 'squint',
  burn: 'shinypalm',
  terrors: 'lamphabit',
}
