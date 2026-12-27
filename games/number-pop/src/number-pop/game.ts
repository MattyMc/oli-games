import { save } from '../store.ts'
import { complete, hit, hitsToOpen, playingLevels, rating, question, shuffle, speeds, type Progress } from './lesson.ts'
import { recordReturn, recordTap, startTurn, totalWrong, type Turn } from './history.ts'
import { center, motion, type Effects } from './effects.ts'
import type { Sound } from './sound.ts'
import { cues, type Cue } from './cues.ts'
import { steps } from './path.ts'
import { stars } from './map.ts'
import { frames } from './frames.ts'

const art = (name: string, css = '') => `<img class="${css}" alt="" src="./art/${name}.webp">`
const icon = (name: string) => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const sparkles = '<i class="sparkle"></i>'.repeat(4)
const praise: Cue[] = ['gotIt', 'nice', 'great', 'wow']
const palette = ['red', 'purple', 'gold', 'blue', 'green', 'pink']

// Hit moving targets at touch-down. Keyboard and assistive activation use click.
function onTap(button: HTMLButtonElement, act: () => void) {
  button.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    act()
  }
  button.onclick = e => {
    if (e.detail === 0) act()
  }
}

export class NumberPop {
  private root: HTMLElement
  private state: Progress
  private sound: Sound
  private fx: Effects
  private home: () => void
  private openMap: () => void
  private result?: { index: number, stars: number }
  private timers = new Set<number>()
  private phase: 'ready' | 'wave' | 'pop' | 'prize' | 'party' = 'ready'
  private task?: Turn
  private calledAt = 0
  private promptedAt = 0
  private lastTap = 0
  private swing?: Animation

  constructor(root: HTMLElement, state: Progress, sound: Sound, effects: Effects, home: () => void, openMap: () => void) {
    this.root = root
    this.state = state
    this.sound = sound
    this.fx = effects
    this.home = home
    this.openMap = openMap
  }

  private later(ms: number, run: () => void) {
    const id = window.setTimeout(() => {
      this.timers.delete(id)
      run()
    }, ms)
    this.timers.add(id)
  }

  private cancelTimers() {
    this.timers.forEach(id => clearTimeout(id))
    this.timers.clear()
  }

  stop() {
    if (this.task?.at) save(this.state)
    this.cancelTimers()
    this.sound.stop()
    this.fx.clear()
    this.swing?.cancel()
    this.root.replaceChildren()
  }

  start(greet = false) {
    void this.sound.startMusic()
    this.root.innerHTML = `
      <button id="home" aria-label="Home" class="round white">${icon('house')}</button>
      <div id="scene"></div>`
    this.root.querySelector<HTMLButtonElement>('#home')!.onclick = this.home
    if (this.phase === 'party') this.party(false)
    else if (this.state.jar === this.state.goal) this.prize()
    else {
      const intro = greet && !this.state.practice.turns && this.sound.enabled
      this.field()
      if (intro) {
        this.scene.insertAdjacentHTML('beforeend', '<h2 class="outline greeting">Hi, Oliver!</h2>')
        void this.sound.say('welcome')
        this.later(1850, () => {
          this.scene.querySelector('.greeting')!.remove()
          this.wave(true)
        })
      } else this.wave()
    }
  }

  private get scene() {
    return this.root.querySelector<HTMLElement>('#scene')!
  }

