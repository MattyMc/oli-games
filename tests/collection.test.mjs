import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog, checkSlug, manifest, suite } from '../scripts/catalog.mjs'
import { createGame } from '../scripts/new-game.mjs'
import { offline } from '../scripts/offline.mjs'

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'oli-games-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

test('a game folder is a single URL component and cannot replace a suite folder', () => {
  for (const slug of [undefined, '', '.', '../game', 'a/b', 'A B', 'icons', 'covers', 'assets', 'suite']) {
    assert.throws(() => checkSlug(slug))
  }
  checkSlug('rocket-race-2')
})

test('every published PWA has a distinct install identity relative to its folder', () => {
  const origin = 'https://example.org/oli-games/'
  const games = catalog()
  assert.ok(games.some(game => game.slug === 'number-pop'))
  assert.ok(games.some(game => game.slug === 'kids-mahjong'))
  const ids = new Set()
  for (const app of [suite, ...games]) {
    const url = app.slug ? origin + app.slug + '/' : origin
    const base = url + 'manifest.webmanifest'
    const meta = manifest(app)
    const installName = app === suite ? "Oli's Games ❤️ Daddy" : app.name
    assert.equal(meta.name, installName)
    assert.equal(meta.short_name, installName)
    assert.equal(meta.display, 'standalone')
    assert.equal(meta.orientation, app.orientation)
    for (const field of ['scope', 'start_url']) assert.equal(new URL(meta[field], base).href, url)
    const id = new URL(meta.id, new URL(url).origin).href
    assert.equal(id, url)
    assert.deepEqual(meta.icons.map(icon => icon.sizes), ['192x192', '512x512'])
    ids.add(id)
  }
  assert.equal(ids.size, games.length + 1)
})

test('the starter makes a playable draft without overwriting existing games', t => {
  const root = workspace(t)
  const args = [root, 'rocket-race', 'Rocket Race', 'phone', 'portrait']
  createGame(...args)
  assert.throws(() => createGame(...args), /EEXIST/)
  assert.deepEqual(catalog(root), [])
  const [draft] = catalog(root, true)
  assert.equal(draft.device, 'phone')
  assert.equal(draft.orientation, 'portrait')
  assert.equal(draft.storageKey, 'oli-games.rocket-race.v1')
  assert.throws(() => createGame(root, 'new', 'New', 'unknown', 'portrait'))
  const file = join(root, draft.slug, 'game.json')
  writeFileSync(file, JSON.stringify({ ...draft, published: true }))
  assert.equal(catalog(root)[0].name, 'Rocket Race')
  writeFileSync(join(root, draft.slug, 'README.md'), '')
  assert.throws(() => catalog(root), /README.md/)
})

test('the catalog rejects games with overlapping save keys', t => {
  const root = workspace(t)
  for (const slug of ['one', 'two']) createGame(root, slug, slug, 'both', 'any')
  const [first, second] = catalog(root, true)
  writeFileSync(join(root, second.slug, 'game.json'), JSON.stringify({ ...second, storageKey: first.storageKey }))
  assert.throws(() => catalog(root), /Duplicate local storage key/)
})

test('a game update refreshes the suite cache but leaves sibling caches unchanged', t => {
  const root = workspace(t)
  const a = join(root, 'first')
  const b = join(root, 'second')
  for (const slug of ['first', 'second']) createGame(root, slug, slug, 'both', 'any')
  const revision = dir => readFileSync(join(dir, 'sw.js'), 'utf8').split('\n')[0]
  const files = dir => JSON.parse(readFileSync(join(dir, 'sw.js'), 'utf8').split('\n')[1].slice('const assets = '.length))
  const build = () => {
    for (const dir of [a, b, root]) offline(dir)
    return [a, b, root].map(revision)
  }
  const before = build()
  assert.deepEqual(build(), before)
  assert.ok(files(root).includes('second/index.html'))
  assert.ok(files(a).includes('index.html'))
  assert.ok(!files(a).some(file => file.includes('second/') || file === 'sw.js'))
  writeFileSync(join(a, 'index.html'), '<title>Updated</title>')
  const after = build()
  assert.notEqual(after[0], before[0])
  assert.equal(after[1], before[1])
  assert.notEqual(after[2], before[2])
})
