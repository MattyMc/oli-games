import { cues, groups, type Cue } from './cues.ts'

function recording(name: string) {
  const bytes = fetch('./audio/' + name + '.mp3')
    .then(response => response.ok ? response.arrayBuffer() : undefined)
    .catch(() => undefined)
  let track: Promise<AudioBuffer> | undefined
  return async (context: AudioContext) => {
    const buffer = await bytes
    if (buffer) return track ??= context.decodeAudioData(buffer)
  }
}

// The voice, music and effects have independent lifetimes. A new prompt only stops speech.
export class Sound {
  enabled = true
  music = true
  effects = true
  private bed?: AudioBufferSourceNode
  private volume?: GainNode
  private playing = new Set<AudioBufferSourceNode>()
  private session = 0
  private loop = recording('clouds')
  private clips = { pop: recording('pop'), thump: recording('thump') }
  private context?: AudioContext
  private resuming?: Promise<void>
  private source?: AudioBufferSourceNode
  private serial = 0
  private voice = recording('voice')
  private lesson = recording('groups')

  // Called directly from a tap, including after an iOS audio interruption.
  unlock() {
    if (!this.enabled) return
    try {
      const ctx = this.context ??= new AudioContext()
      if (ctx.state !== 'running') {
        this.resuming = Promise.race([
          ctx.resume().catch(() => {}),
          new Promise<void>(resolve => window.setTimeout(resolve, 1200)),
        ])
      }
    } catch { /* Every prompt also has a visual form. */ }
  }

  async startMusic() {
    const ctx = this.context
    const session = this.session
    if (!this.enabled || !ctx) return
    try {
      if (this.effects) {
        for (const load of Object.values(this.clips)) void load(ctx).catch(() => {})
      }
      if (!this.music || this.bed) return
      const buffer = await this.loop(ctx)
      if (!buffer || session !== this.session || this.bed) return
      const source = this.bed = ctx.createBufferSource()
      this.volume = ctx.createGain()
      this.volume.gain.value = 0
      source.buffer = buffer
      source.loop = true
      source.connect(this.volume).connect(ctx.destination)
      source.start()
      this.duck(!!this.source)
    } catch { /* Missing optional music must never delay a prompt. */ }
  }

  private duck(talking: boolean) {
    if (!this.volume || !this.context) return
    this.volume.gain.setTargetAtTime(talking ? .12 : .31, this.context.currentTime, talking ? .035 : .23)
  }

  async effect(name: 'pop' | 'thump', rate = 1) {
    const ctx = this.context
    const session = this.session
    if (!ctx || !this.enabled || !this.effects) return
    try {
      const buffer = await this.clips[name](ctx)
      if (!buffer || session !== this.session) return
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.playbackRate.value = rate
      const gain = ctx.createGain()
      gain.gain.value = name === 'pop' ? .72 : 1.05
      node.connect(gain).connect(ctx.destination)
      node.onended = () => this.playing.delete(node)
      this.playing.add(node)
      node.start()
    } catch { /* Keep the visual feedback available. */ }
  }

  stop() {
    this.session++
    this.stopVoice()
    this.bed?.stop()
    this.bed = undefined
    this.volume = undefined
    for (const node of this.playing) node.stop()
    this.playing.clear()
  }

  stopVoice() {
    this.serial++
    this.source?.stop()
    this.source = undefined
    this.duck(false)
  }

  async say(cue: Cue): Promise<boolean> {
    this.stopVoice()
    const serial = this.serial
    const ctx = this.context
    if (!this.enabled || !ctx) return false
    try {
      const track = await (Object.hasOwn(groups, cue) ? this.lesson(ctx) : this.voice(ctx))
      if (!track) return false
      // A cached recording can finish decoding before WebKit starts the device.
      if (ctx.state !== 'running') await this.resuming
      if (serial !== this.serial || ctx.state !== 'running') return false
      const node = this.source = ctx.createBufferSource()
      node.buffer = track
      node.connect(ctx.destination)
      this.duck(true)
      node.onended = () => {
        if (node === this.source) {
          this.source = undefined
          this.duck(false)
        }
      }
      const [start, length] = cues[cue]
      node.start(0, start, length)
      return true
    } catch {
      return false
    }
  }
}
