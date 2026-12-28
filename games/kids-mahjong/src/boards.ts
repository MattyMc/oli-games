import type { sets } from './patterns.ts'

// Positions are measured in tile widths and heights. Each pile is anchored
// at its centre, so the board can turn in portrait without rotating the art.
export type Slot = { x: number, y: number, z: number }
function pile(...offsets: [number, number, number][]) {
  return (x: number, y: number) => offsets.map(([dx, dy, z]) => ({ x: x + dx, y: y + dy, z }))
}

const tile = pile([0, 0, 0])
const step = pile([-.25, 0, 0], [.25, 0, 1])
const rise = pile([0, .25, 0], [0, -.25, 1])
const slope = pile([-.375, .375, 0], [0, 0, 1], [.375, -.375, 2])
const bend = pile([-.25, .25, 0], [-.25, -.25, 1], [.25, -.25, 2])
const bridge = pile([-.5, 0, 0], [.5, 0, 0], [0, -.125, 1])
const upright = pile([0, -.5, 0], [0, .5, 0], [.125, 0, 1])
const square = pile([-.5, -.5, 0], [.5, -.5, 0], [-.5, .5, 0], [.5, .5, 0], [0, 0, 1])
const peak = pile([-1, 0, 0], [0, 0, 0], [1, 0, 0], [-.5, -.125, 1], [.5, -.125, 1], [0, -.25, 2])

const width = 10
const height = 5.5
function reflect(horizontal: boolean, vertical: boolean) {
  return (...pieces: Slot[][]) => {
    const half = pieces.flat()
    return [...half, ...half.map(({ x, y, z }) => ({
      x: horizontal ? width - 1 - x : x,
      y: vertical ? height - 1 - y : y,
      z,
    }))]
  }
}
const wings = reflect(true, false)
const rows = reflect(false, true)
const turn = reflect(true, true)

function formation(...pieces: Slot[][]) {
  return { width, height, slots: pieces.flat(), counting: true, stacked: true, warmup: false, lookalikes: 0 }
}

// Previous deals store faces by slot index. Preserve the old ordering
// for saved boards, and reuse the shapes that fit the new progression.
export const previousBoards = [
  // 6 · First steps
  formation(
    wings(tile(1, .625), step(2.875, 1.125), tile(.375, 2.25),
      tile(1, 3.875), step(2.875, 3.375)),
    rise(4.5, 1), rise(4.5, 3.5)),
  // 7 · Crossing
  formation(
    turn(tile(.5, 1), tile(1.875, .25), rise(3.25, 1.25), bridge(1.125, 2.625),
      tile(1.875, 4.25), tile(3.25, 3.375)),
    rise(4.5, 2.25)),
  // 8 · Wings
  formation(
    wings(tile(.25, .125), bridge(2.125, 1), tile(.875, 2.25),
      step(2.5, 2.25), tile(.25, 4.375), tile(2, 3.75)),
    tile(4.5, .5), rise(4.5, 2.25), tile(4.5, 4)),
  // 9 · Falling stars
  formation(
    turn(tile(.25, .25), tile(1.5, 1.375), bridge(3, .125),
      tile(.25, 2.875), slope(3.125, 2.25), tile(1.625, 3.375), step(3.375, 4.375))),
  // 10 · Piers
  formation(
    wings(bridge(1, .375), tile(3.125, .125), tile(.5, 1.875), upright(2.375, 2.25),
      tile(.5, 3.25), tile(1.75, 4.25), step(3.125, 4)),
    tile(4.5, 1), step(4.5, 2.25), tile(4.5, 3.5)),
  // 11 · Runway
  formation(
    rows(tile(0, 1.125), tile(1.25, .375), bend(2.75, .875), bridge(4.5, .5),
      tile(6, 1.125), step(7.5, .25), tile(9, 1.25)),
    step(1.25, 2.25), step(7.75, 2.25)),
  // 12 · Windmills
  formation(
    turn(bend(.5, .75), tile(2, 0), tile(3.375, 1), tile(.5, 2.375),
      upright(2, 2.125), bridge(1.125, 4), tile(3, 3.875)),
    tile(4.5, .125), rise(4.5, 2.25), tile(4.5, 4.375)),
  // 13 · Split lane
  formation(
    rows(bridge(.625, .5), tile(2.25, 1.375), tile(3.375, .125), rise(4.5, .75),
      tile(5.625, .125), tile(6.75, 1.375), bridge(8.375, .5)),
    tile(.25, 2.25), peak(4.5, 2.375), tile(8.75, 2.25)),
  // 14 · Lanterns
  formation(
    wings(tile(.125, 1.625), bridge(1.875, .25), tile(3.375, 1.25),
      square(1.875, 2.375), rise(.125, 3.75), tile(1.625, 4.25), tile(3.25, 4)),
    tile(4.5, .125), step(4.5, 2.25), tile(4.5, 4.375)),
]

