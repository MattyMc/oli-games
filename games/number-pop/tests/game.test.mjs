import { test } from 'node:test'
import assert from 'node:assert/strict'
import { complete, configure, hitsToOpen, hit, initial, jarSize, options, question, ranges } from '../src/number-pop/lesson.ts'
import { recentLimit, recentMixUps, recordReturn, recordTap, startTurn, totalWrong } from '../src/number-pop/history.ts'
import { load, save } from '../src/store.ts'
import { cues } from '../src/number-pop/cues.ts'

test('a chosen 10–30 range gives one warm-up then three choices after two independent finds', () => {
  const s = initial()
  configure(s, {...s.settings, range: 'focus'})
  assert.equal(s.settings.range, 'focus')
  const seen = new Set()
  for (const count of [1, 2, 2, 3, 3, 3]) {
    const q = question(s)
    assert.equal(q.numbers.length, count)
    assert.ok(q.numbers.every(n => n >= 10 && n <= 30))
    assert.ok(!seen.has(q.target))
    seen.add(q.target)
    complete(s, q, false)
  }
  assert.equal(s.jar, 6)
  for (let i = 6; i < jarSize; i++) complete(s, question(s), false)
  assert.equal(s.jar, jarSize)
})

test('an assisted pop earns confetti and schedules a review two turns later', () => {
  const s = initial()
  for (let i = 0; i < 3; i++) complete(s, question(s), false)
  const assisted = question(s)
  complete(s, assisted, true)
  assert.equal(s.jar, 4)
  for (let i = 0; i < 2; i++) {
    const q = question(s)
    assert.notEqual(assisted.target, q.target)
    complete(s, q, false)
  }
  assert.equal(question(s).target, assisted.target)
})

test('only a full jar can open the prize, and only once', () => {
  const s = initial()
  for (let i=0; i<jarSize; i++) {
    assert.equal(hit(s), false)
    assert.equal(s.hits, 0)
    complete(s, question(s), false)
  }
  complete(s, question(s), false)
  assert.equal(s.jar, jarSize)
  for (let i=0; i<hitsToOpen-1; i++) assert.equal(hit(s), false)
  assert.equal(hit(s), true)
  assert.equal(hit(s), false)
  assert.equal(s.jar, 0)
  assert.equal(s.hits, 0)
  assert.equal(s.parties, 1)
})

test('a range change resets the prompt sequence and keeps all earned confetti', () => {
  const s = initial()
  for (let i=0; i<5; i++) complete(s, question(s), i===4)
  configure(s, {...s.settings, range: 'twenties'})
  assert.equal(s.paused[0].jar, 5)
  assert.equal(s.jar, 0)
  const q = question(s)
  assert.deepEqual(q.numbers, [q.target])
  assert.ok(q.target >= 20 && q.target <= 30)
  assert.deepEqual(s.practice.review, [])
  configure(s, {...s.settings, range: 'path'})
  assert.equal(s.jar, 5)
})

test('each range stays in bounds, every number has a voice, and 10–30 gets extra practice', () => {
  for (const [range, [first, last]] of Object.entries(ranges)) {
    const s=initial()
    configure(s, {...s.settings, range})
    let advanced=0
    const seen = new Set()
    for (let i=0; i<240; i++) {
      const q = question(s)
      assert.ok(q.numbers.includes(q.target))
      assert.equal(new Set(q.numbers).size, q.numbers.length)
      assert.ok(q.numbers.every(n => first<=n && n<=last && Object.hasOwn(cues,n)))
      if (q.target>=10) advanced++
      seen.add(q.target)
      complete(s,q,false)
      if (s.jar===jarSize) for (let j=0;j<hitsToOpen;j++)hit(s)
    }
    assert.equal(seen.size,last-first+1)
    if (range==='all') assert.ok(advanced>180)
  }
})

