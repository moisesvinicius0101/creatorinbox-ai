import { useState } from 'react'
import { authClient } from './auth'
import { GmailConnection } from './GmailConnection'

export type Preferences = { username: string; email: string; theme: 'light' | 'dark' | 'system'; demoOutlook: boolean; demoPersonal: boolean }
export const defaultPreferences: Preferences = { username: 'Workspace owner', email: '', theme: 'system', demoOutlook: false, demoPersonal: false }

export function loadPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem('creatorinbox-preferences') || '{}') as Partial<Preferences>
    return {
      username: typeof saved.username === 'string' ? saved.username.slice(0, 80) : defaultPreferences.username,
      email: typeof saved.email === 'string' ? saved.email.slice(0, 254) : '',
      theme: saved.theme === 'light' || saved.theme === 'dark' ? saved.theme : 'system',
      demoOutlook: saved.demoOutlook === true, demoPersonal: saved.demoPersonal === true
    }
  } catch { return defaultPreferences }
}

export function ProfileSettings({ preferences, onChange }: { preferences: Preferences; onChange: (p: Preferences) => void }) {
  const [username, setUsername] = useState(preferences.username)
  const [email, setEmail] = useState(preferences.email)
  const [notice, setNotice] = useState('')
  const [resetNotice, setResetNotice] = useState('')
  const [resetEmail, setResetEmail] = useState(preferences.email)
  const [resetBusy, setResetBusy] = useState(false)
  return <section className="settings-page">
    <div className="eyebrow">WORKSPACE / SETTINGS</div>
    <h1>Profile & settings</h1>
    <p className="muted">Manage your workspace preferences on this device.</p>
    <div className="settings-card">
      <h2>Profile</h2>
      <form onSubmit={e => { e.preventDefault(); onChange({ ...preferences, username: username.trim(), email: email.trim() }); setNotice('Profile preferences saved on this device.') }}>
        <label>Username<input required maxLength={80} value={username} onChange={e => setUsername(e.target.value)}/></label>
        <label>Personal email<input type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <button className="primary" disabled={!username.trim()}>Save profile</button>
      </form>
      {notice && <p role="status">{notice}</p>}
    </div>
    <div className="settings-card">
      <h2>Email services</h2>
      <GmailConnection/>
      <p className="muted">Outlook and personal email below are simulated.</p>
      {([['Outlook', 'demoOutlook'], ['Personal email', 'demoPersonal']] as const).map(([name, key]) =>
        <div className="setting-row" key={key}>
          <div><strong>{name}</strong><small>{preferences[key] ? 'Demo connected' : 'Not connected'}</small></div>
          <button className="secondary" onClick={() => onChange({ ...preferences, [key]: !preferences[key] })}>{preferences[key] ? 'Disconnect demo' : 'Connect demo'}</button>
        </div>)}
    </div>
    <div className="settings-card">
      <h2>Appearance</h2>
      <label>Theme<select value={preferences.theme} onChange={e => onChange({ ...preferences, theme: e.target.value as Preferences['theme'] })}>
        <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
      </select></label>
    </div>
    <div className="settings-card">
      <h2>Password & security</h2>
      {authClient ? <>
        <p className="muted">Request a recovery link for your Supabase account.</p>
        <form onSubmit={async e => {
          e.preventDefault()
          if (!authClient) return
          setResetBusy(true); setResetNotice('')
          try {
            const { error } = await authClient.auth.resetPasswordForEmail(resetEmail, { redirectTo: window.location.origin + window.location.pathname })
            setResetNotice(error ? 'Unable to request a reset. Please try again later.' : 'If an account exists, a recovery link will be sent.')
          } catch { setResetNotice('Unable to request a reset. Please try again later.') }
          finally { setResetBusy(false) }
        }}>
          <label>Account email<input type="email" required value={resetEmail} onChange={e => setResetEmail(e.target.value)}/></label>
          <button className="secondary" disabled={resetBusy}>{resetBusy ? 'Requesting…' : 'Request password reset'}</button>
        </form>
        {resetNotice && <p role="status">{resetNotice}</p>}
      </> : <p className="muted">Password reset is available after Supabase Auth is configured. This demo never stores passwords.</p>}
    </div>
  </section>
}