// Gradually cover more tiles. Introduce a three-high slope before
// combining it with broad bridges and finally a three-tier pyramid.
export const earlyBoards = [
  previousBoards[0], // 6 · First steps
  previousBoards[1], // 7 · Crossing
  // 8 · Wings
  formation(
    wings(tile(.25, .125), bridge(2.125, 1), tile(.875, 2.25),
      step(2.5, 2.25), tile(.25, 4.375), tile(2, 3.75)),
    rise(4.5, 1), rise(4.5, 3.5)),
  // 9 · Cross the bridges
  formation(
    turn(tile(.25, .25), tile(1.5, 1.375), bridge(3, .125), tile(.25, 2.875),
      upright(3.125, 2.25), tile(1.625, 3.375), tile(3.375, 4.375))),
  previousBoards[3], // 10 · Falling stars
  // 11 · Piers
  formation(
    wings(bridge(1, .375), tile(3.125, .125), tile(.5, 1.875), slope(2.375, 2.25),
      tile(.5, 3.25), step(2.5, 4.125)),
    tile(4.5, 1), step(4.5, 2.25), tile(4.5, 3.5)),
  previousBoards[5], // 12 · Runway
  // 13 · Split lane
  formation(
    turn(bridge(.625, .5), tile(2.25, 1.375), tile(3.375, .125),
      tile(5.625, .125), tile(6.75, 1.375), step(8.375, .5)),
    rise(4.5, .625), tile(.25, 2.25), peak(4.5, 2.375), tile(8.75, 2.25)),
  previousBoards[6], // 14 · Windmills
]

type Theme = keyof typeof sets
function board(themes: [Theme, Theme, Theme], ...pieces: Slot[][]) {
  return { ...formation(...pieces), themes }
}

export type Challenge = ReturnType<typeof board>