  private field() {
    this.phase = 'ready'
    this.scene.innerHTML = `
      ${playingLevels(this.state.settings) ? `<div class="level-now outline">Level ${this.state.path.step + 1}</div>` : ''}
      <div id="pilot">${art('pilot')}</div>
      <div id="jar" role="progressbar" aria-label="Confetti jar" aria-valuemin="0" aria-valuemax="${this.state.goal}">
        ${art('jar')}${art('full', 'fill')}${art('star', 'jar-star')}
        <span class="outline jar-count"></span>
      </div>
      ${art('clouds', 'clouds')}
      <div id="balloons"></div>
      <button id="listen" class="white" aria-label="Hear the number again" hidden>
        ${icon('volume')}<span>Listen</span>
      </button>
      <div class="reader" role="status" aria-live="polite"></div>`
    this.setJar()
    this.scene.querySelector<HTMLButtonElement>('#listen')!.onclick = () => {
      if (this.phase !== 'wave' || !this.task) return
      this.sound.unlock()
      if (this.sound.enabled) {
        this.task.replays++
        this.prompt()
      } else this.hint()
    }
  }

  private setJar() {
    const jar = this.scene.querySelector<HTMLElement>('#jar')!
    const count = this.state.jar
    jar.setAttribute('aria-valuenow', String(count))
    const goal = this.state.goal
    jar.querySelector('.jar-count')!.textContent = count + ' / ' + goal
    const edge = count === goal ? 0 : count === 0 ? 105 : 94 - 83 * count / goal
    jar.style.setProperty('--cut', edge + '%')
  }

  private wave(first = false) {
    this.phase = 'wave'
    this.task ??= startTurn(question(this.state))
    const task = this.task
    const colors = this.state.practice.turns < 1 ? palette : shuffle(palette)
    const area = this.scene.querySelector<HTMLElement>('#balloons')!
    const seconds = speeds[this.state.settings.pace]
    area.style.setProperty('--time', seconds + 's')
    area.dataset.count = String(task.numbers.length)
    area.innerHTML = task.numbers.map((n, i) => `
      <button class="balloon ${n === 100 ? 'hundred' : n > 9 ? 'pair' : ''}" aria-label="${n}">
        <span class="skin">${art(colors[i])}<span class="numeral">${n}</span></span>
      </button>`).join('')
    this.promptedAt = this.calledAt = 0
    area.querySelectorAll<HTMLButtonElement>('button').forEach((button, i) => {
      onTap(button, () => this.choose(button, task.numbers[i]))
    })
    const listen = this.scene.querySelector<HTMLButtonElement>('#listen')!
    listen.hidden = false
    listen.disabled = false
    this.showCue(!this.sound.enabled)
    this.later(first ? 885 : 310, () => {
      if (this.phase === 'wave' && !this.promptedAt) this.prompt()
    })
    if (task.hinted || task.returned) this.later(1100, () => this.hint())
    // Re-present exactly the same numbers, location and cue, with no loss.
    this.later(seconds * 1000, () => {
      if (!task.returned) {
        recordReturn(this.state.history, task)
        save(this.state)
      }
      this.wave()
    })
  }

  private showCue(visual: boolean) {
    const listen = this.scene.querySelector<HTMLButtonElement>('#listen')!
    const n = this.task!.target
    if (!this.sound.enabled) this.task!.visual = true
    listen.querySelector('span')!.textContent = visual ? 'Find ' + n : 'Listen'
    listen.querySelector('svg')!.style.display = visual ? 'none' : ''
    listen.setAttribute('aria-label', this.sound.enabled ? 'Hear the number again' : 'Show a hint')
    this.scene.querySelector('.reader')!.textContent = 'Find ' + n
  }

  onSoundChange() {
    void this.sound.startMusic()
    if (this.phase === 'wave') this.prompt()
    if (this.phase === 'prize') void this.sound.say('tap')
  }

  private prompt() {
    if (this.phase !== 'wave' || !this.task) return
    this.showCue(!this.sound.enabled || this.task.hinted || this.task.returned)
    this.promptedAt = performance.now()
    this.calledAt ||= this.promptedAt
    if (!this.sound.enabled) return
    const task = this.task
    const listen = this.scene.querySelector('button#listen')!
    if (motion()) listen.animate([{ scale: '1' }, { scale: '1.055' }, { scale: '1' }], 510)
    void this.sound.say(task.target as Cue).then(played => {
      if (!played && this.task === task && this.phase === 'wave' && this.root.childElementCount) {
        task.visual = true
        this.showCue(true)
      }
    })
  }

