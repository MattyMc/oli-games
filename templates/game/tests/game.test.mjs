import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readCount } from '../src/score.ts'

test('resume the count and start at zero for missing or invalid saves', () => {
  assert.equal(readCount(3), 3)
  for (const saved of [null, -10, '3', {}]) assert.equal(readCount(saved), 0)
})
