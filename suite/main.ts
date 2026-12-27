import { enableOffline, exitMessage, type Game } from '../shared/room.ts'

declare const __GAMES__: Game[]
const room = document.querySelector<HTMLElement>('#room')!
const games = document.querySelector<HTMLElement>('#games')!
const links = document.querySelector<HTMLElement>('#links')!
const dialog = document.querySelector('dialog')!
const install = document.querySelector<HTMLButtonElement>('#install')!
const native = document.querySelector<HTMLButtonElement>('#native-install')!
const devices = { ipad: 'iPad', phone: 'Phone', both: 'Phone & iPad' }
const rotations = { landscape: 'Landscape', portrait: 'Portrait', any: 'Any orientation' }
let player: HTMLIFrameElement | undefined
let lastButton: HTMLButtonElement | undefined

function openGame(game: Game, button: HTMLButtonElement) {
  if (player) return
  lastButton = button
  player = document.createElement('iframe')
  player.title = game.name
  player.src = './' + game.slug + '/?room=1'
  player.addEventListener(exitMessage, exitGame)
  history.pushState({ game: game.slug }, '')
  room.hidden = true
  document.body.append(player)
  player.focus()
}

function closePlayer() {
  if (!player) return
  player.remove()
  player = undefined
  room.hidden = false
  lastButton?.focus({ preventScroll: true })
}

function exitGame() {
  closePlayer()
  if (history.state?.game) history.back()
}

window.addEventListener('popstate', closePlayer)
window.addEventListener('keydown', event => {
  if (player && event.key === 'Escape') exitGame()
})

for (const game of __GAMES__) {
  const button = document.createElement('button')
  button.className = 'game'
  button.innerHTML = `<img class="cover" alt="">
    <span class="caption">
      <span class="copy">
        <strong></strong>
        <span class="device">
          <svg viewBox="0 0 44 34" aria-hidden="true">
            <rect x="2.5" y="2.5" width="39" height="29" rx="5"/>
            <circle cx="36" cy="17" r="2.25" fill="currentColor" stroke="none"/>
          </svg>
        </span>
      </span>
      <span class="start"><svg viewBox="0 0 60 70" aria-hidden="true">
        <path d="M6 11Q6 1 16 6L53 29Q62 35 53 41L16 64Q6 69 6 59Z" />
      </svg></span>
    </span>`
  button.querySelector('img')!.src = game.cover
  button.querySelector('strong')!.textContent = game.name
  const device = button.querySelector('.device')!
  device.classList.toggle('phone', game.device === 'phone')
  device.append(devices[game.device] + ' · ' + rotations[game.orientation])
  button.onclick = () => openGame(game, button)
  games.append(button)
  const link = document.createElement('a')
  link.href = './' + game.slug + '/'
  link.textContent = game.name
  links.append(link)
}

install.onclick = () => dialog.showModal()
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  native.hidden = false
  native.onclick = async () => {
    native.hidden = true
    await (event as Event & { prompt(): Promise<void> }).prompt()
  }
})
enableOffline(message => {
  document.querySelector('#status')!.textContent = 'Game Room · ' + message
})
