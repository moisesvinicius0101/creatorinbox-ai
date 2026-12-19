import test from 'node:test'
import assert from 'node:assert/strict'
import { applySafetyTag } from '../src/tags.mjs'

test('human tags affect the displayed category without mutating AI output', () => {
  const original = { id: '1', category: 'opportunity', risk: 'low' }
  assert.equal(applySafetyTag(original, 'suspicious').category, 'suspicious')
  assert.equal(original.category, 'opportunity')
  assert.equal(applySafetyTag(original).category, 'opportunity')
})
test('clearing a false positive does not invent an opportunity', () => {
  const original = { id: '2', category: 'suspicious' }
  assert.equal(applySafetyTag(original, 'not-suspicious').category, 'other')
  assert.equal(original.category, 'suspicious')
})
