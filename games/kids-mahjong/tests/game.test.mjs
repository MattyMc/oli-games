import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { patterns, marks, countingBoards, isPattern, sets } from '../src/patterns.ts'
import { boardFor, families, pictures, deal, hint, levels, match, openTiles, restore, unlocked, won } from '../src/game.ts'

const start = level => deal(level, { completed: level - 1, sound: true })

test('the first board has four easy pairs and no blocked tiles', () => {
  const game = deal(1)
  assert.equal(game.faces.length, 8)
  assert.equal(new Set(game.faces).size, 4)
  assert.equal(openTiles(game).length, 8)
  assert.deepEqual(hint(game, 2), [2, 5])
  assert.ok(match(game, 2, 5))
  assert.equal(match(game, 2, 5), false)
  assert.equal(match(game, 0, 0), false)
  assert.equal(match(game, 0, 1), false)
  assert.equal(match(game, 0, -1), false)
  assert.deepEqual(game.found, ['gold sailboat'])
})

test('a side opens after a neighbor leaves, and even edge tiles wait for a stack above', () => {
  const game = start(3)
  game.faces = ['red pins','blue pins','football','red pins','basketball','basketball','football','red car','blue pins','red car']
  assert.deepEqual(openTiles(game), [0,2,3,6,7,9])
  assert.equal(match(game, 4, 5), false)
  assert.ok(match(game, 0, 3))
  assert.deepEqual(openTiles(game), [1,2,4,6,7,9])
  assert.ok(match(game, 2, 6))
  assert.ok(match(game, 4, 5))
  const stacked = start(5)
  assert.deepEqual(openTiles(stacked), [16,17,18,19])
  assert.ok(match(stacked, ...hint(stacked)))
  assert.ok(openTiles(stacked).some(id => id < 16))
})

test('different stripes are never interchangeable, even when all four pins are free', () => {
  for (const level of [2, 5]) {
    const game = start(level)
    const red = game.faces.indexOf('red pins')
    const blue = game.faces.indexOf('blue pins')
    const open = openTiles(game)
    for (const i of [red, blue, game.faces.lastIndexOf('red pins'), game.faces.lastIndexOf('blue pins')]) {
      assert.ok(open.includes(i))
    }
    assert.equal(match(game, red, blue), false)
    assert.equal(game.found.length, 0)
    assert.deepEqual(hint(game, blue), [blue, game.faces.lastIndexOf('blue pins')])
    assert.ok(match(game, ...hint(game, red)))
    assert.ok(match(game, ...hint(game, blue)))
  }
})

test('all layouts fit the available artwork and every possible sequence of valid choices wins', () => {
  for (const face of pictures) {
    assert.ok(existsSync(new URL('../public/art/' + face.replace(' ', '-') + '.webp', import.meta.url)))
  }
  for (const [index, layout] of levels.entries()) {
    for (const slot of layout.slots) {
      assert.ok(slot.x >= 0 && slot.x + 1 <= layout.width)
      assert.ok(slot.y >= 0 && slot.y + 1 <= layout.height)
    }
    for (let seed = 1; seed <= 6; seed++) {
      let s = seed * 66047
      const completed = seed > 1 ? index + 1 : index
      const game = deal(index + 1, { completed, sound: false }, () => (s = s * 16807 % 2147483647) / 2147483647)
      const board = boardFor(game)
      assert.equal(game.faces.length, board.slots.length)
      for (const [i, a] of board.slots.entries()) {
        for (const b of board.slots.slice(i + 1)) {
          if (Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1) {
            assert.notEqual(a.z, b.z, 'only different layers may overlap')
          }
        }
      }
      const close = families.filter(group => group.every(face => game.faces.includes(face)))
      assert.equal(close.length, layout.lookalikes)
      if (game.level >= 2 && !layout.counting) assert.ok(close.includes(families[0]))
      for (const face of game.faces) {
        assert.ok(layout.counting ? isPattern(face) : pictures.includes(face))
        assert.equal(game.faces.filter(f => f === face).length, 2)
      }
      const seen = new Set()
      function explore(state) {
        const key = [...state.found].sort().join('-')
        if (seen.has(key)) return
        seen.add(key)
        if (won(state)) {
          assert.equal(state.completed, state.level)
          assert.deepEqual(hint(state), [])
          return
        }
        const open = openTiles(state)
        const [first, second] = hint(state)
        assert.ok(open.includes(first) && open.includes(second) && first !== second)
        assert.equal(state.faces[first], state.faces[second])
        for (const a of open) {
          const b = state.faces.lastIndexOf(state.faces[a])
          if (a >= b || !open.includes(b)) continue
          const next = { ...state, found: [...state.found] }
          assert.ok(match(next, a, b))
          explore(next)
        }
      }
      explore(game)
    }
  }
})

