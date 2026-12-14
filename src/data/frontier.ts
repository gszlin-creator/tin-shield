import type { ClassId } from './classes'
import type { SpeciesId } from './species'
import type { MonsterId } from './monsters'
import type { BuildingId } from './buildings'

export type Post = BuildingId | 'west'
export const trades = {
  guild:['Steward','Audit the rolls','oil','Seal ledger','Charter'],
  tavern:['Cook','Serve supper','meal','Stone oven','Banquet'],
  alchemist:['Apothecary','Distil herbs','tonic','Cold still','Elixir'],
  forge:['Blacksmith','Salvage scrap','ore','Bellows','Fold steel'],
  market:['Factor','Sort hides','leather','Appraisal','Auction'],
  shrine:['Acolyte','Tend candles','wax','Vigil','Litany'],
  gate:['East guard','Repair hinges','hinge','Watchfire','Escort'],
  west:['West guard','Patrol hedges','mushroom','Wayfinding','Forage'],
} as const
export const kin: Record<SpeciesId,[ClassId,Post,string,string,string]> = {
  elf:['scout','shrine','Reed ear','Gale volley','Still water'],
  drake:['mage','alchemist','Kiln heart','Cinder breath','Fireproof'],
  dwarf:['warden','forge','Basalt bone','Bell strike','Tempered'],
  goblin:['striker','market','Scrap sense','Pocket sand','Last laugh'],
  corvi:['scout','west','High perch','Black squall','Wind reader'],
  mirefolk:['mage','tavern','Marsh lung','Bog song','Reed skin'],
  human:['warden','guild','Streetwise','Call muster','Resolve'],
  stonebound:['warden','gate','Granite','Fault line','Keystone'],
  burrowkin:['striker','forge','Low stance','Tunnel rush','Deep roots'],
}
export const secrets:Partial<Record<string,string>> = {
  'goblin-mage':'Bottle lightning · Kesh scrap dealers trap stray spells in old lamp glass.',
  'stonebound-striker':'Statue trick · Museum thieves never check the plinth behind them.',
  'drake-scout':'Thermal sight · Warm tracks linger in the reeds after dusk.',
  'elf-warden':'Living wall · Ferry knots bind a shield line as tightly as a raft.',
}
export const meadows = {
  hare:['Thistle hare','frost',1], rook:['Rye rook','ranged',1.2], slug:['Dew slug','fire',1.4],
  boar:['Briar boar','venom',2], wasp:['Amber wasp','ranged',1.3], wolf:['Barrow wolf','fire',2.2],
  ram:['Chalk ram','magic',2.5], moth:['Moon moth','frost',1.6], grub:['Root borer','physical',2],
  stag:['The Antler King','fire',5],
} as const
export type FieldId = keyof typeof meadows
export type Foe = FieldId | MonsterId
export type Element = 'fire'|'frost'|'venom'|'physical'|'ranged'|'magic'
export const weakness:Record<MonsterId,Element> = {
  bellmoth:'frost',snail:'venom',porter:'ranged',lily:'fire',gardener:'physical',rue:'magic',
  rat:'fire',slime:'frost',smuggler:'venom',mimic:'fire',eel:'ranged',king:'venom',wisp:'magic',warden:'frost',
  acolyte:'physical',candlewisp:'frost',bellmimic:'magic',pewcrab:'physical',abbess:'fire',
}
export const roads = [
  {place:'Clover Downs',job:'Fetch the lost herb satchel',foes:['hare','rook','slug'],power:12,seconds:180,gold:4,goods:'mushroom'},
  {place:'Honey Crossing',job:'Deliver one meal to the ferryman',foes:['wasp','boar'],power:20,seconds:240,gold:9,goods:'tonic'},
  {place:'Old Sheepfold',job:'Exterminate the pack',foes:['ram','wolf'],power:34,seconds:320,gold:13,goods:'leather'},
  {place:'Kingsward Barrows',job:'Exterminate the antler court',foes:['grub','moth','stag'],power:84,seconds:440,gold:25,goods:'hinge'},
] as const

// Roots strengthen a hero's basic approach. The two branches reward different loadouts.
export const styles = {
  scout: ['+5% with ranged kit', 'ranged'],
  striker: ['+5% with a physical weapon', 'physical'],
  warden: ['+5% with a shield', 'shield'],
  mage: ['+5% with magic kit', 'magic'],
} as const
export const kinArts:Record<SpeciesId,Element>={
  goblin:'venom',elf:'ranged',dwarf:'physical',
  drake:'fire',human:'physical',corvi:'ranged',
  mirefolk:'frost',stonebound:'physical',burrowkin:'venom',
}
export const conditions = {
  fire:'Burn · +6% power against light foes, +2% against heavy foes',
  venom:'Poison · +2% against light foes, +6% against heavy foes',
  frost:'Chill · +2% and prevents fatigue',
} as const

// Append only. Journey indices are persisted in v1 saves.
export const quayJobs = [
  {place:'Broken Landing',job:'Mend the ferry cable so the reed boats can cross again.',foes:['rook','wasp','boar'],power:55,seconds:360,gold:16,goods:'hinge',grade:3,news:'The ferry is moored in Kesh. The fishers need a hand.'},
  {place:'Reedwater Pools',job:'Fish the old weirs for a basket of silverfin.',foes:['slug','moth','wasp'],power:50,seconds:300,gold:11,goods:'meal',grade:3,news:'A market lantern burns by the water. The merchants await the catch.'},
  {place:'Scarlet Ferry',job:'Deliver one basket of silverfin to the river merchants.',foes:['wasp','grub','rook'],power:65,seconds:390,gold:21,goods:'oil',grade:4,news:'The merchants have landed their crates and need an escort.'},
  {place:'Salt Road',job:'Escort the salt wagons across the high pass.',foes:['ram','wolf','boar'],power:76,seconds:420,gold:23,goods:'ore',grade:4,news:'The salt road is open. Flowers mark the caravan stop. The salt merchant pays 1g extra for ore.'},
] as const
export const routes = [...roads,...quayJobs] as const
