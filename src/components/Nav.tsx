import { useState } from 'react'
import { motion } from 'motion/react'
import type { Lang } from '../content/types'
import { LANGS } from '../content/types'
import { LANG_NAMES, UI_TEXT } from '../lib/i18n'
import { ChevronDown, GitHub, Globe, Mark, Menu } from './Icons'
import { useLangPicker } from './LangPicker'

export const REPO_URL = 'https://github.com/aryansingh173173-lab/bolo-voice-exam'

export function LangSwitch({ lang, onLang, long = false }: { lang: Lang; onLang: (l: Lang) => void; long?: boolean }) {
  return (
    <div className="langs" role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l} aria-pressed={l === lang} onClick={() => onLang(l)} title={LANG_NAMES[l].long} lang={l}>
          {l === lang && <motion.i className="pill" layoutId="lang-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span>{long ? LANG_NAMES[l].long : LANG_NAMES[l].short}</span>
        </button>
      ))}
    </div>
  )
}

/** The nav's language control: a clear pill that opens the language popup. */
export function LangButton({ lang }: { lang: Lang }) {
  const open = useLangPicker()
  return (
    <button className="lang-btn" onClick={open} aria-label={`${UI_TEXT[lang].langLabel}: ${LANG_NAMES[lang].long}`} aria-haspopup="dialog">
      <Globe size={16} />
      <span lang={lang}>{LANG_NAMES[lang].long}</span>
      <ChevronDown size={13} />
    </button>
  )
}

export function Nav({
  lang,
  onHome,
  onStart,
  onHow,
}: {
  lang: Lang
  /** Kept for callers; the nav now opens the language popup instead. */
  onLang?: (l: Lang) => void
  onHome: () => void
  onStart?: () => void
  onHow?: () => void
}) {
  const t = UI_TEXT[lang]
  const [open, setOpen] = useState(false)
  return (
    <header className="nav">
      <div className="brand">
        <a href="#" className="brand-mark" aria-label="Vani Acharya home" onClick={(e) => (e.preventDefault(), onHome())}>
          <Mark />
        </a>
        <span className="brand-slash" aria-hidden="true">/</span>
        <a href="#" className="brand-name" onClick={(e) => (e.preventDefault(), onHome())}>Vani Acharya</a>
        <nav className="links" aria-label="Main">
          {onHow && <button onClick={onHow}>{t.nav.how}</button>}
          {onStart && <button onClick={onStart}>{t.nav.subjects}</button>}
        </nav>
      </div>
      <div className="right">
        <LangButton lang={lang} />
        {onStart && <button className="ask" onClick={onStart}>{t.start}</button>}
        <a className="icon-btn gh" href={REPO_URL} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHub /></a>
        {(onHow || onStart) && (
          <button className="icon-btn menu" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <Menu />
          </button>
        )}
      </div>
      {open && (
        <motion.div className="sheet" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} onClick={() => setOpen(false)}>
          {onStart && <button onClick={onStart}>{t.start}</button>}
          {onHow && <button onClick={onHow}>{t.nav.how}</button>}
          <a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>
        </motion.div>
      )}
    </header>
  )
}
