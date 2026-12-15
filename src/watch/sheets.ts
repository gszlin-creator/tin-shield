// The small runtime copies travel with the versioned JS. A cached 404 or an
// old stylesheet cannot point a new rig at a missing or incompatible painting.
import watch from './sheets/watch.webp?inline'
import forms from './sheets/kin-forms.webp?inline'
import bands from './sheets/kin-bands.webp?inline'
import paths from './sheets/kin-paths.webp?inline'

const sources = { watch, 'kin-forms': forms, 'kin-bands': bands, 'kin-paths': paths }
type Sheet = keyof typeof sources
const requests = new Map<Sheet, Promise<HTMLImageElement>>()

function readImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Sprite image unavailable'))
    img.src = src
  })
}
export function sheet(name: Sheet) {
  const existing = requests.get(name)
  if (existing) return existing
  const request = readImage(sources[name])
    .catch(() => readImage(import.meta.env.BASE_URL + 'kesh/' + name + '.png?fallback=1'))
    .catch((error) => {
      requests.delete(name)
      throw error
    })
  requests.set(name, request)
  return request
}
