import { emptyHistory, type History } from './history.ts'
import { contrast, newPath, rememberFind, steps, stepTarget, tens, type LearningPath } from './path.ts'

export const ranges = {
  focus: [10, 30], teens: [10, 20], twenties: [20, 30], small: [1, 10], all: [1, 30],
} as const
export const speeds = { gentle: 14, steady: 10, quick: 7 } as const
export const lengths = [6, 12, 18] as const
export const jarSize = 12
export const hitsToOpen = 5

export type Range = keyof typeof ranges | 'custom' | 'path' | 'tens'
export type Settings = {
  range: Range
  custom: number[]
  pace: keyof typeof speeds
  choices: 'auto' | '1' | '2' | '3'
  sound: boolean
  music: boolean
  effects: boolean
  length: typeof lengths[number]
}
export interface Practice {
  turns: number
  recent: number[]
  review: { number: number, due: number }[]
  sightings: Record<number, number>
  independent: number
}
export interface Round {
  jar: number
  goal: number
  hits: number
  attempts: number
  first: number
}

export interface Progress extends Round {
  settings: Settings
  paused: Record<string, Round>
  parties: number
  practice: Practice
  history: History
  path: LearningPath
}

export function beginner(): Practice {
  return { turns: 0, recent: [], review: [], sightings: {}, independent: 0 }
}

function freshRound(goal: number): Round {
  return { jar: 0, hits: 0, goal, attempts: 0, first: 0 }
}

export function playingLevels(settings: Settings) {
  return settings.range === 'path' && settings.choices !== '1'
}

function slot(settings: Settings, step: number) {
  return playingLevels(settings) ? String(step) : 'practice'
}

// A full jar is a prize already earned, even after changing the round length.
function useRound(state: Progress, key: string) {
  const { jar, goal, hits, first, attempts } = state.paused[key] ?? freshRound(state.settings.length)
  Object.assign(state, { jar, goal, hits, first, attempts })
  if (jar < goal) state.goal = Math.max(state.settings.length, jar)
  delete state.paused[key]
}

export function initial(): Progress {
  return {
    settings: { range: 'path', custom: [], pace: 'steady', choices: 'auto', sound: true,
      music: true, effects: true, length: jarSize },
    ...freshRound(jarSize), paused: {}, parties: 0, practice: beginner(), history: emptyHistory(), path: newPath(),
  }
}

export function configure(state: Progress, settings: Settings, step = state.path.step) {
  if (settings.range === 'custom' && !settings.custom.length) return
  const before = slot(state.settings, state.path.step)
  if (settings.range === 'path' && step !== state.path.step && steps[step]) {
    state.path.step = step
    state.path.unlocked = Math.max(state.path.unlocked, step)
    state.practice = beginner()
  }
  if (settings.range !== state.settings.range ||
      (settings.range === 'custom' && settings.custom.join() !== state.settings.custom.join())) {
    state.practice = beginner()
  }
  const after = slot(settings, state.path.step)
  const { jar, goal, hits, first, attempts } = state
  state.settings = settings
  if (before !== after) {
    if (jar) state.paused[before] = { jar, goal, hits, first, attempts }
    useRound(state, after)
  } else if (jar < goal) state.goal = Math.max(jar, settings.length)
}

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

