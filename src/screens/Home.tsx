import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LANGS, type Lang } from '../content/types'
import { hueOf } from '../content/session'
import { MEET, TEAM, photoOf, type Acharya as AcharyaInfo, type AcharyaId } from '../content/acharyas'
import { LANG_NAMES, UI_TEXT } from '../lib/i18n'
import { forgetAll } from '../lib/record'
import { Acharya } from '../components/Acharya'
import { Air, Courtyard, Garland } from '../components/Ashram'
import { Close, Info, Mic, SubjectIcon, Timer } from '../components/Icons'

const GLYPH: Record<Lang, string> = { en: 'Aa', hi: 'अ', bn: 'অ' }

/**
 * How each photo sits in the fan, left to right: its tilt (degrees) and how far it drifts
 * with the pointer (px). Positions and widths are in styles.css (.p0 to .p4, wider in the
 * middle on phones). The middle one is Mahacharya Ji, in front and biggest; the cards
 * overlap only at their edges, so every face stays clear.
 */
const FAN = [
  { x: 10.5, w: 21, tilt: -7, depth: 14 },
  { x: 27, w: 25, tilt: -3.5, depth: 9 },
  { x: 50, w: 36, tilt: 0, depth: 4 },
  { x: 73, w: 25, tilt: 3.5, depth: 9 },
  { x: 89.5, w: 21, tilt: 7, depth: 14 },
]

/**
 * The landing screen. Real people, not drawings: Mahacharya Ji (his own photo) in the
 * middle, the guide, and four Acharyas around him (two women, two men) in the same head
 * cloth and Karmyog polo, each in their own colour. There are five subjects and five
 * Acharyas: each teaches one (the badge on their photo), Mahacharya Ji General
 * knowledge. He greets the child in English, Hindi and Bangla in turn. Touching him or the big button starts the spoken
 * quiz; each language button starts it in that language. Below the first screen, a card
 * for each Acharya says what they do. Behind them, the KarmYog Ashram courtyard on a sunny
 * morning, a marigold garland, petals, butterflies and kites (components/Ashram.tsx).
 */
