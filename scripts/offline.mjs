import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative, sep } from 'node:path'

// Run for each game first, then the suite. A game update changes the suite revision too.
export function offline(root) {
  const worker = readFileSync('shared/worker.js', 'utf8')
  const assets = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter(name => name !== 'sw.js')
    .sort()
  const hash = createHash('sha256').update(worker)
  for (const name of assets) hash.update(name).update(readFileSync(join(root, name)))
  writeFileSync(join(root, 'sw.js'), [
    'const revision = "' + hash.digest('hex').slice(0, 16) + '"',
    'const assets = ' + JSON.stringify(assets), worker
  ].join('\n'))
}
