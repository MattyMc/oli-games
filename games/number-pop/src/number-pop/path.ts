// A step isolates one change in the number. The last step keeps reviewing.
export const tens = Array.from({ length: 10 }, (_, i) => (i + 1) * 10)
export const playableNumbers = [...Array.from({ length: 30 }, (_, i) => i + 1), ...tens.slice(3)]
export const topics = ['First tens', 'Add ones', 'Bigger tens', 'Teens & twenties', 'Teens or tens?', 'Mixed review']
const endings = [3, 4, 5, 6, 7, 8, 9]
export const findsNeeded = 2

export interface Step {
  level: number
  focus: number[]
  pool: number[]
  label: string
}

function pair(ones: number): Step {
  const focus = [10 + ones, 20 + ones]
  const anchors = [10, 20]
  return {
    level: ones <= 2 ? 1 : 3, focus, label: focus.join(' and '),
    pool: [...focus, ...anchors, ...(ones > 1 ? [9 + ones, 19 + ones] : [])],
  }
}

export const steps: Step[] = [
  { level: 0, focus: [10, 20, 30], pool: [10, 20, 30], label: '10, 20 and 30' },
  pair(1), pair(2),
  ...tens.slice(3).map(n => ({
    level: 2, focus: [n], pool: tens.slice(0, n / 10), label: 'Add ' + n,
  })),
  ...endings.map(pair),
  ...endings.map(n => ({
    level: 4, focus: [10 + n, 10 * n], pool: [10 + n, 10 * n, 20 + n], label: (10 + n) + ' or ' + (10 * n),
  })),
  { level: 5, focus: [], pool: playableNumbers.filter(n => n >= 10), label: 'All learned numbers' },
]

export interface LearningPath {
  step: number
  unlocked: number
  stars: Record<number, number>
  // Correct first choices shape the remaining number prompts within each level.
  finds: Record<number, Record<number, number>>
  shown: number[]
}

export function newPath(): LearningPath {
  return { step: 0, unlocked: 0, stars: {}, finds: {}, shown: [] }
}

export function finished(path: LearningPath, index: number) {
  return (path.stars[index] ?? 0) > 0
}

export function totalStars(path: LearningPath) {
  return Object.values(path.stars).reduce((sum, stars) => sum + stars, 0)
}

export function rememberFind(path: LearningPath, n: number) {
  const index = path.step
  if (!steps[index].focus.includes(n)) return
  const finds = path.finds[index] ??= {}
  finds[n] = Math.min(findsNeeded, (finds[n] ?? 0) + 1)
}

export function stepTarget(path: LearningPath, recent: number[], fallback: number, count: number) {
  const { focus, pool, level } = steps[path.step]
  if (!focus.length || count === 1) return fallback
  const score = (n: number) => path.finds[path.step]?.[n] ?? 0
  // Interleave earlier targets so that picking the newest number isn't a strategy.
  if (level === 2 && recent[0] === focus[0]) return fallback
  if ((level === 1 || level === 3) && recent.length === 2 && recent.every(n => focus.includes(n))) {
    const known = pool.filter(n => !focus.includes(n))
    return known[Math.floor(Math.random() * known.length)]
  }
  // Keep training the same skill for the rest of the round after two finds.
  const learning = focus.filter(n => score(n) < findsNeeded)
  const pending = learning.length ? learning : focus
  // For a listening pair either word can be called first, in either order.
  if (level === 4) {
    if (pending.length === 1 && pending[0] === recent[0]) return focus.find(n => n !== recent[0])!
    return pending[Math.floor(Math.random() * pending.length)]
  }
  const different = pending.filter(n => n !== recent[0])
  if (!different.length) return fallback
  const lowest = Math.min(...different.map(score))
  const ready = different.filter(n => score(n) === lowest)
  return lowest === 0 ? ready.find(n => !recent.includes(n)) ?? ready[0] :
    ready[Math.floor(Math.random() * ready.length)]
}

// Compare to the multiple of ten first, then change the tens digit while keeping the ones.
export function contrast(path: LearningPath, target: number) {
  const { level, focus } = steps[path.step]
  if (level === 4) return focus.find(n => n !== target)
  if (level === 1 || level === 3) {
    if (!focus.includes(target)) return focus.find(n => Math.floor(n / 10) === Math.floor(target / 10))
    if (!path.finds[path.step]?.[target]) return Math.floor(target / 10) * 10
    return focus.find(n => n !== target)
  }
  if (level === 2) return target === focus[0] ? target - 10 : focus[0]
  if (level === 0 && target === 20 && !path.finds[0]?.[20]) return 10
}
