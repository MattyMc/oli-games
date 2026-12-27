import { deviceStore } from '../../../shared/device-store.ts'
import game from '../game.json' with { type: 'json' }
import { initial, ranges, speeds, hitsToOpen, jarSize, options, type Progress } from './number-pop/lesson.ts'
import { emptyHistory, recentLimit, statsFor, type History, type Turn } from './number-pop/history.ts'
import { finished, newPath, playableNumbers, starsNeeded, steps, type LearningPath } from './number-pop/path.ts'

const storage = deviceStore(game.storageKey)
const natural = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0
const playable = (n: number) => playableNumbers.includes(n)
const numberKey = (key: string) => playable(Number(key)) && String(Number(key)) === key
const distinct = (numbers: number[]) => Array.isArray(numbers)
  && numbers.every(playable) && new Set(numbers).size === numbers.length
const counts = (values: Record<number, number>) => values && typeof values === 'object'
  && !Array.isArray(values) && Object.entries(values).every(([n, total]) => numberKey(n) && natural(total))

function valid(data: Progress) {
  const { settings, practice, jar, hits, parties } = data
  if (!settings || !distinct(settings.custom) || !Object.hasOwn(speeds, settings.pace)
    || !['auto','1','2','3'].includes(settings.choices) || typeof settings.sound !== 'boolean') return false
  if (settings.range === 'custom' ? !settings.custom.length :
    !['path', 'tens'].includes(settings.range) && !Object.hasOwn(ranges, settings.range)) return false
  if (!natural(jar) || jar > jarSize || !natural(hits) || hits >= hitsToOpen || !natural(parties)) return false
  const pool = options(settings)
  const inRange = (n: number) => pool.includes(n)
  return natural(practice.turns) && natural(practice.independent)
    && Array.isArray(practice.recent) && practice.recent.length <= 2 && practice.recent.every(inRange)
    && Array.isArray(practice.review) && practice.review.every(r => inRange(r.number) && natural(r.due))
    && counts(practice.sightings)
}

function validTurn(turn: Turn) {
  return turn && natural(turn.at) && turn.at <= 8.64e15 && distinct(turn.numbers)
    && (turn.step === undefined || (natural(turn.step) && turn.step < steps.length))
    && turn.numbers.length <= 3 && turn.numbers.includes(turn.target)
    && counts(turn.wrong) && natural(turn.replays)
    && [turn.popped, turn.returned, turn.hinted, turn.visual, turn.early].every(v => typeof v === 'boolean')
}

function validPath(path: LearningPath) {
  return path && natural(path.step) && path.step < steps.length && distinct(path.shown)
    && path.finds && typeof path.finds === 'object' && !Array.isArray(path.finds)
    && Object.entries(path.finds).every(([key, finds]) => {
      const step = steps[Number(key)]
      return step && counts(finds) && Object.entries(finds).every(([n, wins]) =>
        step.focus.includes(Number(n)) && wins <= starsNeeded)
    }) && !finished(path, path.step)
}

function validHistory(history: History) {
  return history && natural(history.earlierPops) && Array.isArray(history.recent)
    && history.recent.length <= recentLimit && history.recent.every(validTurn)
    && history.byNumber && typeof history.byNumber === 'object' && !Array.isArray(history.byNumber)
    && Object.entries(history.byNumber).every(([key, stats]) => numberKey(key) && stats && counts(stats.wrong)
      && [stats.pops, stats.helped, stats.firstCorrect, stats.firstAttempts, stats.returns].every(natural))
}

// Older saves counted completed pops only for the most recent practice range.
function upgrade(data: Progress) {
  data.history = emptyHistory()
  for (const [n, pops] of Object.entries(data.practice.sightings)) {
    statsFor(data.history, Number(n)).pops = pops
    data.history.earlierPops += pops
  }
  if (data.settings.range === 'all') data.settings.range = 'focus'
}

export function load(): Progress {
  try {
    const data = storage.read() as Progress | null
    if (data?.settings) {
      const legacy = !Object.hasOwn(data, 'history') && !Object.hasOwn(data.settings, 'custom')
      if (legacy) data.settings.custom = []
      if (valid(data)) {
        if (legacy) upgrade(data)
        else if (!validHistory(data.history)) data.history = emptyHistory()
        // Move the previous default to the guided sequence once. Keep deliberate
        // narrower ranges, custom picks, rewards and per-number history.
        if (!Object.hasOwn(data, 'path') && data.settings.range === 'focus') {
          data.settings.range = 'path'
          data.practice = initial().practice
        }
        if (!validPath(data.path)) data.path = newPath()
        return data
      }
    }
  } catch { /* Storage can be disabled in a private browser. */ }
  return initial()
}

export function save(state: Progress) {
  return storage.write(state)
}