test('progress, unlocked levels, sound and finished boards survive reopening and replay', () => {
  const game = start(6)
  game.sound = false
  while (!won(game)) {
    assert.ok(match(game, ...hint(game)))
    assert.deepEqual(restore(JSON.parse(JSON.stringify(game))), game)
  }
  const replay = deal(1, game)
  assert.equal(replay.completed, 6)
  assert.equal(replay.sound, false)
  assert.equal(replay.found.length, 0)
  assert.deepEqual(restore(replay), replay)
})

test('invalid saves, repeated matches and unsolvable deals start safely', () => {
  const g = start(3)
  for (const data of [null, {}, { ...g, completed: -1 }, { ...g, level: levels.length + 1 }, { ...g, sound: 'true' },
    { ...g, faces: [] }, { ...g, faces: g.faces.map(() => 'red balloon') }, { ...g, found: ['unknown'] },
    { ...g, found: [g.faces[0],g.faces[0]] },
    { ...g, found: [g.faces[1]] },
    { ...start(4), faces: ['blue pins','red rocket','basketball','red balloon','green car','blue pins','red balloon','blue kite','red rocket','blue kite','green car','basketball'] },
  ]) assert.deepEqual(restore(data), deal(1))
})

test('counting patterns are unique, complete and require exact colours in the right places', () => {
  const game = start(15)
  const open = openTiles(game)
  assert.equal(open.length, 17)
  assert.equal(game.faces.length, 32)
  assert.equal(new Set(Object.values(patterns).map(rows => rows.join('/'))).size, Object.keys(patterns).length)
  for (const rows of Object.values(patterns)) {
    for (const mark of rows.join('')) {
      assert.ok(marks[mark])
      assert.ok(existsSync(new URL('../public/art/' + marks[mark] + '.webp', import.meta.url)))
    }
  }
  const red = 'six red pins'
  const top = 'six pins, blue at the top corners'
  const bottom = 'six pins, blue at the bottom corners'
  assert.deepEqual(patterns[red], ['RRR','RRR'])
  assert.deepEqual(patterns[top], ['BRB','RRR'])
  assert.deepEqual(patterns[bottom], ['RRR','BRB'])
  for (const name of [red, top, bottom]) {
    assert.ok(open.includes(game.faces.indexOf(name)) && open.includes(game.faces.lastIndexOf(name)))
  }
  assert.equal(match(game, game.faces.indexOf(red), game.faces.indexOf(top)), false)
  assert.equal(match(game, game.faces.indexOf(top), game.faces.indexOf(bottom)), false)
  assert.equal(match(game, game.faces.indexOf('five gold stars'), game.faces.indexOf('six gold stars')), false)
  const i = game.faces.lastIndexOf(top)
  assert.ok(!open.includes(i - 1))
  assert.ok(match(game, ...hint(game, i)))
  assert.ok(openTiles(game).includes(i - 1))
  assert.deepEqual(restore(game), game)
  assert.equal(restore({ ...game, faces: game.faces.map(name => name === red ? 'basketball' : name) }).level, 1)
})

test('a bridge frees both tiles beneath it and the diagonal steps free one at a time', () => {
  const game = start(15)
  const reveal = face => {
    const before = openTiles(game)
    assert.ok(match(game, ...hint(game, game.faces.indexOf(face))))
    return openTiles(game).filter(i => !before.includes(i)).map(i => game.faces[i])
  }
  assert.deepEqual(reveal('five gold stars'), ['four gold stars', 'six gold stars'])
  assert.deepEqual(reveal('six pins, blue at the bottom corners'), ['four red pins'])
  assert.deepEqual(restore(game), game)
})

test('all four arrangements survive saves, and a replay moves the piles', () => {
  const seen = new Set()
  let game = start(15)
  for (let i = 0; i < countingBoards.length; i++) {
    seen.add(boardFor(game))
    assert.equal(openTiles(game).length, 17)
    assert.ok(match(game, ...hint(game)))
    assert.deepEqual(restore(JSON.parse(JSON.stringify(game))), game)
    while (!won(game)) assert.ok(match(game, ...hint(game)))
    game = deal(15, game, () => 0)
  }
  assert.equal(seen.size, countingBoards.length)
  assert.equal(restore({ ...game, formation: countingBoards.length }).level, 1)
})

