// npx vite-node scripts/sim-campaign.ts [seeds] [days] [3 or 8 visits per day] [comma-separated policies] [first seed]
import { TIME, PATHS } from '../src/data/balance'
import { createGame } from '../src/sim/create'
import { advance } from '../src/sim/advance'
import { nameInn, sendParty, cancelOrder, setRepeat } from '../src/sim/actions'
import { request, roadRange, routeLock } from '../src/sim/west'
import { roads, routes } from '../src/data/frontier'
import { partyCap, partyHeroes, steadyFloor } from '../src/sim/derive'
import { switchClass } from '../src/sim/classes'
import { bookLesson, lessonQuote } from '../src/sim/lessons'
import { learn } from '../src/sim/training'
import { manageTown } from './sim-town'

// Elapsed wall time, including hours lost to the offline cap. Sample each
// catch-up hour so a return followed by another order still records progress.
const policies=['default','linked','branch','switch','hold','quay','tutor'] as const
type Policy=typeof policies[number]
const selected=(process.argv[5]??policies.filter(p=>p!=='tutor').join(',')).split(',').map(name=>{
  const policy=policies.find(p=>p===name)
  if(!policy) throw Error('Choose from '+policies.join(', '))
  return policy
})
const seeds=Number(process.argv[2]??6)
if(![3,8].includes(Number(process.argv[4]??8))) throw Error('Use 3 or 8 visits per day')
const hour=3600000
const checks=Number(process.argv[4]??8)===3?[8,13,21]:[7,9,11,13,15,17,19,22]
const days=Number(process.argv[3]??12)
const firstSeed=Number(process.argv[6]??4000)
if(![days,seeds,firstSeed].every(n=>Number.isSafeInteger(n) && n>0)) throw Error('Use positive whole days, seeds and first seed')
const branches={warden:'ferryman',striker:'lockkeeper',scout:'reedScout',mage:'glasswright'} as const
function play(seed:number,policy:Policy) {
  const s=createGame(seed)
  const marks:Record<string,number>={}
  // Both Quay policies complete the same errands. Only one uses slot four.
  const charter=policy==='quay' || policy==='tutor' || policy==='hold'
  const starter=s.heroes[0]
  let tuition=0
  let time=0
  function watch(){
    const record=(id:string,ok:boolean)=>{if(ok) marks[id]??=+(time/hour).toFixed(2)}
    record('four',s.heroes.length>=4)
    record('slot2',partyCap(s)>=2)
    record('slot3',partyCap(s)>=3)
    record('slot4',partyCap(s)>=4)
    record('fourOut',s.parties.length===4)
    record('king',s.stats.king)
    record('branch',s.heroes.some(h=>!!h.branch))
    record('mage',starter.classId==='mage')
    record('returned',marks.mage!=null && starter.classId==='scout')
    record('chapel',s.stats.deepest>=9)
    record('abbess',s.stats.abbess)
    record('garden',s.stats.deepest>=15)
    record('cistern',s.stats.deepest>=18)
    record('boss',s.stats.deepest>=20)
    record('clear',s.stats.rue)
  }
  function visit(){
    manageTown(s,4)
    // Release a repeat order before regrouping or changing class.
    for(const o of [...s.orders]) cancelOrder(s,o.name)
    const studying=(h:typeof s.heroes[number])=>policy==='switch' && h===starter && h.classId==='mage'
    const promote=(h:typeof s.heroes[number])=>studying(h) ? h.level>=4 :
      (policy==='branch' || policy==='switch' || charter) && s.stats.king && !h.branch && h.level>=PATHS.promotion
    for(const h of s.heroes) if(h.status==='home'){
      // In the switch comparison only the original Ranger takes a detour.
      if(promote(h)){
        if(studying(h)){
          const saved=h.classes!.scout!
          if(switchClass(s,h,'scout').ok && (h.level!==saved.level || h.xp!==saved.xp)) throw Error('Lost Ranger progress')
        } else if(policy==='switch' && h===starter && marks.mage==null) {
          switchClass(s,h,'mage')
        } else switchClass(s,h,branches[h.classId])
      }
      if(policy==='tutor'){
        const quote=lessonQuote(s,h)
        if(quote && s.gold-quote.gold>=500 && bookLesson(s,h).ok) tuition+=quote.gold
      }
      for(const i of [0,3,1,4,5,2]) learn(s,h,i)
    }
    const free=s.heroes.filter(h=>h.status==='home' && !h.post && !h.restUntil)
      .sort((a,b)=>b.level-a.level || b.xp-a.xp)
    const job=roads.length+(s.quay.cleared===2 && !s.quay.baskets ? 1 : s.quay.cleared)
    const needsRoad=charter && !s.journey && job<routes.length && !routeLock(s,job)
    if(needsRoad) {
      const ready=free.findIndex(h=>roadRange(s,h,routes[job]).low>=routes[job].power)
      if(ready>=0 && request(s,free[ready],job).ok) free.splice(ready,1)
    }
    // Keep the lead crew intact as the hall recruits for the fourth slot.
    // Busy or resting heroes can leave these teams temporarily incomplete.
    const limit=policy==='hold'?Math.min(3,partyCap(s)):partyCap(s)
    while(free.length && s.parties.length<limit){
      const team=free.splice(0,PATHS.formationSize)
      const ids=team.map(h=>h.id)
      const roles=policy==='default'?undefined:Object.fromEntries(ids.map((id,i)=>[id,(['Guard','Strike','Aid','Strike'] as const)[i]]))
      const zone=s.stats.abbess && steadyFloor(s,team,'gardens',roles)>=15 ? 'gardens'
        :s.stats.king && steadyFloor(s,team,'chapel',roles)>=9 ? 'chapel':'cellars'
      if(!sendParty(s,ids,false,true,zone,roles).ok) throw Error('dispatch')
    }
    // Stop incomplete crews for consolidation, or bring a team back for its next destination.
    for(const p of s.parties){
      const team=partyHeroes(s,p)
      if(team.length<PATHS.formationSize || team.some(promote) ||
        (needsRoad && !s.journey && team.some(h=>roadRange(s,h,routes[job]).low>=routes[job].power)) ||
        (p.dungeon==='cellars' && s.stats.king && steadyFloor(s,team,'chapel',p.roles)>=9) ||
        (p.dungeon==='chapel' && s.stats.abbess && steadyFloor(s,team,'gardens',p.roles)>=15))
        setRepeat(s,p.id,false)
    }
  }
  function tick(ms:number,offline:boolean){
    advance(s,ms,{offline})
    time+=ms
    watch()
  }
  nameInn(s,'River House')
  sendParty(s,[s.heroes[0].id],false)
  for(let i=0;i<20;i++){
    tick(60000,false)
    if(!s.parties.length) visit()
  }
  for(let d=0;d<=days && !s.stats.rue;d++) for(const h of checks){
    const at=(d*24+h-18)*hour
    if(at<=time || at>days*24*hour || s.stats.rue) continue
    const gap=Math.min(TIME.offlineCapMs,at-time)
    time=at-gap
    for(let left=gap;left>0 && !s.stats.rue;left-=hour) tick(Math.min(hour,left),true)
    if(s.stats.rue) break
    visit()
    tick(300000,false)
    visit()
  }
  console.log(JSON.stringify({seed,policy,...(policy==='tutor'?{tuition}:{}),visits:checks.length,...marks,depth:s.stats.deepest,heroes:s.heroes.length,promoted:s.heroes.filter(h=>h.branch).length,heroRuns:s.heroes.reduce((n,h)=>n+h.record.runs,0)}))
}
for(let i=0;i<seeds;i++) {
  for(const policy of selected) play(firstSeed+i*131,policy)
}
