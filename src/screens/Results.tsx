import { useEffect, useState, useSyncExternalStore } from 'react'
import { animate, motion } from 'motion/react'
import type { Lang } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num, praiseLevel } from '../lib/i18n'
import type { ExamRunner } from '../lib/runner'
import { Agent } from '../components/Agent'
import { Nav } from '../components/Nav'
import { Check, Cross, Repeat } from '../components/Icons'
import type { QuizConfig } from './Setup'

export function Results({
  runner,
  lang,
  onLang,
  cfg,
  onAgain,
  onAnother,
  onHome,
}: {
  runner: ExamRunner
  lang: Lang
  onLang: (l: Lang) => void
  cfg: QuizConfig
  onAgain: () => void
  onAnother: () => void
  onHome: () => void
}) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const hue = hueOf(cfg.subject)
  const total = runner.total
  const correct = s.results.filter((r) => r?.verdict === 'correct').length
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const c = animate(0, correct, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => setShown(Math.round(v)) })
    return () => c.stop()
  }, [correct])

  return (
    <div className="page" style={{ ['--hue' as string]: hue }}>
      <Nav lang={lang} onLang={onLang} onHome={onHome} />
      <main className="results">
        <Agent hue={hue} state={correct >= Math.ceil(total * 0.6) ? 'correct' : 'idle'} level={(now) => runner.level(now)} size={240} />
        <p className="label" style={{ margin: 0 }}>
          {SUBJECT_TEXT[cfg.subject][lang].name}, {t.classN(num(cfg.grade, lang))}
        </p>
        <p className="score" aria-label={t.scoreOf(num(correct, lang), num(total, lang))}>
          {num(shown, lang)}
          <small>/{num(total, lang)}</small>
        </p>
        <p className="praise">{t.praise[praiseLevel(correct, total)]}</p>
        <div className="actions">
          <button className="primary" onClick={onAgain}>
            <Repeat size={16} /> {t.playAgain}
          </button>
          <button className="secondary" onClick={onAnother}>{t.another}</button>
        </div>

        <ol className="review" aria-label={t.review}>
          {s.results.map((r, i) => {
            if (!r) return null
            const q = r.question
            const ans = q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? num(q.answer, lang) : q.display[lang]
            const said = q.kind === 'mcq' && r.picked !== null ? q.choices[r.picked].text[lang] : r.heard
            return (
              <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
                <span className={`mk ${r.verdict === 'correct' ? 'ok' : 'no'}`} aria-label={t.status[r.verdict]}>
                  {r.verdict === 'correct' ? <Check /> : <Cross />}
                </span>
                <div>
                  <p className="q">{q.prompt[lang]}</p>
                  <p className="a">
                    {r.verdict === 'correct' ? (
                      <b>{ans}</b>
                    ) : (
                      <>
                        {t.answer}: <b>{ans}</b>
                        <span>{said ? `${t.heard}: “${said}”` : t.notAnswered}</span>
                      </>
                    )}
                    {q.explain && (
                      <span className="why">
                        {t.why}: {q.explain[lang]}
                      </span>
                    )}
                  </p>
                </div>
              </motion.li>
            )
          })}
        </ol>
      </main>
    </div>
  )
}
