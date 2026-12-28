import { levels, unlocked, won, type Game } from './game.ts'

const el = (id: string) => document.getElementById(id)!
const parent = el('parent') as HTMLDialogElement
const form = el('challenge') as HTMLFormElement
const answer = el('answer') as HTMLInputElement
const confirm = el('confirm-reset')
const error = el('answer-error')

// Each challenge authorizes one visit to a specific board or one reset.
// Closing the dialog discards the answer and action.
function askParent(level: number | null, approve: () => void) {
  const a = 12 + Math.floor(Math.random() * 8)
  const b = 4 + Math.floor(Math.random() * 6)
  el('parent-title').textContent = 'For grown-ups'
  el('parent-detail').textContent = level === null
    ? 'Solve this first. You’ll confirm before any progress is erased.'
    : 'Level ' + level + ' is locked. Answer to try it in practice. Your saved game will stay as it is.'
  el('question').textContent = a + ' × ' + b + ' = ?'
  answer.value = ''
  error.textContent = ''
  form.hidden = false
  confirm.hidden = true
  confirm.onclick = null
  form.onsubmit = event => {
    event.preventDefault()
    if (answer.value.trim() !== String(a * b)) {
      error.textContent = 'Try again.'
      answer.value = ''
      answer.focus()
      return
    }
    if (level !== null) {
      parent.close()
      approve()
      return
    }
    // The final action is a separate button, outside the answer form.
    form.hidden = true
    el('parent-title').textContent = 'Reset progress?'
    el('parent-detail').textContent = 'Erase your saved board and all Mahjong stars? Only Level 1 will be open. You can’t undo this.'
    confirm.hidden = false
    confirm.onclick = () => {
      parent.close()
      approve()
    }
    el('cancel').focus()
  }
  parent.showModal()
  answer.focus()
}

el('cancel').onclick = () => parent.close()
parent.addEventListener('close', () => {
  if (parent.open) return
  form.onsubmit = null
  confirm.onclick = null
  answer.value = ''
})

export function showPicker(
  saved: Game,
  play: (level: number, practice: boolean) => void,
  reset: () => void,
  requested?: number,
) {
  const current = won(saved) ? saved.completed % levels.length + 1 : saved.level
  const resume = !won(saved) && saved.found.length > 0
  const choose = (level: number, practice = false) => {
    if (unlocked(level, saved.completed)) play(level, practice)
    else askParent(level, () => play(level, true))
  }
  el('total').textContent = saved.completed + ' / ' + levels.length
  el('tally').setAttribute('aria-label', saved.completed + ' levels complete')
  el('continue').querySelector('span')!.textContent = (resume ? 'Continue level ' : 'Play level ') + current
  el('continue').onclick = () => choose(current)
  el('reset').onclick = () => askParent(null, reset)
  el('levels').replaceChildren(...levels.map((_, i) => {
    const level = i + 1
    const option = document.createElement('button')
    const locked = !unlocked(level, saved.completed)
    const complete = level <= saved.completed
    const state = locked ? 'locked' : complete ? 'complete' : 'ready'
    option.className = state
    option.setAttribute('aria-label', 'Level ' + level + ', ' + state)
    if (current === level) option.setAttribute('aria-current', 'true')
    const icon = locked ? 'lock' : complete ? 'star' : 'play'
    option.innerHTML = level + '<svg aria-hidden="true"><use href="#' + icon + '"/></svg>'
    option.onclick = () => choose(level)
    return option
  }))
  el('level-picker').hidden = false
  if (requested && Number.isInteger(requested) && requested >= 1 && requested <= levels.length) {
    choose(requested, true)
  }
}
