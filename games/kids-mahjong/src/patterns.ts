// Each row is read left to right. Matching depends on count, colour AND position.
export const marks = {
  R: 'scarlet-pin', B: 'cobalt-pin',
  G: 'orange-starfish', S: 'blue-starfish',
  P: 'pink-shell', T: 'blue-shell',
} as const

export const patterns = {
  'six red pins': ['RRR', 'RRR'],
  'six pins, blue at the top corners': ['BRB', 'RRR'],
  'six pins, blue at the bottom corners': ['RRR', 'BRB'],
  'five red pins': ['RR', 'R', 'RR'],
  'six pins, blue down the middle': ['RBR', 'RBR'],
  'four red pins': ['RR', 'RR'],
  'six pins, blue across the top': ['BBB', 'RRR'],
  'five gold stars': ['GG', 'G', 'GG'],
  'six gold stars': ['GGG', 'GGG'],
  'four gold stars': ['GG', 'GG'],
  'five stars, blue in the centre': ['GG', 'S', 'GG'],
  'five stars, blue at top left and bottom right': ['SG', 'G', 'GS'],
  'four pink shells': ['PP', 'PP'],
  'five pink shells': ['PP', 'P', 'PP'],
  'six shells, blue at top left and bottom right': ['TPP', 'PPT'],
  'six shells, blue at top right and bottom left': ['PPT', 'TPP'],
} as const

type Pattern = keyof typeof patterns
export function isPattern(face: unknown): face is Pattern {
  return typeof face === 'string' && Object.hasOwn(patterns, face)
}

// Positions are in tile widths and heights. Four stepped wings surround a
// three-tier bridge. IDs 12–15 mark the outer piles and the bridge is 16.
const positions = [
  [1, 0], [1.5, 1.18], [2.5, 1.18],
  [8, 0], [7.5, 1.18], [6.5, 1.18],
  [1, 4.3], [1.5, 3.17], [2.5, 3.17],
  [8, 4.3], [7.5, 3.17], [6.5, 3.17],
  [0, 2.15], [9, 2.15], [4.5, .4], [4.5, 3.9],
]

// One legal solution. The three pin designs are available together on the
// first turn. Reading the route backwards builds the piles from the bottom.
const route: [Pattern, number, number][] = [
  ['six red pins', 0, 7],
  ['five gold stars', 1, 11],
  ['six pins, blue at the top corners', 2, 10],
  ['six pins, blue at the bottom corners', 4, 9],
  ['four pink shells', 3, 8],
  ['six pins, blue down the middle', 16, 6],
  ['six gold stars', 5, 1],
  ['four red pins', 12, 4],
  ['five pink shells', 13, 7],
  ['six shells, blue at top left and bottom right', 14, 10],
  ['five stars, blue in the centre', 15, 16],
  ['six pins, blue across the top', 16, 12],
  ['five red pins', 16, 13],
  ['four gold stars', 16, 1],
  ['six shells, blue at top right and bottom left', 16, 10],
  ['five stars, blue at top left and bottom right', 4, 7],
]

export const piles = Array.from({ length: positions.length + 1 }, () => [] as Pattern[])
for (const [face, a, b] of route.slice().reverse()) {
  piles[a].push(face)
  piles[b].push(face)
}

export const countingBoard = {
  width: 10, height: 5.3, stacked: true, warmup: false, lookalikes: 0,
  slots: [
    ...positions.flatMap(([x, y], i) => piles[i].map((_, z) => ({ x, y, z }))),
    // Leave the middle of the bottom row until after at least one edge.
    ...[[4.5, 0], [5.5, 0], [3.5, 0], [4, 1], [5, 1], [4.5, 2]]
      .map(([x, z]) => ({ x, y: 2.15, z })),
  ],
}
