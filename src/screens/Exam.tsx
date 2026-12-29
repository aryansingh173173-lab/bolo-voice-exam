import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { motion, useAnimationFrame } from 'motion/react'
import { GRADES, type Lang } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import type { ExamRunner, RunnerState, TestClock } from '../lib/runner'
import { evaluate } from '../voice/match'
import { matchGrade, matchSubject, SUBJECT_ORDER } from '../voice/choose'
import { AcharyaStage, type Mood } from '../components/Acharya'
import { Scroll } from '../components/Scroll'
import { ACHARYA, MEET, faceOf, teacherOf } from '../content/acharyas'
import { loadPicture } from '../lib/pictures'
import { Check, Close, Mic, Repeat, Skip, SubjectIcon, Timer } from '../components/Icons'

const GRADE_HUES = ['#FF7A59', '#FFB020', '#3DBE6B', '#2FA4E7', '#9B6BFF']

/**
 * The talk screen: the Acharya in their own world fills the whole screen, the picture slowly
 * drawing nearer, and the conversation is written on an old scroll lying over it (components/
 * Scroll.tsx), their lines as they say them and the child's own words. Mahacharya Ji asks the class and
 * the subject (the balloons and tiles are there to touch, never read out), then the
 * scene turns to the subject's Acharya. No question card: the questions are asked aloud
 * and answered aloud; the choices appear only to tap (no microphone) or after a clue.
 * The big button in the middle of the bottom bar is the only control a child needs.
 *
 * In a test the Acharya changes with each question's subject, the bar shows the question
 * number and the child's clock (it runs only on their turn), a ring round the big button
 * shows this question's time, and nothing on screen says right or wrong.
 */
export function Exam({ runner, lang, onExit, onDone }: { runner: ExamRunner; lang: Lang; onExit: () => void; onDone: () => void }) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const q = s.question
  const test = runner.testing
  const hue = s.subject ? hueOf(s.subject) : '#FF8A3D'
  const [typed, setTyped] = useState('')

  useEffect(() => {
    if (s.phase === 'done') onDone()
  }, [s.phase, onDone])
  useEffect(() => setTyped(''), [s.index, s.step])
  // Fetch the next Acharya's world while Mahacharya Ji is still handing over (a test: all five, up front).
  useEffect(() => {
    if (test) for (const a of MEET) loadPicture(a.id)
  }, [test])
  useEffect(() => {
    if (s.subject && !test) loadPicture(teacherOf(s.subject).id)
  }, [s.subject, test])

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

  // Looking at something else (another tab, or another window on a computer) stops the talk;
  // coming back goes on with the same question (runner.ts `away`, `back`).
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const mouse = matchMedia('(pointer: fine)').matches
    // While the browser is asking "allow the microphone?", its box has the focus: that isn't leaving.
    let asking = false
    void navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((p) => {
        asking = p.state === 'prompt'
        p.onchange = () => (asking = p.state === 'prompt')
      })
      .catch(() => {})
    const micTurn = () => runner.getState().phase === 'listening' && !runner.getState().tapMode
    const later = (fn: () => void, ms: number) => {
      clearTimeout(timer)
      timer = setTimeout(fn, ms)
    }
    const onVisible = () => {
      if (document.visibilityState === 'hidden') {
        clearTimeout(timer)
        runner.away()
      } else later(() => (document.hasFocus() || !mouse) && runner.back(), 300)
    }
    const onBlur = () => mouse && later(() => !document.hasFocus() && !(asking && micTurn()) && runner.away(), 1000)
    const onFocus = () => {
      clearTimeout(timer)
      runner.back()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
    }
  }, [runner])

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
      else if ((e.key === 's' || e.key === 'S') && (!s.step || s.step === 'about')) runner.skip()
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
    <div className={`room ${s.step === 'grade' || s.step === 'subject' ? 'choosing' : chips ? 'offering' : ''} ${test ? 'testing' : ''}`} style={{ ['--hue' as string]: hue }}>
      <AcharyaStage who={s.who} mood={lead} level={(now) => runner.level(now)} title={ACHARYA[s.who].name[lang]}>
        {listening && <Ears level={(now) => runner.level(now)} />}
      </AcharyaStage>

      <header className="room-bar">
        <button className="round-btn" onClick={onExit} aria-label={t.home}>
          <Close size={20} />
        </button>
        <div className="chips">
          {s.grade !== null && !(test && s.subject) && (
            <motion.span className="chip" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              {t.classN(num(s.grade, lang))}
            </motion.span>
          )}
          {s.subject && (
            <motion.span key={test ? s.index : 'subj'} className="chip subj" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <SubjectIcon subject={s.subject} size={16} />
              {SUBJECT_TEXT[s.subject][lang].name}
            </motion.span>
          )}
        </div>
        {test ? (
          s.clock && <TestTime clock={s.clock} at={q ? s.index + 1 : 0} of={runner.total} lang={lang} />
        ) : (
          <div className="dots" aria-label={runner.total ? t.qOf(num(s.index + 1, lang), num(runner.total, lang)) : undefined}>
            {Array.from({ length: runner.total }, (_, i) => {
              const r = s.results[i]
              const cls = r ? (r.verdict === 'correct' ? 'ok' : r.verdict === 'helped' ? 'help' : 'no') : i === s.index && q ? 'now' : ''
              return <i key={i} className={cls} />
            })}
          </div>
        )}
      </header>

      <section className="talk">
        <Scroll turns={s.turns} live={listening ? s.interim : ''} thinking={thinking ? t.status.thinking : null} said={() => runner.said()}>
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
                    disabled={!listening}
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
                    disabled={!listening}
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
                    <button key={i} className={`reply-chip ${tried ? 'tried' : ''} ${preview === i ? 'hint' : ''}`} onClick={() => runner.tap(i)} disabled={!listening || tried}>
                      {c.text[lang]}
                    </button>
                  )
                })}
              </motion.div>
            ) : (s.step === 'about' || (q && q.kind !== 'mcq' && !s.settled)) && s.tapMode && active ? (
              // Tapping (no microphone): type the answer, or in the opening, your name, age, home…
              <form className="answerbox" onSubmit={(e) => {
                e.preventDefault()
                if (!listening) return // the Acharya is still talking: what is typed stays
                runner.type(typed)
                setTyped('')
              }}>
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  inputMode={q?.kind === 'number' ? 'numeric' : 'text'}
                  placeholder={t.typeHere}
                  aria-label={t.typeHere}
                  autoFocus
                />
                <button className="soft-btn strong" type="submit" disabled={!listening}>
                  {t.submit}
                </button>
              </form>
            ) : null}
          </div>
        </Scroll>
      </section>

      <footer className="dock">
        <button className="round-btn big" onClick={() => runner.repeat()} disabled={!listening || s.tapMode} aria-label={t.repeat} title={t.repeat}>
          <Repeat size={22} />
        </button>
        <TalkButton s={s} runner={runner} label={s.tapMode ? (s.phase === 'paused' ? t.status.carryOn : t.repeat) : t.status[listening ? 'listening' : s.phase === 'paused' || s.phase === 'error' ? 'paused' : thinking ? 'thinking' : 'speaking']} />
        <button className="round-btn big" onClick={() => runner.skip()} disabled={!listening || (!!s.step && s.step !== 'about')} aria-label={t.skip} title={t.skip}>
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
 * open; tapping it then means "I'm done". While an Acharya talks it is off, so a tap
 * can't cut them short. When paused, tapping opens the mic again.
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
  const onClick = () => (s.tapMode && s.phase !== 'paused' ? runner.repeat() : runner.talk())
  const full = runner.times?.question
  return (
    <div className="talk-wrap">
      {s.clock && full && s.question && !s.settled && <QuestionTime clock={s.clock} full={full} />}
      <motion.button ref={ref} className={`talk-btn dock-talk ${state}`} onClick={onClick} aria-label={label} whileTap={{ scale: 0.92 }} disabled={s.phase !== 'listening' && s.phase !== 'paused' && s.phase !== 'error'}>
        <i className="ring r1" />
        <i className="ring r2" />
        {state === 'tap' ? <Repeat size={34} /> : state === 'on' && s.interim ? <Check size={38} /> : <Mic size={38} />}
      </motion.button>
      <span className="talk-label">{label}</span>
    </div>
  )
}

