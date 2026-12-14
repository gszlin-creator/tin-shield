const MAIN_HAND = {
  mace: 'mace', warhammer: 'warhammer', brand: 'ember sabre', rime: 'frost axe', thorn: 'venom dirk',
  bow: 'bow', crossbow: 'crossbow', knives: 'throwing knives',
  staff: 'staff', wand: 'wand', greatsword: 'greatsword',
} as const
const OFF_HAND = {
  arrows: 'arrows', bolts: 'bolts', coating: 'venom coating',
  orb: 'ember orb', book: 'frost tome', dagger: 'parrying dagger',
} as const
type Family = keyof typeof MAIN_HAND | keyof typeof OFF_HAND
type Variant = `${Family}${Tier}`
export type Grade = 6 | 7 | 8 | 9 | 10
type Elder = `${GearSlot}${Grade}`
type BaseItem =
  | 'seal'
  | 'bellheart'
  | 'amber'
  | 'ore'
  | 'leather'
  | 'slime'
  | 'hinge'
  | 'mushroom'
  | 'meal'
  | 'tonic'
  | 'oil'
  | 'chipped'
  | 'knife'
  | 'leathers'
  | 'blade'
  | 'mail'
  | 'crownblade'
  | 'crown'
  | 'gloom'
  | 'pearl'
  | 'wax'
  | 'glass'
  | 'tidecutter'
  | 'jerkin'
  | 'crownplate'
  | 'tidemail'
  | 'cap'
  | 'kettle'
  | 'visor'
  | 'crest'
  | 'tidehelm'
  | 'lid'
  | 'buckler'
  | 'kite'
  | 'crownshield'
  | 'tideward'

export type ItemId = BaseItem | Variant | Elder

export type ItemKind = 'material' | 'loot' | 'food' | 'potion' | 'weapon' | 'armour' | 'helm' | 'offhand' | 'relic' | 'supply'

/** Where a piece of kit is worn. The kind of a gear item is its slot. */
export type GearSlot = 'weapon' | 'armour' | 'helm' | 'offhand'
export const GEAR_SLOTS: GearSlot[] = ['weapon', 'armour', 'helm', 'offhand']
export type Tier = 1 | 2 | 3 | 4 | 5 | Grade

export interface ItemDef {
  id: ItemId
  name: string
  blurb: string
  kind: ItemKind
  /** Base coins the market pays. Relics are not for sale. */
  sell: number
  /** Coins to buy one. 0 means the market does not stock it. */
  buy: number
  strike: number
  guard: number
  /** Extra max hp while worn. */
  heart?: number
  /** Gear only: 1 (scrap) to 10 (unique). */
  tier?: Tier
  family?: Family
}