// Each level has its own silhouette. Alternate short boards and deeper
// piles without shrinking the pictures or introducing a new matching rule.
export const challenges = [
  // 16 · Two harbours
  board(['boats', 'stars', 'shells'],
    wings(tile(.25, .5), step(2, 0), tile(3.25, 1.25), upright(.5, 2.25),
      tile(2, 2.25), tile(.75, 4.125), bridge(2.625, 3.75)),
    rise(4.5, 2.25)),
  // 17 · Diamond
  board(['kites', 'balloons', 'pins'],
    wings(step(2.875, .75), tile(1.375, 1.25), rise(.125, 2.25), bridge(2.25, 2.375),
      tile(1.375, 3.5), step(2.875, 3.75)),
    tile(4.5, 0), bridge(4.5, 1.625), tile(4.5, 3), tile(4.5, 4.5)),
  // 18 · Mountain pass
  board(['rockets', 'stars', 'kites'],
    wings(tile(1.875, 0), bridge(1.875, 1.25), tile(0, 1.5), tile(3.375, 1.5),
      peak(1.75, 2.75), tile(.5, 4.125), tile(3, 4.125)),
    tile(4.5, 1.5), tile(4.5, 3.75)),
  // 19 · Race track
  board(['cars', 'balloons', 'pins'],
    turn(tile(.25, 1.125), rise(0, 2.5), tile(.75, 4), bridge(2.5, 4.25),
      tile(4.25, 4.25), step(6, 4.25), tile(7.5, 4.125), slope(3.25, 2.25))),
  // 20 · Breaking waves
  board(['shells', 'boats', 'balloons'],
    turn(tile(0, 1.75), step(1, .5), tile(2.5, 0), slope(2.25, 1.625),
      tile(.75, 2.875), tile(0, 4.125), bridge(2.625, 4)),
    upright(4.5, .875), upright(4.5, 3.625)),
  // 21 · Butterfly
  board(['balloons', 'kites', 'stars'],
    wings(tile(.25, 0), step(1.75, .25), tile(3.25, 1), square(1.125, 2),
      tile(2.875, 2.375), tile(.75, 3.875), bend(2.5, 4.125)),
    tile(4.5, .25), rise(4.5, 2.125), tile(4.5, 4.25)),
  // 22 · Island chain
  board(['boats', 'pins', 'cars'],
    turn(bridge(.875, .75), tile(2.625, .25), tile(3.125, 1.5),
      bend(.375, 2.625), tile(1.875, 2.25), tile(.125, 4.25), rise(1.625, 4)),
    step(4.5, .25), step(4.5, 4.25)),
  // 23 · Crown
  board(['pins', 'rockets', 'shells'],
    wings(rise(0, .75), tile(.5, 2.125), slope(2, 1.75), tile(3.25, .5),
      tile(3.375, 2.5), step(1, 3.875), tile(2.375, 4)),
    tile(4.5, 0), upright(4.5, 1.75), peak(4.5, 4.25)),
  // 24 · Twin ribbons
  board(['kites', 'boats', 'cars'],
    rows(tile(0, .375), slope(1.625, .625), tile(3.125, 1.625), step(4.5, .875),
      tile(6, .125), bridge(7.75, .625)),
    step(.375, 2.25), step(8.625, 2.25)),
  // 25 · Tide pools
  board(['stars', 'shells', 'boats'],
    wings(square(.625, .75), tile(2.5, 0), tile(3, 1.125), tile(.25, 2.5),
      tile(1.625, 2.375), step(1, 4), upright(3, 3.5)),
    tile(4.5, .25), rise(4.5, 2.25), tile(4.5, 4.25)),
  // 26 · Switchbacks
  board(['cars', 'pins', 'kites'],
    turn(rise(.125, .5), tile(1.5, 0), tile(2.875, .5), bridge(1.25, 1.875),
      step(3.25, 2), tile(1.5, 3.25), tile(.125, 4.125), slope(3, 4))),
  // 27 · Hourglass
  board(['rockets', 'balloons', 'stars'],
    rows(tile(.25, .125), step(1.875, .25), bridge(4.5, .25), step(7.125, .25),
      tile(8.75, .125), tile(2.375, 1.375), tile(6.625, 1.375)),
    peak(4.5, 2.375)),
  // 28 · Stepping stones
  board(['shells', 'kites', 'pins'],
    turn(tile(0, .25), tile(1.25, 1), upright(0, 2.25), step(2.875, 0),
      square(2.875, 1.875), tile(1.25, 3.25), tile(.125, 4.375)),
    tile(4.5, 1), tile(4.5, 3.5)),
  // 29 · Launch pads
  board(['rockets', 'cars', 'boats'],
    wings(bridge(1, .375), tile(2.875, .625), tile(.25, 1.75), slope(1.75, 2.25),
      rise(3.25, 2.5), tile(.25, 3.375), step(1.75, 4), tile(3.25, 4.25)),
    tile(4.5, 0), tile(4.5, 1.25), rise(4.5, 3.25)),
  // 30 · Heart
  board(['pins', 'stars', 'balloons'],
    wings(bridge(2.25, .125), tile(.625, .875), tile(3.25, 1.375), tile(.25, 2.25),
      bend(1.875, 2), step(1.375, 3.5), tile(3, 4)),
    tile(4.5, 1.125), peak(4.5, 2.625), tile(4.5, 4.5)),
]
