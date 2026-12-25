// Build a portable, offline copy and a source distribution from an allowlist.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { zipSync, strToU8 } from 'fflate'
const read = (name) => readFileSync('dist/' + name, 'utf8')
const license = read('THREE-LICENSE.txt')
const document = read('index.html')
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="module">\n/*' +
      license +
      '*/\n' +
      read(file).replace(/<\/script/gi, '<\\/script') +
      '\n</script>',
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, file) => '<style>' + read(file) + '</style>',
  )
if (
  !document.includes('WebGLRenderer') ||
  document.includes('src="./assets') ||
  /assets\/[^\s/]+\.mp3/.test(document)
)
  throw Error('Failed standalone validation')
writeFileSync('dist/Abyssal-Explorer.html', document)
const files = [
  'index.html',
  '.gitignore',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vite.config.mjs',
  'README.md',
  '.github/workflows/pages.yml',
]
for (const dir of ['scripts', 'tests', 'public', 'src'])
  for (const name of readdirSync(dir)) files.push(dir + '/' + name)
const entries = Object.fromEntries(files.map((name) => ['abyssal-explorer/' + name, readFileSync(name)]))
entries['abyssal-explorer/Abyssal-Explorer.html'] = strToU8(document)
writeFileSync('dist/Abyssal-Explorer.zip', zipSync(entries, { level: 8 }))
