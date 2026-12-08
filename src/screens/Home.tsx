import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LANGS, type Lang } from '../content/types'
import { hueOf } from '../content/session'
import { LANG_NAMES, UI_TEXT, num } from '../lib/i18n'
import { CAST_NAMES, subjectOf, type CastId } from '../lib/cast'
import { Acharya, type Mood, type Pose } from '../components/Acharya'
import { Close, Info, Mic, SpeakerOff, SubjectIcon } from '../components/Icons'

/** Left to right: Mahacharya Ji in the middle, the acharyas around him. */
const LINEUP: { id: CastId; pose: Pose }[] = [
  { id: 'dadi', pose: 'none' },
  { id: 'meera', pose: 'wave' },
  { id: 'mahacharya', pose: 'namaste' },
  { id: 'arjun', pose: 'none' },
  { id: 'rekha', pose: 'none' },
]
const BALLOONS = [2, 3, 4, 5, 6]

/**
 * The landing screen. Made for children who may not read yet: the acharyas,
 * one big button to start talking, and the three languages, each of which
 * starts the spoken quiz straight away.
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
  const [greet, setGreet] = useState<Lang>(lang)
  const [hover, setHover] = useState<Lang | null>(null)
  const [cheer, setCheer] = useState<CastId | null>(null)
  const [info, setInfo] = useState(false)

  // Mahacharya Ji says hello in each language in turn.
  useEffect(() => {
    if (hover) return
    const id = setInterval(() => setGreet((g) => LANGS[(LANGS.indexOf(g) + 1) % LANGS.length]), 2600)
    return () => clearInterval(id)
  }, [hover])
  // Now and then one of the acharyas breaks into a smile.
  useEffect(() => {
    const ids: CastId[] = ['dadi', 'meera', 'arjun', 'rekha', 'mahacharya']
    let i = 0
    const id = setInterval(() => {
      setCheer(ids[i++ % ids.length])
      setTimeout(() => setCheer(null), 1500)
    }, 3200)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!info) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setInfo(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [info])

  const shown = hover ?? greet

  return (
    <div className="home">
      <header className="bar">
        <div className="brand">
          <span className="brand-face">
            <Acharya id="mahacharya" crop="head" />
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
        </div>

        <div className="cast">
          {LINEUP.map(({ id, pose }) => {
            const subject = subjectOf(id)
            const mood: Mood = cheer === id ? 'happy' : 'idle'
            return (
              <figure key={id} className={`member m-${id}`}>
                <Acharya id={id} pose={pose} mood={mood} title={CAST_NAMES[id][lang]} />
                <span className="badge" style={{ ['--hue' as string]: hueOf(subject) }}>
                  <SubjectIcon subject={subject} size={18} />
                </span>
                {id === 'mahacharya' && (
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={shown}
                      lang={shown}
                      className="bubble"
                      initial={{ opacity: 0, scale: 0.7, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                    >
                      {UI_TEXT[shown].hello}
                    </motion.span>
                  </AnimatePresence>
                )}
              </figure>
            )
          })}
          <div className="hill" />
        </div>

        <section className="start">
          <motion.button
            className="talk-btn hero-talk"
            onClick={() => onStart(lang)}
            aria-label={t.tapTalk}
            whileTap={{ scale: 0.92 }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.25 }}
          >
            <i className="ring r1" />
            <i className="ring r2" />
            <Mic size={46} />
          </motion.button>
          <p className="talk-hint" lang={lang}>{t.tapTalk}</p>

          <div className="lang-row" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button
                key={l}
                lang={l}
                className={`lang-btn ${l === lang ? 'on' : ''}`}
                onClick={() => onStart(l)}
                onPointerEnter={() => setHover(l)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(l)}
                onBlur={() => setHover(null)}
                title={hasVoice(l) ? undefined : UI_TEXT[l].textOnly}
              >
                <span className="glyph">{l === 'en' ? 'Aa' : l === 'hi' ? 'अ' : 'অ'}</span>
                <span className="lname">{LANG_NAMES[l].long}</span>
                {!hasVoice(l) && (
                  <span className="novoice">
                    <SpeakerOff size={14} />
                  </span>
                )}
              </button>
            ))}
          </div>
          {note && <p className="note">{note}</p>}
        </section>
      </main>

      <AnimatePresence>
        {info && (
          <motion.div className="sheet-wrap" onClick={() => setInfo(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t.forParents}
              onClick={(e) => e.stopPropagation()}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
            >
              <button className="round-btn sheet-close" onClick={() => setInfo(false)} aria-label={t.close}>
                <Close size={18} />
              </button>
              <h2>{t.forParents}</h2>
              {t.parentsNote.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
