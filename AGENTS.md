# Working on Oli Games

- Read [README.md](README.md) and the [shared components guide](shared/README.md) before adding a game. Read the game's README when modifying an existing game.
- Before creating a new game, ask the user what to name it and wait for their answer unless they have already supplied a title. Use their title to derive the folder name and URL.
- Run commands from the repository root using Node.js 24. Start new games with `npm run new-game -- <slug> "<title>" <device> <orientation>`. Keep unfinished games in draft mode.
- Build each game as a touch-first, offline PWA for its declared phone or iPad orientation. Keep a direct entry point and a clear way back to Game Room when embedded.
- Use `shared/` for common code, `games/<slug>/` for game-specific files and `game.json` for install metadata. Keep a game's URL and save key stable. Migrate existing saves when the data shape changes.
- Keep all player settings and history on the device. Bundle all media locally. Avoid analytics, accounts, off-site requests, external fonts and secrets. This is a public repository.
- Make feedback encouraging. Provide large tap targets, mute and visual cues, reduced-motion support and a safe way to pause and resume.
- Update the game's README and tests with its behavior. Add new releases to the root game list. Verify `npm test`, `npm run build` and both the standalone and Game Room flows, including offline play and saved progress.
- Only source files belong in Git. The workflow deploys built files on pushes to `main`. Never hand-edit generated `dist/` files.
