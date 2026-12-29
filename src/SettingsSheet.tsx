import { useState } from 'react'
import { cloudEnabled, tmdbKey } from './config'
import type { Prefs } from './prefs'
import type { Data } from './types'
import { Choice, Field, Sheet } from './ui'
import type { Cloud } from './useStore'
import type { User } from './cloud'

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': "That email and password don't match an account.",
  'auth/wrong-password': "That email and password don't match an account.",
  'auth/user-not-found': "That email and password don't match an account.",
  'auth/email-already-in-use': 'There is already an account with that email. Sign in instead.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/password-does-not-meet-requirements': "That password isn't strong enough. Try a longer one.",
  'auth/invalid-email': "That email address doesn't look right.",
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups, or use email.',
  'auth/network-request-failed': "Can't reach the server. Check your connection.",
  'auth/too-many-requests': 'Too many tries. Wait a few minutes.',
  'auth/unauthorized-domain': "This web address isn't on the Firebase list of authorised domains.",
  'app/not-synced': "Some changes haven't reached your account yet. Connect to the internet, then sign out.",
  'auth/requires-recent-login': 'To delete your account, sign out, sign back in, then try again straight away.',
}
const QUIET = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

function Account({ cloud, user }: { cloud: Cloud; user: User | null }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [sure, setSure] = useState(false)

  const run = async (job: () => Promise<unknown>, done = '') => {
    setBusy(true); setNote('')
    try { await job(); setNote(done) }
    catch (e) {
      const code = (e as { code?: string }).code ?? ''
      if (!QUIET.includes(code)) setNote(MESSAGES[code] ?? 'Something went wrong. Try again.')
    }
    setBusy(false)
  }

  if (user) return (
    <section className="panel">
      <h3>Account</h3>
      <p>Signed in as {user.email}. Your lists sync to every device you sign in on. Signing out removes them from this one.</p>
      <div className="row">
        <button className="btn" disabled={busy} onClick={() => run(cloud.leave)}>Sign out</button>
        <button className="btn danger" disabled={busy} onClick={() => (sure ? run(cloud.deleteAccount) : setSure(true))}>
          {sure ? 'Tap again to delete everything' : 'Delete account'}
        </button>
      </div>
      <p role="status" className="notice">{note}</p>
    </section>
  )
  return (
    <section className="panel">
      <h3>Sign in to sync</h3>
      <p className="muted">Your lists are only on this device until you sign in.</p>
      <button className="btn" disabled={busy} onClick={() => run(cloud.google)}>Continue with Google</button>
      <form onSubmit={(e) => { e.preventDefault(); run(() => (isNew ? cloud.signUp : cloud.signIn)(email.trim(), password)) }}>
        <Field label="Email"><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><input type="password" autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <button className="btn primary" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      </form>
      <button className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'I already have an account' : 'Create an account'}</button>
      {!isNew && <button className="link" disabled={busy} onClick={() => (email.trim() ? run(() => cloud.resetPassword(email.trim()), 'If that account exists, a reset email is on its way.') : setNote('Type your email first.'))}>Forgot password</button>}
      <p role="status" className="notice">{note}</p>
    </section>
  )
}

export function SettingsSheet({ prefs, setPrefs, data, cloud, user, onClose }: {
  prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void; data: Data; cloud: Cloud | null; user: User | null; onClose: () => void
}) {
  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'to-blank.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <Sheet title="Settings" onClose={onClose}>
      <Choice label="Show lists as" value={prefs.layout} onChange={(layout) => setPrefs({ layout })}
        options={[{ value: 'grid', label: 'Poster grid' }, { value: 'list', label: 'List' }]} />
      <Choice label="Appearance" value={prefs.theme} onChange={(theme) => setPrefs({ theme })}
        options={[{ value: 'system', label: 'Match device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      {cloud && <Account key={user?.uid ?? ''} cloud={cloud} user={user} />}
      {!cloudEnabled && <section className="panel"><h3>Account</h3><p>Accounts aren't set up yet, so your lists are saved on this device only.</p></section>}
      <button className="btn" onClick={save}>Download my lists</button>
      <footer className="credits muted">
        <p>Series information from <a href="https://www.tvmaze.com">TVmaze</a> (CC BY-SA). Book information from <a href="https://openlibrary.org">Open Library</a>.</p>
        {tmdbKey && (
          <p>
            <img src="./tmdb.svg" alt="TMDB" width="110" /><br />
            This product uses the TMDB API but is not endorsed or certified by TMDB.
          </p>
        )}
      </footer>
    </Sheet>
  )
}
