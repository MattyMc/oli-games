import { connectRoom, enableOffline } from '../../../shared/room.ts'
import { deviceStore } from '../../../shared/device-store.ts'
import metadata from '../game.json' with { type: 'json' }
import { deal, hint, levels, match, openTiles, restore, won } from './game.ts'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement
const store = deviceStore(metadata.storageKey)
let game = restore(store.read())
const board = el('board')
const dialog = document.querySelector('dialog')!
const stars = el('stars')
const message = el('message')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-aspect-ratio: 3/4)')
const star = '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#star"/></svg>'
const lock = '<svg viewBox="0 0 40 40" class="lock" aria-hidden="true"><use href="#lock"/></svg>'
const clips = {
  tap: new Audio('./audio/tap.wav'),
  match: new Audio('./audio/match.wav'),
  win: new Audio('./audio/win.wav'),
}
let tiles: HTMLButtonElement[] = []
let selected: number | undefined
let highlights: number[] = []
let winTimer = 0
let helpTimer = 0

function sound(clip: HTMLAudioElement) {
  if (!game.sound || document.hidden) return
  clip.currentTime = 0
  void clip.play().catch(() => {}) // Silent play if audio is unavailable.
}

function save() {
  el('storage').hidden = store.write(game)
}

function updateSound() {
  button('sound').setAttribute('aria-label', game.sound ? 'Mute sound' : 'Turn on sound')
  button('sound').querySelector('use')!.setAttribute('href', game.sound ? '#speaker' : '#muted')
}

button('sound').onclick = () => {
  game.sound = !game.sound
  updateSound()
  if (game.sound) sound(clips.tap)
  else for (const clip of Object.values(clips)) clip.pause()
  save()
}

function instructions() {
  const layout = levels[game.level - 1]
  if (layout.warmup) return game.level === 1 ? 'Tap two matching tiles' : 'Look closely at the stripes'
  return game.level === 3 ? 'Match the bright end tiles' : 'Match the bright tiles exactly'
}

function placeTiles() {
  const layout = levels[game.level - 1]
  // Only the introductory board can wrap freely without changing the rules.
  const wrap = game.level === 1 && narrow.matches
  const cols = wrap ? 2 : layout.width
  const rows = wrap ? 4 : layout.height
  board.classList.toggle('dense', rows >= 5)
  board.style.setProperty('--ratio', String(cols * 1.113 / (rows * 1.298)))
  board.style.setProperty('--cols', String(cols))
  board.style.setProperty('--rows', String(rows))
  tiles.forEach((tile, i) => {
    const slot = layout.slots[i]
    tile.style.left = (wrap ? i % 2 : slot.x) * 100 / cols + '%'
    tile.style.top = (wrap ? Math.floor(i / 2) : slot.y) * 100 / rows + '%'
    tile.classList.toggle('raised', !!slot.z)
  })
}

function paint() {
  const open = openTiles(game)
  tiles.forEach((tile, i) => {
    if (game.found.includes(game.faces[i])) return
    const blocked = !open.includes(i)
    tile.classList.toggle('blocked', blocked)
    tile.classList.toggle('hinted', highlights.includes(i))
    tile.setAttribute('aria-pressed', String(selected === i))
    tile.setAttribute('aria-disabled', String(blocked))
    tile.tabIndex = blocked ? -1 : 0
  })
}

function progress() {
  const total = game.faces.length / 2
  stars.setAttribute('aria-valuemax', String(total))
  stars.setAttribute('aria-valuenow', String(game.found.length))
  stars.style.setProperty('--count', String(total > 6 ? Math.ceil(total / 2) : total))
  stars.classList.toggle('two-rows', total > 6)
  for (const [i, slot] of [...stars.children].entries()) {
    slot.classList.toggle('filled', i < game.found.length)
  }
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
  sound(clips.tap)
  showHint()
}

