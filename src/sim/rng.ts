export interface RngState {
  rng: number
}

/** Mulberry32. The state lives on the save, so a loaded game continues the same rolls. */
export function nextRand(state: RngState): number {
  state.rng = (state.rng + 0x6d2b79f5) | 0
  let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function pick<T>(state: RngState, list: readonly T[]): T {
  return list[Math.floor(nextRand(state) * list.length)]
}

export function chance(state: RngState, p: number): boolean {
  return nextRand(state) < p
}

export function intBetween(state: RngState, min: number, max: number): number {
  return min + Math.floor(nextRand(state) * (max - min + 1))
}

export function tidyName(raw: string): string {
  const lower = raw.toLowerCase().replace(/[^a-z]/g, '')
  const squeezed = lower.replace(/([a-z])\1\1+/g, '$1$1')
  if (!squeezed) return 'Nameless'
  return squeezed.charAt(0).toUpperCase() + squeezed.slice(1)
}
