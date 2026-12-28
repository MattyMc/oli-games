// Each row is read left to right. Matching depends on count, colour AND position.
export const marks = {
  R: 'scarlet-pin', B: 'cobalt-pin',
  G: 'orange-starfish', S: 'blue-starfish',
  P: 'pink-shell', T: 'blue-shell',
  A: 'red-balloon', D: 'blue-balloon',
  L: 'gold-sailboat', F: 'red-sailboat',
  K: 'blue-kite', V: 'purple-kite',
  C: 'red-car', E: 'green-car',
  X: 'red-rocket', Y: 'blue-rocket',
} as const

const pins = {
  'six red pins': ['RRR', 'RRR'],
  'six pins, blue at the top corners': ['BRB', 'RRR'],
  'six pins, blue at the bottom corners': ['RRR', 'BRB'],
  'five red pins': ['RR', 'R', 'RR'],
  'six pins, blue down the middle': ['RBR', 'RBR'],
  'four red pins': ['RR', 'RR'],
  'six pins, blue across the top': ['BBB', 'RRR'],
} as const
const stars = {
  'five gold stars': ['GG', 'G', 'GG'],
  'six gold stars': ['GGG', 'GGG'],
  'four gold stars': ['GG', 'GG'],
  'five stars, blue in the centre': ['GG', 'S', 'GG'],
  'five stars, blue at top left and bottom right': ['SG', 'G', 'GS'],
} as const
const shells = {
  'four pink shells': ['PP', 'PP'],
  'five pink shells': ['PP', 'P', 'PP'],
  'six shells, blue at top left and bottom right': ['TPP', 'PPT'],
  'six shells, blue at top right and bottom left': ['PPT', 'TPP'],
  'five shells, blue in the centre': ['PP', 'T', 'PP'],
  'four shells, blue on the left': ['TP', 'TP'],
} as const
const balloons = {
  'three red balloons': ['A', 'AA'],
  'four red balloons': ['AA', 'AA'],
  'four balloons, blue on the right': ['AD', 'AD'],
  'four balloons, blue on the left': ['DA', 'DA'],
  'five red balloons': ['AA', 'A', 'AA'],
  'five balloons, blue in the centre': ['AA', 'D', 'AA'],
} as const
const boats = {
  'three gold boats': ['L', 'LL'],
  'four gold boats': ['LL', 'LL'],
  'four boats, red at the top': ['FF', 'LL'],
  'four boats, red at the bottom': ['LL', 'FF'],
  'five gold boats': ['LL', 'L', 'LL'],
  'five boats, red in the centre': ['LL', 'F', 'LL'],
} as const
const kites = {
  'four blue kites': ['KK', 'KK'],
  'four kites, purple at top left and bottom right': ['VK', 'KV'],
  'four kites, purple at top right and bottom left': ['KV', 'VK'],
  'five blue kites': ['KK', 'K', 'KK'],
  'five kites, purple in the centre': ['KK', 'V', 'KK'],
  'six blue kites': ['KKK', 'KKK'],
} as const
const cars = {
  'three red cars': ['C', 'CC'],
  'four red cars': ['CC', 'CC'],
  'four cars, green on the right': ['CE', 'CE'],
  'four cars, green on the left': ['EC', 'EC'],
  'six cars, green down the middle': ['CEC', 'CEC'],
  'six cars, green in the top corners': ['ECE', 'CCC'],
} as const
const rockets = {
  'three red rockets': ['X', 'XX'],
  'four red rockets': ['XX', 'XX'],
  'four rockets, blue at top left and bottom right': ['YX', 'XY'],
  'four rockets, blue at top right and bottom left': ['XY', 'YX'],
  'five red rockets': ['XX', 'X', 'XX'],
  'five rockets, blue in the centre': ['XX', 'Y', 'XX'],
} as const

export const sets = { pins, stars, shells, balloons, boats, kites, cars, rockets }
export const patterns = { ...pins, ...stars, ...shells, ...balloons, ...boats, ...kites, ...cars, ...rockets }
export type Pattern = keyof typeof patterns
export function isPattern(face: unknown): face is Pattern {
  return typeof face === 'string' && Object.hasOwn(patterns, face)
}

// Deal the same visual distinctions on every replay of a learning board.
// First compare counts, then colours, then identical colours in new positions.
const plain = {
  boats: ['three gold boats', 'four gold boats', 'five gold boats'],
  balloons: ['three red balloons', 'four red balloons', 'five red balloons'],
  rockets: ['three red rockets', 'four red rockets', 'five red rockets'],
  kites: ['four blue kites', 'five blue kites', 'six blue kites'],
  stars: ['four gold stars', 'five gold stars', 'six gold stars'],
  pins: ['four red pins', 'five red pins', 'six red pins'],
  shells: ['four pink shells', 'five pink shells'],
  cars: ['three red cars', 'four red cars'],
} as const

