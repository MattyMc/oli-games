import { connectRoom, enableOffline } from '../../../shared/room.ts'
import { deviceStore } from '../../../shared/device-store.ts'
import metadata from '../game.json' with { type: 'json' }
import { countingBoard, isPattern, marks, patterns } from './patterns.ts'
import { listen, silence, type Effect } from './sound.ts'
import { boardFor, deal, hint, levels, match, openTiles, restore, won } from './game.ts'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement
const store = deviceStore(metadata.storageKey)
const requested = Number(new URLSearchParams(location.search).get('practice'))
const practice = Number.isInteger(requested) && requested >= 1 && requested <= levels.length
let game = restore(store.read())
// A direct practice link is a fresh, unsaved game. Leave the regular save intact.
if (practice) game = deal(requested, { ...game, completed: requested - 1 })
const board = el('board')
const dialog = document.querySelector('dialog')!
const counter = el('progress')
const message = el('message')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-aspect-ratio: 3/4)')
const lock = '<svg viewBox="0 0 40 40" class="lock" aria-hidden="true"><use href="#lock"/></svg>'
const settings = deviceStore(metadata.storageKey + '.audio')
const preferences = settings.read() as { music?: boolean, effects?: boolean } | null
const enabled = { music: preferences?.music !== false, effects: preferences?.effects !== false }
const counting = () => boardFor(game) === countingBoard
const small = matchMedia('(orientation: portrait)')
let tiles: HTMLButtonElement[] = []
let selected: number | undefined
let highlights: number[] = []
let winTimer = 0
let helpTimer = 0

function sound(effect?: Effect) {
  if (game.sound && !dialog.open) listen(enabled.music, enabled.effects ? effect : undefined)
}

function save() {
  if (!practice) el('storage').hidden = store.write(game)
}

function updateSound() {
  for (const key of ['music', 'effects'] as const) {
    const on = game.sound && enabled[key]
    button(key).setAttribute('aria-checked', String(on))
    button(key).querySelector('span')!.textContent = on ? 'On' : 'Off'
  }
  button('sound').setAttribute('aria-label', game.sound ? 'Mute sound' : 'Turn on sound')
  button('sound').querySelector('use')!.setAttribute('href', game.sound ? '#speaker' : '#muted')
}

button('sound').onclick = () => {
  game.sound = !game.sound
  if (game.sound) sound('tap')
  else silence()
  updateSound()
  save()
}

for (const key of ['music', 'effects'] as const) {
  button(key).onclick = () => {
    if (!game.sound) {
      enabled.music = enabled.effects = false
      game.sound = true
    }
    enabled[key] = !enabled[key]
    if (!enabled.music && !enabled.effects) {
      game.sound = false
      // The master speaker can always turn the full mix back on.
      enabled.music = enabled.effects = true
    }
    if (!practice) settings.write(enabled)
    updateSound()
    save()
  }
}

function instructions() {
  const layout = boardFor(game)
  if (layout === countingBoard) return ''
  if (layout.warmup) return game.level === 1 ? 'Tap two matching tiles' : 'Look closely at the stripes'
  return game.level === 3 ? 'Match the bright end tiles' : 'Match the bright tiles exactly'
}

function placeTiles() {
  const layout = boardFor(game)
  // Rotate the entire final formation in portrait so the same pairs stay free.
  const wrap = game.level === 1 && narrow.matches
  const turn = counting() && small.matches
  const cols = wrap ? 2 : turn ? layout.height : layout.width
  const rows = wrap ? 4 : turn ? layout.width : layout.height
  board.classList.toggle('dense', rows >= 5)
  board.classList.toggle('intro', layout.warmup)
  board.style.setProperty('--ratio', String(cols / rows * (counting() ? .84 : 1.113 / 1.298)))
  board.style.setProperty('--cols', String(cols))
  board.style.setProperty('--rows', String(rows))
  tiles.forEach((tile, i) => {
    const slot = layout.slots[i]
    const x = wrap ? i % 2 : turn ? layout.height - 1 - slot.y : slot.x
    const y = wrap ? Math.floor(i / 2) : turn ? slot.x : slot.y
    const lift = counting() ? slot.z : 0
    // Step each outer pile away from its neighbour so it never hides a stripe.
    const lean = x < (cols - 1) / 2 ? -1 : 1
    tile.style.left = (x + lean * lift * .063) * 100 / cols + '%'
    const rise = turn && y > (rows - 1) / 2 ? .08 : -.107
    tile.style.top = (y + lift * rise) * 100 / rows + '%'
    tile.style.setProperty('--layer', String(slot.z))
    tile.classList.toggle('raised', !!slot.z)
  })
}

