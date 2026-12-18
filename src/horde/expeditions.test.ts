import {test,expect} from 'vitest'
import * as g from './tribe'
import * as x from './expeditions'
import * as f from './frontier'
function home(){
const s=g.found(0)
s.stock.fill(2000);s.pop=600;s.gold=20000;s.front=20;s.rooms[0]=8;s.river.visits.fill(3)
return s
}
function win(s:g.Tribe,i:number,m:f.Mode){
 expect(x.begin(s,i,m)).toBe(true)
 let n=0
 while(s.world.fight&&n++<14){
 const a=s.world.fight
 const order=a.reserve&&a.hp<60?3:x.intent(a)
 x.issue(s,order)
 }
 expect(s.world.fight).toBeNull()
 expect(s.world.report).not.toContain('Driven back')
}
for(const path of [1,2])for(const fate of [0,1])for(let k=0;k<8;k++){
test('Campaign · '+g.troops[k]+' · '+f.relations[path]+' · fate '+fate,()=>{
 let s=home()
 s.army[k]=Math.floor(440/g.slots[k])
 f.decide(s,0,6);f.decide(s,0,8)
 for(const i of [0,1,2,3,4,5,6,7]){
 for(let z=0;z<3;z++)win(s,i,x.mode(i))
 if(i===2)expect(f.decide(s,2,fate)).toBe(true)
 if(i===6)expect(f.decide(s,6,5)).toBe(true)
 if(i===1||i===2)continue
 if(path===1)expect(f.decide(s,i,2)).toBe(true)
 else win(s,i,'siege')
 expect(s.world.cities[i].pact).toBe(path)
 expect(f.decide(s,i,2)).toBe(false)
 expect(x.begin(s,i,'siege')).toBe(false)
 if(i>=3&&i<=5){
 for(let z=0;z<6;z++){
 expect(f.decide(s,i,3)).toBe(true)
 if(z===2)expect(f.learned(s,i)).toBe(path===2)
 }
 expect(f.learned(s,i-3)&&f.learned(s,i)).toBe(true)
 }
 s=g.restore(JSON.parse(JSON.stringify(s)))
 }
 expect(f.decide(s,2,1-fate)).toBe(false)
})
}
test('The first visit has a route home, no free unlocks and no enemy turns while away',()=>{
 const s=g.found(0)
 expect(x.begin(s,0,'raid')).toBe(false)
 expect(f.decide(s,6,5)).toBe(false)
 expect(f.decide(s,0,6)).toBe(false)
 s.front=7;s.pop=21;s.army[0]=18
 expect(x.begin(s,0,'raid')).toBe(true)
 const save=JSON.stringify(s.world.fight)
 g.settle(s,30000)
 expect(JSON.stringify(s.world.fight)).toBe(save)
 expect(s.turn).toBe(0)
 s.world.fight=null
 win(s,0,'raid')
 expect(s.front).toBe(8)
 expect(g.has(s,7)).toBe(true)
})
