import { useState, type FormEvent } from 'react'
import type { Lang } from '../content/types'
import { LANGS } from '../content/types'
import { faceOf } from '../content/acharyas'
import { UI_TEXT } from '../lib/i18n'
import { signIn, type Session } from '../lib/auth'
import { Courtyard, Garland } from '../components/Ashram'

const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'हिन्दी', bn: 'বাংলা' }

/**
 * The sign-in screen: a username and a password (logins live in the Supabase project
 * "voice"; see lib/auth.ts). Mahacharya Ji's face on top, the three languages below.
 */
export function Login({ lang, setLang, ready, onSignedIn }: { lang: Lang; setLang: (l: Lang) => void; ready: boolean; onSignedIn: (s: Session) => void }) {
  const t = UI_TEXT[lang]
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(ready ? null : t.loginOff)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const r = await signIn(username, password)
    setBusy(false)
    if (r.ok) onSignedIn(r.session)
    else {
      setError(r.reason === 'off' ? t.loginOff : r.reason === 'offline' ? t.offline : t.wrongLogin)
      if (r.reason === 'wrong') setPassword('')
    }
  }

  return (
    <div className="home login">
      <Courtyard />
      <Garland />
      <form className="login-card" onSubmit={submit}>
        <img className="login-face" src={faceOf('mahacharya')} alt="" width={96} height={96} />
        <h1>{t.signInTitle}</h1>
        <label>
          <span>{t.username}</span>
          <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <label>
          <span>{t.password}</span>
          <input name="password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <label className="login-show">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> {t.showPassword}
        </label>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        <button className="soft-btn login-go" type="submit" disabled={busy || !ready}>
          {busy ? t.signingIn : t.signIn}
        </button>
        <div className="login-langs">
          {LANGS.map((l) => (
            <button type="button" key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)}>
              {LANG_NAME[l]}
            </button>
          ))}
        </div>
      </form>
    </div>
  )
}
