import { useEffect, useState } from 'react'

type Status = { configured: boolean; connected: boolean }
type Preview = { id: string; sender: string; subject: string }
const api = import.meta.env.VITE_API_BASE?.replace(/\/$/, '') || '/api'

export function GmailConnection() {
  const [status, setStatus] = useState<Status | null>(null)
  const [messages, setMessages] = useState<Preview[] | null>(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    fetch(api + '/mail/google/status', { credentials: 'include', cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error(); return r.json() as Promise<Status> })
      .then(s => { if (active) setStatus(s) })
      .catch(() => { if (active) setNotice('Start the local backend to check Gmail status.') })
    return () => { active = false }
  }, [])
  async function preview() {
    setBusy(true); setNotice('')
    try {
      const r = await fetch(api + '/mail/google/preview', { credentials: 'include', cache: 'no-store' })
      if (!r.ok) throw new Error()
      const data = await r.json() as { messages: Preview[] }
      setMessages(data.messages)
    } catch { setNotice('Could not read Gmail. Reconnect and try again.') }
    finally { setBusy(false) }
  }
  async function disconnect() {
    setBusy(true); setNotice('')
    try {
      const r = await fetch(api + '/mail/google/disconnect', { method: 'POST', credentials: 'include' })
      if (!r.ok) throw new Error()
      setStatus(s => s && { ...s, connected: false }); setMessages(null)
      window.dispatchEvent(new Event('gmail-disconnected'))
      setNotice('Disconnected from this local session.')
    } catch { setNotice('Could not disconnect. Try again.') }
    finally { setBusy(false) }
  }
  return <div>
    <div className="setting-row">
      <div><strong>Gmail · local read-only test</strong>
        <small>{status?.connected ? 'Connected' : status?.configured ? 'Ready to connect' : 'Not configured or backend unavailable'}</small></div>
      {status?.connected
        ? <button className="secondary" disabled={busy} onClick={disconnect}>Disconnect</button>
        : <a className="secondary" aria-disabled={!status?.configured}
            href={status?.configured ? 'http://localhost:8000/auth/google/start' : undefined}>Connect Gmail</a>}
    </div>
    {status?.connected && <button className="secondary" disabled={busy} onClick={preview}>{busy ? 'Working…' : 'Preview latest 5 messages'}</button>}
    {messages && <ul>{messages.map(m => <li key={m.id}><strong>{m.subject}</strong> · {m.sender}</li>)}</ul>}
    <p className="muted">Preview shows sender and subject only. Nothing is sent to Adaption.</p>
    {notice && <p role="status">{notice}</p>}
  </div>
}
