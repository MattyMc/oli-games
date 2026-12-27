import { preview } from 'vite'
import { watch } from 'node:fs'
import { buildCollection } from './build.mjs'

await buildCollection(true)
const server = await preview({
  configFile: false,
  build: {outDir: '.preview'},
  preview: {port:5173, headers:{'Cache-Control':'no-store'}},
})
server.printUrls()
let queued = Promise.resolve()
let timer
for (const folder of ['suite','games','shared']) {
  watch(folder, {recursive:true}, () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      queued = queued.then(() => buildCollection(true)).catch(error => console.error(error.message))
    }, 100)
  })
}