function paint() {
  const open = openTiles(game)
  tiles.forEach((tile, i) => {
    if (game.found.includes(game.faces[i])) return
    const blocked = !open.includes(i)
    tile.classList.toggle('blocked', blocked)
    if (counting()) tile.setAttribute('aria-hidden', String(blocked))
    tile.classList.toggle('hinted', highlights.includes(i))
    tile.setAttribute('aria-pressed', String(selected === i))
    tile.setAttribute('aria-disabled', String(blocked))
    tile.tabIndex = blocked ? -1 : 0
  })
}

function progress() {
  const total = game.faces.length / 2
  counter.setAttribute('aria-valuemax', String(total))
  counter.setAttribute('aria-valuenow', String(game.found.length))
  const remaining = total - game.found.length
  el('remaining').textContent = String(remaining)
  el('unit').textContent = remaining === 1 ? ' pair' : ' pairs'
}

function showHint() {
  clearTimeout(helpTimer)
  if (won(game)) return
  highlights = hint(game, selected)
  if (selected !== undefined && !highlights.includes(selected)) selected = undefined
  message.textContent = 'Tap the two glowing tiles!'
  paint()
}

button('hint').onclick = () => {
  sound('tap')
  showHint()
}

function celebrate(at: HTMLButtonElement) {
  at.disabled = true
  at.classList.remove('hinted')
  at.removeAttribute('aria-pressed')
  at.setAttribute('aria-hidden', 'true')
  at.classList.add('gone')
  if (reduced.matches) return
  // Keep feedback local. A matched pair reveals the next layer in place.
  counter.animate([{ scale: '1' }, { scale: '1.09' }, { scale: '1' }], 310)
}

function finish() {
  const last = !practice && game.level === levels.length
  message.textContent = last ? 'You finished all ' + levels.length + ' levels!' : 'You found every pair!'
  button('next').querySelector('span')!.textContent = practice || last ? 'Play again' : 'Next level'
  el('win').hidden = false
  if (!dialog.open && !document.hidden) button('next').focus({ preventScroll: true })
}

function choose(i: number) {
  clearTimeout(helpTimer)
  const tile = tiles[i]
  if (won(game) || game.found.includes(game.faces[i])) return
  if (!openTiles(game).includes(i)) {
    sound('tap')
    if (!reduced.matches) tile.animate([{translate:'-4% 0'}, {translate:'4% 0'}, {translate:'0 0'}], 240)
    message.textContent = 'That tile is blocked'
    helpTimer = window.setTimeout(() => { message.textContent = instructions() }, 1250)
    return
  }

  const first = selected
  const moveFocus = tile.matches(':focus-visible')
  selected = undefined
  if (!highlights.includes(i)) highlights = []
  if (first === undefined || first === i) {
    sound(first === i ? 'tap' : 'select')
    if (first !== i) selected = i
    message.textContent = selected === undefined || counting() ? instructions() : 'Find its exact match'
  } else if (match(game, first, i)) {
    save()
    highlights = []
    progress()
    celebrate(tiles[first])
    celebrate(tile)
    sound('match')
    message.textContent = counting() ? '' : 'Nice match!'
    if (won(game)) {
      button('hint').disabled = true
      sound('win')
      winTimer = window.setTimeout(finish, reduced.matches ? 0 : 600)
    } else {
      helpTimer = window.setTimeout(() => { message.textContent = instructions() }, 1300)
      if (moveFocus) tiles[openTiles(game)[0]].focus({ preventScroll: true })
    }
  } else {
    sound('tap')
    message.textContent = counting() ? 'Check the count and the colours' : 'Look closely and try again'
    highlights = []
    if (!reduced.matches) {
      for (const target of [tiles[first], tile]) {
        target.animate([{rotate:'0deg'}, {rotate:'-4deg'}, {rotate:'4deg'}, {rotate:'0deg'}], 300)
      }
    }
  }
  paint()
}

