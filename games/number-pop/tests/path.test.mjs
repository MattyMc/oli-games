import { test } from 'node:test'
import assert from 'node:assert/strict'
import { complete, configure, hit, initial, jarSize, question } from '../src/number-pop/lesson.ts'
import { finished, playableNumbers, steps, tens } from '../src/number-pop/path.ts'
import { frames } from '../src/number-pop/frames.ts'
import { recordTap, startTurn } from '../src/number-pop/history.ts'
import { cues } from '../src/number-pop/cues.ts'
import { save, load } from '../src/store.ts'

function answer(s, helped = false) {
  const q = question(s)
  const turn = startTurn(q)
  turn.hinted = helped
  recordTap(s.history, turn, q.target, false)
  complete(s, q, helped)
  while (s.jar === s.goal) hit(s)
  return q
}

test('first lesson introduces only 10, 20 and 30, then builds 11 and 21 on familiar tens', () => {
  const s = initial()
  assert.deepEqual(answer(s), { target: 10, numbers: [10], step: 0 })
  assert.deepEqual(s.path.finds, {})
  assert.deepEqual(answer(s).numbers.sort(), [10, 20])
  assert.equal(answer(s).target, 30)
  for (let i = 3; i < jarSize; i++) {
    assert.equal(s.path.step, 0)
    assert.ok(answer(s).numbers.every(n => [10,20,30].includes(n)))
  }
  assert.equal(s.path.step, 1)
  assert.deepEqual(s.path.finds[0], {10:2,20:2,30:2})
  const first = answer(s)
  assert.equal(first.target,11)
  assert.ok(first.numbers.includes(10))
  const second = answer(s)
  assert.equal(second.target,21)
  assert.ok(second.numbers.includes(20))
  assert.ok([10,20].includes(answer(s).target))
  assert.ok([11,21].every(n => question(s).numbers.includes(n)))
})

test('every guided step is reachable, stays in its own pool and ends with mixed practice', () => {
  for (const choices of ['auto','2','3']) {
    const s = initial()
    configure(s, {...s.settings, choices})
    const encountered = new Set()
    for (let i=0; i<350; i++) {
      const index = s.path.step
      const q = answer(s, i % 11 === 3)
      assert.equal(q.step,index)
      assert.ok(q.numbers.every(n => steps[index].pool.includes(n)))
      assert.equal(q.numbers.length, new Set(q.numbers).size)
      assert.ok(q.numbers.includes(q.target))
      if (choices !== 'auto') assert.equal(q.numbers.length, Number(choices))
      if (steps[index].level === 4 && !s.practice.review.length) {
        assert.ok(steps[index].focus.every(n => q.numbers.includes(n)))
      }
      if (s.path.step !== index) assert.ok(finished(s.path,index))
      if (steps[index].level === 5) encountered.add(q.target)
    }
    assert.equal(s.path.step, steps.length-1)
    assert.deepEqual([...encountered].sort((a,b)=>a-b), playableNumbers.filter(n => n >= 10))
    assert.ok(steps.slice(0,-1).every((_,i) => finished(s.path, i)))
  }
})

test('tens grow one at a time with earlier tens in between', () => {
  const s = initial()
  configure(s, s.settings, steps.findIndex(step => step.level === 2))
  for (const n of tens.slice(3)) {
    const first = answer(s)
    assert.equal(first.target,n)
    assert.ok(first.numbers.includes(n-10))
    assert.ok(answer(s).target < n)
    assert.equal(answer(s).target,n)
    for (let turn = 3; turn < jarSize; turn++) {
      assert.ok(answer(s).numbers.every(option => option <= n))
    }
  }
  assert.deepEqual(steps[s.path.step].focus,[13,23])
})

test('listening mode and assisted choices earn confetti without counting as independent finds', () => {
  const s = initial()
  configure(s,{...s.settings, choices:'1'})
  for (let i=0;i<jarSize;i++) answer(s)
  assert.equal(s.parties,1)
  assert.deepEqual(s.path.finds,{})
  configure(s,{...s.settings, choices:'2'})
  for (let i=0;i<6;i++) answer(s,true)
  assert.equal(s.parties,1)
  assert.equal(s.path.step,0)
  assert.deepEqual(s.path.finds,{})
  answer(s)
  const finds = structuredClone(s.path.finds)
  answer(s,true)
  assert.deepEqual(s.path.finds,finds)
})

test('new prompts and explanations have offline audio and ten frames with the exact quantity', () => {
  for (const n of playableNumbers) {
    assert.ok(Object.hasOwn(cues,n))
    if (n < 10) continue
    assert.ok(Object.hasOwn(cues,'show'+n))
    const html=frames(n)
    assert.equal(html.match(/<i><\/i>/g).length,n)
    assert.equal((html.match(/class="empty"/g) ?? []).length, (10 - n%10)%10)
    assert.equal(html.match(/class="ten/g).length, Math.ceil(n/10))
  }
})

test('fixed tens, custom practice, jumping ahead and reopening keep partial steps and past results', t => {
  let raw
  globalThis.localStorage = {getItem: () => raw, setItem: (_, value) => raw = value}
  t.after(() => { delete globalThis.localStorage })
  const s=initial()
  configure(s, {...s.settings, choices:'2'}, 1)
  answer(s)
  s.path.shown=[11]
  configure(s, s.settings, 9)
  const q=answer(s)
  assert.equal(q.target,100)
  assert.equal(s.path.finds[9][100],1)
  configure(s,{...s.settings,range:'tens'})
  const seen = new Set()
  for(let i=0;i<25;i++) {
    const q = answer(s)
    assert.ok(q.numbers.every(n=>tens.includes(n)))
    seen.add(q.target)
  }
  assert.deepEqual(seen,new Set(tens))
  configure(s,{...s.settings,range:'custom', custom:[13,30,60,100]})
  assert.ok(save(s))
  const restored=load()
  assert.deepEqual(restored,s)
  configure(restored,{...s.settings,range:'path'},1)
  assert.deepEqual(restored.path.shown,[11])
  assert.equal(restored.path.finds[1][11],1)
  assert.equal(restored.path.finds[9][100],1)
  assert.equal(question(restored).target,21)
  assert.equal(restored.history.byNumber[11].pops,1)
})

test('upgrading from the range version preserves history and deliberate practice sets', t => {
  let raw
  globalThis.localStorage = {getItem: () => raw, setItem: (_, value) => raw = value}
  t.after(() => { delete globalThis.localStorage })
  for (const range of ['focus','teens','all','custom']) {
    const s=initial()
    configure(s,{...s.settings, range,custom:[13,21]})
    answer(s)
    delete s.path
    raw=JSON.stringify(s)
    const upgraded=load()
    assert.equal(upgraded.settings.range,range==='focus'?'path':range)
    assert.deepEqual(upgraded.history,s.history)
    assert.equal(upgraded.jar,1)
    assert.equal(upgraded.path.step,0)
    configure(upgraded,{...upgraded.settings,range:'focus'})
    save(upgraded)
    assert.equal(load().settings.range,'focus')
  }
})

test('an invalid saved step cannot break play or erase valid history', t => {
  const s=initial()
  answer(s)
  globalThis.localStorage={getItem:()=>JSON.stringify(s)}
  t.after(()=>{delete globalThis.localStorage})
  for(const step of [-1,steps.length,'toString']) {
    s.path.step=step
    assert.deepEqual(load().history,s.history)
    assert.equal(load().path.step,0)
  }
})
