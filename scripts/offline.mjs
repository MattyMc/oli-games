// Fingerprint the complete release. Do not activate over a game in progress.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const root = 'dist'
const worker = readFileSync('scripts/worker.js', 'utf8')
const assets = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => join(entry.parentPath,entry.name).slice(root.length + 1))
  .sort()
const hash = createHash('sha256').update(worker)
for (const name of assets) hash.update(name).update(readFileSync(join(root, name)))
writeFileSync('dist/sw.js', [
  'const revision = "' + hash.digest('hex').slice(0, 16) + '"',
  'const assets = ' + JSON.stringify(assets), worker
].join('\n'))
