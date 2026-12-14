/**
 * Randomness for words only. Line picks never touch the sim RNG (`state.rng`),
 * so adding, removing or rewriting lines cannot change loot, injuries or deaths.
 * Picks are still deterministic: the same hero, moment and situation give the same line.
 */
function hash(parts: readonly (string | number)[]): number {
  let h = 0x811c9dc5
  for (const part of parts) {
    const text = String(part)
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i)
      h = Math.imul(h, 0x01000193)
    }
    h ^= 0x2c
    h = Math.imul(h, 0x01000193)
  }
  // One round of mulberry32 to spread the bits.
  let t = (h + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), 1 | t)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function textRand(...parts: (string | number)[]): number {
  return hash(parts)
}

export function textPick<T>(list: readonly T[], ...parts: (string | number)[]): T {
  return list[Math.floor(hash(parts) * list.length)]
}