const baseItems: Record<BaseItem, ItemDef> = {
  seal: { id:'seal', name:'King’s seal', blurb:'Taken from the Cellar King.', kind:'relic', sell:0, buy:0, strike:0, guard:0 },
  bellheart: { id:'bellheart', name:'Bell heart', blurb:'Taken from the Drowned Abbess.', kind:'relic', sell:0, buy:0, strike:0, guard:0 },
  amber: { id:'amber', name:'Wild amber', blurb:'Earned on West Gate requests.', kind:'material', sell:6, buy:0, strike:0, guard:0 },
  ore: { id: 'ore', name: 'Cellar ore', blurb: 'Cold iron still wet from the stacks.', kind: 'material', sell: 3, buy: 0, strike: 0, guard: 0 },
  leather: { id: 'leather', name: 'Rat leather', blurb: 'The tanner pretends not to know the source.', kind: 'loot', sell: 5, buy: 0, strike: 0, guard: 0 },
  slime: { id: 'slime', name: 'Slime jelly', blurb: 'It wobbles, and it stains a bench green.', kind: 'loot', sell: 4, buy: 0, strike: 0, guard: 0 },
  hinge: { id: 'hinge', name: 'Old hinge', blurb: 'From a door that opened onto a street nobody mapped.', kind: 'loot', sell: 6, buy: 0, strike: 0, guard: 0 },
  mushroom: { id: 'mushroom', name: 'Damp mushroom', blurb: 'Edible, if the tavern is honest about it.', kind: 'food', sell: 3, buy: 0, strike: 0, guard: 0 },
  meal: { id: 'meal', name: 'Barley meal', blurb: 'Thick, warm, and the reason people come in from the rain.', kind: 'food', sell: 2, buy: 4, strike: 0, guard: 0 },
  tonic: { id: 'tonic', name: 'Bitter tonic', blurb: 'A marsh recipe. It works, and it tastes like it.', kind: 'potion', sell: 3, buy: 6, strike: 0, guard: 0 },
  oil: { id: 'oil', name: 'Lamp oil', blurb: 'The difference between a stair and a guess.', kind: 'supply', sell: 2, buy: 3, strike: 0, guard: 0 },
  chipped: { id: 'chipped', name: 'Chipped knife', blurb: 'The only blade that stayed when the old guild left.', kind: 'weapon', sell: 2, buy: 0, strike: 2, guard: 0, tier: 1 },
  knife: { id: 'knife', name: 'Iron knife', blurb: 'Plain work from the new forge.', kind: 'weapon', sell: 14, buy: 0, strike: 4, guard: 0, tier: 2 },
  leathers: { id: 'leathers', name: 'Patched leathers', blurb: 'Rat leather, double-stitched and still a bit proud.', kind: 'armour', sell: 12, buy: 0, strike: 0, guard: 3, tier: 2 },
  blade: { id: 'blade', name: 'Stout blade', blurb: 'Heavy enough that a hothead will love it.', kind: 'weapon', sell: 26, buy: 0, strike: 7, guard: 0, tier: 3 },
  mail: { id: 'mail', name: 'Cellar mail', blurb: 'Rings that remember being a hinge.', kind: 'armour', sell: 24, buy: 0, strike: 0, guard: 6, tier: 3 },
  crownblade: { id: 'crownblade', name: 'Crown-bit blade', blurb: 'A notch in the steel from something that wore a crown.', kind: 'weapon', sell: 40, buy: 0, strike: 10, guard: 0, tier: 4 },
  gloom: { id: 'gloom', name: 'Gloomsteel', blurb: 'Black iron from the understreet. It drinks lamplight.', kind: 'material', sell: 9, buy: 0, strike: 0, guard: 0 },
  wax: { id: 'wax', name: 'Chapel wax', blurb: 'Candle ends from the Sunken Chapel. Still warm, somehow.', kind: 'loot', sell: 6, buy: 0, strike: 0, guard: 0 },
  glass: { id: 'glass', name: 'Saint-glass', blurb: 'A shard of amber and rose window. Light comes out of it slowly.', kind: 'material', sell: 12, buy: 0, strike: 0, guard: 0 },
  pearl: { id: 'pearl', name: 'Drowned pearl', blurb: 'Cold, green, and faintly humming, like a shell held to the ear.', kind: 'loot', sell: 16, buy: 0, strike: 0, guard: 0 },
  tidecutter: { id: 'tidecutter', name: 'Tidecutter', blurb: 'Forged around a drowned pearl. The edge is always wet.', kind: 'weapon', sell: 64, buy: 0, strike: 14, guard: 0, tier: 5 },
  jerkin: { id: 'jerkin', name: 'Padded jerkin', blurb: 'Two old coats sewn into one bad idea that works.', kind: 'armour', sell: 6, buy: 0, strike: 0, guard: 2, tier: 1 },
  crownplate: { id: 'crownplate', name: 'Crown-plate', blurb: 'Gloomsteel plates with a gilt edge, after the king’s fashion.', kind: 'armour', sell: 44, buy: 0, strike: 0, guard: 9, heart: 3, tier: 4 },
  tidemail: { id: 'tidemail', name: 'Tide-scale mail', blurb: 'Scales that ripple when nobody is looking.', kind: 'armour', sell: 70, buy: 0, strike: 0, guard: 12, heart: 6, tier: 5 },
  cap: { id: 'cap', name: 'Boiled cap', blurb: 'Leather boiled in tavern stock. It still smells of supper.', kind: 'helm', sell: 4, buy: 0, strike: 0, guard: 1, tier: 1 },
  kettle: { id: 'kettle', name: 'Kettle helm', blurb: 'A proper iron hat. It rings when hit, which is the point.', kind: 'helm', sell: 10, buy: 0, strike: 0, guard: 2, heart: 1, tier: 2 },
  visor: { id: 'visor', name: 'Visored helm', blurb: 'Cellar-steel with a slit for the eyes and a dent for luck.', kind: 'helm', sell: 20, buy: 0, strike: 0, guard: 3, heart: 2, tier: 3 },
  crest: { id: 'crest', name: 'Crested helm', blurb: 'A gilt crest so the street can see who came back.', kind: 'helm', sell: 34, buy: 0, strike: 0, guard: 4, heart: 4, tier: 4 },
  tidehelm: { id: 'tidehelm', name: 'Drowned crown-helm', blurb: 'The king wore one like it, before the water.', kind: 'helm', sell: 54, buy: 0, strike: 1, guard: 6, heart: 6, tier: 5 },
  lid: { id: 'lid', name: 'Pot-lid buckler', blurb: 'The tavern wants it back.', kind: 'offhand', sell: 3, buy: 0, strike: 0, guard: 1, tier: 1 },
  buckler: { id: 'buckler', name: 'Iron buckler', blurb: 'Round, riveted, and loud in a tunnel.', kind: 'offhand', sell: 11, buy: 0, strike: 0, guard: 2, tier: 2 },
  kite: { id: 'kite', name: 'Kite shield', blurb: 'Long enough to hide a goblin, which has been tested.', kind: 'offhand', sell: 22, buy: 0, strike: 1, guard: 4, tier: 3 },
  crownshield: { id: 'crownshield', name: 'Crown shield', blurb: 'Painted with a street that is not on any map.', kind: 'offhand', sell: 38, buy: 0, strike: 2, guard: 6, tier: 4 },
  tideward: { id: 'tideward', name: 'Tide-ward', blurb: 'Water beads on it and runs uphill.', kind: 'offhand', sell: 60, buy: 0, strike: 3, guard: 8, heart: 3, tier: 5 },
  crown: { id: 'crown', name: 'Rusted crown', blurb: 'Stamped with a street that is not on any map of Kesh.', kind: 'relic', sell: 0, buy: 0, strike: 0, guard: 0 },
}



