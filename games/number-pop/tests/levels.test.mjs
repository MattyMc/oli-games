import { test } from 'node:test'
import assert from 'node:assert/strict'
import { complete, configure, hit, hitsToOpen, initial, lengths, question, rating } from '../src/number-pop/lesson.ts'
import { load, save } from '../src/store.ts'
import { steps, totalStars } from '../src/number-pop/path.ts'

function fill(state, independent = Infinity) {
  while (state.jar < state.goal) {
    const task = question(state)
    complete(state, task, state.first >= independent)
  }
}

function open(state) {
  while (state.hits < hitsToOpen - 1) assert.equal(hit(state), false)
  assert.equal(hit(state), true)
}

function storage(t) {
  let raw
  globalThis.localStorage = { getItem: () => raw, setItem: (_, value) => raw = value }
  t.after(() => { delete globalThis.localStorage })
}

test('twelve pops fill the default jar and one opening unlocks exactly one new level', () => {
  const s = initial()
  assert.equal(s.goal, 12)
  assert.equal(s.path.unlocked, 0)
  fill(s)
  assert.equal(s.attempts, 11)
  assert.equal(s.first, 11)
  assert.equal(s.path.step, 0)
  assert.equal(hit(s), false)
  assert.equal(s.path.unlocked, 0)
  open(s)
  assert.deepEqual(s.path.stars, { 0: 3 })
  assert.equal(s.path.step, 1)
  assert.equal(s.path.unlocked, 1)
  assert.equal(s.jar, 0)
  assert.equal(hit(s), false)
  assert.equal(s.path.unlocked, 1)
})

test('help earns a star, first-try milestones are inclusive and replay never reduces a best score', () => {
  for (const [wins, stars] of [[0,1],[11,1],[12,2],[16,2],[17,3],[20,3]]) {
    assert.equal(rating({ attempts: 20, first: wins }), stars)
  }
  const s = initial()
  for (const [wins, best] of [[0,1],[8,2],[12,3],[1,3]]) {
    configure(s, { ...s.settings, choices: '3' }, 0)
    fill(s, wins)
    open(s)
    assert.equal(s.path.stars[0], best)
    assert.equal(totalStars(s.path), best)
    assert.equal(s.path.unlocked, 1)
  }
})

test('all round lengths allow completing and replaying all levels, including mixed review', () => {
  for (const length of lengths) {
    const s = initial()
    configure(s, { ...s.settings, length })
    for (let index = 0; index < steps.length; index++) {
      assert.equal(s.path.step, index)
      assert.equal(s.goal, length)
      fill(s)
      assert.equal(s.path.unlocked, index)
      open(s)
    }
    assert.equal(totalStars(s.path), 75)
    const last = steps.length - 1
    assert.equal(s.path.unlocked, last)
    assert.equal(s.path.step, last)
    fill(s, 0)
    open(s)
    assert.equal(s.path.step, last)
    assert.equal(totalStars(s.path), 75)
  }
})

test('pausing a level, replaying and reopening restores the right scores, jar and piñata', t => {
  storage(t)
  const s = initial()
  fill(s)
  open(s)
  complete(s, question(s), false)
  complete(s, question(s), true)
  configure(s, s.settings, 0)
  fill(s)
  hit(s)
  hit(s)
  configure(s, { ...s.settings, range: 'tens' })
  complete(s, question(s), false)
  assert.ok(save(s))
  const restored = load()
  assert.deepEqual(restored, s)
  configure(restored, { ...s.settings, range: 'path' }, 0)
  assert.equal(restored.hits, 2)
  assert.equal(restored.jar, 12)
  open(restored)
  assert.equal(restored.path.step, 1)
  assert.deepEqual([restored.jar, restored.first, restored.attempts], [2, 1, 2])
  assert.equal(restored.paused.practice.jar, 1)
})

test('a shorter or longer setting preserves pops and never takes back an earned piñata', () => {
  const s = initial()
  configure(s, { ...s.settings, length: 18 })
  for (let i = 0; i < 10; i++) complete(s, question(s), false)
  configure(s, { ...s.settings, length: 6 })
  assert.equal(s.jar, 10)
  assert.equal(s.goal, 10)
  hit(s)
  configure(s, { ...s.settings, length: 18 })
  assert.equal(s.goal, 10)
  open(s)
  assert.equal(s.goal, 18)
})

test('range, custom and single-balloon play do not accidentally advance a level', () => {
  for (const range of ['path', 'teens', 'custom']) {
    const s = initial()
    configure(s, { ...s.settings, range, custom: [11, 21], choices: range === 'path' ? '1' : 'auto' })
    fill(s)
    open(s)
    assert.equal(s.parties, 1)
    assert.equal(totalStars(s.path), 0)
    assert.equal(s.path.unlocked, 0)
  }
})

test('upgrading a six-pop save preserves completed lessons, a partial step and pending prize', t => {
  storage(t)
  const s = initial()
  for (const key of ['goal', 'first', 'attempts', 'paused']) delete s[key]
  for (const key of ['music', 'effects', 'length']) delete s.settings[key]
  s.path = { step: 1, finds: { 0: {10:2,20:2,30:2}, 1:{11:1} }, shown:[10,20,30,11] }
  s.jar = 6
  s.hits = 3
  save(s)
  const restored = load()
  assert.deepEqual(restored.path.finds, s.path.finds)
  assert.deepEqual(restored.path.stars, {0:1})
  assert.equal(restored.path.unlocked, 1)
  assert.equal(restored.settings.length, 12)
  assert.equal(restored.settings.music, true)
  assert.equal(restored.goal, 6)
  assert.equal(restored.hits, 3)
  open(restored)
  assert.equal(restored.goal, 12)
})

test('a parent can start later and save independent music and effects choices', t => {
  storage(t)
  const s = initial()
  configure(s, { ...s.settings, length: 18, music: false, effects: true }, 14)
  assert.equal(s.path.unlocked, 14)
  assert.equal(totalStars(s.path), 0)
  save(s)
  assert.deepEqual(load(), s)
  configure(s, { ...s.settings, effects: false, music: true }, 3)
  save(s)
  assert.equal(load().path.unlocked, 14)
  assert.deepEqual(load().settings, s.settings)
})
