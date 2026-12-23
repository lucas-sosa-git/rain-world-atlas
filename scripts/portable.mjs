// Produce an independent HTML with inline fonts, PNG, JS, CSS and per-region data.
import { build } from 'vite'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
const result = await build({
  build: { write: false, assetsInlineLimit: 10000000, modulePreload: false, copyPublicDir: false },
})
const files = result.output
const js = files.find((f) => f.type === 'chunk').code
const css = files.find((f) => f.fileName.endsWith('.css')).source
const data = {}
for (const path of await readdir('public/maps')) {
  if (path.endsWith('.json'))
    data[path.slice(0, -5)] = gzipSync(await readFile('public/maps/' + path)).toString('base64')
}
const html = (await readFile('index.html', 'utf8'))
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '<script type="module" src="/src/main.jsx"></script>',
    () =>
      '<script>window.atlasData=' +
      JSON.stringify(data) +
      '</script><script type="module">' +
      js.replaceAll('</script', '<\\/script') +
      '</script>',
  )
await writeFile('Rain World - Atlas.html', html)
console.log('Rain World - Atlas.html · ' + (html.length / 1e6).toFixed(1) + ' MB')
