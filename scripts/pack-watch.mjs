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
const css = read('dist/' + style[1]).replace(
  /url\(\/tin-shield\/([^)]+)\)/g,
  (_, file) => 'url(' + embed(file) + ')',
)
const code = read('dist/' + script[1]).replace(
  /\/tin-shield\/((?:assets|folio)\/[\w.-]+\.webp)/g,
  (_, file) => embed(file),
)
const licenses = [
  read('node_modules/@fontsource-variable/alegreya/LICENSE'),
  read('src/horde/plates/LICENSE'),
].join('\n')
mkdirSync('playtest', { recursive: true })
writeFileSync(
  'playtest/Tin-Shield.html',
  html
    .replace('./favicon.svg', embed('favicon.svg'))
    .replace(script[0], () => '<script type="module">' + code + '</script>')
    .replace(style[0], () => '<style>' + css + '</style>') +
    '\n<!--' +
    licenses.replaceAll('--', '–') +
    '-->',
)
