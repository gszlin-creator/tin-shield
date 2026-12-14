import { PATHS } from '../data/balance'
import type { ClassId } from '../data/classes'
import type { Hero, Party } from './types'

// Party labels stay fixed until that expedition returns.
export function availableSlot(parties:Party[]) {
  let slot=1
  while(parties.some(p=>p.slot===slot)) slot++
  return slot
}

export const roles=['Guard','Strike','Aid'] as const
export type Role=typeof roles[number]
export type Roles=Record<string,Role>
const suggested:Record<ClassId,Role>={warden:'Guard',scout:'Strike',striker:'Strike',mage:'Aid'}
export function roleOf(h:Hero,plan?:Roles) {
  const role=plan?.[h.id]
  return role && roles.includes(role)?role:suggested[h.classId]
}
export function formation(heroes:Hero[],plan?:Roles) {
  return heroes.map((h,i)=>{
    const role=roleOf(h,plan)
    const before=i?roleOf(heroes[i-1],plan):null
    const fits=role==='Guard' ? i===0 : role==='Strike' ? before==='Guard'||before==='Aid' : before==='Strike'
    return {role,bonus:heroes.length>1 && fits?PATHS.positionBonus:0}
  })
}
