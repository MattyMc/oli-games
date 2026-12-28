// Start playback only on a user gesture, including after a Safari interruption.
function clip(path: string) {
  const bytes = fetch('./audio/' + path)
    .then(response => response.ok ? response.arrayBuffer() : undefined)
    .catch(() => undefined)
  let decoded: Promise<AudioBuffer> | undefined
  return async (ctx: AudioContext) => {
    const data = await bytes
    if (data) return decoded ??= ctx.decodeAudioData(data)
  }
}

const tracks = {
  music: clip('still-water.mp3'),
  select: clip('select.wav'),
  tap: clip('tap.wav'),
  match: clip('match.wav'),
  win: clip('win.wav'),
}
export type Effect = Exclude<keyof typeof tracks, 'music'>

let context: AudioContext | undefined
let generation = 0
let loop: AudioBufferSourceNode | undefined
let loopStart = 0
let offset = 0
const active = new Set<AudioBufferSourceNode>()

export function silence() {
  generation++
  if (loop && context) offset = (context.currentTime - loopStart) % loop.buffer!.duration
  for (const source of active) source.stop()
  active.clear()
  loop = undefined
}

async function play(ctx: AudioContext, track: keyof typeof tracks) {
  const current = generation
  try {
    const buffer = await tracks[track](ctx)
    if (!buffer || current !== generation || document.hidden || (track === 'music' && loop)) return
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = buffer
    source.connect(gain).connect(ctx.destination)
    if (track === 'music') {
      source.loop = true
      loop = source
      loopStart = ctx.currentTime - offset
      gain.gain.value = 0
      gain.gain.setTargetAtTime(.23, ctx.currentTime, .12)
    } else {
      gain.gain.value = track === 'match' ? 1.45 : track === 'win' ? 1.35 : .86
    }
    active.add(source)
    source.onended = () => active.delete(source)
    source.start(0, source.loop ? offset : 0)
  } catch { /* Keep playing silently if a recording is unavailable. */ }
}

export function listen(music: boolean, effect?: Effect) {
  if (document.hidden || (!music && !effect)) return
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume().catch(() => {})
    if (effect) void play(context, effect)
    if (music && !loop) void play(context, 'music')
  } catch { /* Visual cues also work with audio disabled. */ }
}
