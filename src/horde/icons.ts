const tokens = [
  'tribe',
  'food',
  'coin',
  'trail',
  'crest',
  'horn',
  'heart',
  'arrow',
  'pick',
  'tree',
  'fish',
  'hammer',
  'pot',
  'oil',
  'star',
  'den',
]
export function icon(name: string) {
  const index = tokens.indexOf(name)
  if (index >= 0)
    return `<i aria-hidden="true" class="token" style="background-position:${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%"></i>`
  const waves = name === 'sound' ? 'M16 8q4 4 0 8m3-11q6 7 0 14' : 'M16 9l6 6m0-6-6 6'
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h4l5-5v16l-5-5H3z${waves}"/></svg>`
}
