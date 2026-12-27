# Oli Games

[**Open Game Room**](https://mattymc.github.io/oli-games/) · [**Play Kids Mahjong**](https://mattymc.github.io/oli-games/kids-mahjong/) · [**Play Number Pop!**](https://mattymc.github.io/oli-games/number-pop/)

A home for small, touch-friendly games for phones and iPads.

- **Install the suite** for a simple picture menu. Game Room downloads every published game for offline play.
- **Install one game** from its own link for a shortcut straight to its title screen. It downloads just that game.
- **Keep play private.** Settings and progress stay on the device. No sign-in, analytics, ads or cloud saves.
- **Add games in one place.** Each game has a folder, a README and its own install link. The menu discovers games automatically.

| Game | Best on | What to do | Guide |
| --- | --- | --- | --- |
| [Kids Mahjong](https://mattymc.github.io/oli-games/kids-mahjong/) | iPad or phone · Either orientation | Spot the differences and clear 15 boards of matching picture tiles. | [Rules, levels and offline play](games/kids-mahjong/README.md) |
| [Number Pop!](https://mattymc.github.io/oli-games/number-pop/) | iPad · Landscape | Listen for a number, pop the matching balloon and fill the confetti jar. | [Parent settings, learning path and progress](games/number-pop/README.md) |

## Install on an iPad

1. In Safari, open [Game Room](https://mattymc.github.io/oli-games/) to install the collection as **Oli's Games ❤️ Daddy**. For a single game under its own name, use a direct game link from the download menu.
2. Choose **Share → Add to Home Screen**. Look under **More** if needed. Turn on **Open as Web App** if offered and tap **Add**. See [Apple’s iPad guide](https://support.apple.com/en-ca/guide/ipad/ipad8f1f7a29/ipados).
3. Launch the new icon once online. Wait for **Ready for offline play** in the download menu or the game's settings. Try reopening in Airplane Mode.

Use the same icon each time to keep progress together. Safari and separate Home Screen apps may have independent storage. Deleting an app, clearing site data or device storage eviction can erase local saves. This repository and the hosted game artwork are public. The games never upload player history.

## Run locally

Use Node.js 24 and npm. Run commands from the top of the repository.

```sh
git clone https://github.com/MattyMc/oli-games.git
cd oli-games
npm ci
npm run dev
```

Open the URL printed in the terminal. The development server rebuilds when game files change. Refresh the page to see changes. Development includes drafts and skips service workers.

## Create a game

- **Choose a short permanent folder name.** It becomes the public URL and app identity. Use lowercase letters, digits and hyphens.
- **Run the starter.** For a portrait phone game, use `npm run new-game -- rocket-race "Rocket Race" phone portrait`. The last two arguments accept `phone`, `ipad` or `both` and `portrait`, `landscape` or `any`.
- **Open `games/rocket-race/`.** The starter has a tappable star, a local save, a test, an offline status and a way back to Game Room. Run `npm run dev` and try both the menu and `/rocket-race/`.
- **Make it yours.** Replace the example in `src/`, update `game.json`, draw a wide cover and supply square PNG icons at 180, 192 and 512 pixels. Put the game's own images and sounds under `public/`.
- **Write the game README.** Describe the goal, device, orientation, controls, parent settings, saved data, offline check and install link. Add a row to the table above.
- **Publish when ready.** Change `published` to `true` in `game.json`. Run `npm test`, `npm run build` and `npm run preview`. Test the checklist below before pushing to `main`. Drafts stay off the deployed site. Any code committed to this public repository is visible.

The build discovers `games/*/game.json`. No menu edits, second repository or hand-written service worker are needed. The example would appear at `https://mattymc.github.io/oli-games/rocket-race/`.

## Guidelines for every game

- Ship a standalone progressive web app (PWA) that also runs inside Game Room. Keep asset URLs relative to the game. Bundle fonts, audio and artwork for offline use.
- Keep settings and progress in the game's unique `storageKey`. Validate saved data on load and preserve older saves when settings change. Handle disabled storage gracefully. Never commit player data or credentials.
- Tell players which device and orientation work best. Use large touch targets, clear labels and a visible way home. Pause play when the screen rotates out of a required orientation or the app goes into the background.
- Give players a sound control and visual alternatives for spoken instructions. Respect reduced motion. For learning games, give helpful retries and put detailed progress in the parent view.
- Share reusable code through [shared/](shared/README.md). Keep rules, art and game-specific settings inside the game folder. Include a local README and tests with every game.

## Where things live

| Folder | Purpose |
| --- | --- |
| [suite/](suite/) | Game Room, the picture menu and install instructions |
| [games/](games/) | One self-contained source folder per game |
| [shared/](shared/README.md) | Save helpers, navigation, offline handling, touch styles and font license |
| [templates/game/](templates/game/) | Starting point copied by `npm run new-game` |
| [scripts/](scripts/) | Catalog validation, game creation, development and production builds |
| [tests/](tests/) | Collection tests. Each game also has `games/<name>/tests/` |

## Check and release

- Run `npm test` for collection and game tests. Run `npm run build` to check TypeScript, validate metadata and produce `dist/`.
- Run `npm run preview`. In a fresh browser profile, open the suite online, go offline, reload, play and return home. In another fresh profile, repeat from the direct game URL. Verify a save survives a relaunch.
- Check touch, rotation, audio, mute and reduced motion on the target device. Look for clipped buttons or accidental scrolling. Confirm the game makes no third-party requests.
- A push to `main` runs [the Pages workflow](.github/workflows/pages.yml). It tests and builds before publishing `dist/`. The suite lives at `/oli-games/` and each game at `/oli-games/<name>/`. Generated builds stay out of Git.
- To pick up an update, open the installed app online, allow the download to finish, close all its windows and reopen it. Installed games and Game Room update independently.
