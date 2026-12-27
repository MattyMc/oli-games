# Shared game components

Start with [the root guide](../README.md#create-a-game) and the [starter source](../templates/game/src/). Keep the reusable pieces small enough for a standalone game to ship only what it needs.

## Settings in each game folder

| `game.json` field | Meaning |
| --- | --- |
| `name` and `description` | Short display name and a plain description of the activity |
| `device` | `phone`, `ipad` or `both`, used for the menu label |
| `orientation` | `portrait`, `landscape` or `any`, used for the label and web app manifest. Handle rotation in the game too. |
| `color` | Six-digit hex launch and theme color such as `#40289d` |
| `storageKey` | Stable key unique across all games, such as `oli-games.rocket-race.v1` |
| `cover` | A file named `cover.webp`, `cover.png`, `cover.jpg` or `cover.svg` beside `game.json`. Use a wide image around 2.15 to 1. The menu adds the title and play button. |
| `published` | `false` for local development only. Set to `true` to include the game in the production build and menu. |

Use the game's `public/icons/icon-180.png` for the Apple touch icon and `icon-192.png` and `icon-512.png` for the manifest. Replace the starter copies so the installed game is easy to recognize.

## Components

- [base.css](base.css) supplies the local [Fredoka font](fonts/OFL.txt), touch defaults, focus rings and reduced-motion CSS. Import it at the top of the game's stylesheet. For animated canvases, check the user's motion preference in code.
- [device-store.ts](device-store.ts) exposes `deviceStore(game.storageKey)`. Its `read()` returns unknown JSON or `null`. Validate before use. Its `write(value)` returns a boolean. If saving fails, retain the current session in memory. Store only the information the game needs. Never clear the entire origin.
- [room.ts](room.ts) exposes `connectRoom(button)`. It shows a return button when Game Room embeds the game. In a standalone game the button stays hidden. Use `inRoom` to customize the title screen.
- Call `enableOffline(message => { ... })` once per entry point and show the message in the settings or install panel. Game Room registers the suite worker. Direct game visits register a worker scoped to the game folder. Development skips registration.
- [worker.js](worker.js) is a template. [The build](../scripts/build.mjs) generates relative manifests and [versioned caches](../scripts/offline.mjs) from the final files. Keep fetches within the app folder. The suite includes all released game files. Each game cache covers only its own build. Updating the worker must preserve caches belonging to other games.

## Example

```ts
import game from '../game.json' with { type: 'json' }
import { deviceStore } from '../../../shared/device-store.ts'
import { connectRoom, enableOffline } from '../../../shared/room.ts'

const storage = deviceStore(game.storageKey)
const saved = storage.read()
let count = typeof saved === 'number' && Number.isSafeInteger(saved) && saved >= 0 ? saved : 0
document.querySelector<HTMLButtonElement>('#star')!.onclick = () => {
  count += 1
  storage.write(count)
}
connectRoom(document.querySelector<HTMLButtonElement>('#back')!)
enableOffline(message => {
  document.querySelector('#offline')!.textContent = message
})
```

For a larger game, see how [Number Pop validates and migrates its saves](../games/number-pop/src/store.ts) and [manages sound, rotation and parent controls](../games/number-pop/src/main.ts).
