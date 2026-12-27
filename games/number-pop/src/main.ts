import { connectRoom, enableOffline, inRoom } from '../../../shared/room.ts'
import { configure, playingLevels } from './number-pop/lesson.ts'
import { showMap } from './number-pop/map.ts'
import { NumberPop } from './number-pop/game.ts'
import { Sound } from './number-pop/sound.ts'
import { Effects, motion } from './number-pop/effects.ts'
import { parentSettings } from './number-pop/parents.ts'
import { load, save } from './store.ts'
import type { Cue } from './number-pop/cues.ts'

const home = document.querySelector<HTMLElement>('#library')!
const map = document.querySelector<HTMLElement>('#map')!
const levels = document.querySelector<HTMLButtonElement>('#levels')!
const board = document.querySelector<HTMLElement>('#game')!
const play = document.querySelector<HTMLButtonElement>('#play')!
const mute = document.querySelector<HTMLButtonElement>('#sound')!
const settings = document.querySelector<HTMLButtonElement>('#settings')!
const dialog = document.querySelector<HTMLDialogElement>('#parents')!
const pause = document.querySelector<HTMLElement>('#pause')!
const portrait = matchMedia('(orientation: portrait)')
const state = load()
const sound = new Sound()
const fx = new Effects(document.querySelector('canvas')!)
let active: NumberPop | undefined
let welcome = true
let offline = ''

function updateAudio() {
  sound.enabled = state.settings.sound
  sound.music = state.settings.music
  sound.effects = state.settings.effects
  mute.setAttribute('aria-label', sound.enabled ? 'Mute sound' : 'Turn on sound')
  mute.querySelector('use')!.setAttribute('href', sound.enabled ? '#volume' : '#muted')
  if (!sound.enabled) sound.stop()
}

function updateTitle() {
  updateAudio()
  levels.hidden = !playingLevels(state.settings)
  levels.querySelector('span')!.textContent = 'Level ' + (state.path.step + 1)
  levels.setAttribute('aria-label', 'My Levels, level ' + (state.path.step + 1))
}

updateTitle()
dialog.addEventListener('close', updateTitle)
mute.onclick = () => {
  state.settings.sound = !state.settings.sound
  updateAudio()
  save(state)
  sound.unlock()
  active?.onSoundChange()
}

function library() {
  active?.stop()
  active = undefined
  pause.hidden = true
  board.hidden = true
  board.replaceChildren()
  map.hidden = true
  map.replaceChildren()
  updateTitle()
  home.hidden = settings.hidden = false
  mute.hidden = false
  play.focus({ preventScroll: true })
}

function resume() {
  if (!active || portrait.matches || document.hidden) return
  pause.hidden = true
  board.inert = false
  mute.hidden = false
  sound.unlock()
  active.start(welcome)
  welcome = false
}

function suspend() {
  if (!active) return
  active.stop()
  board.inert = true
  pause.hidden = false
  mute.hidden = true
}

function openMap() {
  library()
  sound.stop()
  home.hidden = settings.hidden = true
  map.hidden = false
  showMap(map, state.path, library, step => {
    if (step > state.path.unlocked) return
    configure(state, state.settings, step)
    save(state)
    start()
  })
}

levels.onclick = openMap
play.onclick = start

function start() {
  map.hidden = true
  map.replaceChildren()
  sound.stop()
  sound.unlock()
  fx.clear()
  home.hidden = settings.hidden = true
  board.hidden = false
  active = new NumberPop(board, state, sound, fx, library, openMap)
  if (portrait.matches) suspend()
  else resume()
}

document.querySelector<HTMLButtonElement>('#resume')!.onclick = resume
document.querySelector<HTMLButtonElement>('#exit-pause')!.onclick = library
portrait.addEventListener('change', () => {
  if (!active) return
  if (portrait.matches) suspend()
  else resume()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  sound.stop()
  suspend()
})
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && (active || !map.hidden)) library()
})

for (const button of home.querySelectorAll<HTMLButtonElement>('.sample')) {
  button.onclick = () => {
    sound.unlock()
    void sound.effect('pop')
    void sound.say(Number(button.dataset.number) as Cue)
    const rect = button.querySelector('span')!.getBoundingClientRect()
    fx.burst(rect.x + rect.width / 2, rect.y + rect.height / 2, 22)
    if (motion()) button.animate([{ scale: '1' }, { scale: '.91' }, { scale: '1.07' }, { scale: '1' }], 450)
  }
}

const openParents = parentSettings(dialog, state)
settings.onclick = () => {
  sound.stop()
  showStatus()
  openParents()
}

for (const file of ['stage', 'clouds', 'pilot', 'pinata', 'jar', 'full', 'red', 'green', 'pink', 'blue']) {
  const image = new Image()
  image.src = './art/' + file + '.webp'
}

function showStatus() {
  document.querySelector('#storage')!.textContent = save(state)
    ? 'Progress stays on this device. ' + offline : 'Storage is off. Progress lasts until the app closes.'
}

document.querySelector<HTMLElement>('#game-brand')!.hidden = inRoom
connectRoom(document.querySelector<HTMLButtonElement>('#to-room')!)
enableOffline(message => {
  offline = message
  if (dialog.open) showStatus()
})
