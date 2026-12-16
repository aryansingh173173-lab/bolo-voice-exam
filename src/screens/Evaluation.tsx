import { useSyncExternalStore, type CSSProperties } from 'react'
import { motion } from 'motion/react'
import type { Lang, Question, QuestionResult } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import type { ExamRunner } from '../lib/runner'
import { scoreTest } from '../lib/evaluate'
import { AcharyaStage } from '../components/Acharya'
import { ACHARYA } from '../content/acharyas'
import { Check, Close, Cross, SubjectIcon, Timer } from '../components/Icons'

const answerOf = (q: Question, lang: Lang) => (q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? num(q.answer, lang) : q.display[lang])
/** Seconds to one decimal place: 7.4. */
const secs = (ms: number, lang: Lang) => num(Math.round(ms / 100) / 10, lang)
/** 3:07, in Bengali digits for Bengali. */
const mmss = (ms: number, lang: Lang) => {
  const s = Math.round(ms / 1000)
  return `${num(Math.floor(s / 60), lang)}:${num(s % 60, lang).padStart(2, num(0, lang))}`
}

/**
 * The end of a test: Mahacharya Ji with his closing line, then the evaluation (Aryan,
 * 16 Dec 2026: "it should show evaluation at the end"): how many right out of how many,
 * how long the child took to answer, by subject, and every question with what the child
 * said and the right answer. Unlike the end of a talk this one has a score: it is a test.
 */
