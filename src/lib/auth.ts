/**
 * Sign-in with a username and password, against the Supabase project "voice".
 *
 * Supabase signs people in by email, so each login is `<username>@voice.test` (see the
 * `usernames` table and `email_for_username()` in the project). The page asks for the
 * username, finds its email, and signs in with Supabase's password grant. The session is
 * kept in this browser and refreshed on the next visit.
 *
 * The project URL is public. The key is Supabase's publishable key, which is meant to be
 * in the browser: it is set on Vercel as VITE_SUPABASE_PUBLISHABLE_KEY and baked in at
 * build time, never written in this repo.
 */

const URL_BASE = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://atqoepifalplrheweqzp.supabase.co'
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) || ''
const STORE = 'bolo.auth.v1'

export interface Session {
  access: string
  refresh: string
  expires: number // ms since epoch
  username: string
}

/** Whether sign-in is set up on this build (the key was given at build time). */
export const authReady = () => KEY.length > 0

const headers = () => ({ apikey: KEY, 'Content-Type': 'application/json' })

export const cleanUsername = (s: string) => s.trim().toLowerCase()
export const validUsername = (s: string) => /^[a-z0-9_]{3,30}$/.test(s)

function save(s: Session | null) {
  try {
    if (s) localStorage.setItem(STORE, JSON.stringify(s))
    else localStorage.removeItem(STORE)
  } catch {
    /* ignore */
  }
}

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null') as Session | null
    return s && typeof s.refresh === 'string' && typeof s.username === 'string' ? s : null
  } catch {
    return null
  }
}

function toSession(j: { access_token?: string; refresh_token?: string; expires_in?: number }, username: string): Session | null {
  if (!j.access_token || !j.refresh_token) return null
  return { access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in ?? 3600) * 1000, username }
}

/** The email behind a username: asked of the project, or the usual `<username>@voice.test`. */
async function emailOf(username: string): Promise<string> {
  try {
    const r = await fetch(`${URL_BASE}/rest/v1/rpc/email_for_username`, { method: 'POST', headers: headers(), body: JSON.stringify({ p_username: username }) })
    if (r.ok) {
      const email = await r.json()
      if (typeof email === 'string' && email.includes('@')) return email
    }
  } catch {
    /* fall through */
  }
  return `${username}@voice.test`
}

export type SignInResult = { ok: true; session: Session } | { ok: false; reason: 'wrong' | 'offline' | 'off' }

export async function signIn(rawUsername: string, password: string): Promise<SignInResult> {
  if (!authReady()) return { ok: false, reason: 'off' }
  const username = cleanUsername(rawUsername)
  if (!validUsername(username) || !password) return { ok: false, reason: 'wrong' }
  try {
    const email = await emailOf(username)
    const r = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, { method: 'POST', headers: headers(), body: JSON.stringify({ email, password }) })
    if (!r.ok) return { ok: false, reason: r.status >= 500 ? 'offline' : 'wrong' }
    const s = toSession(await r.json(), username)
    if (!s) return { ok: false, reason: 'wrong' }
    save(s)
    return { ok: true, session: s }
  } catch {
    return { ok: false, reason: 'offline' }
  }
}

/** The saved session, refreshed if it is old. Null: sign in again. Offline: keep the saved one. */
export async function restore(): Promise<Session | null> {
  const s = load()
  if (!s || !authReady()) return null
  if (s.expires - Date.now() > 5 * 60 * 1000) return s
  try {
    const r = await fetch(`${URL_BASE}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: s.refresh }) })
    if (!r.ok) {
      if (r.status < 500) save(null)
      return r.status < 500 ? null : s
    }
    const next = toSession(await r.json(), s.username)
    save(next)
    return next
  } catch {
    return s // no network: let them in on the saved sign-in
  }
}

export async function signOut(): Promise<void> {
  const s = load()
  save(null)
  if (!s || !authReady()) return
  try {
    await fetch(`${URL_BASE}/auth/v1/logout`, { method: 'POST', headers: { ...headers(), Authorization: `Bearer ${s.access}` } })
  } catch {
    /* signed out here anyway */
  }
}

/** A current access token (refreshed if old), or null when signed out. */
export async function accessToken(): Promise<string | null> {
  return (await restore())?.access ?? null
}

/** Supabase REST call as the signed-in user (RLS decides what they may see or write). */
export async function rest(path: string, init: RequestInit & { token?: string } = {}): Promise<Response> {
  const token = init.token ?? (await accessToken())
  const h = new Headers(init.headers)
  h.set('apikey', KEY)
  if (token) h.set('Authorization', `Bearer ${token}`)
  if (init.body && !h.has('Content-Type')) h.set('Content-Type', 'application/json')
  return fetch(`${URL_BASE}/rest/v1/${path}`, { ...init, headers: h })
}

/** Whether the signed-in user is an admin (public.admins). */
export async function isAdmin(): Promise<boolean> {
  if (!authReady()) return false
  try {
    const r = await rest('rpc/is_admin', { method: 'POST', body: '{}' })
    return r.ok && (await r.json()) === true
  } catch {
    return false
  }
}
