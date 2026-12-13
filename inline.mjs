import { readFile, writeFile } from 'node:fs/promises'
let file = await readFile('dist/index.html', 'utf8')
for (const [tag, path] of file.matchAll(
  /<(?:script|link) [^>]*?(?:src|href)="\/?(assets\/[^"]+)"[^>]*>(?:<\/script>)?/g,
)) {
  const source = await readFile('dist/' + path, 'utf8')
  const js = source.replaceAll('</script', '<\\/script')
  file = file.replace(tag, () =>
    path.endsWith('.css') ? '<style>' + source + '</style>' : '<script type="module">' + js + '</script>',
  )
}
const assets = new Set(file.match(/\/assets\/[\w-]+\.(?:glb|png)/g))
if (assets.size !== 4) throw Error('缺少场景资源')
for (const path of assets) {
  const data = await readFile('dist' + path, 'base64')
  const mime = path.endsWith('.png') ? 'image/png' : 'model/gltf-binary'
  file = file.replaceAll(path, () => 'data:' + mime + ';base64,' + data)
}
await writeFile('dist/Rainline-Apex.html', file)
