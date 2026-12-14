/**
 * The line library's shape. A line names the situation it fits and, in `when`,
 * the tags it needs, space-separated; `!tag` means the tag must be absent.
 * Tags come from `tagsFor()` in `src/sim/talk.ts`: arch:*, species:*, class:*,
 * quirk:*, injury:*, injured, floor:N, band:shallow|mid|boss|under|chapel|abbess, night,
 * weather:*, season:*, morale:low|high, hp:low, hungry, solo, company, full,
 * with:<archetype or species of a partymate>, veteran, green, kingdead.
 * Slots: {name} {short} {friend} {floor} {weather} {ask} and {[phrase-pool]}.
 */
export type Situation =
  | 'supply'
  | 'extraction'
  | 'support'
  | 'retreat'
  | 'cope'
  | 'home'
  | 'clear'
  | 'boss'
  | 'injured'
  | 'quirk'
  | 'levelup'
  | 'mourn'

export interface TalkLine {
  at: Situation
  when?: string
  weight?: number
  text: string
}

/** Several lines that share a situation and tags. */
export function lines(at: Situation, when: string, ...texts: string[]): TalkLine[] {
  return texts.map((text) => ({ at, when, text }))
}
