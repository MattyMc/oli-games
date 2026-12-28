import { countingBoards, isPattern, piles, sets, lessons, type Pattern } from './patterns.ts'
import { challenges, earlyBoards, previousBoards, type Challenge, type Slot } from './boards.ts'

// Treat close variants as different faces. Later boards deliberately include both.
export const families = [
  ['red pins', 'blue pins'],
  ['gold sailboat', 'red sailboat'],
  ['red rocket', 'blue rocket'],
  ['red balloon', 'blue balloon'],
  ['red car', 'green car'],
  ['blue kite', 'purple kite'],
  ['three dots', 'five dots'],
] as const
export const pictures = [...families.flat(), 'basketball', 'football'] as const
export type Face = typeof pictures[number] | Pattern

function layout(rows: number[], lookalikes: number, raised: [number, number][] = [], warmup = false) {
  const width = Math.max(...rows)
  const slots: Slot[] = []
  for (const [y, count] of rows.entries()) {
    for (let i = 0; i < count; i++) slots.push({ x: (width - count) / 2 + i, y, z: 0 })
  }
  for (const [x, y] of raised) slots.push({ x, y, z: 1 })
  return { width, height: rows.length, slots, warmup, lookalikes, counting: false, stacked: raised.length > 0 }
}

// Old saves have picture boards all the way to Level 15. Keep their
// geometry until the player finishes the saved deal.
const original = [
  layout([4, 4], 0, [], true),
  layout([3, 4, 3], 1, [], true),
  layout([3, 4, 3], 1),
  layout([4, 4, 4], 2),
  layout([4, 6, 4], 3),
  layout([4, 6, 4], 3, [[2, .5], [3, .5]]),
  layout([3, 5, 5, 3], 3, [[1.5, 1.5], [2.5, 1.5]]),
  layout([4, 6, 4, 2], 4, [[1.5, .5], [3.5, .5]]),
  layout([4, 4, 4, 4], 4, [[.5, .5], [2.5, .5], [.5, 2.5], [2.5, 2.5]]),
  layout([4, 6, 6, 4], 5, [[1.5, .5], [3.5, .5], [1.5, 2.5], [3.5, 2.5]]),
  layout([2, 5, 6, 5, 2], 5, [[2, 1], [3, 1], [2, 3], [3, 3]]),
  layout([4, 6, 4, 6, 4], 5, [[1.5, 1.5], [3.5, 2.5]]),
  layout([4, 6, 6, 4], 6, [[1, .5], [2, .5], [3, .5], [4, .5], [1, 2.5], [2, 2.5], [3, 2.5], [4, 2.5]]),
  layout([4, 6, 6, 6, 4], 6, [[1.5, 1.5], [3.5, 1.5], [1.5, 2.5], [3.5, 2.5]]),
  layout([4, 6, 6, 6, 4], 7, [[1, 1.5], [2, 1.5], [3, 1.5], [4, 1.5], [2, 2.5], [3, 2.5]]),
]

const previousLayouts = [original[0], original[1], original[3], original[5], original[8], ...previousBoards]

// Leave clear space between short rows, so a child can see which ends
// are free. A pair of raised tiles comes in only after the side rule.
function pictureBoard(width: number, height: number, lookalikes: number, positions: [number, number, number?][]) {
  const slots = positions.map(([x, y, z = 0]) => ({ x, y, z }))
  return { width, height, lookalikes, slots, counting: false, warmup: false, stacked: slots.some(s => s.z > 0) }
}

export const levels: (ReturnType<typeof layout> | Challenge)[] = [
  original[0], original[1],
  pictureBoard(5.75, 3.5, 1, [
    [0, 0], [1, 0], [2, 0], [4.25, 0],
    [.5, 1.25], [1.5, 1.25], [3.25, 1.25], [4.25, 1.25],
    [.5, 2.5], [2.75, 2.5], [3.75, 2.5], [4.75, 2.5],
  ]),
  pictureBoard(6, 3.75, 2, [
    [0, .125], [1, .125], [2, .125], [4, .125], [5, .125],
    [1.25, 1.375], [3.75, 1.375],
    [0, 2.75], [1, 2.75], [3, 2.75], [4, 2.75], [5, 2.75],
    [.5, 0, 1], [4.5, 2.625, 1],
  ]),
  pictureBoard(6.5, 4, 3, [
    [0, .125], [1, .125], [2.75, 0], [5.5, .125],
    [.75, 1.5], [2, 1.5], [3.5, 1.5], [4.75, 1.5],
    [0, 3], [2.75, 2.875], [4.5, 3], [5.5, 3],
    [.5, 0, 1], [5, 0, 1], [.5, 2.875, 1], [5, 2.875, 1],
  ]),
  ...earlyBoards, countingBoards[0], ...challenges,
]

