import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AnimatePresence, motion, useAnimationFrame } from 'motion/react'
import { GRADES, type Lang } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import type { ExamRunner, RunnerState } from '../lib/runner'
import { evaluate } from '../voice/match'
import { matchGrade, matchSubject, SUBJECT_ORDER } from '../voice/choose'
import { AcharyaStage, type Mood } from '../components/Acharya'
import { ACHARYA, faceOf, sceneOf, tallOf, teacherOf } from '../content/acharyas'
import { Check, Close, Mic, Repeat, Skip, SubjectIcon } from '../components/Icons'

const GRADE_HUES = ['#FF7A59', '#FFB020', '#3DBE6B', '#2FA4E7', '#9B6BFF']

/**
 * The talk screen: the Acharya standing large in their own world, and the conversation
 * as it happens, their lines and the child's own words. Mahacharya Ji asks the class and
 * the subject (the balloons and tiles are there to touch, never read out), then the
 * scene turns to the subject's Acharya. No question card: the questions are asked aloud
 * and answered aloud; the choices appear only to tap (no microphone) or after a clue.
 * The big button in the middle of the bottom bar is the only control a child needs.
 */
export function Exam({ runner, lang, onExit, onDone }: { runner: ExamRunner; lang: Lang; onExit: () => void; onDone: () => void }) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const q = s.question
  const hue = s.subject ? hueOf(s.subject) : '#FF8A3D'
  const [typed, setTyped] = useState('')
  const convoRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (s.phase === 'done') onDone()
  }, [s.phase, onDone])
  useEffect(() => setTyped(''), [s.index, s.step])
  // The newest line is always in view.
  useEffect(() => {
    const down = () => convoRef.current?.scrollTo({ top: convoRef.current.scrollHeight, behavior: 'smooth' })
    down()
    const id = setTimeout(down, 320) // again once the new bubble has grown in
    return () => clearTimeout(id)
  }, [s.turns, s.interim, s.phase])
  // Fetch the next Acharya's world while Mahacharya Ji is still handing over.
  useEffect(() => {
    if (!s.subject) return
    const id = teacherOf(s.subject).id
    new Image().src = matchMedia('(orientation: portrait)').matches ? tallOf(id) : sceneOf(id)
  }, [s.subject])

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

  const chips = q?.kind === 'mcq' && !s.settled && (s.tapMode || s.clued)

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
        else if (chips && q?.kind === 'mcq' && n <= q.choices.length && !s.tried.includes(n - 1)) runner.tap(n - 1)
      } else if (e.key === 'r' || e.key === 'R') runner.repeat()
      else if ((e.key === 's' || e.key === 'S') && !s.step) runner.skip()
      else if (e.key === ' ') {
        e.preventDefault()
        runner.talk()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [runner, q, s.step, s.tried, chips])

  const listening = s.phase === 'listening'
  const lead: Mood = listening ? 'listen' : (s.mood ?? 'idle')
  const active = s.phase === 'speaking' || listening
  const thinking = s.phase === 'thinking'

  // While the child is talking, light up the tile or choice they seem to be saying.
  const preview = useMemo(() => {
    if (!listening || !s.interim) return null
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
  }, [listening, s.interim, s.step, q, lang])

  return (
    <div className={`room ${s.step ? 'choosing' : ''}`} style={{ ['--hue' as string]: hue }}>
      <AcharyaStage who={s.who} mood={lead} level={(now) => runner.level(now)} title={ACHARYA[s.who].name[lang]}>
        {listening && <Ears level={(now) => runner.level(now)} />}
      </AcharyaStage>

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
            const cls = r ? (r.verdict === 'correct' ? 'ok' : r.verdict === 'helped' ? 'help' : 'no') : i === s.index && q ? 'now' : ''
            return <i key={i} className={cls} />
          })}
        </div>
      </header>

      <section className="talk">
        <div className="convo" ref={convoRef} aria-live="polite">
          <AnimatePresence initial={false}>
            {s.turns.map((turn) => (
              <motion.p
                key={turn.n}
                className={`line ${turn.by}`}
                layout="position"
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {turn.text}
              </motion.p>
            ))}
          </AnimatePresence>
          {listening && s.interim && <p className="line child live">{s.interim}</p>}
          {thinking && (
            <p className="line acharya thinking" aria-label={t.status.thinking}>
              <i />
              <i />
              <i />
            </p>
          )}
        </div>

        <div className="answers">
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
            <Tiles key="grade" label={t.whichClass}>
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
            </Tiles>
          ) : s.step === 'subject' ? (
            <Tiles key="subject" label={t.whichSubject}>
              {SUBJECT_ORDER.map((id, i) => (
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
                    <SubjectIcon subject={id} size={34} />
                  </span>
                  {/* Who teaches it: Mahacharya Ji takes the child to this Acharya. */}
                  <img className="tface" src={faceOf(teacherOf(id).id)} alt="" draggable={false} />
                  <span className="sname">{SUBJECT_TEXT[id][lang].name}</span>
                </motion.button>
              ))}
            </Tiles>
          ) : chips && q?.kind === 'mcq' ? (
            <motion.div key={`chips-${q.id}-${s.index}`} className="reply-chips" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              {q.choices.map((c, i) => {
                const tried = s.tried.includes(i)
                return (
                  <button key={i} className={`reply-chip ${tried ? 'tried' : ''} ${preview === i ? 'hint' : ''}`} onClick={() => runner.tap(i)} disabled={!active || tried}>
                    {c.text[lang]}
                  </button>
                )
              })}
            </motion.div>
          ) : q && q.kind !== 'mcq' && s.tapMode && active && !s.settled ? (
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
          ) : null}
        </div>
      </section>

      <footer className="dock">
        <button className="round-btn big" onClick={() => runner.repeat()} disabled={!active || s.tapMode} aria-label={t.repeat} title={t.repeat}>
          <Repeat size={22} />
        </button>
        <TalkButton s={s} runner={runner} label={s.tapMode ? t.repeat : t.status[listening ? 'listening' : s.phase === 'paused' || s.phase === 'error' ? 'paused' : thinking ? 'thinking' : 'speaking']} />
        <button className="round-btn big" onClick={() => runner.skip()} disabled={!active || !!s.step} aria-label={t.skip} title={t.skip}>
          <Skip size={22} />
        </button>
      </footer>
    </div>
  )
}

function Tiles({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="tiles" role="group" aria-label={label}>
      {children}
    </div>
  )
}

/** Little sound waves on the Acharya's side of the screen while the child speaks. */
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
 * open; tapping it then means "I'm done". While the Acharya talks, tapping lets the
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
