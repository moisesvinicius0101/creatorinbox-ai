import test from 'node:test'
import assert from 'node:assert/strict'
import { answerInbox } from '../src/assistant.mjs'

const messages = [
  { id: '1', sender: 'Avery', subject: 'Partnership', category: 'opportunity', summary: 'Campaign inquiry', offer: 'Budget pending', suggested_reply: 'Please share the brief.' },
  { id: '2', sender: 'Unknown', subject: 'Verification', category: 'suspicious', summary: 'Unexpected request', offer: null }
]
test('answers from inbox and selected message', () => {
  assert.match(answerInbox('How many total?', messages), /2 messages/)
  assert.match(answerInbox('Show suspicious emails', messages), /Verification/)
  assert.match(answerInbox('Tell me about this', messages, '1'), /Budget pending/)
  assert.match(answerInbox('Show the selected reply', messages, '1'), /share the brief/)
  assert.match(answerInbox('How many opportunities?', messages), /1 opportunity/)
})
test('acknowledges missing information', () => {
  assert.match(answerInbox('What is the weather?', messages), /could not find/)
})