test('local saves round trip and invalid or disabled storage falls back safely', () => {
  let raw
  globalThis.localStorage = {getItem:()=>raw,setItem:(_,value)=>raw=value}
  const s=initial()
  complete(s,question(s),false)
  assert.ok(save(s))
  assert.deepEqual(load(),s)
  for (const bad of ['{', 'true', '{"settings":{}}',JSON.stringify({...s,jar:100})]) {
    raw=bad
    assert.deepEqual(load(),initial())
  }
  delete globalThis.localStorage
  assert.equal(save(s),false)
  assert.deepEqual(load(),initial())
})

test('custom sets constrain both targets and alternatives, including tiny sets', () => {
  const s = initial()
  for (const custom of [[30], [13, 30], [3, 13, 30], [2, 5, 10, 21, 24, 28]]) {
    configure(s, { ...s.settings, range: 'custom', custom, choices: '3' })
    assert.equal(s.practice.turns, 0)
    assert.deepEqual(options(s.settings), custom)
    const seen = new Set()
    for (let i = 0; i < 36; i++) {
      const q = question(s)
      assert.equal(q.numbers.length, Math.min(3, custom.length))
      assert.equal(new Set(q.numbers).size, q.numbers.length)
      assert.ok(q.numbers.includes(q.target) && q.numbers.every(n => custom.includes(n)))
      seen.add(q.target)
      complete(s, q, i % 7 === 4)
      while (s.jar === jarSize) hit(s)
    }
    assert.deepEqual(seen, new Set(custom))
  }
  const previous = s.settings
  configure(s, {...s.settings, custom: []})
  assert.equal(s.settings, previous)
})

const prompt13 = () => startTurn({target: 13, numbers: [13, 30, 23]})

test('every wrong tap is attributed to the requested number, even before the pop', () => {
  const {history} = initial()
  const turn = prompt13()
  recordTap(history, turn, 30, false)
  recordTap(history, turn, 30, false)
  recordTap(history, turn, 23, false)
  assert.deepEqual(history.byNumber[13].wrong, {30: 2, 23: 1})
  assert.equal(history.byNumber[30], undefined)
  assert.equal(history.byNumber[13].pops, 0)
  assert.equal(totalWrong(turn), 3)
  assert.equal(history.recent.length, 1)
  assert.ok(turn.at > 0)
  turn.hinted = true
  recordTap(history, turn, 13, false)
  recordTap(history, turn, 13, false)
  assert.deepEqual(history.byNumber[13], {
    pops: 1, helped: 1, firstAttempts: 1, firstCorrect: 0, returns: 0, wrong: {30: 2, 23: 1},
  })
  assert.equal(history.recent[0].popped, true)
  assert.deepEqual(recentMixUps(history), [13, 23, 30])
})

test('a missed wave is recorded once, separately from wrong taps and first choices', () => {
  const {history} = initial()
  const turn = prompt13()
  recordReturn(history, turn)
  recordReturn(history, turn)
  assert.equal(history.byNumber[13].returns, 1)
  assert.equal(totalWrong(history.byNumber[13]), 0)
  assert.equal(history.recent[0].popped, false)
  recordTap(history, turn, 13, false)
  assert.equal(history.byNumber[13].helped, 1)
  assert.equal(history.byNumber[13].firstAttempts, 0)
  assert.equal(history.recent.length, 1)
  assert.deepEqual(recentMixUps(history), [])
})

test('first choices exclude solo, highlighted and premature taps but count a requested replay', () => {
  const {history} = initial()
  recordTap(history, startTurn({target: 13, numbers: [13]}), 13, false)
  recordTap(history, prompt13(), 13, true)
  const turn = prompt13()
  turn.hinted = true
  recordTap(history, turn, 13, false)
  const replay = prompt13()
  replay.replays++
  recordTap(history, replay, 13, false)
  assert.deepEqual(history.byNumber[13], {
    pops: 4, helped: 1, firstAttempts: 1, firstCorrect: 1, returns: 0, wrong: {},
  })
  assert.equal(history.recent[0].replays, 1)
})

