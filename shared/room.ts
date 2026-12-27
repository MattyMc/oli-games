export interface Game {
  slug: string
  name: string
  device: 'ipad' | 'phone' | 'both'
  orientation: 'landscape' | 'portrait' | 'any'
  cover: string
}
export const exitMessage = 'game-room:exit'
// Game Room always serves the frame and game from the same origin.
const frame = new URLSearchParams(location.search).get('room') === '1' && window.frameElement
export const inRoom = !!frame

// Standalone games can provide a different title or brand instead of this button.
export function connectRoom(button: HTMLButtonElement) {
  button.hidden = !inRoom
  if (frame) button.onclick = () => frame.dispatchEvent(new Event(exitMessage))
}

export function enableOffline(status: (message: string) => void) {
  if (__PREVIEW__) {
    status('Development preview.')
    return
  }
  if (!('serviceWorker' in navigator)) {
    status('Open over HTTPS to set up offline play.')
    return
  }
  status('Preparing offline play…')
  async function install() {
    // A game inside the selector uses the suite's precache. A direct visit
    // installs a smaller worker with only this game's files.
    if (inRoom) {
      await navigator.serviceWorker.ready
    } else {
      const registration = await navigator.serviceWorker.register('./sw.js')
      // An enclosing collection worker may already control this page.
      const worker = registration.active ?? registration.installing ?? registration.waiting
      if (!worker) throw new Error('No worker available')
      if (worker.state !== 'activated') {
        await new Promise<void>((resolve, reject) => {
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated') resolve()
            if (worker.state === 'redundant') reject()
          })
        })
      }
    }
    status('Ready for offline play.')
  }
  void install().catch(() => status('Open online to finish setting up offline play.'))
}
