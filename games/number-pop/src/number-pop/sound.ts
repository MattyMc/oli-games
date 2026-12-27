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

// Both recordings are bundled locally and decoded once on first use.
export class Sound {
  enabled = true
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

  stop() {
    this.serial++
    this.source?.stop()
    this.source = undefined
  }

  async say(cue: Cue): Promise<boolean> {
    this.stop()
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
      const [start, length] = cues[cue]
      node.start(0, start, length)
      return true
    } catch {
      return false
    }
  }
}
