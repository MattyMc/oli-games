import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { families, pictures, deal, hint, levels, match, openTiles, restore, won } from '../src/game.ts'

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
  const stacked = start(9)
  assert.deepEqual(openTiles(stacked), [16,17,18,19])
  assert.ok(match(stacked, ...hint(stacked)))
  assert.ok(openTiles(stacked).some(id => id < 16))
})

test('different stripes are never interchangeable, even when all four pins are free', () => {
  for (const level of [2, 4, 9]) {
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
      let s = seed
      const game = deal(index + 1, { completed: index, sound: false }, () => (s = s * 16807 % 2147483647) / 2147483647)
      assert.equal(game.faces.length, layout.slots.length)
      const close = families.filter(group => group.every(face => game.faces.includes(face)))
      assert.equal(close.length, layout.lookalikes)
      if (game.level >= 2) assert.ok(close.includes(families[0]))
      for (const face of game.faces) {
        assert.ok(pictures.includes(face))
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
  for (const data of [null, {}, { ...g, completed: -1 }, { ...g, level: 23 }, { ...g, sound: 'true' },
    { ...g, faces: [] }, { ...g, faces: g.faces.map(() => 'red balloon') }, { ...g, found: ['unknown'] },
    { ...g, found: [g.faces[0],g.faces[0]] },
    { ...g, found: [g.faces[4]] },
    { ...start(4), faces: ['blue pins','red rocket','basketball','red balloon','green car','blue pins','red balloon','blue kite','red rocket','blue kite','green car','basketball'] },
  ]) assert.deepEqual(restore(data), deal(1))
})