export function unlocked(level: number, completed: number) {
  return Number.isInteger(level) && level >= 1 && level <= levels.length && level <= completed + 1
}

export function boardFor(game: Game) {
  const board = levels[game.level - 1]
  if (!game.layoutVersion) {
    const old = original[game.level - 1]
    if (old && !isPattern(game.faces[0]) && old.slots.length === game.faces.length) return old
    if (game.level <= previousLayouts.length) return previousLayouts[game.level - 1]
  }
  return board === countingBoards[0] ? countingBoards[game.formation ?? 0] : board
}

export interface Game {
  level: number
  completed: number
  sound: boolean
  // Deals saved before the gradual layouts have no version. Tile count
  // alone cannot identify them, e.g. both Level 3 layouts have 12 tiles.
  layoutVersion?: 2
  formation?: number
  faces: Face[]
  found: Face[]
}

function free(tile: Slot, remaining: Slot[]) {
  const covered = remaining.some(other => other.z > tile.z &&
    Math.abs(other.x - tile.x) < 1 && Math.abs(other.y - tile.y) < 1)
  const neighbor = (offset: number) => remaining.some(other =>
    other.z === tile.z && other.y === tile.y && other.x === tile.x + offset)
  return !covered && (!neighbor(-1) || !neighbor(1))
}

function shuffle<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

function pickFaces(count: number, lookalikes: number, random: () => number) {
  // Introduce the two pin designs first, then mix in other close variants.
  const groups = [families[0], ...shuffle(families.slice(1), random)]
  const pairs: Face[] = groups.slice(0, lookalikes).flat()
  const singles: Face[] = ['basketball', 'football']
  for (const group of groups.slice(lookalikes)) singles.push(group[random() < .5 ? 0 : 1])
  return shuffle([...pairs, ...shuffle(singles, random).slice(0, count - pairs.length)], random)
}

// Keep the featured designs among the free pairs while moving them
// around the board. Level 5 uses the dice to lead into counting.
function teachingFaces(level: number, random: () => number) {
  const board = levels[level - 1]
  const pairs = board.slots.length / 2
  const opening = level >= 13 ? 6 : 5
  let compare: Face[]
  let others: Face[]
  if (level === 5) {
    compare = [...families[0], ...families[6]]
    others = [...shuffle(families.slice(1, 6), random)[0], 'football', 'basketball']
  } else if (level < 6) {
    compare = []
    others = pickFaces(pairs, board.lookalikes, random)
  } else {
    const lesson = lessons[level - 6]
    compare = lesson.compare
    others = lesson.others.slice()
  }
  shuffle(others, random)
  const top = shuffle([...compare, ...others.splice(0, opening - compare.length)], random)
  return placePairs(board.slots, [...top, ...others], opening)
}

// Use roughly equal numbers from the three picture families on each board.
// Keep the deal's removal route independent of the shuffled artwork.
function dealChallenge({ slots, themes }: Challenge, random: () => number) {
  const groups = themes.map(name => shuffle(Object.keys(sets[name]) as Pattern[], random))
  const pairs = slots.length / 2
  const bag = groups.flatMap(group => group.splice(0, Math.floor(pairs / groups.length)))
  bag.push(...shuffle(groups.flat(), random).slice(0, pairs - bag.length))

  return placePairs(slots, shuffle(bag, random))
}

function placePairs(slots: Slot[], bag: Face[], openingPairs?: number) {
  const faces: Face[] = []
  const opening = new Set(slots.filter(tile => free(tile, slots)))
  let remaining = slots
  for (const [move, face] of bag.entries()) {
    const fromTop = openingPairs !== undefined && move < openingPairs
    const open = remaining.filter(tile => fromTop ? opening.has(tile) : free(tile, remaining))
    // Opening comparisons need two tiles that are visible together.
    // Then prefer a visible tile and one revealed by an earlier match.
    if (open.length < 2) throw new Error('No open pair on board')
    const first = open.sort((a, b) => b.z - a.z).shift()!
    const score = (tile: Slot) => {
      const distance = Math.abs(first.x - tile.x) + Math.abs(first.y - tile.y)
      const stagger = openingPairs === undefined
        ? move >= 4 && !opening.has(tile)
        : opening.has(first) !== opening.has(tile)
      return distance + (stagger ? 10 : 0)
    }
    const second = open.sort((a, b) => score(b) - score(a))[0]
    faces[slots.indexOf(first)] = faces[slots.indexOf(second)] = face
    remaining = remaining.filter(tile => tile !== first && tile !== second)
  }
  return faces
}

