import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import './workspace.css'
import demoMessages from './demo.json'
import demoScenarios from './demoScenarios.json'
import { getProcessingMode, processEmail as requestProcessing } from './processing'
import { ProfileSettings, loadPreferences } from './ProfileSettings'
import { AssistantPanel } from './AssistantPanel'
import { authClient } from './auth'
import { PasswordRecovery } from './PasswordRecovery'
import { applySafetyTag } from './tags.mjs'
import { loadWorkspace, saveWorkspace, eraseReview } from './workspace'
import { WorkspaceNav, type Page } from './WorkspaceNav'
import { SearchExpand } from './SearchExpand'
import { ConfirmAction, WorkspaceSkeleton, type Confirmation } from './ConfirmAction'
import { EmailDetail } from './EmailDetail'
import { GmailSyncPanel, useGmailSync } from './GmailSync'
import type { Message } from './types'

const GraphCanvas = lazy(() => import('./GraphCanvas').then(module => ({ default: module.GraphCanvas })))

function App() {
  const [recovery, setRecovery] = useState(false)
  const [recoveryDone, setRecoveryDone] = useState(false)
  useEffect(() => {
    if (!authClient) return
    const recoveryLink = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'
    const { data: { subscription } } = authClient.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (recoveryLink && event === 'SIGNED_IN' && session)) setRecovery(true)
    })
    return () => subscription.unsubscribe()
  }, [])
  const [preferences, setPreferences] = useState(loadPreferences)
  const [page, setPage] = useState<Page>(() => new URLSearchParams(window.location.search).get('mail') === 'connected' ? 'settings' : 'overview')
  const [w, setW] = useState(loadWorkspace)
  const [messages, setMessages] = useState<Message[]>(demoMessages)
  const mergeGmail = useCallback((incoming: Message[]) => {
    setMessages(old => {
      const existing = new Set(old.map(m => m.id))
      return [...incoming.filter(m => !existing.has(m.id)), ...old]
    })
  }, [])
  const gmailSync = useGmailSync(mergeGmail, page)
  useEffect(() => {
    const clearGmail = () => {
      setMessages(old => old.filter(m => !m.id.startsWith('gmail:')))
      setW(old => {
        const next = { ...old }
        for (const field of ['tags', 'drafts', 'reviewed', 'starred', 'labels', 'snoozed'] as const) {
          Object.assign(next, { [field]: Object.fromEntries(Object.entries(old[field]).filter(([id]) => !id.startsWith('gmail:'))) })
        }
        for (const field of ['removed', 'trashed', 'erased'] as const) next[field] = old[field].filter(id => !id.startsWith('gmail:'))
        return next
      })
    }
    window.addEventListener('gmail-disconnected', clearGmail)
    return () => window.removeEventListener('gmail-disconnected', clearGmail)
  }, [])
  const [selected, setSelected] = useState('demo-1')
  const [mode, setMode] = useState('all')
  const [query, setQuery] = useState('')
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [error, setError] = useState('')
  const [processingMode, setProcessingMode] = useState<'demo' | 'adaption' | 'unavailable' | 'checking'>('checking')
  useEffect(() => { void getProcessingMode().then(setProcessingMode) }, [])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [sender, setSender] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme
    try { localStorage.setItem('creatorinbox-preferences', JSON.stringify(preferences)) } catch { /* Storage unavailable. */ }
  }, [preferences])
  useEffect(() => { saveWorkspace(w) }, [w])
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer) }, [])

  const originalMessages = useMemo(() => messages.filter(m => !w.erased.includes(m.id)), [messages, w.erased])
  const tagged = useMemo(() => originalMessages.map(m => applySafetyTag(m, w.tags[m.id])), [originalMessages, w.tags])
  const inInbox = (id: string) => !w.removed.includes(id) && !w.trashed.includes(id) && !(w.snoozed[id] && new Date(w.snoozed[id]).getTime() > now)
  const inbox = tagged.filter(m => inInbox(m.id))
  const visible = tagged.filter(m => {
    const snoozed = !!w.snoozed[m.id] && new Date(w.snoozed[m.id]).getTime() > now
    const matchesMode = mode === 'trash' ? w.trashed.includes(m.id)
      : mode === 'removed' ? w.removed.includes(m.id) && !w.trashed.includes(m.id)
      : mode === 'snoozed' ? snoozed && !w.trashed.includes(m.id) && !w.removed.includes(m.id)
      : inInbox(m.id) && (mode === 'all' || mode === 'starred' && w.starred[m.id] || mode.startsWith('category:') && m.category === mode.slice(9) || mode.startsWith('label:') && (w.labels[m.id] || []).includes(mode.slice(6)))
    return matchesMode && (m.sender + ' ' + m.subject).toLowerCase().includes(query.toLowerCase())
  })
  const active = visible.find(m => m.id === selected) || visible[0]
  const original = originalMessages.find(m => m.id === active?.id)
  const graphActive = inbox.find(m => m.id === selected) || inbox[0]
  const graphOriginal = originalMessages.find(m => m.id === graphActive?.id)
  const count = (category: string) => inbox.filter(m => m.category === category).length
  function navigate(destination: Page) { setPage(destination); setError(''); if (destination !== 'inbox') setQuery('') }
  function openInbox(nextMode = 'all') { setMode(nextMode); setPage('inbox'); setQuery(''); setError('') }

  async function processEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('')
    const id = crypto.randomUUID()
    try {
      const result = await requestProcessing({ msg_id: id, sender, subject, body })
      const category = ({ OPPORTUNITY: 'opportunity', SPAM: 'suspicious', OTHER: 'other' } as Record<string, string>)[result.classification.category]
      const message: Message = {
        id, sender, subject, body, received_at: new Date().toISOString(), category,
        risk: category === 'suspicious' ? 'high' : 'unknown',
        summary: 'Classification confidence: ' + Math.round(result.classification.confidence * 100) + '%',
        review_reason: result.review_reason,
        offer: result.extracted_offer ? Object.entries(result.extracted_offer).filter(([, value]) => value != null && typeof value !== 'boolean').map(([key, value]) => key + ': ' + String(value)).join(' · ') : null,
        suggested_reply: result.agent_response?.suggested_reply || ''
      }
      setMessages(old => [message, ...old]); setSelected(id); setMode('all'); setQuery('')
      setSender(''); setSubject(''); setBody('')
    } catch (err) { setError(err instanceof Error ? err.message : 'Processing failed. Check the processing service.') }
    finally { setLoading(false) }
  }
  async function generateReply(message: Message) {
    setGenerating(true); setError('')
    try {
      const result = await requestProcessing({ msg_id: message.id, sender: message.sender, subject: message.subject, body: message.body || [message.summary, message.offer].filter(Boolean).join(' ') })
      const reply = result.agent_response?.suggested_reply
      if (result.classification.category !== 'OPPORTUNITY' || !reply?.trim()) throw new Error('No reply')
      setW(old => ({ ...old, drafts: { ...old.drafts, [message.id]: reply }, reviewed: { ...old.reviewed, [message.id]: false } }))
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to generate a reply.') }
    finally { setGenerating(false) }
  }
  function remove(id: string) { setW(old => ({ ...old, removed: [...new Set([...old.removed, id])] })) }
  function restore(id: string) {
    setW(old => ({ ...old, removed: old.removed.filter(v => v !== id), trashed: old.trashed.filter(v => v !== id),
      snoozed: Object.fromEntries(Object.entries(old.snoozed).filter(([key]) => key !== id)) }))
    setMode('all'); setSelected(id)
  }
  function erase(id: string) {
    setConfirmation({ title: 'Delete saved workspace data?', action: 'Delete saved data', danger: true,
      description: 'This permanently clears this item’s locally saved review, draft, tags and labels and hides the workspace record. The mailbox is untouched.',
      run: () => {
        setW(old => eraseReview(old, id))
        setMessages(old => old.filter(m => m.id !== id))
      } })
  }
  function trash(id: string) {
    setConfirmation({ title: 'Move to mailbox trash?', action: 'Move to demo trash',
      description: 'This simulates moving the email to a provider’s trash. No Gmail or Outlook mailbox will be changed.',
      run: () => setW(old => ({ ...old, trashed: [...new Set([...old.trashed, id])], removed: old.removed.filter(v => v !== id) })) })
  }
  function renderDetail(message: Message, source: Message, detailMode: string) {
    return <EmailDetail key={message.id} message={message} original={source} workspace={w} update={setW}
      generate={() => generateReply(message)} generating={generating}
      onRemove={() => remove(message.id)} onErase={() => erase(message.id)} onTrash={() => trash(message.id)}
      restore={() => restore(message.id)} mode={detailMode}/>
  }
  const title = page === 'overview' ? 'Inbox overview' : page === 'graph' ? 'Mind map' : page === 'settings' ? 'Profile & settings' : 'Inbox'
  return <div className="app-frame">
    <header className="app-header">
      <div className="app-brand"><span className="brand-placeholder" aria-label="Temporary logo">CI</span><div>CreatorInbox<small>AI workspace</small></div></div>
      <span className="processing-status" role="status">{processingMode === 'demo' ? 'Demo rules' : processingMode === 'adaption' ? 'Adaption configured' : processingMode === 'checking' ? 'Checking service…' : 'API unavailable'}</span>
      <SearchExpand query={query} onChange={setQuery} onOpen={() => { setPage('inbox'); setMode('all') }}/>
    </header>
    <main className="app-main">
      {recoveryDone && <p role="status">Password updated. <button className="secondary" onClick={() => setRecoveryDone(false)}>Dismiss</button></p>}
      {recovery ? <PasswordRecovery onComplete={() => { setRecovery(false); setRecoveryDone(true); setPage('settings') }}/> :
      page === 'settings' ? <ProfileSettings preferences={preferences} onChange={setPreferences}/> : <>
        <div className="page-heading"><div className="eyebrow">WORKSPACE / {page.toUpperCase()}</div><h1>{title}</h1>
          <p className="muted">{page === 'overview' ? 'Review brand opportunities and prepare your next reply.' : page === 'graph' ? 'Explore the original AI review and human overrides.' : 'Organize messages, review drafts and manage local labels.'}</p></div>
        {error && <p role="alert">{error}</p>}
        {page === 'overview' && <>
          <section className="stats" aria-label="Inbox summary">
            {([['Total emails', inbox.length, 'Inbox', 'all'], ['Opportunities', count('opportunity'), 'Ready for review', 'category:opportunity'], ['Suspicious', count('suspicious'), 'Needs caution', 'category:suspicious'], ['Reviewed', inbox.filter(m => w.reviewed[m.id]).length, 'Drafts reviewed', 'all']] as const).map(([name, value, note, target]) =>
              <button className="stat stat-button" key={name} onClick={() => openInbox(target)}><span>{name}</span><strong>{value}</strong><small>{note}</small></button>)}
          </section>
          <div className="overview-links"><button className="primary" onClick={() => openInbox()}>Open inbox</button><button className="secondary" onClick={() => navigate('graph')}>Explore mind map</button></div>
        </>}
        {page === 'inbox' && <>
          <GmailSyncPanel sync={gmailSync} openSettings={() => navigate('settings')}/>
          <div className="inbox-chips" aria-label="Mailbox folders">
            {[['all','Inbox'], ['category:opportunity','Opportunities'], ['category:suspicious','Suspicious'], ['starred','★ Starred'], ['snoozed','Snoozed'], ['removed','Removed'], ['trash','Demo trash']].map(([key, name]) =>
              <button key={key} className={mode === key ? 'chosen' : 'secondary'} onClick={() => { setMode(key); setQuery('') }}>{name}</button>)}
            {w.labelNames.map(label => <button key={label} className={mode === 'label:' + label ? 'chosen' : 'secondary'} onClick={() => setMode('label:' + label)}># {label}</button>)}
          </div>
          <form className="label-create" onSubmit={e => {
            e.preventDefault(); const label = newLabel.trim()
            if (!label || w.labelNames.some(l => l.toLowerCase() === label.toLowerCase())) return
            setW(old => ({ ...old, labelNames: [...old.labelNames, label] })); setNewLabel('')
          }}><input aria-label="New label name" placeholder="New label" maxLength={40} value={newLabel} onChange={e => setNewLabel(e.target.value)}/><button className="secondary" disabled={!newLabel.trim()}>Add label</button></form>
          <details className="compose"><summary>Process an email</summary><form onSubmit={processEmail}>
            <div className="tag-actions" aria-label="Synthetic demo scenarios">
              {demoScenarios.map(sample => <button type="button" className="secondary" key={sample.name}
                onClick={() => { setSender(sample.sender); setSubject(sample.subject); setBody(sample.body) }}>
                {sample.name}
              </button>)}
            </div>
            <label>Sender<input required maxLength={300} value={sender} onChange={e => setSender(e.target.value)}/></label>
            <label>Subject<input required maxLength={500} value={subject} onChange={e => setSubject(e.target.value)}/></label>
            <label>Email content<textarea required maxLength={20000} value={body} onChange={e => setBody(e.target.value)}/></label>
            <button className="primary" disabled={loading}>{loading ? 'Processing…' : 'Analyze email'}</button>
            <small className="hint">Use synthetic content. Processing uses the demo or configured API.</small>
          </form></details>
          <section className="workspace">
            <div className="inbox"><div className="sectionhead"><h2>Message queue</h2><span className="count">{visible.length}</span></div>
              {loading ? <WorkspaceSkeleton/> : visible.length ? <div className="queue">{visible.map(m =>
                <button key={m.id} className={'message ' + (active?.id === m.id ? 'selected' : '')} onClick={() => setSelected(m.id)}>
                  <div className="sender">{w.starred[m.id] ? '★ ' : ''}{m.sender}</div><div className="subject">{m.subject}</div>
                  <div className="row"><span className={'pill ' + m.category}>{m.category}</span><time>{new Date(m.received_at).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</time></div>
                </button>)}</div> : <p className="muted">No messages in this view.</p>}
            </div>
            {active && original ? renderDetail(active, original, mode) : <div className="detail"><p className="muted">Select a message to review.</p></div>}
          </section>
        </>}
        {page === 'graph' && <>
          <Suspense fallback={<WorkspaceSkeleton/>}><GraphCanvas messages={originalMessages.filter(m => inbox.some(i => i.id === m.id))} tags={w.tags} selected={selected} onSelect={setSelected}/></Suspense>
          {graphActive && graphOriginal && renderDetail(graphActive, graphOriginal, 'all')}
        </>}
      </>}
    </main>
    <WorkspaceNav page={page} navigate={navigate}/>
    <AssistantPanel messages={inbox.map(m => ({ ...m, suggested_reply: w.drafts[m.id] ?? m.suggested_reply }))} selectedId={page === 'graph' ? graphActive?.id : active?.id}/>
    {confirmation && <ConfirmAction confirmation={confirmation} close={() => setConfirmation(null)}/>}
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
