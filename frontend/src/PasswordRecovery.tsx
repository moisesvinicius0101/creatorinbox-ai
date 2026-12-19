import { useState } from 'react'
import { authClient } from './auth'

export function PasswordRecovery({ onComplete }: { onComplete: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  return <section className="settings-card recovery" aria-label="Set new password">
    <h2>Set a new password</h2>
    <form onSubmit={async e => {
      e.preventDefault()
      if (!authClient || password !== confirmation) { setNotice('Passwords must match.'); return }
      setBusy(true)
      try {
        const { error } = await authClient.auth.updateUser({ password })
        if (error) { setNotice('Unable to update password. Check the password policy or request a new link.'); return }
        setPassword(''); setConfirmation('')
        await authClient.auth.signOut({ scope: 'local' })
        onComplete()
      } catch { setNotice('Unable to update password. Request a new recovery link.') }
      finally { setBusy(false) }
    }}>
      <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)}/></label>
      <label>Confirm password<input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={e => setConfirmation(e.target.value)}/></label>
      <button className="primary" disabled={busy}>Update password</button>
    </form>
    {notice && <p role="alert">{notice}</p>}
  </section>
}
