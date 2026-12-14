// Bundle the single-entry production build so the whole shift works offline.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
const mime = {
  png: 'image/png',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
}
function embed(file) {
  const type = mime[file.split('.').pop()]
  if (!type) throw Error('Unknown type ' + file)
  return 'data:' + type + ';base64,' + readFileSync('dist/' + file).toString('base64')
}
const html = read('dist/index.html')
const script = html.match(/<script [^>]*src="\/tin-shield\/([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link rel="stylesheet"[^>]*href="\/tin-shield\/([^"]+)"[^>]*>/)
const images = new Map()
const styles = read('dist/' + style[1]).replace(
  /url\(\/tin-shield\/([^)]+)\)/g,
  (_, file) => {
    // Large data URLs can exceed the browser's CSS custom property limit.
    if (file.startsWith('assets/') || file.endsWith('.png')) return 'url(' + embed(file) + ')'
    if (!images.has(file)) images.set(file, '--atlas-' + images.size)
    return 'var(' + images.get(file) + ')'
  },
)
const assets = Array.from(images, ([file, name]) => name + ':url(' + embed(file) + ')').join(';')
const css = ':root{' + assets + '}' + styles
const licenses = ['@fontsource-variable/nunito', '@fontsource-variable/bitter', '@fontsource/pixelify-sans']
  .map((name) => read('node_modules/' + name + '/LICENSE'))
  .join('\n')
mkdirSync('playtest', { recursive: true })
writeFileSync(
  'playtest/Tin-Shield.html',
  html
    .replace('./favicon.svg', embed('favicon.svg'))
    .replace(script[0], () => '<script type="module">' + read('dist/' + script[1]) + '</script>')
    .replace(style[0], () => '<style>' + css + '</style>') +
    '\n<!--' +
    licenses.replaceAll('--', '–') +
    '-->',
)