export interface Recipe {
  id: string
  item: ItemId
  forge: number
  cost: Partial<Record<ItemId, number>>
  /** Needs the rusted crown in the hall. */
  crown?: boolean
}

const baseRecipes: Recipe[] = [
  // Tier 1: scrap. Cheap, so a new hero is never sent out bare.
  { id: 'chipped', item: 'chipped', forge: 1, cost: { ore: 1 } },
  { id: 'jerkin', item: 'jerkin', forge: 1, cost: { leather: 1 } },
  { id: 'cap', item: 'cap', forge: 1, cost: { leather: 1 } },
  { id: 'lid', item: 'lid', forge: 1, cost: { ore: 1 } },
  // Tier 2: iron.
  { id: 'knife', item: 'knife', forge: 1, cost: { ore: 2 } },
  { id: 'leathers', item: 'leathers', forge: 1, cost: { leather: 2, ore: 1 } },
  { id: 'kettle', item: 'kettle', forge: 1, cost: { ore: 2, leather: 1 } },
  { id: 'buckler', item: 'buckler', forge: 1, cost: { ore: 2, hinge: 1 } },
  // Tier 3: cellar-steel.
  { id: 'blade', item: 'blade', forge: 2, cost: { ore: 4, hinge: 1 } },
  { id: 'mail', item: 'mail', forge: 2, cost: { leather: 3, ore: 2 } },
  { id: 'visor', item: 'visor', forge: 2, cost: { ore: 3, hinge: 1 } },
  { id: 'kite', item: 'kite', forge: 2, cost: { ore: 3, leather: 2 } },
  // Tier 4: crown. Gloomsteel comes from below the king.
  { id: 'crownblade', item: 'crownblade', forge: 3, cost: { ore: 4, hinge: 2, slime: 1 } },
  { id: 'crownplate', item: 'crownplate', forge: 3, cost: { gloom: 2, ore: 3, leather: 2 } },
  { id: 'crest', item: 'crest', forge: 3, cost: { gloom: 1, ore: 3, hinge: 1 } },
  { id: 'crownshield', item: 'crownshield', forge: 3, cost: { gloom: 2, ore: 2, hinge: 1 } },
  // Tier 5: drowned. Pearls (a trickle from the vault and gate, mostly the Sunken Chapel), saint-glass from the Chapel, and the crown in the hall.
  { id: 'tidecutter', item: 'tidecutter', forge: 3, crown: true, cost: { pearl: 4, glass: 2, gloom: 3, hinge: 2 } },
  { id: 'tidemail', item: 'tidemail', forge: 3, crown: true, cost: { pearl: 4, glass: 2, gloom: 3, leather: 3 } },
  { id: 'tidehelm', item: 'tidehelm', forge: 3, crown: true, cost: { pearl: 3, glass: 2, gloom: 2, ore: 2 } },
  { id: 'tideward', item: 'tideward', forge: 3, crown: true, cost: { pearl: 4, glass: 2, gloom: 2, hinge: 1 } },
]