/** Time left, ms: the clock's own, less what has run since it started. */
const leftOf = (ms: number, clock: TestClock, now: number) => Math.max(0, ms - (clock.since === null ? 0 : now - clock.since))

/** 5:07, in Bengali digits for Bengali. */
function mmss(ms: number, lang: Lang) {
  const sec = Math.ceil(ms / 1000)
  return `${num(Math.floor(sec / 60), lang)}:${num(sec % 60, lang).padStart(2, num(0, lang))}`
}

/** The test's bar: which question, and the child's answering time left (ticking only on their turn). */
function TestTime({ clock, at, of, lang }: { clock: TestClock; at: number; of: number; lang: Lang }) {
  const t = UI_TEXT[lang]
  const box = useRef<HTMLDivElement>(null)
  const txt = useRef<HTMLSpanElement>(null)
  useAnimationFrame(() => {
    const left = leftOf(clock.total, clock, performance.now())
    const v = mmss(left, lang)
    if (txt.current && txt.current.textContent !== v) txt.current.textContent = v
    box.current?.classList.toggle('low', left < 60_000)
  })
  return (
    <div ref={box} className={`test-time ${clock.since !== null ? 'on' : ''}`}>
      {at > 0 && <span className="qn" aria-label={t.qOf(num(at, lang), num(of, lang))}>{t.qShort(num(at, lang), num(of, lang))}</span>}
      <span className="tm" role="timer" aria-label={t.timeLeft}>
        <Timer size={16} />
        <span ref={txt}>{mmss(clock.total, lang)}</span>
      </span>
    </div>
  )
}

/** A ring round the big button: this question's time, emptying while it is the child's turn. */
function QuestionTime({ clock, full }: { clock: TestClock; full: number }) {
  const arc = useRef<SVGCircleElement>(null)
  const R = 54
  const C = 2 * Math.PI * R
  useAnimationFrame(() => {
    const now = performance.now()
    const left = Math.min(leftOf(clock.question, clock, now), leftOf(clock.total, clock, now))
    const el = arc.current
    if (!el) return
    el.style.strokeDashoffset = String(C * (1 - left / full))
    el.classList.toggle('low', left < 10_000)
  })
  return (
    <svg className={`qtime ${clock.since !== null ? 'on' : ''}`} viewBox="0 0 120 120" aria-hidden="true">
      <circle className="track" cx="60" cy="60" r={R} />
      <circle ref={arc} className="arc" cx="60" cy="60" r={R} strokeDasharray={C} />
    </svg>
  )
}
