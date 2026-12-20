import test from 'node:test'
import assert from 'node:assert/strict'
import { processDemo } from '../src/demoProcessor.mjs'

const email = { msg_id: 'demo', sender: 'Example', subject: '', body: '' }
test('drafts a reply for a synthetic opportunity', () => {
  const result = processDemo({ ...email, subject: 'Campaign collaboration' })
  assert.equal(result.classification.category, 'OPPORTUNITY')
  assert.ok(result.agent_response.suggested_reply)
})
test('does not draft replies for suspicious messages or newsletters', () => {
  for (const [subject, category] of [['Verify password', 'SPAM'], ['Weekly newsletter', 'OTHER']]) {
    const result = processDemo({ ...email, subject })
    assert.equal(result.classification.category, category)
    assert.equal(result.agent_response.suggested_reply, '')
  }
})

test('does not treat a giveaway as a creator sponsorship', () => {
  const result = processDemo({ ...email, subject: 'Win a lifetime account', body: 'Enter our giveaway newsletter.' })
  assert.equal(result.classification.category, 'OTHER')
  assert.ok(result.review_reason)
})