export function Evaluation({ runner, lang, onAgain, onHome }: { runner: ExamRunner; lang: Lang; onAgain: () => void; onHome: () => void }) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const totalMs = runner.times?.total ?? 0
  const paper = runner.paperQuestions
  const e = scoreTest(paper, s.results, totalMs, s.clock?.total ?? 0)
  const thinking = !s.closing
  const n = (x: number) => num(x, lang)
  // Right and wrong always; the rest only when there are some.
  const tiles = (
    [
      [t.rightN, e.right, 'ok'],
      [t.wrongN, e.wrong, 'no'],
      [t.skippedN, e.skipped, 'skip'],
      [t.timeUpN, e.timedOut, 'skip'],
      [t.notReached, e.notReached, 'skip'],
    ] as const
  ).filter(([, v], i) => i < 2 || v > 0)

  return (
    <div className="results-page eval">
      <header className="room-bar">
        <button className="round-btn" onClick={onHome} aria-label={t.home}>
          <Close size={20} />
        </button>
        <div className="chips">
          {s.grade !== null && <span className="chip">{t.classN(n(s.grade))}</span>}
          {s.paper !== null && <span className="chip paper">{t.paperN(n(s.paper))}</span>}
        </div>
        <span />
      </header>

      <main className="results">
        <div className="end-stage">
          <AcharyaStage who="mahacharya" level={(now) => runner.level(now)} title={ACHARYA.mahacharya.name[lang]} />
        </div>
        <motion.p key={s.closing || 'thinking'} className={`closing ${thinking ? 'thinking' : ''}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-live="polite">
          {thinking ? (
            <>
              <i />
              <i />
              <i />
            </>
          ) : (
            s.closing
          )}
        </motion.p>

        <section className="score" aria-label={t.result}>
          <div className="score-ring" style={{ ['--p' as string]: e.percent } as CSSProperties}>
            <b>
              {n(e.right)}
              <small>/{n(e.questions)}</small>
            </b>
            <span>{n(e.percent)}%</span>
          </div>
          <div className="score-side">
            <h2>{t.result}</h2>
            <p className="score-line">{t.outOf(n(e.right), n(e.questions))}</p>
            <div className="score-tiles">
              {tiles.map(([label, v, cls]) => (
                <span key={label} className={`stile ${cls}`}>
                  <b>{n(v)}</b>
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="eval-time">
          <span className="et">
            <Timer size={18} />
            <span>
              {t.answerTime}: <b>{mmss(e.usedMs, lang)}</b> / {mmss(totalMs, lang)}
            </span>
          </span>
          {e.avgMs !== null && (
            <span className="et">
              {t.perAnswer}: <b>{t.secs(secs(e.avgMs, lang))}</b>
            </span>
          )}
          <p className="rnote">
            {s.outOfTime ? `${t.ranOut} ` : ''}
            {t.clockNote}
          </p>
        </section>

        <section className="by-subject" aria-labelledby="bys-h">
          <h2 id="bys-h">{t.bySubject}</h2>
          {e.bySubject.map((b) => (
            <div key={b.subject} className="bys" style={{ ['--hue' as string]: hueOf(b.subject) } as CSSProperties}>
              <i className="bys-icon">
                <SubjectIcon subject={b.subject} size={18} />
              </i>
              <span className="bys-name">{SUBJECT_TEXT[b.subject][lang].name}</span>
              <span className="bys-bar" aria-hidden="true">
                <i style={{ width: `${b.of ? (b.right / b.of) * 100 : 0}%` }} />
              </span>
              <b className="bys-n">
                {n(b.right)}/{n(b.of)}
              </b>
              <span className="bys-t">{b.avgMs !== null ? t.secs(secs(b.avgMs, lang)) : '–'}</span>
            </div>
          ))}
        </section>

        <div className="actions">
          <motion.button className="soft-btn strong big" onClick={onAgain} whileTap={{ scale: 0.95 }}>
            <Timer size={22} /> {t.newTest}
          </motion.button>
          <motion.button className="soft-btn big" onClick={onHome} whileTap={{ scale: 0.95 }}>
            {t.home}
          </motion.button>
        </div>

        <section className="record" aria-labelledby="ans-h">
          <h2 id="ans-h">{t.answers}</h2>
          <ol className="review">
            {paper.map((q, i) => (
              <Item key={i} no={i + 1} q={q} r={s.results[i]} lang={lang} delay={0.2 + i * 0.03} />
            ))}
          </ol>
        </section>
      </main>
    </div>
  )
}

function Item({ no, q, r, lang, delay }: { no: number; q: Question; r: QuestionResult | undefined; lang: Lang; delay: number }) {
  const t = UI_TEXT[lang]
  const ok = r?.verdict === 'correct'
  const mark = !r ? 'skip' : ok ? 'ok' : r.verdict === 'wrong' ? 'no' : 'skip'
  const label = !r ? t.notReached : r.timedOut ? t.timeUpN : r.verdict === 'wrong' ? t.wrongN : r.verdict === 'correct' ? t.rightN : t.skippedN
  return (
    <motion.li className={!r ? 'unreached' : ''} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <span className={`mk ${mark}`} aria-label={label} title={label}>
        {ok ? <Check size={16} /> : r?.verdict === 'wrong' ? <Cross size={14} /> : <b>–</b>}
      </span>
      <div>
        <span className="qmeta" style={q.subject ? ({ ['--hue' as string]: hueOf(q.subject) } as CSSProperties) : undefined}>
          {q.subject && (
            <i>
              <SubjectIcon subject={q.subject} size={12} />
            </i>
          )}
          {num(no, lang)}
          {q.subject && ` · ${SUBJECT_TEXT[q.subject][lang].name}`}
          {r?.answerMs !== undefined && ` · ${t.secs(secs(r.answerMs, lang))}`}
          {!ok && ` · ${label}`}
        </span>
        <p className="q">{q.talk?.ask?.[lang] ?? q.prompt[lang]}</p>
        <p className="a">
          {r && (
            <span>
              {t.youSaid}: <b className={ok ? 'said' : 'missed'}>{r.heard ? `“${r.heard}”` : t.notAnswered}</b>
            </span>
          )}
          {!ok && (
            <span>
              {t.answer}: <b>{answerOf(q, lang)}</b>
            </span>
          )}
          {!ok && q.explain && (
            <span className="why">
              {t.why}: {q.explain[lang]}
            </span>
          )}
        </p>
      </div>
    </motion.li>
  )
}
