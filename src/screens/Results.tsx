import { useSyncExternalStore } from 'react'
import { motion } from 'motion/react'
import type { Lang, QuestionResult } from '../content/types'
import { hueOf } from '../content/session'
import { SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import type { ExamRunner } from '../lib/runner'
import { SUBJECT_ORDER } from '../voice/choose'
import { AcharyaStage } from '../components/Acharya'
import { teacherOf } from '../content/acharyas'
import { Check, Close, Cross, Mic, SubjectIcon } from '../components/Icons'

const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' }

/**
 * The end is the Acharya's, not a score's: their closing turn (one thing the child got
 * right, one thing to come back to, "shall we talk some more?"), "Tell me more" to carry
 * the same conversation on, and underneath, for a parent to read that evening, the record:
 * what the child said in their own words, question by question, and how it compares with
 * the last talk on this subject.
 */
export function Results({
  runner,
  lang,
  onMore,
  onAnother,
  onHome,
}: {
  runner: ExamRunner
  lang: Lang
  onMore: () => void
  onAnother: () => void
  onHome: () => void
}) {
  const s = useSyncExternalStore(runner.subscribe, runner.getState)
  const t = UI_TEXT[lang]
  const subject = s.subject ?? 'gk'
  const teacher = teacherOf(subject)
  const date = (ms: number) => new Date(ms).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long' })
  const last = s.last
  const thinking = !s.closing

  return (
    <div className="results-page" style={{ ['--hue' as string]: hueOf(subject) }}>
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
        <div className="end-stage">
          <AcharyaStage who={teacher.id} level={(now) => runner.level(now)} title={teacher.name[lang]} />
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

        <div className="actions">
          <motion.button className="soft-btn strong big" onClick={onMore} whileTap={{ scale: 0.95 }}>
            <Mic size={22} /> {t.tellMore}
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

        <section className="record" aria-labelledby="record-h">
          <h2 id="record-h">{t.record}</h2>
          <p className="rnote">{t.recordNote}</p>
          {last && (
            <div className="lasttime">
              <b>{t.lastTime(date(last.at))}</b>
              <span className="topics">
                {last.items.map((i) => (
                  <span key={i.id} className={`topic ${i.verdict === 'correct' ? 'ok' : i.verdict === 'helped' ? 'help' : 'no'}`}>
                    {i.verdict === 'correct' || i.verdict === 'helped' ? <Check size={13} /> : <Cross size={12} />}
                    {i.topic}
                  </span>
                ))}
              </span>
            </div>
          )}
          <ol className="review">
            {s.results.map((r, i) => r && <Item key={i} r={r} lang={lang} came={s.carried.includes(r.question.id)} delay={0.3 + i * 0.06} />)}
          </ol>
        </section>
      </main>
    </div>
  )
}

function Item({ r, lang, came, delay }: { r: QuestionResult; lang: Lang; came: boolean; delay: number }) {
  const t = UI_TEXT[lang]
  const q = r.question
  const ans = q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? num(q.answer, lang) : q.display[lang]
  const good = r.verdict === 'correct' || r.verdict === 'helped'
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <span className={`mk ${r.verdict === 'correct' ? 'ok' : r.verdict === 'helped' ? 'help' : 'no'}`} aria-label={t.status[r.verdict]} title={t.status[r.verdict]}>
        {good ? <Check size={16} /> : <Cross size={14} />}
      </span>
      <div>
        {came && <span className="came">{t.cameBack}</span>}
        <p className="q">{q.talk?.ask?.[lang] ?? q.prompt[lang]}</p>
        <p className="a">
          <span>
            {t.youSaid}: <b className="said">{r.heard ? `“${r.heard}”` : t.notAnswered}</b>
            {r.verdict === 'helped' && <em> · {t.status.helped}</em>}
          </span>
          {r.follow && (
            <span className="fu">
              {r.follow} {r.reply ? <b className="said">“{r.reply}”</b> : null}
            </span>
          )}
          {!good && (
            <span>
              {t.answer}: <b>{ans}</b>
            </span>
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
}