// Deal along a legal removal sequence. Each face occurs exactly twice, and
// removing tiles only opens more sides, so every legal choice stays solvable.
export function deal(level: number, previous?: Game, random = Math.random): Game {
  const game: Game = {
    level, completed: previous?.completed ?? 0, sound: previous?.sound ?? true, faces: [], found: [],
  }
  const board = levels[level - 1]
  if (level >= 3 && level <= 14) {
    game.layoutVersion = 2
    game.faces = teachingFaces(level, random)
    return game
  }
  if ('themes' in board) {
    game.faces = dealChallenge(board, random)
    return game
  }
  if (board.counting) {
    const order = piles.slice()
    if (game.completed >= level || (previous?.level === level && won(previous))) {
      // Change the corner shapes and shuffle whole piles of equal size.
      const step = 1 + Math.floor(random() * (countingBoards.length - 1))
      game.formation = ((previous?.formation ?? 0) + step) % countingBoards.length
      for (const size of new Set(piles.map(pile => pile.length))) {
        const subset = shuffle(piles.filter(pile => pile.length === size), random)
        piles.forEach((pile, i) => { if (pile.length === size) order[i] = subset.pop()! })
      }
    }
    game.faces = order.flat()
    return game
  }
  const { slots, lookalikes } = board
  if (level === 1 && !game.completed) {
    game.faces = ['red pins', 'basketball', 'gold sailboat', 'red rocket', 'red rocket', 'gold sailboat', 'red pins', 'basketball']
    return game
  }
  const bag = pickFaces(slots.length / 2, lookalikes, random)
  // Warm-up boards have no blockers, so every shuffled order works.
  game.faces = shuffle([...bag, ...bag], random)
  return game
}

export function openTiles(game: Game): number[] {
  const { slots, warmup } = boardFor(game)
  const remaining = slots.filter((_, i) => !game.found.includes(game.faces[i]))
  return remaining.filter(tile => warmup || free(tile, remaining)).map(tile => slots.indexOf(tile))
}

export function hint(game: Game, selected?: number): number[] {
  const open = openTiles(game)
  if (selected !== undefined && open.includes(selected)) open.unshift(selected)
  for (const i of open) {
    const j = open.find(other => other !== i && game.faces[other] === game.faces[i])
    if (j !== undefined) return [i, j]
  }
  return []
}

export function won(game: Game) {
  return game.found.length * 2 === game.faces.length
}

export function match(game: Game, a: number, b: number) {
  const open = openTiles(game)
  if (a === b || !open.includes(a) || !open.includes(b) || game.faces[a] !== game.faces[b]) return false
  game.found.push(game.faces[a])
  if (won(game) && game.level === game.completed + 1) game.completed++
  return true
}

export function restore(saved: unknown): Game {
  const g = saved as Game | null
  if (!g || !Number.isInteger(g.completed) || g.completed < 0 || g.completed > levels.length ||
    !unlocked(g.level, g.completed) ||
    (g.layoutVersion !== undefined && g.layoutVersion !== 2) ||
    (g.formation !== undefined && (!Number.isInteger(g.formation) || !countingBoards[g.formation])) ||
    typeof g.sound !== 'boolean' || !Array.isArray(g.found) || !Array.isArray(g.faces) ||
    g.faces.length !== boardFor(g).slots.length || g.found.length > g.faces.length / 2) {
    return deal(1)
  }
  const { counting } = boardFor(g)
  if (!g.faces.every(face => (counting ? isPattern(face) : !isPattern(face) && pictures.includes(face)) &&
    g.faces.filter(f => f === face).length === 2)) {
    return deal(1)
  }

  // Replay the saved moves, then finish a copy to reject impossible boards.
  const check: Game = { ...g, found: [] }
  for (const face of g.found) {
    if (!match(check, g.faces.indexOf(face), g.faces.lastIndexOf(face))) return deal(1)
  }
  const valid = { ...check, found: [...check.found] }
  while (!won(check)) {
    const [a, b] = hint(check)
    if (!match(check, a, b)) return deal(1)
  }
  return valid
}
