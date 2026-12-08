import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Lang } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import type { ExamRunner } from '../lib/runner'
import { evaluate } from '../voice/match'
import { Agent, type AgentState } from '../components/Agent'
import { Close, Done, Pause, Play, Repeat, Skip } from '../components/Icons'
import type { QuizConfig } from './Setup'

export function Exam({
  runner,
  lang,
  cfg,
  onExit,
  onDone,
}: {
  runner: ExamRunner
  lang: Lang
  cfg: QuizConfig
  onExit: () => void
  onDone: () => void
}) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const hue = hueOf(cfg.subject)
  const q = s.question
  const practice = cfg.mode === 'practice'
  const [typed, setTyped] = useState('')
  const revealRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (s.phase === 'done') onDone()
  }, [s.phase, onDone])
  useEffect(() => {
    setTyped('')
    stageRef.current?.scrollTo({ top: 0 }) // each new question starts at the top on small phones
  }, [s.index])
  // On small phones the explanation can land below the fold: scroll it into view once it has laid out.
  useEffect(() => {
    if (s.phase !== 'feedback' || !practice) return
    const id = setTimeout(() => {
      const box = stageRef.current
      const el = revealRef.current
      if (!box || !el) return
      const over = el.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 12
      if (over > 0) box.scrollBy({ top: over, behavior: 'smooth' })
    }, 350)
    return () => clearTimeout(id)
  }, [s.phase, practice])

  // Keep the phone screen on while the child is answering (it would dim between questions otherwise).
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

  // Keyboard: 1–4 pick, R repeat, S skip, space pause/resume.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (/^[1-4]$/.test(e.key) && q?.kind === 'mcq' && Number(e.key) <= q.choices.length) runner.tap(Number(e.key) - 1)
      else if (e.key === 'r' || e.key === 'R') runner.repeat()
      else if (e.key === 's' || e.key === 'S') runner.skip()
      else if (e.key === ' ') {
        e.preventDefault()
        if (s.phase === 'paused') runner.resume()
        else runner.pause()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [runner, q, s.phase])

  const agentState: AgentState =
    s.phase === 'listening'
      ? 'listening'
      : s.phase === 'feedback' && practice && s.verdict === 'correct'
        ? 'correct'
        : s.phase === 'feedback' && practice && s.verdict !== 'correct'
          ? 'wrong'
          : s.phase === 'paused' || s.phase === 'error'
            ? 'paused'
            : 'speaking'

  // While the child is talking, light up the option they seem to be saying.
  const preview = useMemo(() => {
    if (s.phase !== 'listening' || !s.interim || q?.kind !== 'mcq') return null
    const ev = evaluate(q, [s.interim], lang)
    return ev.type === 'answer' ? ev.picked : null
  }, [s.phase, s.interim, q, lang])

  const status =
    s.phase === 'listening' ? t.status.listening
      : s.phase === 'feedback' ? (practice ? t.status[s.verdict ?? 'skipped'] : t.status.thinking)
        : s.phase === 'paused' ? t.status.paused
          : s.phase === 'intro' ? t.status.intro
            : t.status.speaking

  const answerText = q
    ? q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? num(q.answer, lang) : q.display[lang]
    : ''
  const showReveal = practice && s.phase === 'feedback'
  const active = s.phase === 'speaking' || s.phase === 'listening'

  return (
    <div className="room" style={{ ['--hue' as string]: hue }}>
      <div className="topbar">
        <button className="exit" onClick={onExit}>
          <Close size={16} /> {t.exit}
        </button>
        <div className="where">
          <b>{SUBJECT_TEXT[cfg.subject][lang].name}</b>&nbsp;&nbsp;{t.classN(num(cfg.grade, lang))}
        </div>
        <div className="progress" aria-label={t.qOf(num(s.index + 1, lang), num(runner.total, lang))}>
          {Array.from({ length: runner.total }, (_, i) => {
            const r = s.results[i]
            const fill = r ? (practice ? (r.verdict === 'correct' ? hue : 'rgba(255,255,255,.35)') : 'rgba(255,255,255,.6)') : i === s.index && s.phase !== 'intro' ? 'rgba(255,255,255,.25)' : 'transparent'
            return (
              <span className="seg" key={i}>
                <motion.i initial={false} animate={{ backgroundColor: fill, scaleX: r || i === s.index ? 1 : 0 }} style={{ originX: 0 }} transition={{ duration: 0.4 }} />
              </span>
            )
          })}
        </div>
      </div>

      <main className="stagebox" ref={stageRef}>
        <Agent hue={hue} state={agentState} level={(now) => runner.level(now)} size={360} />
        <div className={`status ${s.phase === 'listening' ? 'listening' : ''} ${s.phase === 'feedback' && practice && s.verdict === 'correct' ? 'correct' : ''}`} role="status" aria-live="polite">
          <i className="live" />
          {status}
        </div>

        {s.phase === 'error' && s.error ? (
          <div className="errorbox">
            <p>{t.errors[s.error]}</p>
            <div className="row">
              {s.error !== 'unsupported' && <button className="secondary" onClick={() => runner.resume()}>{t.tryAgain}</button>}
              <button className="secondary" onClick={() => runner.useTaps()}>{t.tapInstead}</button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {q && s.phase !== 'intro' ? (
              <motion.div
                key={q.id + s.index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
                style={{ display: 'grid', justifyItems: 'center', gap: 6, width: '100%' }}
              >
                <p className="qnum">{t.qOf(num(s.index + 1, lang), num(runner.total, lang))}</p>
                <h1 className="question">{q.prompt[lang]}</h1>

                {q.kind === 'mcq' && (
                  <div className="options">
                    {q.choices.map((c, i) => {
                      const fb = s.phase === 'feedback'
                      let cls = 'option'
                      if (fb && practice) {
                        if (i === q.answer) cls += ' right'
                        else if (i === s.picked) cls += ' wrongpick'
                        else cls += ' faded'
                      } else if (fb && i === s.picked) cls += ' picked'
                      else if (preview === i) cls += ' picked'
                      return (
                        <motion.button
                          key={i}
                          className={cls}
                          onClick={() => runner.tap(i)}
                          disabled={!active}
                          layout
                          animate={fb && practice && i === q.answer ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                          transition={{ duration: 0.4 }}
                        >
                          <span className="n">{num(i + 1, lang)}</span>
                          {c.text[lang]}
                        </motion.button>
                      )
                    })}
                  </div>
                )}

                {q.kind === 'mcq' && s.phase === 'listening' && !s.tapMode && <p className="kindhint">{t.sayOption}</p>}
                {q.kind !== 'mcq' && !s.tapMode && <p className="kindhint">{q.kind === 'number' ? t.sayNumber : t.sayWord}</p>}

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
                    <button className="ctrl main" type="submit">{t.submit}</button>
                  </form>
                )}

                <div className="heard" aria-live="polite">
                  {s.phase === 'listening' && s.interim ? (
                    <q>{s.interim}</q>
                  ) : s.heard ? (
                    <>
                      <span className="k">{t.youSaid}</span>
                      <q>{s.heard}</q>
                    </>
                  ) : null}
                </div>

                {showReveal && (
                  <motion.div
                    ref={revealRef}
                    className={`reveal ${s.verdict === 'correct' ? 'ok' : ''}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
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
            ) : (
              <motion.p key="caption" className="question" style={{ fontSize: 'clamp(20px,2.6vw,28px)', color: 'var(--muted)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {s.caption}
              </motion.p>
            )}
          </AnimatePresence>
        )}

        {q && s.phase !== 'intro' && s.phase !== 'error' && (
          <p className="caption">{s.phase === 'feedback' && practice ? '' : s.caption}</p>
        )}
      </main>

      <div className="controls">
        <button className="ctrl" onClick={() => runner.repeat()} disabled={!active}>
          <Repeat size={16} /> {t.repeat}
        </button>
        {s.phase === 'paused' ? (
          <button className="ctrl main" onClick={() => runner.resume()}>
            <Play size={16} /> {t.resume}
          </button>
        ) : s.phase === 'listening' && s.interim ? (
          <button className="ctrl main" onClick={() => runner.doneSpeaking()}>
            <Done size={16} /> {t.doneSpeaking}
          </button>
        ) : (
          <button className="ctrl" onClick={() => runner.pause()} disabled={s.phase === 'error'}>
            <Pause size={16} /> {t.pause}
          </button>
        )}
        <button className="ctrl" onClick={() => runner.skip()} disabled={!active}>
          <Skip size={16} /> {t.skip}
        </button>
      </div>
    </div>
  )
}
