# Kids Mahjong

**iPad and phone · Either orientation · Ages 5–7** · [Play Kids Mahjong](https://mattymc.github.io/oli-games/kids-mahjong/) · [Open Game Room](https://mattymc.github.io/oli-games/)

Tap two identical tiles to take them off the table. Tap a tile to lift it and mark it with a gold check. Find its exact match. The counter shows how many pairs are left. There is no clock, life counter or penalty for trying a pair. Tap a selected tile again to put it back. On Level 15, a miss clears the selection with a soft tap and a wiggle.

## Playing together

- **Level 1** starts with four pairs. Every tile is available.
- **Level 2** has five pairs. Look at the bowling pins. Two red bands go with two red bands, and one blue band goes with one blue band.
- **Levels 3–5** introduce the Mahjong rule. A tile needs a clear left or right side. Removing a pair frees up other tiles. Shaded tiles with a lock must wait.
- **Levels 6–14** add stacks. A tile must also be clear on top. Look for differences like one or two windows on a rocket, stripes on a sail or the number of dots on a die.
- **[Level 15](https://mattymc.github.io/oli-games/kids-mahjong/?practice=15)** has 32 tiles in little bridges, diagonal steps and a three-tier centre. Lift the top tile of a bridge to free both tiles underneath. Steps reveal one tile at a time. The piles change places on replay. Count the pins, stars or shells and check each colour’s position. Two sets of six pins might both have two blue pins, but do the blue ones sit in the same corners?
- **Hint** lights a playable pair on request. If the selected tile can be matched now, Hint shows its partner. Otherwise it shows another pair. Every legal match leaves a way to finish.

## Controls and saves

The first move starts a quiet instrumental loop. Tap the speaker to mute or restore all sound. In **Pause**, switch **Music** and **Effects** on or off separately. Every cue also has a visual response. The game follows the device's reduced motion setting.

Tap **Pause** to read the rules, resume or choose an unlocked level. Choosing a different level starts a fresh deal there and replaces the current board. Completed levels stay unlocked. After the last board, **Play again** starts a new run with the levels still available. Leaving the game pauses play. Inside Game Room, use the house button to return to the collection.

A [practice link](https://mattymc.github.io/oli-games/kids-mahjong/?practice=15) starts a single level from scratch. Change the number after `?practice=` to try any level from 1 to 15. Practice leaves the regular game’s progress, unlocks and sound settings untouched. Use **Pause → Back to my game** to return.

The current deal, matched pairs, highest completed level and sound setting stay in local storage under `oli-games.kids-mahjong.v1`. Music and effects choices use `oli-games.kids-mahjong.v1.audio`. If you have a saved game on the original Level 15, finish that board and replay the level to see the new piles. If storage is disabled the board lasts for the session. Clearing site data or deleting an installed app can erase progress. The game has no accounts, analytics or off-site requests.

## Install and check offline play

1. Open [Kids Mahjong](https://mattymc.github.io/oli-games/kids-mahjong/) in Safari to install just this game, or [Game Room](https://mattymc.github.io/oli-games/) for the whole collection.
2. Tap **Share → Add to Home Screen**. Turn on **Open as Web App** if offered and tap **Add**.
3. Open the new icon online. Look for **Ready for offline play** in Pause or the Game Room download menu.
4. Match a pair, close the game, turn on Airplane Mode and open the same icon. The remaining pair count and tile positions should be the same. The collection and a separate installation can have separate saves.

## Development

From the [repository root](../../README.md), use Node.js 24 and run `npm test` and `npm run build`. Use `npm run preview` for service worker checks. The game lives at `/kids-mahjong/` in the local preview.

[game.ts](src/game.ts) defines the board shapes, picture families, deals, moves and save validation. [main.ts](src/main.ts) runs the touch controls and feedback. [Tests](tests/game.test.mjs) explore legal match orders and check that similar pictures stay distinct. [patterns.ts](src/patterns.ts) defines the last board’s pattern rows, piles and a solution. [sound.ts](src/sound.ts) runs the local audio and stops playback when paused. The illustrations, original instrumental music and effects are bundled locally.