  private hint() {
    if (this.phase !== 'wave' || !this.task) return
    this.task.hinted = true
    this.showCue(true)
    const correct = this.scene.querySelectorAll('.skin')[this.task.numbers.indexOf(this.task.target)]
    correct.classList.add('hint')
  }

  private choose(button: HTMLButtonElement, number: number) {
    const task = this.task
    if (this.phase !== 'wave' || !task) return
    this.sound.unlock()
    const early = !task.visual && !task.returned && task.numbers.length > 1 &&
      (!this.calledAt || performance.now() - this.calledAt < 620)
    recordTap(this.state.history, task, number, early)
    if (task.target !== number) {
      if (motion()) button.querySelector('.skin')!.animate(
        [{ scale: '1' }, { scale: '.89 1.06' }, { scale: '1.06 .96' }, { scale: '1' }], 450)
      if (performance.now() - this.promptedAt > 950) this.prompt()
      if (totalWrong(task) >= 2) this.hint()
      save(this.state)
      return
    }

    this.phase = 'pop'
    void this.sound.effect('pop', .96 + Math.random() * .12)
    this.cancelTimers()
    const supported = totalWrong(task) > 0 || task.returned || task.hinted
    complete(this.state, task, supported || early)
    save(this.state)
    this.task = undefined
    this.scene.querySelector<HTMLButtonElement>('#listen')!.disabled = true
    const { x, y } = center(button)
    const area = this.scene.querySelector<HTMLElement>('#balloons')!
    button.classList.add('popped')
    area.classList.add('complete')
    this.fx.burst(x, y, 88)
    this.fx.collect(x, y, this.scene.querySelector('.jar-star')!)
    this.scene.querySelector('#pilot')!.classList.add('jump')
    if (this.sound.enabled && !this.promptedAt) {
      this.promptedAt = performance.now()
      void this.sound.say(number as Cue)
    }
    this.later(630, () => {
      this.setJar()
      this.scene.querySelector('#jar')!.classList.add('bounce')
      this.scene.querySelector<HTMLButtonElement>('#listen')!.hidden = true
    })
    const full = this.state.jar === this.state.goal
    // Don't cut a number off if a quick tap lands during the recording.
    const wait = Math.max(290, Math.max(1540, cues[number as Cue][1] * 1000 + 80) - (performance.now() - this.promptedAt))
    if (task.step !== undefined && (!this.state.path.shown.includes(number) || task.hinted)) {
      this.later(Math.max(wait, 730), () => this.showGroups(number, full))
      return
    }
    this.afterPop(full, supported, wait)
  }

  private showGroups(number: number, full: boolean) {
    const cue = ('show' + number) as Cue
    if (!this.state.path.shown.includes(number)) {
      this.state.path.shown.push(number)
      save(this.state)
    }
    this.scene.insertAdjacentHTML('beforeend', frames(number))
    const model = this.scene.querySelector<HTMLButtonElement>('#number-model')!
    void this.sound.say(cue)
    const proceed = () => {
      this.cancelTimers()
      this.sound.stopVoice()
      model.remove()
      if (full) this.afterPop(true, false, 90)
      else this.nextWave()
    }
    model.onclick = proceed
    this.later(cues[cue][1] * 1000 + 250, proceed)
  }

  private nextWave() {
    this.scene.querySelector('#balloons')!.classList.remove('complete')
    this.scene.querySelector('#jar')!.classList.remove('bounce')
    this.scene.querySelector('#pilot')!.classList.remove('jump')
    this.wave()
  }