function celebrate(at: HTMLButtonElement) {
  at.disabled = true
  at.classList.remove('hinted')
  at.removeAttribute('aria-pressed')
  at.setAttribute('aria-hidden', 'true')
  at.classList.add('gone')
  if (reduced.matches) return
  const spark = document.createElement('div')
  spark.className = 'spark'
  spark.innerHTML = star
  const from = at.getBoundingClientRect()
  const to = stars.children[game.found.length - 1].getBoundingClientRect()
  const size = Math.min(from.width * .54, 110)
  spark.style.width = size + 'px'
  document.body.append(spark)
  const point = (box: DOMRect) => 'translate(' + (box.left + (box.width - size) / 2) +
    'px,' + (box.top + (box.height - size) / 2) + 'px)'
  const flight = spark.animate([
    { transform: point(from) + ' scale(.25)', opacity: 0 },
    { transform: point(from) + ' scale(1.15)', opacity: 1, offset: .25 },
    { transform: point(to) + ' scale(' + to.width / size + ')', opacity: 1 },
  ], { duration: 530, easing: 'ease-in-out' })
  flight.onfinish = () => spark.remove()
}

function finish() {
  const last = game.level === levels.length
  message.textContent = last ? 'You finished all ' + levels.length + ' levels!' : 'You found every pair!'
  button('next').querySelector('span')!.textContent = last ? 'Play again' : 'Next level'
  el('win').hidden = false
  if (!dialog.open && !document.hidden) button('next').focus({ preventScroll: true })
}

function choose(i: number) {
  clearTimeout(helpTimer)
  const tile = tiles[i]
  if (won(game) || game.found.includes(game.faces[i])) return
  if (!openTiles(game).includes(i)) {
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
    sound(clips.tap)
    if (first !== i) selected = i
    message.textContent = selected === undefined ? instructions() : 'Find its exact match'
  } else if (match(game, first, i)) {
    save()
    highlights = []
    progress()
    celebrate(tiles[first])
    celebrate(tile)
    sound(clips.match)
    message.textContent = 'Nice match!'
    if (won(game)) {
      button('hint').disabled = true
      sound(clips.win)
      winTimer = window.setTimeout(finish, reduced.matches ? 0 : 600)
    } else {
      helpTimer = window.setTimeout(() => { message.textContent = instructions() }, 1300)
      if (moveFocus) tiles[openTiles(game)[0]].focus({ preventScroll: true })
    }
  } else {
    sound(clips.tap)
    message.textContent = 'Look closely and try again'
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
  stars.innerHTML = star.repeat(game.faces.length / 2)
  progress()
  tiles = game.faces.map((picture, i) => {
    const tile = document.createElement('button')
    tile.className = 'tile'
    tile.hidden = game.found.includes(picture)
    tile.setAttribute('aria-label', picture)
    tile.innerHTML = '<img src="./art/' + picture.replace(' ', '-') + '.webp" alt="">' + lock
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
  game = deal(level, game)
  save()
  draw()
}

button('next').onclick = () => start(game.level % levels.length + 1)
function pause() {
  if (dialog.open) return
  clearTimeout(helpTimer)
  for (const clip of Object.values(clips)) clip.pause()
  const layout = levels[game.level - 1]
  el('rules').textContent = layout.warmup
    ? 'Match identical pictures. Tap Hint to see a pair.'
    : 'Find identical tiles. Each needs a free left or right side.' + (layout.stacked ? ' Clear tiles on top first.' : '')
  el('levels').replaceChildren(...levels.map((_, i) => {
    const level = i + 1
    const option = document.createElement('button')
    option.disabled = level > game.completed + 1
    option.setAttribute('aria-label', 'Level ' + level + (level <= game.completed ? ', completed' : ''))
    option.innerHTML = option.disabled ? lock : String(level)
    if (level === game.level) option.setAttribute('aria-current', 'true')
    option.onclick = () => {
      if (level === game.level && !won(game)) dialog.close()
      else start(level)
    }
    return option
  }))
  dialog.showModal()
}

button('pause').onclick = pause
button('resume').onclick = () => dialog.close()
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
  if (document.hidden && !won(game)) pause()
})
narrow.addEventListener('change', placeTiles)
connectRoom(button('back'))
connectRoom(button('exit'))
enableOffline(status => { el('offline').textContent = status })
updateSound()
save()
draw()
