import type { FoeBeat } from './script'

/** Close ranks continuously behind each falling enemy. Reserve the centre for lunges. */
export function enemyRanks(foes:FoeBeat[], width:number, front:number) {
  const step=width*.145
  let x=front
  return foes.map(foe=>{
    const slot=x
    x+=step*(1-foe.fallen)
    return slot
  })
}

export function heroRank(index:number,count:number,width:number,lead:number) {
  return lead-index*width*.32/Math.max(1,count-1)
}

/** A rear fighter steps out during wind-up, then returns to their own rank. */
export function approach(cycle:number,contact:number) {
  if(cycle<.10 || cycle>.54) return 0
  const phase=cycle<contact ? (cycle-.10)/(contact-.10) : (.54-cycle)/(.54-contact)
  return phase*phase*(3-2*phase)
}