test('changing practice keeps history, limits alternatives and revisits the actual mix-up', () => {
  const s = initial()
  configure(s, {...s.settings, range: 'focus'})
  const turn = prompt13()
  recordTap(s.history, turn, 30, false)
  recordTap(s.history, turn, 13, false)
  complete(s, turn, true)
  for (let i = 0; i < 2; i++) complete(s, question(s), false)
  const review = question(s)
  assert.equal(review.target, 13)
  assert.ok(review.numbers.includes(30))
  configure(s, {...s.settings, range: 'custom', custom: [13, 23], choices: '2'})
  assert.equal(s.history.byNumber[13].pops, 1)
  assert.deepEqual(s.history.byNumber[13].wrong, {30: 1})
  assert.deepEqual(question(s).numbers.sort(), [13, 23])
})

test('practice suggestions use 20 recent turns and per-number totals outlast the log', () => {
  const {history} = initial()
  recordTap(history, prompt13(), 30, false)
  for (let i = 1; i <= recentLimit + 3; i++) {
    recordTap(history, prompt13(), 13, false)
    if (i === 19) assert.deepEqual(recentMixUps(history), [13, 30])
    if (i === 20) assert.deepEqual(recentMixUps(history), [])
  }
  assert.equal(history.recent.length, recentLimit)
  assert.equal(history.byNumber[13].firstCorrect, recentLimit + 3)
  assert.equal(history.byNumber[13].firstAttempts, recentLimit + 4)
  assert.deepEqual(history.byNumber[13].wrong, {30: 1})
})

test('legacy saves keep known pops and rewards, with no invented first tries or mistakes', t => {
  let raw
  globalThis.localStorage = {getItem: () => raw, setItem: (_, value) => raw = value}
  t.after(() => { delete globalThis.localStorage })
  const legacy = {
    settings: {range: 'all', sound: false, choices: '3', pace: 'quick'},
    practice: {turns: 6, independent: 2, recent: [2, 11], review: [{number: 2, due: 6}],
      sightings: {1: 2, 2: 2, 11: 2}},
    jar: 6, hits: 3, parties: 4,
  }
  raw = JSON.stringify(legacy)
  const s = load()
  assert.equal(s.settings.range, 'path')
  assert.equal(s.settings.sound, false)
  assert.deepEqual([s.jar, s.hits, s.parties], [6, 3, 4])
  assert.deepEqual(s.practice.recent, [])
  assert.equal(s.practice.review.length, 0)
  assert.equal(s.history.earlierPops, 6)
  assert.equal(s.history.byNumber[1].pops, 2)
  assert.equal(s.history.byNumber[11].firstAttempts, 0)
  assert.equal(totalWrong(s.history.byNumber[2]), 0)
  assert.deepEqual(s.history.recent, [])
  assert.ok(save(s))
  assert.deepEqual(load(), s)
  configure(s, {...s.settings, range: 'all'})
  save(s)
  assert.equal(load().settings.range, 'all')
  legacy.settings.range = 'small'
  legacy.practice = {turns: 1, independent: 0, recent: [2], review: [], sightings: {2: 1}}
  raw = JSON.stringify(legacy)
  assert.equal(load().settings.range, 'small')
})

test('a partial turn and exact custom settings reload, invalid history can be isolated', t => {
  let raw
  globalThis.localStorage = {getItem: () => raw, setItem: (_, value) => raw = value}
  t.after(() => { delete globalThis.localStorage })
  const s = initial()
  configure(s, {...s.settings, range: 'custom', custom: [13, 23, 30], choices: '3'})
  const turn = prompt13()
  turn.replays = 1
  recordTap(s.history, turn, 23, false)
  save(s)
  assert.deepEqual(load(), s)
  turn.numbers = [13, '<invalid>']
  save(s)
  const restored = load()
  assert.deepEqual(restored.history, initial().history)
  assert.deepEqual(restored.settings, s.settings)
  for (const custom of [[30, 30], [1, 31], [], [0], ['2']]) {
    s.settings.custom = custom
    save(s)
    assert.deepEqual(load(), initial())
  }
})
