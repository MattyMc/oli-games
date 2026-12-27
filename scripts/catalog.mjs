import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

export const suite = {
  name: "Oli's Games ❤️ Daddy", description: 'Choose a game to play on this device, online or offline.',
  orientation: 'any', color: '#4336c9',
}

export function checkSlug(slug) {
  if (typeof slug !== 'string' || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug) ||
      ['assets', 'covers', 'icons', 'fonts', 'suite'].includes(slug)) {
    throw new Error('Use a unique lower-case game name such as rocket-race.')
  }
}

export function catalog(root = 'games', drafts = false) {
  const keys = new Set()
  const games = []
  for (const folder of readdirSync(root, { withFileTypes: true })) {
    if (!folder.isDirectory() || folder.name.startsWith('.')) continue
    checkSlug(folder.name)
    const slug = folder.name
    const dir = join(root, slug)
    const info = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'))
    if (![info.name, info.description, info.storageKey].every(s => typeof s === 'string' && s.trim())
      || !['ipad', 'phone', 'both'].includes(info.device)
      || !['landscape','portrait','any'].includes(info.orientation)
      || typeof info.published !== 'boolean' || !/^#[a-fA-F0-9]{6}$/.test(info.color)
      || !/^cover\.(webp|png|jpg|svg)$/.test(info.cover)) throw new Error('Check metadata in ' + dir + '/game.json')
    if (keys.has(info.storageKey)) throw new Error('Duplicate local storage key in ' + dir)
    keys.add(info.storageKey)
    for (const file of ['README.md','index.html',info.cover, ...[180,192,512].map(n => 'public/icons/icon-' + n + '.png')]) {
      if (!statSync(join(dir,file)).size) throw new Error('Missing ' + join(dir,file))
    }
    if (info.published || drafts) games.push({ ...info, slug })
  }
  return games.sort((a,b) => a.slug.localeCompare(b.slug))
}

export function manifest(info) {
  // Browsers resolve the install ID against the origin, unlike scope and start_url.
  const id = '/oli-games/' + (info.slug ? info.slug + '/' : '')
  return {
    name: info.name, short_name: info.name, description: info.description,
    id, scope: './', start_url: './', display: 'standalone', orientation: info.orientation,
    background_color: info.color, theme_color: info.color,
    icons: [192, 512].map(n => ({
      src: './icons/icon-' + n + '.png', type: 'image/png', sizes: n + 'x' + n,
    })),
  }
}
