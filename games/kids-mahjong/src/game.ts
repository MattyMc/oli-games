import { countingBoards, isPattern, piles, sets, type Pattern } from './patterns.ts'
import { challenges, earlyBoards, type Challenge, type Slot } from './boards.ts'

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

export const levels: (ReturnType<typeof layout> | Challenge)[] = [
  original[0], original[1], original[3], original[5], original[8],
  ...earlyBoards, countingBoards[0], ...challenges,
]

export function unlocked(level: number, completed: number) {
  return Number.isInteger(level) && level >= 1 && level <= levels.length && level <= completed + 1
}

export function boardFor(game: Game) {
  const board = levels[game.level - 1]
  const old = original[game.level - 1]
  if (old && !isPattern(game.faces[0]) && old.slots.length === game.faces.length) return old
  return board === countingBoards[0] ? countingBoards[game.formation ?? 0] : board
}

export interface Game {
  level: number
  completed: number
  sound: boolean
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

// Use roughly equal numbers from the three picture families on each board.
// Keep the deal's removal route independent of the shuffled artwork.
function dealChallenge({ slots, themes }: Challenge, random: () => number) {
  const groups = themes.map(name => shuffle(Object.keys(sets[name]) as Pattern[], random))
  const pairs = slots.length / 2
  const bag = groups.flatMap(group => group.splice(0, Math.floor(pairs / groups.length)))
  bag.push(...shuffle(groups.flat(), random).slice(0, pairs - bag.length))

  const faces: Pattern[] = []
  const opening = slots.filter(tile => free(tile, slots))
  let remaining = slots
  for (const [move, face] of shuffle(bag, random).entries()) {
    const open = remaining.filter(tile => free(tile, remaining))
    // Clear the highest piles first. Leave a few immediate matches, then
    // pair more of the visible tiles with ones waiting underneath.
    if (open.length < 2) throw new Error('No open pair in counting board')
    const first = open.sort((a, b) => b.z - a.z).shift()!
    const score = (tile: Slot) => {
      const distance = Math.abs(first.x - tile.x) + Math.abs(first.y - tile.y)
      return distance + (move >= 4 && !opening.includes(tile) ? 10 : 0)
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
  const { slots, warmup, lookalikes } = board
  if (level === 1 && !game.completed) {
    game.faces = ['red pins', 'basketball', 'gold sailboat', 'red rocket', 'red rocket', 'gold sailboat', 'red pins', 'basketball']
    return game
  }
  const bag = pickFaces(slots.length / 2, lookalikes, random)
  if (level === 5) {
    // Introduce the two pin designs together, with all four free to tap.
    for (const pins of families[0]) bag.push(...bag.splice(bag.indexOf(pins), 1))
  }
  for (const layer of [1, 0]) {
    let remaining = slots.filter(slot => slot.z === layer)
    while (remaining.length) {
      const open = shuffle(remaining.filter(slot => warmup || free(slot, remaining)), random)
      // Later levels stagger the pairs. A free tile's twin might be behind
      // another row's end, so the player has to look beyond the first tile.
      if (level >= 5) open.splice(4)
      if (open.length % 2) open.pop()
      if (!open.length) throw new Error('No open pair in level ' + level)
      for (let i = 0; i < open.length; i += 2) {
        const face = bag.pop()!
        game.faces[slots.indexOf(open[i])] = face
        game.faces[slots.indexOf(open[i + 1])] = face
      }
      remaining = remaining.filter(slot => !open.includes(slot))
    }
  }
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
