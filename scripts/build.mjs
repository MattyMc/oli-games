import { build } from 'vite'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { catalog, suite, manifest } from './catalog.mjs'
import { offline } from './offline.mjs'

export async function buildCollection(dev = false) {
  const entries = catalog('games', dev)
  const output = resolve(dev ? '.preview' : 'dist')
  const cards = entries.map(({ name, device, orientation, slug, cover }) =>
    ({ name, device, orientation, slug, cover: './covers/' + slug + cover.slice(5) }))

  async function buildApp(info, root, outDir) {
    const meta = manifest(info)
    await build({
      configFile: false, root, base: './', logLevel: 'warn',
      build: { outDir, target: 'safari16', emptyOutDir: true, sourcemap: false },
      define: {
        __GAMES__: JSON.stringify(info === suite ? cards : []),
        __PREVIEW__: JSON.stringify(dev),
      },
      plugins: [{
        name: 'install-metadata',
        transformIndexHtml() {
          const fields = {
            robots: 'noindex, nofollow',
            viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
            'theme-color': info.color,
            'mobile-web-app-capable': 'yes',
            'apple-mobile-web-app-capable': 'yes',
            'apple-mobile-web-app-status-bar-style': 'black-translucent',
            'apple-mobile-web-app-title': info.name,
          }
          return [
            ...Object.entries(fields).map(([name, content]) => ({ tag:'meta', attrs:{ name, content } })),
            {tag:'link', attrs:{ rel:'manifest', href:'./manifest.webmanifest' }},
            {tag:'link', attrs:{ rel:'apple-touch-icon', href:'./icons/icon-180.png' }},
            {tag:'link', attrs:{ rel:'icon', href:'./icons/icon-192.png' }},
          ]
        },
      }],
    })
    copyFileSync('shared/fonts/OFL.txt', join(outDir,'OFL.txt'))
    writeFileSync(join(outDir,'manifest.webmanifest'), JSON.stringify(meta, null, 2) + '\n')
  }

  await buildApp(suite, 'suite', output)
  mkdirSync(join(output,'covers'), {recursive:true})
  for (const [i, game] of entries.entries()) {
    const root = join('games',game.slug)
    const target = join(output,game.slug)
    await buildApp(game, root, target)
    copyFileSync(join(root,game.cover), join(output,cards[i].cover))
    if (!dev) offline(target)
  }
  if (!dev) offline(output)
  console.log('Built ' + suite.name + ' and ' + entries.map(g => g.name).join(', '))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildCollection()
