// Matched four-hero crews, one run each, no intervention after dispatch.
import { createGame } from '../src/sim/create'
import { makeHero, levelUp } from '../src/sim/heroes'
import { advance } from '../src/sim/advance'
import { nameInn, sendParty } from '../src/sim/actions'
import { switchClass } from '../src/sim/classes'
import { forecast } from '../src/sim/derive'
import { ITEM_IDS, ITEMS, GEAR_SLOTS } from '../src/data/items'

const bases=['warden','scout','mage','striker'] as const
const branches=['ferryman','reedScout','glasswright','lockkeeper'] as const
const species=['stonebound','elf','drake','goblin'] as const
function run(seed:number,level:number,tier:number,advanced:boolean,ordered:boolean) {
  const s=createGame(seed)
  nameInn(s,'Rue')
  s.flags.returnedOnce=true
  s.flags.autoKit=false
  s.onboard='done'
  s.stats.king=s.stats.abbess=true
  s.stock.meal=2
  s.stock.tonic=1
  s.heroes=bases.map((classId,i)=>makeHero(s,{classId,species:species[i]}))
  s.heroes.forEach((h,i)=>{
    while(h.level<6) levelUp(h)
    if(advanced && !switchClass(s,h,branches[i]).ok) throw Error('branch')
    while(h.level<level) levelUp(h)
    h.skills=[0,1,2,3]
    for(const slot of GEAR_SLOTS) h[slot]=ITEM_IDS.find(id=>ITEMS[id].kind===slot && ITEMS[id].tier===tier && !ITEMS[id].family)!
  })
  const ids=s.heroes.map(h=>h.id)
  const roles=ordered?undefined:Object.fromEntries(ids.map(id=>[id,'Guard' as const]))
  const result=sendParty(s,ids,false,false,'gardens',roles)
  if(!result.ok) throw Error(result.error)
  const party=s.parties[0]
  const power=forecast(s,s.heroes,15,party).power
  advance(s,3600000,{offline:true})
  return {power,clears:s.lastBattle!.floors.filter(f=>f.cleared).length}
}
for(const [level,tier] of [[9,5],[10,7],[11,8],[12,9]]) {
  for(const [advanced,ordered] of [[false,false],[false,true],[true,true]]) {
    const runs=Array.from({length:24},(_,i)=>run(101+i,level,tier,advanced,ordered))
    console.log(level,tier,advanced?'branch':'base',ordered?'linked':'guards',Math.round(runs[0].power),Array.from({length:6},(_,i)=>runs.filter(r=>r.clears>i).length))
  }
}
