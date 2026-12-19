import { useState } from 'react'
import { answerInbox } from './assistant.mjs'
import type { Message } from './types'

export function AssistantPanel({ messages, selectedId }: { messages: Message[]; selectedId?: string }) {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<{ question: string; answer: string }[]>([])
  function ask(text: string) {
    if (!text.trim()) return
    setHistory(previous => [...previous, { question: text.trim(), answer: answerInbox(text, messages, selectedId) }].slice(-20))
    setQuestion('')
  }
  return <div className="assistant-wrap">
    {open && <section className="assistant-panel" aria-label="Inbox assistant">
      <div className="sectionhead"><h2>Inbox assistant</h2><button className="secondary" onClick={() => setOpen(false)} aria-label="Close assistant">×</button></div>
      <p className="muted">Answers from this session’s inbox. Demo retrieval mode.</p>
      <div className="chat-history" aria-live="polite">
        {!history.length && <button className="secondary" onClick={() => ask('Summarize the inbox')}>Summarize the inbox</button>}
        {history.map((item, i) => <div className="chat-turn" key={i}><strong>You</strong><p>{item.question}</p><strong>Assistant</strong><p>{item.answer}</p></div>)}
      </div>
      <form className="chat-form" onSubmit={e => { e.preventDefault(); ask(question) }}>
        <input aria-label="Ask the inbox assistant" placeholder="Ask about your inbox…" value={question} maxLength={500} onChange={e => setQuestion(e.target.value)}/>
        <button className="primary" disabled={!question.trim()}>Ask</button>
      </form>
    </section>}
    <button className="assistant-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close chat' : '✦ Ask AI'}</button>
  </div>
}
