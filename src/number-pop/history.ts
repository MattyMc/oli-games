import type { Question } from './lesson.ts'

export interface NumberStats {
  pops: number
  helped: number
  firstCorrect: number
  firstAttempts: number
  wrong: Record<number, number>
  returns: number
}

// One turn follows the prompt through pauses, missed waves and extra taps.
export interface Turn extends Question {
  at: number
  wrong: Record<number, number>
  popped: boolean
  returned: boolean
  hinted: boolean
  visual: boolean
  early: boolean
  replays: number
}

export interface History {
  byNumber: Record<number, NumberStats>
  recent: Turn[]
  earlierPops: number
}

export const recentLimit = 100

export function emptyHistory(): History {
  return { byNumber: {}, recent: [], earlierPops: 0 }
}

export function startTurn(question: Question): Turn {
  return {
    ...question, at: 0, wrong: {}, popped: false, returned: false,
    hinted: false, visual: false, early: false, replays: 0,
  }
}

export function statsFor(history: History, n: number) {
  return history.byNumber[n] ??= {
    pops: 0, helped: 0, firstCorrect: 0, firstAttempts: 0, wrong: {}, returns: 0,
  }
}

export function totalWrong(entry: Turn | NumberStats) {
  return Object.values(entry.wrong).reduce((total, count) => total + count, 0)
}

function remember(history: History, turn: Turn) {
  if (!turn.at) {
    history.recent.unshift(turn)
    if (history.recent.length > recentLimit) history.recent.pop()
  }
  turn.at = Date.now()
  return statsFor(history, turn.target)
}

// Count at most one return per question, even if the game is left running.
export function recordReturn(history: History, turn: Turn) {
  if (turn.returned || turn.popped) return
  turn.returned = true
  remember(history, turn).returns++
}

export function recordTap(history: History, turn: Turn, tapped: number, early: boolean) {
  if (turn.popped || !turn.numbers.includes(tapped)) return
  const stats = remember(history, turn)
  const missed = totalWrong(turn) > 0
  const correct = tapped === turn.target
  if (!missed) {
    turn.early = early
    // A solo balloon or a revealed answer tells us little about recognition.
    if (turn.numbers.length > 1 && !early && !turn.hinted && !turn.returned) {
      stats.firstAttempts++
      if (correct) stats.firstCorrect++
    }
  }
  if (correct) {
    turn.popped = true
    stats.pops++
    if (missed || turn.hinted || turn.returned) stats.helped++
  } else {
    turn.wrong[tapped] = (turn.wrong[tapped] ?? 0) + 1
    stats.wrong[tapped] = (stats.wrong[tapped] ?? 0) + 1
  }
}

// Offer the actual pairs from the last 20 turns, without silently changing the parent's plan.
export function recentMixUps(history: History) {
  const numbers = new Set<number>()
  for (const turn of history.recent.slice(0, 20)) {
    for (const wrong of Object.keys(turn.wrong)) {
      numbers.add(turn.target)
      numbers.add(Number(wrong))
    }
  }
  return [...numbers].sort((a, b) => a - b)
}
