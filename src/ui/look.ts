/* Colour theme and lettering. Stored apart from the save, so a reset game
   keeps the player's look. `?theme=` and `?font=` override for screenshots. */

export type Theme = 'tavern' | 'slate'
export type Lettering = 'book' | 'pixel' | 'pixel-all'

export interface LookPrefs {
  theme: Theme
  font: Lettering
}

const KEY = 'tin-shield-look'
const THEMES: Theme[] = ['tavern', 'slate']
const FONTS: Lettering[] = ['book', 'pixel', 'pixel-all']

let prefs: LookPrefs = { theme: 'tavern', font: 'pixel' }

function pick<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

export function loadLook(): LookPrefs {
  let stored: Partial<LookPrefs> = {}
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<LookPrefs>
  } catch {
    stored = {}
  }
  const params = new URLSearchParams(location.search)
  prefs = {
    theme: pick(params.get('theme') ?? stored.theme, THEMES, 'tavern'),
    // Pixel headings and readable body copy by default.
    font: pick(params.get('font'), FONTS, 'pixel'),
  }
  apply()
  return prefs
}

export function look(): LookPrefs {
  return prefs
}

export function setLook(next: Partial<LookPrefs>): void {
  prefs = { ...prefs, ...next }
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs))
  } catch {
    // Private mode: the look lasts for this visit.
  }
  apply()
}

function apply(): void {
  const root = document.documentElement
  root.dataset.theme = prefs.theme
  root.dataset.font = prefs.font
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', prefs.theme === 'slate' ? '#16181b' : '#120b07')
}
