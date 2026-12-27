import { save } from '../store.ts'
import { configure, lengths, ranges, speeds, type Progress, type Settings } from './lesson.ts'
import { finished, topics, playableNumbers, totalStars, steps } from './path.ts'
import { recentMixUps, totalWrong, type History, type Turn } from './history.ts'

function radios(name: string, items: [string, string][]) {
  return items.map(([key, label]) =>
    `<label><input type="radio" name="${name}" value="${key}"><span>${label}</span></label>`
  ).join('')
}

function mixUps(wrong: Record<number, number>) {
  return Object.entries(wrong).sort((a, b) => b[1] - a[1])
    .map(([n, count]) => `<span class="mix">${n} × ${count}</span>`).join(' ')
}

const when = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})

function recentTurn(turn: Turn) {
  const notes = [
    turn.step !== undefined && 'Level ' + (turn.step + 1) + ' · ' + topics[steps[turn.step].level],
    turn.visual && 'Visual prompt', turn.early && 'Early tap',
    turn.returned && 'Extra wave', turn.hinted && 'Hint',
    turn.replays && `${turn.replays} replay${turn.replays === 1 ? '' : 's'}`,
  ].filter(Boolean)
  return `<li>
    <div><strong>Asked for ${turn.target}</strong><time>${when.format(turn.at)}</time></div>
    <p>${turn.numbers.length === 1 ? 'One balloon' : 'Balloons ' + turn.numbers.join(', ')} · ${turn.popped ? 'Popped' : 'No pop'}</p>
    ${totalWrong(turn) ? `<p>Tapped instead ${mixUps(turn.wrong)}</p>` : ''}
    ${notes.length ? `<p>${notes.join(' · ')}</p>` : ''}
  </li>`
}

function progressView(history: History) {
  const entries = Object.entries(history.byNumber)
  if (!entries.length) return `
    <div class="empty-history">
      <img src="./art/star.webp" alt="">
      <h3>Oliver’s progress</h3>
      <p>After Oliver plays, you’ll see which numbers he found and which ones he mixed up.</p>
    </div>`

  entries.sort(([, a], [, b]) => totalWrong(b) - totalWrong(a))
  let pops = 0, mistakes = 0, helped = 0
  const rows = entries.map(([number, stats]) => {
    pops += stats.pops
    helped += stats.helped
    mistakes += totalWrong(stats)
    return `<tr>
      <th scope="row">${number}</th>
      <td>${stats.pops}</td>
      <td>${stats.firstAttempts ? `${stats.firstCorrect} of ${stats.firstAttempts}` : '–'}</td>
      <td>${stats.helped}</td>
      <td>${mixUps(stats.wrong) || '–'}</td>
    </tr>`
  })
  return `
    <div class="totals">
      <div><strong>${pops}</strong>Correct pops</div>
      <div><strong>${mistakes}</strong>Wrong taps</div>
      <div><strong>${helped}</strong>Pops with help</div>
    </div>
    ${history.recent.length ? `<details>
      <summary>Recent turns</summary>
      <ol>${history.recent.map(recentTurn).join('')}</ol>
    </details>` : ''}
    <h3 class="by-number">By number</h3>
    <details class="guide">
      <summary>How we count</summary>
      <p><b>First try</b> shows how often Oliver picked the right balloon on his first tap. We leave out solo balloons, early taps and turns where he got a hint or extra wave before choosing.</p>
      <p><b>With help</b> means a pop after a wrong tap, a hint or an extra wave.</p>
      <p><b>Tapped instead</b> shows which numbers he chose by mistake and how many times. A missed wave adds no wrong taps.</p>
    </details>
    ${history.earlierPops ? `<p>Includes ${history.earlierPops} earlier ${history.earlierPops === 1 ? 'pop' : 'pops'} from before the game tracked mistakes.</p>` : ''}
    <table aria-label="All turns by number">
      <thead><tr><th scope="col">Asked for</th><th scope="col">Pops</th><th scope="col">First try</th>
        <th scope="col">With help</th><th scope="col">Tapped instead</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>`
}

