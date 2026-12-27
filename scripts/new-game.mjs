import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSlug } from './catalog.mjs'

const project = join(import.meta.dirname, '..')

export function createGame(root, slug, name, device, orientation) {
  checkSlug(slug)
  if (!name?.trim() || /[\r\n<>]/.test(name) || !['phone', 'ipad', 'both'].includes(device) ||
      !['landscape', 'portrait', 'any'].includes(orientation)) {
    throw new Error('Try npm run new-game -- rocket-race "Rocket Race" phone portrait')
  }

  const dir = join(root, slug)
  // Creating the directory first prevents overwriting an existing game.
  mkdirSync(dir)
  cpSync(join(project, 'templates/game'), dir, { recursive: true })
  cpSync(join(project, 'suite/public/icons'), join(dir, 'public/icons'), { recursive: true })
  const info = {
    name: name.trim(), description: 'Tap the star to count how many you can collect.',
    device, orientation, color: '#40289d', storageKey: 'oli-games.' + slug + '.v1',
    cover: 'cover.svg', published: false,
  }
  writeFileSync(join(dir, 'game.json'), JSON.stringify(info, null, 2) + '\n')
  const label = { ipad: 'iPad', phone: 'Phone', both: 'Phone and iPad' }[device]
  writeFileSync(join(dir, 'README.md'), [
    '# ' + info.name, '',
    '**' + label + ' · ' + orientation + ' · Draft**', '',
    'Tap the star to add one to your count. The count stays on this device under `' + info.storageKey + '`.', '',
    'Run `npm run dev` from the [repository root](../../README.md) and open `/' + slug + '/` or choose the game in Game Room.', '',
    'Before release, describe the goal, controls, settings, local saves and offline checks here. Replace the starter art, review `game.json` and set `published` to `true` when ready.', '',
    'After deployment, open [the game](https://mattymc.github.io/oli-games/' + slug + '/) in Safari and choose **Share → Add to Home Screen**. Open it online once for offline play.', '',
  ].join('\n'))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    createGame(join(project, 'games'), ...process.argv.slice(2))
    console.log('Created games/' + process.argv[2] + ' as a draft. Run npm run dev to try it.')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