function draw() {
  clearTimeout(winTimer)
  clearTimeout(helpTimer)
  selected = undefined
  highlights = []
  el('win').hidden = true
  button('hint').disabled = won(game)
  message.textContent = instructions()
  el('level').textContent = 'Level ' + game.level
  document.body.classList.toggle('counting', counting())
  progress()
  tiles = game.faces.map((picture, i) => {
    const tile = document.createElement('button')
    tile.className = 'tile'
    tile.hidden = game.found.includes(picture)
    tile.setAttribute('aria-label', picture)
    if (isPattern(picture)) {
      const rows = patterns[picture]
      const pattern = document.createElement('span')
      pattern.className = 'pattern rows-' + rows.length
      pattern.classList.toggle('pins', picture.includes('pins'))
      pattern.setAttribute('aria-hidden', 'true')
      for (const row of rows) {
        const line = document.createElement('span')
        for (const code of row) {
          const img = new Image()
          img.src = './art/' + marks[code as keyof typeof marks] + '.webp'
          img.alt = ''
          line.append(img)
        }
        pattern.append(line)
      }
      tile.append(pattern)
    } else {
      tile.innerHTML = '<img src="./art/' + picture.replace(' ', '-') + '.webp" alt="">' + lock
    }
    tile.onclick = () => choose(i)
    return tile
  })
  board.replaceChildren(...tiles)
  placeTiles()
  paint()
  if (won(game)) finish()
}

function start(level: number) {
  if (dialog.open) dialog.close()
  sound()
  game = deal(level, game)
  save()
  draw()
}

button('next').onclick = () => start(practice ? game.level : game.level % levels.length + 1)
function pause() {
  if (dialog.open) return
  clearTimeout(helpTimer)
  silence()
  const layout = boardFor(game)
  el('rules').textContent = counting()
    ? 'Match uncovered tiles at the edges. Count the pictures and check where each colour goes.'
    : layout.warmup
    ? 'Match identical pictures. Tap Hint to see a pair.'
    : 'Find identical tiles. Each needs a free left or right side.' + (layout.stacked ? ' Clear tiles on top first.' : '')
  el('level-picker').hidden = practice
  el('regular').hidden = !practice
  if (!practice) el('levels').replaceChildren(...levels.map((_, i) => {
    const level = i + 1
    const option = document.createElement('button')
    option.disabled = level > game.completed + 1
    option.setAttribute('aria-label', 'Level ' + level + (level <= game.completed ? ', completed' : ''))
    option.innerHTML = option.disabled ? lock : String(level)
    if (level === game.level) option.setAttribute('aria-current', 'true')
    option.onclick = () => {
      if (level === game.level && !won(game)) resume()
      else start(level)
    }
    return option
  }))
  dialog.showModal()
}

button('pause').onclick = pause
function resume() {
  dialog.close()
  sound()
}
button('resume').onclick = resume
dialog.oncancel = event => { event.preventDefault(); resume() }
dialog.onclose = () => {
  if (won(game)) button('next').focus({ preventScroll: true })
  else if (selected === undefined && !highlights.length) message.textContent = instructions()
}
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open) {
    event.preventDefault()
    pause()
  }
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  if (!won(game)) pause()
  else silence()
})
window.addEventListener('pagehide', silence)
small.addEventListener('change', placeTiles)
narrow.addEventListener('change', placeTiles)
connectRoom(button('back'))
connectRoom(button('exit'))
enableOffline(status => { el('offline').textContent = status })
updateSound()
save()
draw()