// The comparison is always playable on the first turn. Shuffle it with
// other open pairs so its position doesn't give away the answer.
export const lessons: { compare: Pattern[], others: Pattern[] }[] = [
  { // 6 · Count three, four or five.
    compare: [...plain.boats],
    others: [...plain.balloons, ...plain.rockets],
  },
  { // 7 · One blue centre
    compare: ['five gold stars', 'five stars, blue in the centre'],
    others: [...plain.balloons, ...plain.rockets, 'four gold stars', 'six gold stars'],
  },
  { // 8 · Two different centre colours
    compare: ['five blue kites', 'five kites, purple in the centre'],
    others: [...plain.pins, ...plain.stars, 'four blue kites', 'six blue kites', 'five stars, blue in the centre'],
  },
  { // 9 · Same board size, new detail along an edge
    compare: ['four pink shells', 'four shells, blue on the left'],
    others: [...plain.boats, ...plain.balloons, 'five pink shells',
      'five boats, red in the centre', 'five balloons, blue in the centre'],
  },
  { // 10 · Left or right
    compare: ['four cars, green on the left', 'four cars, green on the right'],
    others: [...plain.rockets, ...plain.stars, ...plain.cars,
      'five rockets, blue in the centre', 'five stars, blue in the centre'],
  },
  { // 11 · Top or bottom
    compare: ['four boats, red at the top', 'four boats, red at the bottom'],
    others: [...plain.boats, ...plain.balloons, ...plain.shells,
      'five shells, blue in the centre', 'four shells, blue on the left', 'five balloons, blue in the centre'],
  },
  { // 12 · Follow two sets of stripes
    compare: ['four cars, green on the left', 'four cars, green on the right',
      'four balloons, blue on the left', 'four balloons, blue on the right'],
    others: [...plain.cars, ...plain.balloons, ...plain.rockets,
      'five balloons, blue in the centre', 'five rockets, blue in the centre'],
  },
  { // 13 · Read the diagonals
    compare: ['six shells, blue at top left and bottom right', 'six shells, blue at top right and bottom left'],
    others: [...plain.pins, ...plain.boats, ...plain.shells, 'six pins, blue down the middle',
      'five boats, red in the centre', 'four boats, red at the top', 'four boats, red at the bottom'],
  },
  { // 14 · Compare both corner patterns before Level 15 adds a third arrangement.
    compare: ['six red pins', 'six pins, blue at the top corners', 'six pins, blue at the bottom corners'],
    others: ['four red pins', 'five red pins', ...plain.rockets, ...plain.shells,
      'five rockets, blue in the centre', 'four shells, blue on the left', 'five shells, blue in the centre',
      'four rockets, blue at top left and bottom right', 'four rockets, blue at top right and bottom left'],
  },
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

// Keep the original pile and face order so earlier saves still work.
// Each corner has a single tile, a group of three, then another single.
// The sides hold two tiles each, the ends one each, and the centre six.
export const piles = Array.from({ length: 17 }, () => [] as Pattern[])
for (const [face, a, b] of route.slice().reverse()) {
  piles[a].push(face)
  piles[b].push(face)
}

// Local coordinates in tile widths and heights, from the outside in.
// The high tile of a bridge frees both supports. The stairs and elbow
// reveal one tile at a time. Each shape has the same playable top slots.
type Position = [x: number, y: number, z: number]
const corners: Position[][] = [
  // Bridge
  [[.5, 0, 0], [1, 1.125, 0], [2, 1.125, 0], [1.5, 1, 1], [3.25, .5, 0]],
  // Diagonal stairs
  [[.25, .125, 0], [1.25, 1.125, 0], [1.625, .75, 1], [2, .375, 2], [3.25, 1, 0]],
  // Elbow
  [[.125, .25, 0], [1.25, 1.125, 0], [1.25, .625, 1], [1.75, .625, 2], [3, 1, 0]],
  // Crosswise bridge
  [[.5, 1.125, 0], [1.875, .125, 0], [1.875, 1.125, 0], [1.625, .5, 1], [3.125, .125, 0]],
]

const width = 10
const height = 5.5
const centre: Position[] = [
  [0, 2.25, 0], [.375, 2.25, 1], [9, 2.25, 0], [8.625, 2.25, 1],
  [4.5, .25, 0], [4.5, 4.25, 0],
  // Bottom middle comes off after at least one edge of the pyramid.
  [4.5, 2.375, 0], [5.5, 2.375, 0], [3.5, 2.375, 0],
  [4, 2.25, 1], [5, 2.25, 1], [4.5, 2.125, 2],
]

// Mirror the shapes to face the centre. Replays move them between corners.
export const countingBoards = corners.map((_, shift) => ({
  width, height, stacked: true, counting: true, warmup: false, lookalikes: 0,
  slots: [
    ...corners.flatMap((_, i) => corners[(i + shift) % corners.length].map(([x, y, z]) => ({
      x: i % 2 ? width - 1 - x : x,
      y: i < 2 ? y : height - 1 - y,
      z,
    }))),
    ...centre.map(([x, y, z]) => ({ x, y, z })),
  ],
}))