export const TIER_NAMES: Record<Tier, string> = { 1: 'Scrap', 2: 'Iron', 3: 'Cellar-steel', 4: 'Crown', 5: 'Drowned', 6:'Amber', 7:'Runic', 8:'Starforged', 9:'Mythic', 10:'Unique' }

// Each family follows the original blade or shield forge ladder, including Chapel gates.
export const ITEMS = { ...baseItems } as Record<ItemId, ItemDef>
export const RECIPES = [...baseRecipes]
const heirlooms = { weapon:'The Last Verdict', helm:'Crown of the Deep', armour:'Vesper Mantle', offhand:'The Ninth Toll' }
for (const tier of [6,7,8,9,10] as const) {
  for (const kind of GEAR_SLOTS) {
    const id: Elder = `${kind}${tier}`
    const base = Object.values(baseItems).find(i => i.kind === kind && i.tier === 5)!
    const unique = tier === 10
    ITEMS[id] = { ...base, id, tier, name:unique ? heirlooms[kind] : TIER_NAMES[tier]+' '+({weapon:'blade',armour:'mail',helm:'helm',offhand:'shield'})[kind],
      strike:base.strike ? base.strike+tier-5 : 0, guard:base.guard ? base.guard+tier-5 : 0,
      sell:unique ? 0 : tier*10, blurb:unique ? 'Bound to the voices of the two drowned rulers.' : 'Tempered in wild amber.' }
    RECIPES.push({id,item:id,forge:3,crown:true,cost:{ amber:tier-5, glass:tier-4, pearl:tier-3, gloom:tier-2,
      ...(unique ? {seal:1,bellheart:1} : {}) }})
  }
}
for (const recipe of [...RECIPES]) {
  const base = ITEMS[recipe.item]
  if (!base.tier || (base.kind !== 'weapon' && base.kind !== 'offhand')) continue
  const names = base.kind === 'weapon' ? MAIN_HAND : OFF_HAND
  for (const [key, name] of Object.entries(names)) {
    const family = key as Family
    const id: Variant = `${family}${base.tier}`
    const item = { ...base, id, family, name: `${TIER_NAMES[base.tier]} ${name}`, blurb: (family === 'greatsword' || family === 'warhammer') ? 'Two-handed. Locks the off-hand slot.' : 'Reusable kit. Change it at home.' }
    if (base.kind === 'offhand') {
      item.strike = base.tier
      item.guard = base.strike
      if (family === 'book') [item.guard, item.strike] = [base.guard, base.strike]
    }
    if ((family === 'greatsword' || family === 'warhammer')) item.strike += base.tier
    if (family === 'brand') item.blurb = 'Fire · burns foes.'
    if (family === 'rime') item.blurb = 'Frost · chills foes.'
    if (family === 'thorn') item.blurb = 'Venom · poisons foes.'
    if (base.tier === 10) item.name = 'Vesper’s ' + name
    ITEMS[id] = item
    RECIPES.push({ ...recipe, item: id, id })
  }
}
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[]

export function emptyStock(): Record<ItemId, number> {
  const stock = {} as Record<ItemId, number>
  for (const id of ITEM_IDS) stock[id] = 0
  return stock
}

export function isGear(id: ItemId): boolean {
  const kind = ITEMS[id].kind
  return kind === 'weapon' || kind === 'armour' || kind === 'helm' || kind === 'offhand'
}

export function slotOf(id: ItemId): GearSlot | null {
  return isGear(id) ? (ITEMS[id].kind as GearSlot) : null
}

export function tierOf(id: ItemId | null): number {
  return id ? (ITEMS[id].tier ?? 0) : 0
}

/** One forge ladder (original kit by default), lowest tier first. */
export function gearForSlot(slot: GearSlot, family?: Family): ItemId[] {
  return ITEM_IDS.filter((id) => ITEMS[id].kind === slot && ITEMS[id].family === family).sort((a, b) => tierOf(a) - tierOf(b))
}
