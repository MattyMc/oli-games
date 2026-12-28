# Kids Mahjong

**iPad and phone · Either orientation · Ages 5–7** · [Play Kids Mahjong](https://mattymc.github.io/oli-games/kids-mahjong/) · [Open Game Room](https://mattymc.github.io/oli-games/)

Tap two identical tiles to take them off the table. Tap a tile to lift it and mark it with a gold check. Find its exact match. The counter shows how many pairs are left. There is no clock, life counter or penalty for trying a pair. Tap a selected tile again to put it back. On the counting boards, a miss clears the selection with a soft tap and a wiggle.

## Playing together

- **Level 1** starts with four pairs. Every tile is available.
- **Level 2** has five pairs. Look at the bowling pins. Two red bands go with two red bands, and one blue band goes with one blue band.
- **Levels 3–5** grow from six to eight pairs. Level 3 introduces two blocked tiles. Look for a clear left or right side. Level 4 adds raised tiles. Level 5 puts the dice with three and five dots in view together.
- **Level 6** has nine pairs. Count three, four or five boats, balloons or rockets. All the pictures on any one tile are the same colour.
- **Levels 7–9** add colours in the centre, then along an edge. Level 9 keeps the same number of pairs as Level 8.
- **Levels 10–12** introduce three-high stacks. Match green cars on the left or right, then red sails at the top or bottom. By Level 12 there are two sets of patterns to tell apart.
- **Levels 13–14** build toward the final pin puzzle. Look for diagonally opposite blue shells, then find the six-pin designs with blue stripes in the top or bottom corners.
- **[Level 15](https://mattymc.github.io/oli-games/kids-mahjong/?practice=15)** has 32 tiles in little bridges, diagonal steps and a three-tier centre. Lift the top tile of a bridge to free both tiles underneath. Steps reveal one tile at a time. The piles change places on replay. Count the pins, stars or shells and check each colour’s position. Two sets of six pins might both have two blue pins, but do the blue ones sit in the same corners?
- **Levels 16–30** have 13 to 16 pairs each. Look for pictures such as sailboats, kites and rockets. The arrangements change from a racetrack to a butterfly, an hourglass and a heart.
- **Hint** lights a playable pair on request. If the selected tile can be matched now, Hint shows its partner. Otherwise it shows another pair. Every legal match leaves a way to finish.

## Choosing levels

Choose a numbered tile or use the gold button to play or continue. A star marks each completed level. Finishing a level opens the next one. During play, tap the level number or choose **Pause → All levels** to go back. Selecting another unlocked level starts a new deal and replaces the current board. Stars stay earned.

**Parent practice.** Tap any locked number and answer the multiplication question to try that board. Practice can be replayed. It leaves regular progress, unlocks and sound preferences untouched. Use **All levels** to return. A [practice link](https://mattymc.github.io/oli-games/kids-mahjong/?practice=15) accepts levels 1 through 30 and asks the same question if that level is locked.

**Reset progress.** On the level screen, choose **Reset progress**, answer the question and confirm the reset. This erases the saved Mahjong board and stars on this device and leaves just Level 1 open. Sound preferences and other games stay as they were.

## Controls and saves

The first move starts a quiet instrumental loop. Tap the speaker to mute or restore all sound. In **Pause**, switch **Music** and **Effects** on or off separately. Every cue also has a visual response. The game follows the device's reduced motion setting.

Tap **Pause** to read the rules or resume. After the last board, **Play again** starts a new run with all levels still available. Leaving the game pauses play. Inside Game Room, use the house button to return to the collection.

The current deal, matched pairs, highest completed level and sound setting stay in local storage under `oli-games.kids-mahjong.v1`. Music and effects choices use `oli-games.kids-mahjong.v1.audio`. A board already in progress keeps its original layout and pictures until you finish it or choose a different level. New deals use the updated progression. If storage is disabled the board lasts for the session. Clearing site data or deleting an installed app can erase progress. The game has no accounts, analytics or off-site requests.

## Install and check offline play

1. Open [Kids Mahjong](https://mattymc.github.io/oli-games/kids-mahjong/) in Safari to install just this game, or [Game Room](https://mattymc.github.io/oli-games/) for the whole collection.
2. Tap **Share → Add to Home Screen**. Turn on **Open as Web App** if offered and tap **Add**.
3. Open the new icon online. Start a level and look for **Ready for offline play** in Pause or the Game Room download menu.
4. Match a pair, close the game, turn on Airplane Mode and open the same icon. Choose **Continue**. The remaining pair count and tile positions should be the same. The collection and a separate installation can have separate saves.

## Development

From the [repository root](../../README.md), use Node.js 24 and run `npm test` and `npm run build`. Use `npm run preview` for service worker checks. The game lives at `/kids-mahjong/` in the local preview.

[game.ts](src/game.ts) defines the board shapes, picture families, deals, moves and save validation. [main.ts](src/main.ts) runs the touch controls and feedback. [Tests](tests/game.test.mjs) explore legal match orders and check that similar pictures stay distinct. [patterns.ts](src/patterns.ts) defines the counting lessons, picture patterns and Level 15 piles. [boards.ts](src/boards.ts) contains the other counting layouts. [level-picker.ts](src/level-picker.ts) handles selection and parent questions. [sound.ts](src/sound.ts) runs the local audio and stops playback when paused. The illustrations, original instrumental music and effects are bundled locally.
