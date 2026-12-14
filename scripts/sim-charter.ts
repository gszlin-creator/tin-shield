// npx vite-node scripts/sim-charter.ts
// Compare splitting the original roster with filling the four new beds.
import { createGame } from '../src/sim/create'
import { makeHero, levelUp } from '../src/sim/heroes'
import { advance } from '../src/sim/advance'
import { nameInn, sendParty } from '../src/sim/actions'
import { ITEM_IDS, ITEMS, GEAR_SLOTS } from '../src/data/items'

const classes = ['warden','scout','mage','striker'] as const
function overnight(seed: number, size: number, count: number, meals: number) {
  const s = createGame(seed)
  nameInn(s, 'The Charters')
  s.flags.returnedOnce = true
  s.flags.autoKit = false
  s.onboard = 'done'
  s.stats.king = s.stats.abbess = true
  s.quay.cleared = 4
  s.buildings.guild.level = s.buildings.tavern.level = 3
  s.stock.meal = meals
  const start = s.gold
  s.heroes = Array.from({length:count}, (_,i) => {
    const h = makeHero(s, {classId: classes[i % classes.length]})
    while (h.level < 8) levelUp(h)
    for (const slot of GEAR_SLOTS) {
      h[slot] = ITEM_IDS.find(id => ITEMS[id].kind === slot && ITEMS[id].tier === 5 && !ITEMS[id].family)!
    }
    return h
  })
  for (let i = 0; i < s.heroes.length; i += size) {
    const ids = s.heroes.slice(i,i+size).map(h => h.id)
    const result = sendParty(s, ids, false, true, 'chapel')
    if (!result.ok) throw Error(result.error)
  }
  advance(s, 8 * 3600000, {offline:true})
  return [s.stats.runs, s.gold-start, s.stock.meal, s.heroes.reduce((a,h) => a+h.record.clears,0)/count]
}

for (const meals of [14,0]) for (const [count,size] of [[12,4],[12,3],[16,4]]) {
  const rows = Array.from({length:8}, (_,i) => overnight(100+i,size,count,meals))
  const means = rows[0].map((_,i) => rows.reduce((sum,row) => sum+row[i],0)/rows.length)
  console.log(count/size+'×'+size,'starting meals',meals,'mean runs, gold, meals left, clears per hero',means)
}