export function shuffle<T>(list: T[]) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function options(settings: Settings) {
  if (settings.range === 'custom') return settings.custom
  if (settings.range === 'path') return steps[steps.length - 1].pool
  if (settings.range === 'tens') return tens
  const [first, last] = ranges[settings.range]
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

function chooseTarget(state: Progress, numbers: number[], count: number) {
  const { practice: p, settings } = state
  // Avoid a predictable alternating pattern when the parent picks a tiny set.
  const recent = p.recent.slice(0, Math.max(0, numbers.length - 2))
  const available = numbers.filter(n => !recent.includes(n))
  const due = p.review.find(item => item.due <= p.turns && available.includes(item.number))
  if (due) return due.number
  const waiting = p.review.filter(item => item.due > p.turns).map(item => item.number)
  const fresh = available.filter(n => !waiting.includes(n))
  const eligible = fresh.length ? fresh : available
  const focus = eligible.filter(n => p.turns % 5 === 3 ? n < 10 : n >= 10)
  const pool = settings.range === 'all' && focus.length ? focus : eligible
  const fewest = Math.min(...pool.map(n => p.sightings[n] ?? 0))
  const selected = pick(pool.filter(n => (p.sightings[n] ?? 0) === fewest))
  if (settings.range !== 'path') return selected
  if (!p.turns && !state.path.step) return 10
  const suggested = stepTarget(state.path, p.recent, selected, count)
  return waiting.includes(suggested) ? selected : suggested
}

export interface Question {
  target: number
  numbers: number[]
  step?: number
}

export function question(state: Progress): Question {
  const { practice: p, settings } = state
  const guided = settings.range === 'path'
  const step = guided ? steps[state.path.step] : undefined
  const numbers = step?.pool ?? options(settings)
  const warmUp = !p.turns && (!guided || (!state.path.step && !state.path.shown.length))
  const automatic = warmUp ? 1 : p.independent >= 2 && step?.level !== 4 ? 3 : 2
  const count = settings.choices === 'auto' ? automatic : Number(settings.choices)
  const target = chooseTarget(state, step?.level === 4 ? step.focus : numbers, count)
  const others = shuffle(numbers.filter(n => n !== target))
  const review = p.review.some(item => item.number === target)
  if (review || settings.range === 'custom') {
    // Revisit a recent confusion with its original alternative if it's in this set.
    const recent = state.history.recent.slice(0, 20).find(t => t.target === target && others.some(n => t.wrong[n]))
    if (recent) others.sort((a, b) => (recent.wrong[b] ?? 0) - (recent.wrong[a] ?? 0))
  } else if (settings.choices === 'auto' && p.independent < 2) {
    // Make the first choices distinct without making the new number the obvious answer.
    others.sort((a, b) => Number(a % 10 === target % 10) - Number(b % 10 === target % 10))
  }
  if (guided && (!review || step?.level === 4)) {
    const other = contrast(state.path, target)
    if (other && others.includes(other)) others.unshift(...others.splice(others.indexOf(other), 1))
  }
  return { target, numbers: shuffle([target, ...others.slice(0, count - 1)]),
    ...(guided ? { step: state.path.step } : {}) }
}

// Count each completed prompt once. A supported pop fills the jar too.
export function complete(state: Progress, task: Question, supported: boolean) {
  if (state.jar >= state.goal) return
  const p = state.practice
  const n = task.target
  state.jar++
  if (task.numbers.length > 1) {
    state.attempts++
    if (!supported) state.first++
  }
  p.turns++
  p.sightings[n] = (p.sightings[n] ?? 0) + 1
  p.recent = [n, ...p.recent].slice(0, 2)
  p.review = p.review.filter(item => item.number !== n)
  if (supported) {
    p.review.push({ number: n, due: p.turns + 2 })
    p.independent = Math.min(1, p.independent)
  } else if (task.numbers.length > 1) {
    p.independent++
    if (state.settings.range === 'path' && task.step === state.path.step) {
      rememberFind(state.path, n)
    }
  }
}

// The warm-up is excluded. Help always fills the jar and can never take away a star.
export function rating(round: Round) {
  const share = round.attempts ? round.first / round.attempts : 0
  return share >= .85 ? 3 : share >= .6 ? 2 : 1
}

export function hit(state: Progress) {
  if (state.jar !== state.goal) return false
  state.hits++
  if (state.hits < hitsToOpen) return false
  state.parties++
  if (playingLevels(state.settings)) {
    const { path } = state
    const index = path.step
    path.stars[index] = Math.max(path.stars[index] ?? 0, rating(state))
    path.step = Math.min(index + 1, steps.length - 1)
    path.unlocked = Math.max(path.unlocked, path.step)
    if (index !== path.step) state.practice = beginner()
  }
  useRound(state, slot(state.settings, state.path.step))
  return true
}
