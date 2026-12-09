import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import type { Lang } from '../content/types'
import { hueOf } from '../content/session'
import { LANG_NAMES, SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import { SUBJECT_ORDER } from '../voice/choose'
import { MAHACHARYA_NAME, Mahacharya, type Pose } from '../components/Mahacharya'
import { Close, Info, Mic, SpeakerOff, SubjectIcon } from '../components/Icons'

const BALLOONS = [2, 3, 4, 5, 6]

/** Three Mahacharyas, one per language, left to right. The middle one is the main Mahacharya Ji. */
const TRIO: { lang: Lang; pose: Pose; glyph: string }[] = [
  { lang: 'en', pose: 'waveLeft', glyph: 'Aa' },
  { lang: 'hi', pose: 'namaste', glyph: 'अ' },
  { lang: 'bn', pose: 'wave', glyph: 'অ' },
]

/**
 * The landing screen. Made for children who may not read yet: three Mahacharyas, each in
 * their own colours and greeting the child in their own language: English (a man in blue),
 * Hindi (the main Mahacharya Ji, in yellow) and Bangla (a woman in a red-bordered white sari). Touching one starts
 * the spoken quiz in his language; the big button starts it in the last language used.
 * Subjects and classes float in the sky around them.
 */
export function Home({
  lang,
  onStart,
  hasVoice,
  note,
}: {
  lang: Lang
  onStart: (l: Lang) => void
  hasVoice: (l: Lang) => boolean
  note: string | null
}) {
  const t = UI_TEXT[lang]
  const [turn, setTurn] = useState(0)
  const [info, setInfo] = useState(false)

  // The three say hello in turn: whoever's turn it is smiles and his bubble pops.
  useEffect(() => {
    const id = setInterval(() => setTurn((n) => (n + 1) % TRIO.length), 2200)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (!info) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setInfo(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [info])

  return (
    <div className="home">
      <header className="bar">
        <div className="brand">
          <span className="brand-face">
            <Mahacharya crop="head" />
          </span>
          <span className="brand-name">Mahacharya</span>
        </div>
        <button className="ghost-btn" onClick={() => setInfo(true)}>
          <Info size={18} />
          <span>{t.forParents}</span>
        </button>
      </header>

      <main className="landing">
        <div className="sky" aria-hidden="true">
          <div className="sun" />
          <div className="cloud c1" />
          <div className="cloud c2" />
          <div className="cloud c3" />
          {BALLOONS.map((g, i) => (
            <span key={g} className={`balloon b${i}`}>
              <b>{num(g, lang)}</b>
            </span>
          ))}
          {SUBJECT_ORDER.map((id, i) => (
            <span key={id} className={`orbit o${i}`} style={{ ['--hue' as string]: hueOf(id) }} title={SUBJECT_TEXT[id][lang].name}>
              <SubjectIcon subject={id} size={22} />
            </span>
          ))}
        </div>

        <div className="trio" role="group" aria-label="Language">
          {TRIO.map(({ lang: l, pose }, i) => (
            <motion.button
              key={l}
              lang={l}
              className={`trio-member t-${l} ${l === lang ? 'on' : ''}`}
              onClick={() => onStart(l)}
              aria-label={`${LANG_NAMES[l].long}: ${UI_TEXT[l].tapTalk}`}
              title={hasVoice(l) ? undefined : UI_TEXT[l].textOnly}
              whileTap={{ scale: 0.95 }}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 220, damping: 18 }}
            >
              <motion.span
                className="bubble"
                animate={{ scale: turn === i ? 1.12 : 1, y: turn === i ? -4 : 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 16 }}
              >
                {UI_TEXT[l].hello}
              </motion.span>
              <Mahacharya look={l} pose={pose} mood={turn === i ? 'happy' : 'idle'} title={MAHACHARYA_NAME[l]} />
            </motion.button>
          ))}
          <div className="hill" />
          {/* Each Mahacharya's language, standing on the hill in front of him (also a button). */}
          {TRIO.map(({ lang: l, glyph }) => (
            <button key={l} lang={l} className={`lang-tag g-${l} ${l === lang ? 'on' : ''}`} onClick={() => onStart(l)} tabIndex={-1} aria-hidden="true">
              <span className="glyph">{glyph}</span>
              <span className="lname">{LANG_NAMES[l].long}</span>
              {!hasVoice(l) && (
                <span className="novoice">
                  <SpeakerOff size={14} />
                </span>
              )}
            </button>
          ))}
        </div>

        <section className="start">
          <motion.button
            className="talk-btn hero-talk"
            onClick={() => onStart(lang)}
            aria-label={t.tapTalk}
            whileTap={{ scale: 0.92 }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.35 }}
          >
            <i className="ring r1" />
            <i className="ring r2" />
            <Mic size={44} />
          </motion.button>
          <p className="talk-hint" lang={lang}>{t.tapTalk}</p>
          {note && <p className="note">{note}</p>}
        </section>
      </main>

      {info && (
        <div className="sheet-wrap" onClick={() => setInfo(false)}>
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t.forParents}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            <button className="round-btn sheet-close" onClick={() => setInfo(false)} aria-label={t.close}>
              <Close size={18} />
            </button>
            <h2>{t.forParents}</h2>
            {t.parentsNote.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </motion.div>
        </div>
      )}
    </div>
  )
}
