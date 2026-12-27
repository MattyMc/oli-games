# Number Pop!

**iPad · Landscape** · [Install just Number Pop!](https://mattymc.github.io/oli-games/number-pop/) · [Open Game Room](https://mattymc.github.io/oli-games/) · [Repository guide](../../README.md)

Turn the iPad sideways and tap **Play** with the volume up. The pilot welcomes Oliver and a chorus calls out the number. Tap **Listen** to hear it again. Muting switches to a visual matching prompt. The three balloons on the home screen also speak when tapped.

## Install on an iPad

1. Open [Number Pop!](https://mattymc.github.io/oli-games/number-pop/) in Safari for a shortcut that launches the game directly. To use one icon for all the games, open [Game Room](https://mattymc.github.io/oli-games/) instead.
2. From **Share**, choose **Add to Home Screen**, using **More** if necessary. Turn on **Open as Web App** if offered and tap **Add**. [Apple’s iPad guide](https://support.apple.com/en-ca/guide/ipad/ipad8f1f7a29/ipados) shows the steps.
3. Launch the Home Screen icon once online. In Number Pop, open the gear and wait for **Ready for offline play**. To check it, switch on Airplane Mode, reopen the app and tap a balloon on the title screen.
4. Use the same icon each time. Different installations can keep separate progress. When playing through the collection, tap the home button to leave a round and **Game Room** on the title screen to return to the menu.

## Playing together

- **Learning path** starts with 10, 20 and 30. Auto offers one warm-up balloon, then two choices. After two independent choices it can grow to three. A pop that took extra help earns the same reward and schedules a review. Oliver can always try again.
- **Timing** comes from the balloons. They rise, linger, and fall. A missed wave repeats the same target and positions with a hint. A wrong tap gives a gentle bounce. A second one reveals the number and highlights its balloon. Every correct tap earns confetti, including assisted finds.
- **Rewards** come after six pops. Tap the piñata five times, then choose **Again** or **Home**. Current jar contents and piñata taps carry over between sessions.
- **Reduced Motion** keeps the balloons stationary during each timed wave. If audio is unavailable, a visual number cue lets play continue.

## Learning path

Open the gear on the title screen and choose **Practice → Learning path**. Choose any **Level** and **Step** and tap **Save**, or let the game move ahead by itself.

| Level | What Oliver practises |
| --- | --- |
| 1. First tens | Recognise 10, 20 and 30 as one, two and three groups of ten. |
| 2. Add ones | See what changes from 10 to 11 and 20 to 21. Compare 11 with 21, then try 12 and 22. |
| 3. Bigger tens | Add 40, 50, 60, 70, 80, 90 and 100 one at a time, with earlier tens in between. |
| 4. Teens & twenties | Compare 13 and 23, 14 and 24, and so on through 19 and 29. The ones stay the same while the tens change. |
| 5. Teens or tens? | Listen for the difference between 13 and 30, 14 and 40, and so on through 19 and 90. |
| 6. Mixed review | Keep playing with 10–30 and every multiple of ten through 100. The rotation starts fresh so the early numbers still come up. |

When Oliver pops a new number on the path, the guide explains it with dots in two rows of five. For 21 he sees two full blue frames and one orange dot. The game also shows the explanation after a highlighted hint. No timer runs during the explanation. Tap the picture to continue early.

Each correct first choice among multiple balloons earns a star for the current focus number. Solo balloons, very early taps, hints, extra waves and corrected answers all earn confetti but do not add stars. Two stars per focus number move the lesson ahead. The jar runs independently of the lesson. No star is lost on a mistake. The parent view keeps partial steps when you switch activities. Selecting a completed step lets Oliver play it again.

The sequence draws on the NCETM guides to [groups of ten](https://ncetm.org.uk/classroom-resources/primm-108-composition-of-numbers-multiples-of-10-up-to-100/) and [how teens are made](https://ncetm.org.uk/classroom-resources/primm-110-composition-of-numbers-11-19/), and the IES guidance on [building from what a child already knows](https://ies.ed.gov/ncee/WWC/PracticeGuide/18). The order and two-star rule are game design choices. Use the stars as a guide for what to practise, since a correct tap can also be a guess.

## Choosing questions

Under **Practice → Pick a range**, choose **10–30**, **10–20**, **20–30**, **1–10**, **1–30** or **Tens**. Tens uses only multiples of ten from 10 to 100. The 1–30 range favours double digits on four out of five regular turns. For a hand-picked set, tap **Custom**, select the exact numbers, then **Save**. Every balloon comes from that set.

Choose **2** or **3** balloons to skip the warm-up, or **1** for listening practice without advancing through the path. The game uses as many distinct choices as the set allows. Float times are 14, 10 or 7 seconds. Changing the number set keeps the jar and history. The close button discards unsaved changes.

## Reading Oliver’s progress

Open the gear and choose **Progress**. The table lists numbers with the most wrong taps first. No scores appear during play.

- **Pops** counts correct answers, including a correct tap after an earlier mistake. **With help** counts the subset that followed a wrong tap, a hint or an extra wave.
- **First try** counts first-tap successes out of eligible turns. It excludes single balloons, taps too early to hear the call, and turns with a hint or extra wave before the first tap. Muted matching turns can count here and are labelled in recent turns.
- **Tapped instead** shows each different number Oliver tapped and how often. For example, 30 × 2 on the row for 13 means he tapped 30 twice when asked for 13. Each wrong tap is saved immediately, even if he exits before the pop. A missed wave adds no wrong taps.
- **Recent turns** shows the last 100 turns with a tap or missed wave. Each entry includes the local time, prompt, balloons offered, mix-ups, result and any replays, visual cues, hints, early taps or extra waves. Repeated missed waves for one prompt stay in one entry. Per-number totals continue beyond the 100 entries.
- **Practice mix-ups** appears when there were wrong taps in the last 20 turns. It selects both sides of those mix-ups in Custom and chooses two or three balloons. Edit the selection and tap **Save** to use it. Recent mix-ups also guide which alternatives appear in reviews and custom practice.

On the first update, the original 1–30 default or the previous 10–30 default moves to the learning path. Other saved ranges, custom sets, rewards, answers, sound and timing settings carry over. Select **Pick a range** to return to the old 10–30 practice. The earliest version recorded only completed pops for the last practice range. Those counts carry over without inventing earlier mistakes or first tries.

## Privacy and storage

All artwork, speech and code ship together. The guide and number voices are generated audio. The game makes no requests to third-party services, requires no microphone or account, and includes no analytics. Only the static files need to be hosted. A host may have its own access logs.

The app saves settings, jar progress, celebrations and practice history in local storage under `olivers-games.number-pop.v1`. App assets live in Cache Storage. Clearing site data, deleting the app, switching addresses or device storage eviction can remove local progress or cached files. There is no cloud backup. When storage is disabled, the game continues for the current session.

## Development

Use Node.js 24 and npm from the [repository root](../../README.md). Run `npm ci`, then `npm run dev` and open `/number-pop/` at the displayed address. Run `npm test`, `npm run build` and `npm run preview` to test the production app. Only production builds register a service worker.

- [game.json](game.json) defines the menu and install settings. The build produces the standalone app at `dist/number-pop/`, including its own manifest, worker, illustrations, audio and font.
- [src/main.ts](src/main.ts) manages the title screen, parent view, sound, pause and return to Game Room. [src/number-pop/](src/number-pop/) contains the rules, learning path, history, animations and voice playback. [src/store.ts](src/store.ts) validates and migrates saves.
- To extend the range, include new spoken cues in the local audio files and update the offsets, range options, learning path and [tests](tests/).

Fredoka is bundled under the [SIL Open Font License](../../shared/fonts/OFL.txt).
