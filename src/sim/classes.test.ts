import { describe, it, expect } from 'vitest'
import { CLASS_IDS } from '../data/classes'
import { PATHS, TIME, xpToNext } from '../data/balance'
import { hire,nameInn,sendParty } from './actions'
import { activePath, branches, branchIds, previewClass, progress, switchClass, veteranLevel } from './classes'
import { createGame } from './create'
import { advance } from './advance'
import { forecast,partyCap,plotLock,rosterCap } from './derive'
import { makeHero,levelUp } from './heroes'
import { formation, type Roles } from './formation'
import { offlinePlan,parseSave,serialize } from './save'
import { effects,learn,points } from './training'
import { meadows, type FieldId } from '../data/frontier'

function ready() {
  const s=createGame(54)
  nameInn(s,'The Class Book')
  s.flags.returnedOnce=true
  s.onboard='done'
  s.heroes=CLASS_IDS.map(classId=>makeHero(s,{classId}))
  return s
}
describe('guild class book',()=>{
  it('restores old active stats, training and XP while preserving wounds and kit',()=>{
    const s=ready(),h=s.heroes[0]
    levelUp(h)
    h.xp=48
    h.hp-=3
    h.weapon='chipped'
    expect(learn(s,h,0).ok).toBe(true)
    const before=progress(h,'mage')
    const rng=s.rng
    expect(switchClass(s,h,'striker').ok).toBe(true)
    expect(points(h)).toBe(0)
    expect(h.skills).toEqual([])
    h.xp=17
    const restored=parseSave(serialize(s,0),0)!.state
    const hero=restored.heroes[0]
    expect(switchClass(restored,hero,'mage').ok).toBe(true)
    expect(progress(hero,'mage')).toEqual(before)
    expect(hero.heart-hero.hp).toBe(3)
    expect(hero.weapon).toBe('chipped')
    expect(hero.classes?.striker?.xp).toBe(17)
    expect(restored.rng).toBe(rng)
  })
  it('keeps shrine eligibility while a veteran starts again and blocks premature changes',()=>{
    const s=ready(), h=s.heroes[0]
    while(h.level<4) levelUp(h)
    s.flags.returnedOnce=false
    expect(switchClass(s,h,'scout').ok).toBe(false)
    s.flags.returnedOnce=true
    expect(switchClass(s,h,'scout').ok).toBe(true)
    expect(h.level).toBe(1)
    expect(plotLock(s,'shrine').locked).toBe(false)
    expect(veteranLevel(h)).toBe(4)
  })
  it('restores original class records in unmodified version one saves',()=>{
    const s=ready()
    const copy=parseSave(serialize(s,0),0)!.state
    expect(copy.heroes[0].classes).toEqual({})
    expect(previewClass(copy.heroes[0],'mage').classId).toBe('mage')
    expect(copy.heroes[0].level).toBe(s.heroes[0].level)
  })
  it('settles inactive XP at dawn once, including offline',()=>{
    const s=ready(),h=s.heroes[0]
    h.xp=xpToNext(1)+10
    switchClass(s,h,'warden')
    advance(s,4*3600000,{offline:true})
    expect(h.level).toBe(1)
    expect(h.xp).toBe(0)
    expect(h.classes?.mage).toMatchObject({level:2,xp:10})
    expect(veteranLevel(h)).toBe(2)
    switchClass(s,h,'mage')
    expect(h.hp).toBe(h.heart)
    expect(points(h)).toBe(1)
  })
  it('requires the parent and King and gives each branch independent progress',()=>{
    const s=ready()
    for(const id of branchIds) {
      const {base,against}=branches[id]
      const h=s.heroes.find(h=>h.classId===base)!
      s.stats.king=false
      while(h.level<PATHS.promotion) levelUp(h)
      expect(switchClass(s,h,id).ok).toBe(false)
      s.stats.king=true
      expect(switchClass(s,s.heroes.find(o=>o!==h)!,id).ok).toBe(false)
      const preview=previewClass(h,id)
      expect(switchClass(s,h,id).ok).toBe(true)
      expect(h.level).toBe(preview.level)
      expect(activePath(h)).toBe(id)
      expect(h.xp).toBe(0)
      const foe=(Object.keys(meadows) as FieldId[]).find(k=>meadows[k][1]===against)
      expect(effects(h,foe??'acolyte',1).mastery).toBe(PATHS.branchBonus)
      h.xp=35
      expect(switchClass(s,h,base).ok).toBe(true)
      expect(h.xp).toBe(0)
      expect(h.classes?.[id]?.xp).toBe(35)
    }
  })
  it('copies the parent lessons once, even from a sibling, without copying pending XP',()=>{
    const s=ready(), h=s.heroes[0]
    s.stats.king=true
    while(h.level<8) levelUp(h)
    h.xp=42
    expect(learn(s,h,0).ok).toBe(true)
    expect(switchClass(s,h,'glasswright').ok).toBe(true)
    expect(h).toMatchObject({level:8,skills:[0],xp:0})
    expect(h.skills).not.toBe(h.classes?.mage?.skills)
    expect(learn(s,h,3).ok).toBe(true)
    levelUp(h)
    expect(switchClass(s,h,'lamplighter').ok).toBe(true)
    expect(h).toMatchObject({level:8,skills:[0],xp:0})
    expect(switchClass(s,h,'mage').ok).toBe(true)
    expect(h).toMatchObject({level:8,skills:[0],xp:42})
    expect(switchClass(s,h,'glasswright').ok).toBe(true)
    expect(h).toMatchObject({level:9,skills:[0,3]})
  })
  it('keeps travelling, resting, stationed and reserved heroes in their class',()=>{
    const s=ready(),h=s.heroes[0]
    for(const constraint of [{status:'away' as const},{restUntil:s.timeMs+10},{post:'forge' as const}]) {
      const copy=structuredClone(s)
      const held=Object.assign(copy.heroes[0],constraint)
      expect(switchClass(copy,held,'scout').ok).toBe(false)
    }
    s.orders.push({heroIds:[h.id],name:'Spare',bold:false,dungeon:'cellars'})
    expect(switchClass(s,h,'scout').ok).toBe(false)
  })
})
describe('the party charter',()=>{
  it('opens exactly four more beds with the fourth charter and keeps them after reload',()=>{
    const s=ready()
    s.buildings.guild.level=3
    s.gold=10000
    while(s.heroes.length<12) s.heroes.push(makeHero(s))
    const recruit=()=> {
      const candidate=makeHero(s)
      s.recruits=[candidate]
      return hire(s,candidate.id).ok
    }
    expect(rosterCap(s)).toBe(12)
    expect(recruit()).toBe(false)
    s.quay.cleared=4
    for(let i=0;i<4;i++) expect(recruit()).toBe(true)
    expect(recruit()).toBe(false)
    const restored=parseSave(serialize(s,0),0)!.state
    expect(rosterCap(restored)).toBe(16)
    expect(restored.heroes).toHaveLength(16)
  })
  it('runs four full parties through an overnight save without reordering or losing heroes',()=>{
    const s=ready()
    s.stats.king=s.stats.abbess=true
    s.buildings.guild.level=3
    s.quay.cleared=4
    while(s.heroes.length<16) s.heroes.push(makeHero(s))
    for(const h of s.heroes) {
      while(h.level<9) levelUp(h)
      const path=branchIds.find(id=>branches[id].base===h.classId)!
      expect(switchClass(s,h,path).ok).toBe(true)
    }
    const teams=[]
    for(let i=0;i<16;i+=4) {
      const ids=s.heroes.slice(i,i+4).reverse().map(h=>h.id)
      const roles:Roles={[ids[0]]:'Guard',[ids[1]]:'Strike',[ids[2]]:'Aid',[ids[3]]:'Strike'}
      teams.push({heroIds:ids,roles})
      expect(sendParty(s,ids,false,true,'gardens',roles).ok).toBe(true)
    }
    const {state,gapMs}=parseSave(serialize(s,0),10*3600000)!
    const plan=offlinePlan(gapMs)
    expect(plan.ms).toBe(TIME.offlineCapMs)
    advance(state,plan.ms,{offline:true})
    const restored=parseSave(serialize(state,0),0)!.state
    expect(restored.heroes.every(h=>h.record.runs>1 && h.branch)).toBe(true)
    const orders=[...restored.parties,...restored.orders]
    expect(orders).toHaveLength(4)
    for(const team of teams) expect(orders).toContainEqual(expect.objectContaining(team))
  }, 20000)
  it('checks both gates and keeps the four-person limit',()=>{
    const s=ready()
    s.heroes.push(makeHero(s))
    s.quay.cleared=4
    expect(partyCap(s)).toBe(1)
    s.buildings.guild.level=3
    expect(partyCap(s)).toBe(4)
    expect(sendParty(s,s.heroes.map(h=>h.id),false).ok).toBe(false)
    for(const [i,h] of s.heroes.entries()) expect(sendParty(s,[h.id],false).ok).toBe(i<4)
    expect(s.parties.map(p=>p.slot)).toEqual([1,2,3,4])
    s.parties.splice(1,1)
    expect(sendParty(s,[s.heroes[4].id],false).ok).toBe(true)
    expect(s.parties.map(p=>p.slot)).toEqual([1,3,4,2])
    for(const p of s.parties) Reflect.deleteProperty(p,'slot')
    const restored=parseSave(serialize(s,0),0)!.state
    expect(restored.parties.map(p=>p.slot)).toEqual([1,2,3,4])
  })
  it('scores roles in dispatch order and keeps them through repeat orders and saves',()=>{
    const s=ready()
    const team=s.heroes.slice().reverse()
    const ids=team.map(h=>h.id)
    const roles:Roles={[ids[0]]:'Guard',[ids[1]]:'Strike',[ids[2]]:'Aid',[ids[3]]:'Strike'}
    expect(formation(team,roles).every(p=>p.bonus>0)).toBe(true)
    expect(formation([team[0]],roles)[0].bonus).toBe(0)
    expect(formation(s.heroes,roles)[0].bonus).toBe(0)
    const before=forecast(s,team,1,undefined,roles)
    expect(sendParty(s,ids,false,true,'cellars',roles).ok).toBe(true)
    expect(forecast(s,team,1,s.parties[0])).toEqual(before)
    const copy=parseSave(serialize(s,0),0)!.state
    advance(copy,3*3600000,{offline:true})
    expect(copy.stats.runs).toBeGreaterThan(1)
    expect(copy.parties[0]??copy.orders[0]).toMatchObject({heroIds:ids,roles})
    expect(copy.lastBattle?.floors[0].members.map(m=>m.role)).toEqual(ids.map(id=>roles[id]))
  })
})
