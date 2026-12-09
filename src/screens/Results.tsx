import { useSyncExternalStore } from 'react'
import { motion } from 'motion/react'
import type { Lang } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num, praiseLevel } from '../lib/i18n'
import type { ExamRunner } from '../lib/runner'
import { SUBJECT_ORDER } from '../voice/choose'
import { Acharya } from '../components/Acharya'
import { teacherOf } from '../content/acharyas'
import { Check, Close, Cross, Repeat, Sparkle, Star, SubjectIcon } from '../components/Icons'

/** The end: a star for every right answer, the subject's Acharya pleased, and the answers to look back at. */
export function Results({
  runner,
  lang,
  onAgain,
  onAnother,
  onHome,
}: {
  runner: ExamRunner
  lang: Lang
  onAgain: () => void
  onAnother: () => void
  onHome: () => void
}) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const subject = s.subject ?? 'gk'
  const hue = hueOf(subject)
  const total = runner.total
  const correct = s.results.filter((r) => r?.verdict === 'correct').length
  const good = correct >= Math.ceil(total * 0.6)

  return (
    <div className="results-page" style={{ ['--hue' as string]: hue }}>
      <header className="room-bar">
        <button className="round-btn" onClick={onHome} aria-label={t.home}>
          <Close size={20} />
        </button>
        <div className="chips">
          {s.grade !== null && <span className="chip">{t.classN(num(s.grade, lang))}</span>}
          <span className="chip subj">
            <SubjectIcon subject={subject} size={16} />
            {SUBJECT_TEXT[subject][lang].name}
          </span>
        </div>
        <span />
      </header>

      <main className="results">
        <div className="celebrate">
          {good &&
            [0, 1, 2, 3, 4, 5].map((i) => (
              <motion.span
                key={i}
                className={`spark s${i}`}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0.9] }}
                transition={{ delay: 0.4 + i * 0.12, duration: 0.6 }}
              >
                <Sparkle size={20 + (i % 3) * 6} />
              </motion.span>
            ))}
          <Acharya who={teacherOf(subject).id} mood={good ? 'happy' : 'kind'} level={(now) => runner.level(now)} className="r-lead" title={teacherOf(subject).name[lang]} />
        </div>

        <div className="stars" aria-label={t.scoreOf(num(correct, lang), num(total, lang))}>
          {Array.from({ length: total }, (_, i) => (
            <motion.span
              key={i}
              className={i < correct ? 'on' : ''}
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.3 + i * 0.18, type: 'spring', stiffness: 320, damping: 14 }}
            >
              <Star size={44} filled={i < correct} />
            </motion.span>
          ))}
        </div>
        <p className="score">
          {num(correct, lang)}
          <small>/{num(total, lang)}</small>
        </p>
        <p className="praise">{t.praise[praiseLevel(correct, total)]}</p>

        <div className="actions">
          <motion.button className="soft-btn strong big" onClick={onAgain} whileTap={{ scale: 0.95 }}>
            <Repeat size={22} /> {t.playAgain}
          </motion.button>
          <motion.button className="soft-btn big" onClick={onAnother} whileTap={{ scale: 0.95 }}>
            <span className="mini-subjects" aria-hidden="true">
              {SUBJECT_ORDER.filter((id) => id !== subject)
                .slice(0, 3)
                .map((id) => (
                  <i key={id} style={{ ['--hue' as string]: hueOf(id) }}>
                    <SubjectIcon subject={id} size={14} />
                  </i>
                ))}
            </span>
            {t.otherSubject}
          </motion.button>
        </div>

        <ol className="review" aria-label={t.review}>
          {s.results.map((r, i) => {
            if (!r) return null
            const q = r.question
            const ans = q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? num(q.answer, lang) : q.display[lang]
            const said = q.kind === 'mcq' && r.picked !== null ? q.choices[r.picked].text[lang] : r.heard
            return (
              <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.06 }}>
                <span className={`mk ${r.verdict === 'correct' ? 'ok' : 'no'}`} aria-label={t.status[r.verdict]}>
                  {r.verdict === 'correct' ? <Check size={16} /> : <Cross size={14} />}
                </span>
                <div>
                  <p className="q">{q.prompt[lang]}</p>
                  <p className="a">
                    <span>
                      {t.answer}: <b>{ans}</b>
                    </span>
                    {r.verdict !== 'correct' && <span>{said ? `${t.heard}: “${said}”` : t.notAnswered}</span>}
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
