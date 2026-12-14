import { DESK } from '../data/balance'
import { addItem } from './economy'
import { say } from './journal'
import type { GameState, Party, Recap, BattleReport } from './types'

export function archive(s: GameState, p: Party) {
  if (!p.battles?.length) return
  const report: BattleReport = {
    party: p.name, why: p.why, floors: p.battles, gold: p.gold,
    crew: [...p.heroIds].sort().join('|'), run: p.id, at: s.timeMs,
  }
  s.lastBattle = report
  s.history = [report, ...s.history.filter(r => r.crew !== report.crew)].slice(0, DESK.reports)
  if (p.firstClear) s.victories.push(report)
}

export function acceptMap(s: GameState) {
  if (s.contract !== 'offer' || s.stats.deepest < DESK.reliquary) return
  s.contract = 'road'
  say(s, null, 'A West Gate courier left half a sluice map. Ask for the missing leaf on the road.', 'moment')
  s.rev++
}

export function mapFormation(members: {role?: string}[]) {
  return members[0]?.role==='Guard' && members[1]?.role==='Strike' && members[2]?.role==='Aid'
}

export function traceWater(s: GameState, p: Party, recap: Recap) {
  if (p.dungeon !== 'chapel') return
  if (s.contract === 'map' && p.floor === DESK.reliquary) {
    if (!mapFormation(p.battles?.at(-1)?.members ?? [])) return
    s.contract = 'sample'
    say(s, recap, 'A shield holds the lid, a blade breaks the seal, a steady hand lifts the map. Follow the stain up the Bell Stair.', 'moment', {offlineToo:true,moment:true})
  } else if (s.contract === 'sample' && p.floor === DESK.bellStair) {
    s.contract = 'due'
    say(s, recap, 'The Bell Stair runs foul above the sluice. One channel is clean. Take the sample to West Gate.', 'moment', {offlineToo:true,moment:true})
  } else return
  s.rev++
}

export function collectMap(s: GameState) {
  if (s.contract !== 'due') return
  s.contract = 'paid'
  for (const item of ['hinge','slime'] as const) addItem(s,item,DESK.contractReward[item])
  say(s,null,'The courier traces the clean line to an orchard. A sprig of rue is pressed into the fold.', 'moment')
  s.rev++
}