export function parentSettings(dialog: HTMLDialogElement, state: Progress) {
  const form = dialog.querySelector('form')!
  const practice = form.querySelector<HTMLElement>('#practice')!
  const progress = form.querySelector<HTMLElement>('#progress')!
  const nav = form.querySelectorAll<HTMLButtonElement>('.parent-nav button')
  const custom = form.querySelector<HTMLElement>('#custom')!
  const guided = form.querySelector<HTMLElement>('#guided')!
  const fixed = form.querySelector<HTMLElement>('#fixed')!
  const level = form.querySelector<HTMLSelectElement>('#level')!
  const step = form.querySelector<HTMLSelectElement>('#step')!
  const mix = form.querySelector<HTMLButtonElement>('#mix-ups')!
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!
  const choicesHelp = form.querySelector<HTMLElement>('#choices-help')!
  const rangeNames: [string, string][] = Object.entries(ranges).map(([key, pair]) => [key, pair.join('–')])
  form.querySelector('#modes')!.innerHTML = radios('mode',
    [['path', 'Learning path'], ['range', 'Pick a range'], ['custom', 'Custom']])
  form.querySelector('#ranges')!.innerHTML = radios('range', [...rangeNames, ['tens', 'Tens']])
  const music = form.querySelector<HTMLInputElement>('[name="music"]')!
  const effects = form.querySelector<HTMLInputElement>('[name="effects"]')!
  form.querySelector('#lengths')!.innerHTML = radios('length', lengths.map(n => [String(n), String(n)]))
  topics.forEach((name, i) => level.add(new Option((i + 1) + '. ' + name, String(i))))
  form.querySelector('#choices')!.innerHTML = radios('choices', [['auto', 'Auto'], ['1', '1'], ['2', '2'], ['3', '3']])
  form.querySelector('#pace')!.innerHTML = radios('pace', Object.entries(speeds).map(([key, seconds]) =>
    [key, key[0].toUpperCase() + key.slice(1) + ' · ' + seconds + 's']))
  custom.querySelector('.number-grid')!.innerHTML = playableNumbers.map(n =>
    `<label><input type="checkbox" name="number" value="${n}"><span>${n}</span></label>`
  ).join('')

  const group = (name: string) => form.elements.namedItem(name) as RadioNodeList
  const boxes = [...form.querySelectorAll<HTMLInputElement>('[name="number"]')]
  const selected = () => boxes.filter(box => box.checked).map(box => Number(box.value))
  function select(numbers: number[]) {
    for (const box of boxes) box.checked = numbers.includes(Number(box.value))
  }

  function populateSteps() {
    const current = state.path.step
    const indices = steps.map((_, i) => i).filter(i => steps[i].level === Number(level.value))
    step.replaceChildren()
    for (const i of indices) {
      const prefix = finished(state.path, i) ? '✓ ' : ''
      step.add(new Option(prefix + (i + 1) + '. ' + steps[i].label, String(i)))
    }
    const next = indices.find(i => !finished(state.path, i)) ?? indices[0]
    step.value = String(indices.includes(current) ? current : next)
    step.disabled = indices.length === 1
  }

  function showStep() {
    const index = Number(step.value)
    const earned = state.path.stars[index] ?? 0
    const stars = form.querySelector<HTMLElement>('#focus-stars')!
    stars.innerHTML = `<span>Level ${index + 1}<b aria-label="${earned} of 3 stars">${'★'.repeat(earned)}${'☆'.repeat(3-earned)}</b></span>
      <span>${totalStars(state.path)} of ${3 * steps.length} stars</span>`
    form.querySelector('#path-help')!.textContent = group('choices').value === '1'
      ? 'One balloon is for listening. Pick Auto, 2 or 3 to earn stars.'
      : index > state.path.unlocked ? 'Saving opens this level and earlier levels on the map.'
      : 'Finishing unlocks the next level. First tries earn extra stars at 60% and 85%.'
  }

  let fromMixUps = false
  function update() {
    const mode = group('mode').value
    const isCustom = mode === 'custom'
    custom.hidden = !isCustom
    guided.hidden = mode !== 'path'
    fixed.hidden = mode !== 'range'
    if (!guided.hidden) showStep()
    form.querySelector('#range-help')!.textContent = group('range').value === 'tens'
      ? 'Play with 10, 20, 30, 40, 50, 60, 70, 80, 90 and 100.'
      : 'Every balloon stays in this range until you change it.'
    const count = selected().length
    submit.disabled = isCustom && count === 0
    custom.querySelector('#selection-count')!.textContent = !count ? 'Pick at least one number.' :
      count + (fromMixUps ? ' selected from mix-ups in the last 20 turns.' : ' selected')
    const limit = isCustom && count && count < (Number(group('choices').value) || 3)
    choicesHelp.hidden = !limit && group('choices').value !== 'auto'
    choicesHelp.textContent = limit ? (count === 1 ? 'One number means one balloon per turn.' : 'With two numbers, Oliver gets up to two balloons.') :
      'Auto adds choices as Oliver gains confidence.'
  }

  function showProgress(show: boolean) {
    practice.hidden = submit.hidden = show
    progress.hidden = !show
    mix.hidden = !show || !recentMixUps(state.history).length
    for (const button of nav) {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-controls') === (show ? 'progress' : 'practice')))
    }
    if (show) progress.innerHTML = progressView(state.history)
    const view = show ? progress : practice
    view.scrollTop = 0
  }

  for (const button of nav) {
    button.onclick = () => showProgress(button.getAttribute('aria-controls') === 'progress')
  }
  form.querySelector<HTMLButtonElement>('header button')!.onclick = () => dialog.close()
  form.querySelector<HTMLButtonElement>('#clear')!.onclick = () => {
    fromMixUps = false
    select([])
    update()
  }
  mix.onclick = () => {
    const numbers = recentMixUps(state.history)
    select(numbers)
    group('mode').value = 'custom'
    group('choices').value = String(Math.min(3, numbers.length))
    fromMixUps = true
    update()
    showProgress(false)
    nav[0].focus({ preventScroll: true })
  }
  form.onchange = event => {
    const name = (event.target as HTMLInputElement).name
    if (name === 'number' || name === 'mode') fromMixUps = false
    if (event.target === level) populateSteps()
    update()
  }
  form.onsubmit = event => {
    event.preventDefault()
    if (submit.disabled || practice.hidden) return
    const mode = group('mode').value
    configure(state, {
      ...state.settings, custom: selected(),
      range: (mode === 'range' ? group('range').value : mode) as Settings['range'],
      choices: group('choices').value as Settings['choices'],
      pace: group('pace').value as Settings['pace'],
      length: Number(group('length').value) as Settings['length'],
      music: music.checked, effects: effects.checked,
    }, Number(step.value))
    save(state)
    dialog.close()
  }

  return () => {
    const { range, choices, pace } = state.settings
    const preset = range !== 'path' && range !== 'custom'
    group('mode').value = preset ? 'range' : range
    group('range').value = preset ? range : 'focus'
    group('choices').value = choices
    group('pace').value = pace
    group('length').value = String(state.settings.length)
    music.checked = state.settings.music
    effects.checked = state.settings.effects
    level.value = String(steps[state.path.step].level)
    populateSteps()
    fromMixUps = false
    select(state.settings.custom)
    showProgress(false)
    update()
    dialog.showModal()
  }
}