  private afterPop(full: boolean, supported: boolean, wait: number) {
    if (full) {
      this.later(wait, () => void this.sound.say('jar'))
      this.later(this.sound.enabled ? wait + 2130 : 1350, () => this.prize())
    } else {
      const affirm = (this.state.jar % 2 === 1 || supported) && this.sound.enabled
      const phrase = praise[(this.state.parties + Math.floor(this.state.jar / 2)) % praise.length]
      if (affirm) this.later(wait, () => void this.sound.say(phrase))
      this.later(affirm ? wait + 1170 : Math.max(wait, 1260), () => this.nextWave())
    }
  }

  private prize() {
    this.phase = 'prize'
    this.scene.innerHTML = `
      <div class="prize">
        <div id="drop">
          <div id="rope">
            <button id="pinata" aria-label="Tap the piñata">${art('pinata')}</button>
          </div>
        </div>
        ${sparkles}
        <h2 class="outline">Tap the piñata!</h2>
      </div>`
    this.lastTap = 0
    const toy = this.scene.querySelector<HTMLButtonElement>('#pinata')!
    this.later(350, () => void this.sound.say('tap'))
    onTap(toy, () => {
      if (this.phase !== 'prize') return
      this.sound.unlock()
      void this.sound.effect('thump', .94 + this.state.hits * .075)
      const index = this.state.path.step
      const score = rating(this.state)
      const opened = hit(this.state)
      save(this.state)
      if (opened) {
        this.cancelTimers()
        if (playingLevels(this.state.settings)) this.result = { index, stars: score }
        this.party(true)
        return
      }
      const { hits } = this.state
      const { x, y } = center(toy)
      this.fx.burst(x, y, 22 + hits * 4)
      this.lastTap = performance.now()
      if (motion()) {
        const tilt = (hits % 2 ? 1 : -1) * (7 + hits * 2)
        this.swing?.cancel()
        this.swing = this.scene.querySelector('#rope')!.animate(
          [0, tilt, -.6 * tilt, .3 * tilt, -.1 * tilt, 0].map(deg => ({ transform: 'rotate(' + deg + 'deg)' })),
          { duration: 850, easing: 'ease-out' })
        toy.animate([{ scale: '1' }, { scale: '.88 1.08' }, { scale: '1.1 .95' }, { scale: '1' }], 330)
      }
      this.later(2350, () => {
        if (performance.now() - this.lastTap > 2190 && this.state.hits < hitsToOpen) void this.sound.say('keep')
      })
    })
  }

  private party(celebrate: boolean) {
    this.phase = 'party'
    const result = this.result
    const next = result && result.index < steps.length - 1
    this.scene.innerHTML = `
      <div class="party${result ? ' level-won' : ''}">
        ${art('pilot', 'winner')}${sparkles}
        ${result ? stars(result.stars) : ''}
        <h2 class="outline">${result ? 'Level ' + (result.index + 1) + ' complete!' : 'You did it, Oliver!'}</h2>
        <div class="party-actions">
          ${result ? '<button id="to-map" class="white"><img src="./art/star.webp" alt="">Levels</button>' : ''}
          <button id="again" class="action">${icon('triangle')}${next ? 'Next' : 'Again'}</button>
        </div>
      </div>`
    if (result) this.scene.querySelector<HTMLButtonElement>('#to-map')!.onclick = this.openMap
    if (celebrate) {
      void this.sound.say('hooray')
      this.fx.burst(innerWidth * .5, innerHeight * .48, 340, true)
      this.later(450, () => {
        this.fx.burst(innerWidth * .13, innerHeight * .62, 70)
        this.fx.burst(innerWidth * .87, innerHeight * .62, 70)
      })
    }
    const again = this.scene.querySelector<HTMLButtonElement>('#again')!
    again.disabled = celebrate
    if (celebrate) this.later(1000, () => { again.disabled = false })
    again.onclick = () => {
      this.cancelTimers()
      this.fx.clear()
      this.sound.unlock()
      this.result = undefined
      if (this.state.jar === this.state.goal) this.prize()
      else {
        this.field()
        this.wave()
      }
    }
  }
}
