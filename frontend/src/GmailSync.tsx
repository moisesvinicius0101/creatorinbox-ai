import { useCallback, useEffect, useRef, useState } from 'react'
import type { Message } from './types'

const api = import.meta.env.VITE_API_BASE?.replace(/\/$/, '') || '/api'
type Synced = {
  id: string; sender: string; subject: string; body: string
  category: 'OPPORTUNITY' | 'SPAM' | 'OTHER'; confidence: number
  offer: Record<string, unknown> | null; suggested_reply: string; review_reason?: string
}

function toMessage(item: Synced): Message {
  const category = { OPPORTUNITY: 'opportunity', SPAM: 'suspicious', OTHER: 'other' }[item.category] || 'other'
  return {
    id: item.id, sender: item.sender || 'Unknown sender', subject: item.subject || '(No subject)',
    body: item.body, review_reason: item.review_reason, category, risk: category === 'suspicious' ? 'high' : 'unknown',
    received_at: new Date().toISOString(),
    summary: 'Classification confidence: ' + Math.round(item.confidence * 100) + '%',
    offer: item.offer ? Object.entries(item.offer).filter(([, v]) => v != null && typeof v !== 'boolean' && !Array.isArray(v))
      .map(([k, v]) => k + ': ' + String(v)).join(' · ') : null,
    suggested_reply: item.suggested_reply,
  }
}

export function useGmailSync(onMessages: (messages: Message[]) => void, page: string) {
  const [connected, setConnected] = useState(false)
  const [consent, setConsent] = useState(false)
  const [auto, setAuto] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const running = useRef(false)
  useEffect(() => {
    let active = true
    fetch(api + '/mail/google/status', { credentials: 'include', cache: 'no-store' })
      .then(r => r.ok ? r.json() as Promise<{ connected: boolean }> : Promise.reject())
      .then(s => { if (active) { setConnected(s.connected); if (!s.connected) setAuto(false) } })
      .catch(() => { if (active) { setConnected(false); setAuto(false) } })
    return () => { active = false }
  }, [page])
  useEffect(() => {
    const disconnected = () => { setConnected(false); setAuto(false); setConsent(false); setNotice('') }
    window.addEventListener('gmail-disconnected', disconnected)
    return () => window.removeEventListener('gmail-disconnected', disconnected)
  }, [])
  const sync = useCallback(async () => {
    if (!connected || !consent || running.current) return
    running.current = true; setBusy(true); setNotice('Syncing and analyzing up to 3 new messages…')
    try {
      const r = await fetch(api + '/mail/google/sync', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ai_consent: true }),
      })
      if (r.status === 401) { setConnected(false); setAuto(false); setConsent(false); throw new Error('Reconnect Gmail in Settings.') }
      if (r.status === 503) { setAuto(false); throw new Error('Start the backend with live Adaption configured.') }
      if (r.status === 409) throw new Error('A sync is already running.')
      if (!r.ok) throw new Error('Sync failed. Check the Gmail connection.')
      const data = await r.json() as { messages: Synced[]; processed: number; failed: number; cancelled?: boolean }
      onMessages(data.messages.map(toMessage))
      setNotice('Analyzed ' + data.processed + ' new messages.' + (data.cancelled ? ' Sync stopped.' : '') + (data.failed ? ' ' + data.failed + ' could not be analyzed; retry later.' : ''))
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Sync failed.') }
    finally { running.current = false; setBusy(false) }
  }, [connected, consent, onMessages])
  useEffect(() => {
    if (!auto || !connected || !consent) return
    void sync()
    const timer = window.setInterval(() => { void sync() }, 60000)
    return () => window.clearInterval(timer)
  }, [auto, connected, consent, sync])
  const stop = useCallback(async () => {
    setAuto(false)
    try {
      await fetch(api + '/mail/google/sync/cancel', { method: 'POST', credentials: 'include' })
    } catch { /* The current request may already have finished. */ }
  }, [])
  return { connected, consent, auto, busy, notice, sync, stop,
    setConsent: (value: boolean) => {
      setConsent(value)
      if (!value) { setAuto(false); if (running.current) void stop() }
    }, setAuto }
}

export function GmailSyncPanel({ sync, openSettings }: {
  sync: ReturnType<typeof useGmailSync>; openSettings: () => void
}) {
  return <section className="settings-card" aria-label="Gmail sync">
    <h2>Gmail sync</h2>
    {!sync.connected ? <button className="secondary" onClick={openSettings}>Connect Gmail in Settings</button> : <>
      <p className="muted">Sync checks the latest 10 inbox messages and analyzes up to 3 new messages per run.</p>
      <label className="sync-consent">
        <input type="checkbox" checked={sync.consent} onChange={e => sync.setConsent(e.target.checked)}/>
        I agree to send the sender, subject and message text of synced emails to Adaption for classification and offer extraction.
      </label>
      <div className="detail-actions">
        <button className="primary" disabled={!sync.consent || sync.busy} onClick={() => { void sync.sync() }}>{sync.busy ? 'Syncing…' : 'Sync inbox'}</button>
        {sync.busy && <button className="secondary" onClick={() => { void sync.stop() }}>Stop after current message</button>}
        <label><input type="checkbox" checked={sync.auto} disabled={!sync.consent}
          onChange={e => sync.setAuto(e.target.checked)}/> Auto-sync about every 60s</label>
      </div>
      <small className="hint">Auto-sync runs while this dashboard is open. No email is sent or deleted.</small>
    </>}
    {sync.notice && <p role="status">{sync.notice}</p>}
  </section>
}
