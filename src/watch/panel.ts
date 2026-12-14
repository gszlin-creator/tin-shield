// Relative to the visible goblin, using Guild Street's dungeon bestiary.
// Keep taller encounters in frame by scaling the entire lane together.
const heights = [
  0.78, 0.94, 1.37, 1.09, 1.16, 1.89, 0.81, 1.77, 1.34, 0.89, 1.27, 1.04, 1.98, 0, 0, 0, 1.11, 1.26, 1.62, 1.48,
  1.51, 2.26,
]
function proportions(art: number, battle: boolean) {
  const foe = battle ? heights[art] : 0
  const unit = Math.min(battle ? 0.49 : 0.52, (art === 12 && battle ? 0.64 : 0.74) / Math.max(1, foe))
  return { unit, foe }
}
export function framing(art: number, battle: boolean) {
  const { unit, foe } = proportions(art, battle)
  const hero = unit / 0.9
  return '--hero:' + hero + ';--foe:' + unit * foe + ';--zoom:' + Math.max(1, unit * 2.28)
}

// Project each atlas onto the same pixel grid as the 64px hero. Cache once
// per sheet and density. CSS still owns cropping and movement.
const textures = new Map<string, Promise<string>>()
function texture(source: string, height: number) {
  const key = height + ':' + source.slice(-100)
  let result = textures.get(key)
  if (!result) {
    result = (async () => {
      const image = new Image()
      image.src = source
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = Math.round((image.width * height) / image.height)
      canvas.height = height
      const c = canvas.getContext('2d')!
      c.imageSmoothingQuality = 'high'
      c.drawImage(image, 0, 0, canvas.width, height)
      c.imageSmoothingEnabled = false
      c.globalAlpha = 0.32
      c.drawImage(image, 0, 0, canvas.width, height)
      return 'url(' + canvas.toDataURL() + ')'
    })()
    textures.set(key, result)
  }
  return result
}
const sheets = new Map<string, string>()
export function paintPanel(panel: HTMLElement, room: string, art: number, battle: boolean) {
  const { unit, foe } = proportions(art, battle)
  const rows = ['green', 'bloom', 'root', 'sluice', 'vault', 'way'].includes(room)
    ? 3
    : room === 'wet'
      ? 3.56
      : 4
  function apply(el: HTMLElement | null, key: string, height: number) {
    if (!el) return
    let src = sheets.get(key)
    if (!src) {
      const url = getComputedStyle(el).backgroundImage
      if (!url.startsWith('url("')) return
      src = url.slice(5, -2)
      sheets.set(key, src)
    }
    void texture(src, Math.round(height))
      .then((url) => {
        if (el.isConnected) el.style.backgroundImage = url
      })
      .catch(() => {
        /* The original background remains visible. */
      })
  }
  apply(panel.querySelector('.paint'), room, (rows * 58) / Math.min(unit, 0.44))
  if (battle) apply(panel.querySelector('.enemy i'), 'foe' + art, 58 * foe * (art >= 16 ? 2.3 : 4.2))
}