export function Home({
  lang,
  onStart,
  onTest,
  onLang,
  onFresh,
  onForget,
  note,
  onSignOut,
  onAdmin,
}: {
  lang: Lang
  onStart: (l: Lang) => void
  /** Starts the test: all five subjects, timed (content/session.ts TEST). */
  onTest: (l: Lang) => void
  /** Picks the language without starting anything (the test's language). */
  onLang: (l: Lang) => void
  /** Only when a talk was left part-way: the big button goes on with it, this starts a new one. */
  onFresh?: () => void
  /** Also forget what the child told Mahacharya Ji (their name, home…), with the saved talks. */
  onForget?: () => void
  note: string | null
  /** Only when sign-in is on: the parents' sheet then has a Sign out button. */
  onSignOut?: () => void
  /** Only for admins: opens the admin panel. */
  onAdmin?: () => void
}) {
  const t = UI_TEXT[lang]
  const [turn, setTurn] = useState(() => LANGS.indexOf(lang))
  const [info, setInfo] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [spot, setSpot] = useState<AcharyaId | null>(null)
  const team = useRef<HTMLDivElement>(null)

  // Mahacharya Ji says hello in each language in turn; that language's button lights up.
  useEffect(() => {
    const id = setInterval(() => setTurn((n) => (n + 1) % LANGS.length), 2400)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (!info) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setInfo(false)
    window.addEventListener('keydown', onKey)
    // While the sheet is open the page behind it doesn't scroll (phones scrolled it instead of the sheet).
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      html.style.overflow = before
    }
  }, [info])
  useEffect(() => {
    if (!spot) return
    const id = setTimeout(() => setSpot(null), 1800)
    return () => clearTimeout(id)
  }, [spot])

  // The photos drift a little with the pointer, the outer ones more: a gentle sense of depth.
  const tilt = (e: PointerEvent) => {
    const el = team.current
    if (!el || e.pointerType === 'touch') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
  }
  const untilt = () => {
    team.current?.style.setProperty('--px', '0')
    team.current?.style.setProperty('--py', '0')
  }

  const tap = (a: AcharyaInfo) => {
    if (a.id === 'mahacharya') return onStart(lang)
    document.getElementById(`ac-${a.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setSpot(a.id)
  }
  const greet = LANGS[turn]

  return (
    <div className="home">
      {/* The KarmYog Ashram courtyard, dressed for a festival, with life in the air. */}
      <Courtyard />
      <Garland />
      <Air kind="home" />
      <header className="bar">
        <div className="brand">
          <span className="brand-face">
            <Acharya crop="face" />
          </span>
          <span className="brand-name">Mahacharya</span>
        </div>
        <button className="ghost-btn" onClick={() => setInfo(true)}>
          <Info size={18} />
          <span>{t.forParents}</span>
        </button>
      </header>

      <main className="landing">
        <div className="team" ref={team} onPointerMove={tilt} onPointerLeave={untilt}>
          <i className="team-glow" aria-hidden="true" />
          <AnimatePresence mode="popLayout">
            <motion.span
              key={greet}
              lang={greet}
              className="bubble"
              initial={{ scale: 0.5, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              aria-hidden="true"
            >
              {UI_TEXT[greet].hello}
            </motion.span>
          </AnimatePresence>
          {TEAM.map((a, i) => {
            const f = FAN[i]
            const main = a.id === 'mahacharya'
            return (
              <motion.button
                key={a.id}
                className={`tcard p${i} ${main ? 'main' : i < 2 ? 'left' : 'right'}`}
                style={{ zIndex: main ? 3 : i === 1 || i === 3 ? 2 : 1, ['--c' as string]: a.colour, ['--d' as string]: f.depth } as CSSProperties}
                initial={{ opacity: 0, x: `${((50 - f.x) / f.w) * 100}%`, rotate: 0, scale: 0.85 }}
                animate={{ opacity: 1, x: 0, rotate: f.tilt, scale: 1 }}
                transition={{ delay: 0.15 + Math.abs(i - 2) * 0.12, type: 'spring', stiffness: 130, damping: 16 }}
                whileHover={{ y: -10, rotate: f.tilt * 0.4, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => tap(a)}
                aria-label={main ? `${a.name[lang]}: ${t.tapTalk}` : `${a.name[lang]}: ${a.role[lang]}`}
              >
                <span className="tfloat" style={{ animationDelay: `${-i * 1.7}s` }}>
                  <span className="tphoto">
                    <img src={photoOf(a.id)} alt="" draggable={false} fetchPriority={main ? 'high' : 'auto'} />
                  </span>
                  {main && <i className="sheen" />}
                  <span className="tplate">{a.name[lang]}</span>
                  <span className="tsubj">
                    <i style={{ ['--hue' as string]: hueOf(a.subject) } as CSSProperties}>
                      <SubjectIcon subject={a.subject} size={13} />
                    </i>
                  </span>
                </span>
              </motion.button>
            )
          })}
        </div>

        <div className="langs" role="group" aria-label="Language">
          {LANGS.map((l, i) => (
            <motion.button
              key={l}
              lang={l}
              className={`lang-btn ${l === lang ? 'on' : ''} ${l === greet ? 'lit' : ''}`}
              onClick={() => onStart(l)}
              aria-label={`${LANG_NAMES[l].long}: ${UI_TEXT[l].tapTalk}`}
              whileTap={{ scale: 0.94 }}
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.55 + i * 0.08 }}
            >
              <span className="glyph">{GLYPH[l]}</span>
              <span className="lname">{LANG_NAMES[l].long}</span>
            </motion.button>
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
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.45 }}
          >
            <i className="ring r1" />
            <i className="ring r2" />
            <Mic size={44} />
          </motion.button>
          <p className="talk-hint" lang={lang}>{onFresh ? t.status.carryOn : t.tapTalk}</p>
          {onFresh && (
            <button className="ghost-btn" lang={lang} onClick={onFresh}>
              {t.newTalk}
            </button>
          )}
          <motion.div className="test-row" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
            <motion.button className="soft-btn test-btn" lang={lang} onClick={() => onTest(lang)} whileTap={{ scale: 0.95 }}>
              <Timer size={22} />
              <span className="tb-text">
                <b>{t.takeTest}</b>
                <small>{t.testNote}</small>
              </span>
            </motion.button>
            {/* The test's language: picks it, starts nothing (the buttons above start a talk). */}
            <div className="test-langs" role="group" aria-label={t.takeTest}>
              {LANGS.map((l) => (
                <button key={l} lang={l} className={l === lang ? 'on' : ''} aria-pressed={l === lang} aria-label={LANG_NAMES[l].long} title={LANG_NAMES[l].long} onClick={() => onLang(l)}>
                  {GLYPH[l]}
                </button>
              ))}
            </div>
          </motion.div>
          {note && <p className="note">{note}</p>}
        </section>
      </main>

      <section className="meet" aria-labelledby="meet-h">
        <h2 id="meet-h">{t.meet}</h2>
        <div className="meet-grid">
          {MEET.map((a, i) => (
            <motion.article
              key={a.id}
              id={`ac-${a.id}`}
              className={`mcard ${a.id === 'mahacharya' ? 'main' : ''} ${spot === a.id ? 'spot' : ''}`}
              style={{ ['--c' as string]: a.colour } as CSSProperties}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ delay: (i % 5) * 0.07, duration: 0.45 }}
            >
              <div className="mphoto">
                <img src={photoOf(a.id)} alt={a.name[lang]} loading="lazy" decoding="async" draggable={false} />
              </div>
              <div className="mtext">
                <p className="mrole">{a.role[lang]}</p>
                <h3>{a.name[lang]}</h3>
                <p className="mabout">{a.about[lang]}</p>
                <p className="msubj" aria-hidden="true">
                  <i style={{ ['--hue' as string]: hueOf(a.subject) } as CSSProperties}>
                    <SubjectIcon subject={a.subject} size={14} />
                  </i>
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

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
            <button className="ghost-btn forget" onClick={() => (forgetAll(), onForget?.(), setForgot(true))} disabled={forgot}>
              {forgot ? t.forgotten : t.forget}
            </button>
            {onAdmin && (
              <button className="ghost-btn forget" onClick={onAdmin}>
                Admin panel
              </button>
            )}
            {onSignOut && (
              <button className="ghost-btn forget" onClick={onSignOut}>
                {t.signOut}
              </button>
            )}
          </motion.div>
        </div>
      )}
    </div>
  )
}
