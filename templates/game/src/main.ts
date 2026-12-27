import { connectRoom, enableOffline } from '../../../shared/room.ts'
import { deviceStore } from '../../../shared/device-store.ts'
import game from '../game.json' with { type: 'json' }
import { readCount } from './score.ts'

document.title = game.name
document.querySelector('h1')!.textContent = game.name
connectRoom(document.querySelector<HTMLButtonElement>('#back')!)
enableOffline(message => {
  document.querySelector('#offline')!.textContent = message
})

const store = deviceStore(game.storageKey)
let count = readCount(store.read())
const output = document.querySelector('output')!
output.value = String(count)
document.querySelector<HTMLButtonElement>('#star')!.onclick = () => {
  count += 1
  output.value = String(count)
  store.write(count)
}
