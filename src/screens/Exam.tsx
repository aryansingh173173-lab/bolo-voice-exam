import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AnimatePresence, motion, useAnimationFrame } from 'motion/react'
import { GRADES, type Lang } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import type { ExamRunner, RunnerState } from '../lib/runner'
import { CAST_NAMES, acharyaOf } from '../lib/cast'
import { evaluate } from '../voice/match'
import { matchGrade, matchSubject, SUBJECT_ORDER } from '../voice/choose'
import { Acharya, type Mood } from '../components/Acharya'
import { Check, Close, Mic, Repeat, Skip, SubjectIcon } from '../components/Icons'

const GRADE_HUES = ['#FF7A59', '#FFB020', '#3DBE6B', '#2FA4E7', '#9B6BFF']

/**
 * The talking room. Mahacharya Ji asks for the class, then the subject, then
 * five questions. The child answers by speaking; the big button in the middle
 * of the bottom bar is the only control they need.
 */
export function Exam({ runner, lang, onExit, onDone }: { runner: ExamRunner; lang: Lang; onExit: () => void; onDone: () => void }) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const q = s.question
  const hue = s.subject ? hueOf(s.subject) : '#FF8A3D'
  const side = s.subject ? acharyaOf(s.subject) : null
  const [typed, setTyped] = useState('')
  const revealRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (s.phase === 'done') onDone()
  }, [s.phase, onDone])
  useEffect(() => {
    setTyped('')
    stageRef.current?.scrollTo({ top: 0 }) // each new question starts at the top on small phones
  }, [s.index, s.step])
  // On small phones the explanation can land below the fold: scroll it into view once it has laid out.
  useEffect(() => {
    if (s.phase !== 'feedback' || !q) return
    const id = setTimeout(() => {
      const box = stageRef.current
      const el = revealRef.current
      if (!box || !el) return
      const over = el.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 12
      if (over > 0) box.scrollBy({ top: over, behavior: 'smooth' })
    }, 350)
    return () => clearTimeout(id)
  }, [s.phase, q])

  // Keep the phone screen on while the child is answering.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let gone = false
    const get = async () => {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (gone) void lock.release()
      } catch {
        /* not allowed (battery saver, old browser): fine */
      }
    }
    const onVis = () => {
      if (document.visibilityState === 'visible') void get()
    }
    void get()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', onVis)
      void lock?.release().catch(() => {})
    }
  }, [])

  // Keyboard: 1–6 pick, R repeat, S skip, space = the big button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      const n = Number(e.key)
      if (/^[1-9]$/.test(e.key)) {
        if (s.step === 'grade') {
          const i = GRADES.indexOf(n as never)
          if (i >= 0) runner.tap(i)
        } else if (s.step === 'subject' && n <= SUBJECT_ORDER.length) runner.tap(n - 1)
        else if (q?.kind === 'mcq' && n <= q.choices.length) runner.tap(n - 1)
      } else if (e.key === 'r' || e.key === 'R') runner.repeat()
      else if ((e.key === 's' || e.key === 'S') && !s.step) runner.skip()
      else if (e.key === ' ') {
        e.preventDefault()
        runner.talk()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [runner, q, s.step])

  const fb = s.phase === 'feedback'
  const lead: Mood = s.phase === 'listening' ? 'listen' : fb && s.verdict === 'correct' ? 'happy' : fb && s.verdict ? 'kind' : fb && s.step ? 'happy' : 'idle'
  const helper: Mood = s.phase === 'listening' ? 'listen' : fb && s.verdict !== 'wrong' ? 'happy' : fb ? 'kind' : 'idle'

  // While the child is talking, light up the tile or option they seem to be saying.
  const preview = useMemo(() => {
    if (s.phase !== 'listening' || !s.interim) return null
    if (s.step === 'grade') {
      const g = matchGrade([s.interim]).grade
      return g === null ? null : GRADES.indexOf(g)
    }
    if (s.step === 'subject') {
      const m = matchSubject([s.interim]).subject
      return m === null ? null : SUBJECT_ORDER.indexOf(m)
    }
    if (q?.kind !== 'mcq') return null
    const ev = evaluate(q, [s.interim], lang)
    return ev.type === 'answer' ? ev.picked : null
  }, [s.phase, s.interim, s.step, q, lang])

  const answerText = q ? (q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? num(q.answer, lang) : q.display[lang]) : ''
  const active = s.phase === 'speaking' || s.phase === 'listening'
  // During feedback on a question the answer box already says it, so no bubble.
  const bubble = s.phase === 'error' || (q && fb) ? '' : s.caption

  return (
    <div className={`room ${s.step ? "choosing" : ""}`} style={{ ["--hue" as string]: hue }}>
      <header className="room-bar">
        <button className="round-btn" onClick={onExit} aria-label={t.home}>
          <Close size={20} />
        </button>
        <div className="chips">
          {s.grade !== null && (
            <motion.span className="chip" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              {t.classN(num(s.grade, lang))}
            </motion.span>
          )}
          {s.subject && (
            <motion.span className="chip subj" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <SubjectIcon subject={s.subject} size={16} />
              {SUBJECT_TEXT[s.subject][lang].name}
            </motion.span>
          )}
        </div>
        <div className="dots" aria-label={runner.total ? t.qOf(num(s.index + 1, lang), num(runner.total, lang)) : undefined}>
          {Array.from({ length: runner.total }, (_, i) => {
            const r = s.results[i]
            const cls = r ? (r.verdict === 'correct' ? 'ok' : 'no') : i === s.index && q ? 'now' : ''
            return <i key={i} className={cls} />
          })}
        </div>
      </header>

      <main className="room-stage" ref={stageRef}>
        <div className="duo">
          <div className="duo-row">
            <div className="lead-wrap">
              <Acharya id="mahacharya" mood={lead} level={(now) => runner.level(now)} className="lead" title={CAST_NAMES.mahacharya[lang]} />
              {s.phase === 'listening' && <Ears level={(now) => runner.level(now)} />}
            </div>
            <AnimatePresence>
              {side && side !== 'mahacharya' && (
                <motion.div className="side-wrap" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
                  <Acharya id={side} mood={helper} className="side" title={CAST_NAMES[side][lang]} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait">
            {bubble && (
              <motion.p key={bubble} className="say" initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                {bubble}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="card-area">
          {s.phase === 'error' && s.error ? (
            <div className="errorbox">
              <p>{t.errors[s.error]}</p>
              <div className="row">
                {s.error !== 'unsupported' && (
                  <button className="soft-btn" onClick={() => runner.resume()}>
                    {t.tryAgain}
                  </button>
                )}
                <button className="soft-btn" onClick={() => runner.useTaps()}>
                  {t.tapInstead}
                </button>
              </div>
            </div>
          ) : s.step === 'grade' ? (
            <Choices key="grade" title={t.whichClass}>
              {GRADES.map((g, i) => (
                <motion.button
                  key={g}
                  className={`tile grade ${s.picked === i ? 'picked' : ''} ${preview === i ? 'hint' : ''}`}
                  style={{ ['--c' as string]: GRADE_HUES[i] }}
                  onClick={() => runner.tap(i)}
                  disabled={!active}
                  aria-label={t.classN(num(g, lang))}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1, scale: s.picked === i ? 1.12 : 1 }}
                  transition={{ delay: s.picked === null ? i * 0.05 : 0, type: 'spring', stiffness: 300, damping: 18 }}
                >
                  <b>{num(g, lang)}</b>
                </motion.button>
              ))}
            </Choices>
          ) : s.step === 'subject' ? (
            <Choices key="subject" title={t.whichSubject}>
              {SUBJECT_ORDER.map((id, i) => {
                const who = acharyaOf(id)
                return (
                  <motion.button
                    key={id}
                    className={`tile subject ${s.picked === i ? 'picked' : ''} ${preview === i ? 'hint' : ''}`}
                    style={{ ['--c' as string]: hueOf(id) }}
                    onClick={() => runner.tap(i)}
                    disabled={!active}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1, scale: s.picked === i ? 1.08 : 1 }}
                    transition={{ delay: s.picked === null ? i * 0.05 : 0, type: 'spring', stiffness: 300, damping: 18 }}
                  >
                    <span className="face">
                      <Acharya id={who} crop="head" mood={s.picked === i ? 'happy' : 'idle'} />
                    </span>
                    <span className="sicon">
                      <SubjectIcon subject={id} size={16} />
                    </span>
                    <span className="sname">{SUBJECT_TEXT[id][lang].name}</span>
                  </motion.button>
                )
              })}
            </Choices>
          ) : q && s.phase !== 'intro' ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={q.id + s.index}
                className="qcard"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
              >
                <p className="qnum">{t.qOf(num(s.index + 1, lang), num(runner.total, lang))}</p>
                <h1 className="question">{q.prompt[lang]}</h1>

                {q.kind === 'mcq' && (
                  <div className="options">
                    {q.choices.map((c, i) => {
                      let cls = 'option'
                      if (fb) {
                        if (i === q.answer) cls += ' right'
                        else if (i === s.picked) cls += ' wrongpick'
                        else cls += ' faded'
                      } else if (preview === i) cls += ' hint'
                      return (
                        <motion.button
                          key={i}
                          className={cls}
                          onClick={() => runner.tap(i)}
                          disabled={!active}
                          animate={fb && i === q.answer ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                          transition={{ duration: 0.4 }}
                        >
                          <span className="n">{num(i + 1, lang)}</span>
                          <span className="txt">{c.text[lang]}</span>
                          {fb && i === q.answer && (
                            <span className="mk">
                              <Check size={18} />
                            </span>
                          )}
                        </motion.button>
                      )
                    })}
                  </div>
                )}

                {q.kind !== 'mcq' && s.tapMode && active && (
                  <form className="answerbox" onSubmit={(e) => (e.preventDefault(), runner.type(typed))}>
                    <input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      inputMode={q.kind === 'number' ? 'numeric' : 'text'}
                      placeholder={t.typeHere}
                      aria-label={t.typeHere}
                      autoFocus
                    />
                    <button className="soft-btn strong" type="submit">
                      {t.submit}
                    </button>
                  </form>
                )}

                {fb && (
                  <motion.div ref={revealRef} className={`reveal ${s.verdict === 'correct' ? 'ok' : ''}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <p>
                      {t.answer}: <b>{answerText}</b>
                    </p>
                    {q.explain && (
                      <p className="why">
                        <span className="k">{t.why}</span>
                        {q.explain[lang]}
                      </p>
                    )}
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          ) : null}

          <Heard s={s} youSaid={t.youSaid} />
        </div>
      </main>

      <footer className="dock">
        <button className="round-btn big" onClick={() => runner.repeat()} disabled={!active || s.tapMode} aria-label={t.repeat} title={t.repeat}>
          <Repeat size={22} />
        </button>
        <TalkButton s={s} runner={runner} label={s.tapMode ? t.repeat : t.status[s.phase === 'listening' ? 'listening' : s.phase === 'paused' || s.phase === 'error' ? 'paused' : 'speaking']} />
        <button className="round-btn big" onClick={() => runner.skip()} disabled={!active || !!s.step} aria-label={t.skip} title={t.skip}>
          <Skip size={22} />
        </button>
      </footer>
    </div>
  )
}

function Choices({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="choices">
      <p className="choices-title">{title}</p>
      <div className="tiles">{children}</div>
    </div>
  )
}

function Heard({ s, youSaid }: { s: RunnerState; youSaid: string }) {
  if (s.phase === 'listening' && s.interim) {
    return (
      <p className="heard live" aria-live="polite">
        <q>{s.interim}</q>
      </p>
    )
  }
  if (s.heard) {
    return (
      <p className="heard" aria-live="polite">
        <span className="k">{youSaid}</span>
        <q>{s.heard}</q>
      </p>
    )
  }
  return null
}

/** Little sound waves beside Mahacharya Ji's ear while the child speaks. */
function Ears({ level }: { level: (now: number) => number }) {
  const ref = useRef<HTMLDivElement>(null)
  const sm = useRef(0)
  useAnimationFrame(() => {
    const v = level(performance.now())
    sm.current += (v - sm.current) * 0.3
    ref.current?.style.setProperty('--lv', sm.current.toFixed(3))
  })
  return (
    <div className="ears" ref={ref} aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  )
}

/**
 * The one big button. Green and breathing with the child's voice while the mic is
 * open; tapping it then means "I'm done". While Mahacharya talks, tapping lets the
 * child answer straight away. When paused, tapping opens the mic again.
 */
function TalkButton({ s, runner, label }: { s: RunnerState; runner: ExamRunner; label: string }) {
  const ref = useRef<HTMLButtonElement>(null)
  const sm = useRef(0)
  const state = s.tapMode ? 'tap' : s.phase === 'listening' ? 'on' : s.phase === 'paused' || s.phase === 'error' ? 'off' : 'busy'
  useAnimationFrame(() => {
    if (state !== 'on') return
    const v = runner.level(performance.now())
    sm.current += (v - sm.current) * 0.3
    ref.current?.style.setProperty('--lv', sm.current.toFixed(3))
  })
  const onClick = () => (s.tapMode ? runner.repeat() : runner.talk())
  return (
    <div className="talk-wrap">
      <motion.button ref={ref} className={`talk-btn dock-talk ${state}`} onClick={onClick} aria-label={label} whileTap={{ scale: 0.92 }} disabled={s.phase === 'done'}>
        <i className="ring r1" />
        <i className="ring r2" />
        {state === 'tap' ? <Repeat size={34} /> : state === 'on' && s.interim ? <Check size={38} /> : <Mic size={38} />}
      </motion.button>
      <span className="talk-label">{label}</span>
    </div>
  )
}