test('an old last-level save finishes on its original board and redeals as a counting puzzle', () => {
  const old = {
    level: 15, completed: 14, sound: false, found: ['red rocket'],
    faces: [
      'red rocket','three dots','gold sailboat','red car','red pins','red sailboat','green car','gold sailboat',
      'three dots','red rocket','blue rocket','five dots','blue pins','red car','blue balloon','green car',
      'red pins','football','red balloon','red balloon','football','blue balloon','red sailboat','blue pins',
      'five dots','blue rocket','basketball','blue kite','blue kite','purple kite','purple kite','basketball',
    ],
  }
  const restored = restore(old)
  assert.deepEqual(restored, old)
  assert.equal(boardFor(restored).counting, false)
  while (!won(restored)) assert.ok(match(restored, ...hint(restored)))
  assert.equal(boardFor(deal(15, restored)).counting, true)
})

test('levels 16–30 have distinct layouts, three families, and several immediate matches', () => {
  assert.equal(levels.length, 30)
  const shapes = new Set()
  for (let level = 16; level <= levels.length; level++) {
    const game = start(level)
    const { slots, themes } = boardFor(game)
    shapes.add(slots.map(({ x, y, z }) => [x, y, z].join(',')).sort().join('/'))
    assert.ok(game.faces.length >= 26 && game.faces.length <= 32)
    assert.equal(new Set(themes).size, 3)
    for (const name of themes) {
      const designs = new Set(game.faces.filter(face => Object.hasOwn(sets[name], face)))
      assert.ok(designs.size >= 4 && designs.size <= 6)
    }
    const choices = openTiles(game)
    const pairs = choices.filter(i => choices.includes(game.faces.lastIndexOf(game.faces[i])) && game.faces.indexOf(game.faces[i]) === i)
    assert.ok(pairs.length >= 4 && pairs.length <= 6)
    assert.ok(match(game, ...hint(game)))
    assert.deepEqual(restore(JSON.parse(JSON.stringify(game))), game)
  }
  assert.equal(shapes.size, 15)
})

test('players who cleared the original 15 levels can start the new boards and keep their progress', () => {
  let game = start(15)
  game.sound = false
  while (!won(game)) assert.ok(match(game, ...hint(game)))
  for (let level = 16; level <= 30; level++) {
    game = deal(level, restore(game))
    assert.equal(game.completed, level - 1)
    assert.equal(game.sound, false)
    while (!won(game)) assert.ok(match(game, ...hint(game)))
  }
  assert.equal(deal(1, restore(game)).completed, 30)
})

test('the first stack is on 4, with counting and colour positions from 6', () => {
  assert.equal(levels.findIndex(board => board.stacked) + 1, 4)
  assert.equal(levels.findIndex(board => board.counting) + 1, 6)
  assert.deepEqual(levels.slice(0, 10).map(board => board.slots.length / 2), [4,5,6,8,10,9,10,11,12,14])
})

test('only finishing the next level advances progress, even on a locked practice board', () => {
  for (let completed = 0; completed <= levels.length; completed++) {
    for (let i = 1; i <= levels.length; i++) assert.equal(unlocked(i, completed), i <= completed + 1)
  }
  for (const bad of [0, -1, 1.5, NaN, Infinity, levels.length + 1]) assert.equal(unlocked(bad, 30), false)
  const saved = start(3)
  const practice = deal(30, saved)
  while (!won(practice)) assert.ok(match(practice, ...hint(practice)))
  assert.equal(practice.completed, saved.completed)
  assert.equal(restore(practice).level, 1)
  const replay = deal(1, saved)
  while (!won(replay)) assert.ok(match(replay, ...hint(replay)))
  assert.equal(replay.completed, 2)
  while (!won(saved)) assert.ok(match(saved, ...hint(saved)))
  assert.equal(saved.completed, 3)
  assert.ok(unlocked(4, saved.completed))
  assert.equal(unlocked(5, saved.completed), false)
})

test('an in-progress picture board keeps its old stack until the new counting deal', () => {
  const old = {
    level: 6, completed: 5, sound: false, found: ['blue pins'],
    faces: [
      'blue pins', 'red balloon', 'blue kite', 'green car', 'gold sailboat', 'blue balloon',
      'red pins', 'red pins', 'blue balloon', 'gold sailboat', 'blue pins', 'red balloon',
      'blue kite', 'green car', 'red car', 'red car',
    ],
  }
  const game = restore(old)
  assert.deepEqual(game, old)
  assert.equal(boardFor(game).counting, false)
  while (!won(game)) assert.ok(match(game, ...hint(game)))
  assert.equal(game.completed, 6)
  assert.equal(boardFor(deal(6, game)).counting, true)
})
