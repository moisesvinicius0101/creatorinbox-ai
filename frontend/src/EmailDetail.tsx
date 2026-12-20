import { useState } from 'react'
import type { Message } from './types'
import type { Workspace } from './workspace'
import type { SafetyTag } from './tags.mjs'

export const categoryLabels: Record<string, string> = { opportunity: 'Opportunity', suspicious: 'Suspicious', other: 'Other' }
export function EmailDetail({ message, original, workspace: w, update, generate, generating, onRemove, onErase, onTrash, restore, mode }: {
  message: Message; original: Message; workspace: Workspace; update: React.Dispatch<React.SetStateAction<Workspace>>
  generate: () => void; generating: boolean
  onRemove: () => void; onErase: () => void; onTrash: () => void; restore: () => void; mode: string
}) {
  const [snoozeTime, setSnoozeTime] = useState('')
  const id = message.id
  const setTag = (tag?: SafetyTag) => update(old => {
    const tags = { ...old.tags }
    if (tag) tags[id] = tag
    else delete tags[id]
    return { ...old, tags }
  })
  return <section className="detail email-detail">
    <div className="eyebrow">MESSAGE DETAILS</div>
    <h2>{message.subject}</h2><p className="from">From {message.sender}</p>
    <div className="detail-actions">
      <button className="secondary" aria-pressed={!!w.starred[id]} onClick={() => update(old => ({ ...old, starred: { ...old.starred, [id]: !old.starred[id] } }))}>{w.starred[id] ? '★ Starred' : '☆ Star'}</button>
      {mode === 'trash' || mode === 'removed' ? <button className="secondary" onClick={restore}>Restore to inbox</button> : <>
        <button className="secondary" onClick={onRemove}>Remove from workspace</button>
        <button className="secondary" onClick={onTrash}>Move to mailbox trash · demo</button>
      </>}
      <button className="secondary danger-text" onClick={onErase}>Delete saved data</button>
    </div>
    <details className="detail-tools"><summary>Labels & snooze</summary>
      <div className="tag-actions">
        {w.labelNames.length ? w.labelNames.map(label => {
          const applied = (w.labels[id] || []).includes(label)
          return <button key={label} className={applied ? 'chosen' : 'secondary'} aria-pressed={applied}
            onClick={() => update(old => ({ ...old, labels: { ...old.labels, [id]: applied ? (old.labels[id] || []).filter(l => l !== label) : [...(old.labels[id] || []), label] } }))}>{label}</button>
        }) : <span className="muted">Create a label in the inbox first.</span>}
      </div>
      <form className="snooze-form" onSubmit={e => {
        e.preventDefault()
        if (new Date(snoozeTime).getTime() > Date.now()) update(old => ({ ...old, snoozed: { ...old.snoozed, [id]: snoozeTime } }))
      }}>
        <label>Snooze until <input type="datetime-local" required value={snoozeTime} onChange={e => setSnoozeTime(e.target.value)}/></label>
        <button className="secondary">Snooze</button>
        {w.snoozed[id] && <button type="button" className="secondary" onClick={() => update(old => { const snoozed = { ...old.snoozed }; delete snoozed[id]; return { ...old, snoozed } })}>Unsnooze</button>}
      </form>
    </details>
    {message.body && <details className="detail-tools"><summary>Read message text</summary>
      <pre className="message-body">{message.body}</pre>
    </details>}
    <div className="block"><h3>AI review</h3>
      <p><strong>Original AI tag </strong><span className={'pill ' + original.category}>{categoryLabels[original.category] || original.category}</span></p>
      {message.review_reason && <p className="review-reason">{message.review_reason}</p>}
      <h3 className="tag-heading">Human override</h3>
      <p className="muted">{w.tags[id] ? 'Human tag active. Original AI tag is preserved.' : 'Using the original AI tag.'}</p>
      <div className="tag-actions">
        {([['suspicious', 'Suspicious'], ['not-suspicious', 'Not suspicious']] as const).map(([tag, label]) =>
          <button key={tag} className={w.tags[id] === tag ? 'chosen' : 'secondary'} aria-pressed={w.tags[id] === tag} onClick={() => setTag(tag)}>{label}</button>)}
        {w.tags[id] && <button className="secondary" onClick={() => setTag()}>Reset to AI tag</button>}
      </div>
    </div>
    <div className="block"><h3>AI summary</h3><p>{message.summary}</p></div>
    {message.offer && <div className="block"><h3>Offer details</h3><p>{message.offer}</p></div>}
    {message.category === 'opportunity' && <div className="block">
      <button className="secondary" disabled={generating} onClick={generate}>{generating ? 'Generating…' : '✦ Generate AI reply'}</button>
    </div>}
    {message.category !== 'suspicious' && (message.suggested_reply || w.drafts[id]) && <div className="block">
      <h3>Suggested reply</h3><label className="sr" htmlFor="reply-draft">Edit suggested reply</label>
      <textarea id="reply-draft" value={w.drafts[id] ?? message.suggested_reply} onChange={e => update(old => ({ ...old, drafts: { ...old.drafts, [id]: e.target.value }, reviewed: { ...old.reviewed, [id]: false } }))}/>
      <button className="primary" disabled={!(w.drafts[id] ?? message.suggested_reply).trim()} onClick={() => update(old => ({ ...old, reviewed: { ...old.reviewed, [id]: !old.reviewed[id] } }))}>{w.reviewed[id] ? 'Reviewed · undo' : 'Mark as reviewed'}</button>
      <small className="hint">Draft only. No email is sent.</small>
    </div>}
  </section>
}
