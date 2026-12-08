import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Grade, Lang, SubjectId } from '../content/types'
import { GRADES } from '../content/types'
import { QUIZ_LENGTH, SUBJECTS, hueOf } from '../content/session'
import { LANG_NAMES, SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import { loadBest, type Mode } from '../lib/runner'
import { Nav } from '../components/Nav'
import { SubjectArt, SubjectIcon } from '../components/SubjectArt'
import { useLangPicker } from '../components/LangPicker'
import { Back, Book, Check, Globe, Mic, Timer } from '../components/Icons'
import type { Speaker } from '../voice/speaker'

export interface QuizConfig {
  grade: Grade
  subject: SubjectId
  mode: Mode
}

const ORDER: SubjectId[] = ['maths', 'physics', 'chemistry', 'biology', 'gk']
const spring = { type: 'spring', stiffness: 520, damping: 40 } as const

export function Setup({
  lang,
  onLang,
  cfg,
  onCfg,
  onBack,
  onGo,
  speaker,
  canListen,
  blocked,
}: {
  lang: Lang
  onLang: (l: Lang) => void
  cfg: QuizConfig
  onCfg: (c: QuizConfig) => void
  onBack: () => void
  onGo: () => void
  speaker: Speaker
  canListen: boolean
  blocked: boolean
}) {
  const t = UI_TEXT[lang]
  const best = loadBest()
  const openLang = useLangPicker()
  const [hasVoice, setHasVoice] = useState(() => speaker.hasVoice(lang))
  useEffect(() => {
    const check = () => setHasVoice(speaker.hasVoice(lang))
    check()
    const id = setTimeout(check, 1200)
    window.speechSynthesis?.addEventListener?.('voiceschanged', check)
    return () => {
      clearTimeout(id)
      window.speechSynthesis?.removeEventListener?.('voiceschanged', check)
    }
  }, [lang, speaker])

  const hue = hueOf(cfg.subject)
  const subjectName = SUBJECT_TEXT[cfg.subject][lang].name

  return (
    <div className="page setup-page" style={{ ['--hue' as string]: hue }}>
      <div className="setup-wash" aria-hidden="true" />
      <Nav lang={lang} onLang={onLang} onHome={onBack} />
      <main className="setup">
        <div>
          <button className="back" onClick={onBack}>
            <Back size={16} /> {t.back}
          </button>
          <h1 className="h1">{t.setupTitle}</h1>

          <section className="step">
            <h2 className="step-title" id="lbl-grade">
              <span className="step-n">{num(1, lang)}</span>
              {t.stepClass}
            </h2>
            <div className="grades" role="radiogroup" aria-labelledby="lbl-grade">
              {GRADES.map((g) => (
                <button key={g} className="grade" role="radio" aria-checked={cfg.grade === g} aria-label={t.classN(num(g, lang))} onClick={() => onCfg({ ...cfg, grade: g })}>
                  {cfg.grade === g && <motion.i className="fill" layoutId="grade-fill" transition={spring} />}
                  <span className="g-label">{t.classLabel}</span>
                  <span className="g-num">{num(g, lang)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="step">
            <h2 className="step-title" id="lbl-subject">
              <span className="step-n">{num(2, lang)}</span>
              {t.stepSubject}
            </h2>
            <div className="subjects" role="radiogroup" aria-labelledby="lbl-subject">
              {ORDER.map((id) => {
                const b = best[`${id}-${cfg.grade}`]
                const on = cfg.subject === id
                return (
                  <motion.button
                    key={id}
                    className="subject"
                    role="radio"
                    aria-checked={on}
                    style={{ ['--c' as string]: SUBJECTS.find((s) => s.id === id)!.hue }}
                    onClick={() => onCfg({ ...cfg, subject: id })}
                    whileTap={{ scale: 0.98 }}
                  >
                    {on && <motion.i className="bar" layoutId="subject-bar" transition={spring} />}
                    <span className="ic">
                      <SubjectIcon subject={id} size={22} />
                    </span>
                    <span className="txt">
                      <span className="nm">{SUBJECT_TEXT[id][lang].name}</span>
                      <span className="tp">{SUBJECT_TEXT[id][lang].topics}</span>
                    </span>
                    {b !== undefined && <span className="best">{t.best(`${num(b, lang)}/${num(QUIZ_LENGTH, lang)}`)}</span>}
                    <span className="tick" aria-hidden="true">
                      {on && <Check size={13} />}
                    </span>
                  </motion.button>
                )
              })}
            </div>
          </section>

          <section className="step">
            <h2 className="step-title" id="lbl-mode">
              <span className="step-n">{num(3, lang)}</span>
              {t.stepMode}
            </h2>
            <div className="modes" role="radiogroup" aria-labelledby="lbl-mode">
              {(['practice', 'test'] as Mode[]).map((m) => {
                const Icon = m === 'practice' ? Book : Timer
                return (
                  <button key={m} className="mode" role="radio" aria-checked={cfg.mode === m} onClick={() => onCfg({ ...cfg, mode: m })}>
                    {cfg.mode === m && <motion.i className="fill" layoutId="mode-fill" transition={spring} />}
                    <span className="m-ic">
                      <Icon size={20} />
                    </span>
                    <span className="m-txt">
                      <span className="m-nm">{m === 'practice' ? t.practice : t.test}</span>
                      <span className="m-hint">{m === 'practice' ? t.practiceHint : t.testHint}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <div className="go-row">
            <button className="primary go-btn" onClick={onGo}>
              <Mic size={20} />
              {t.go}
            </button>
            <p className="note">{t.goHint(num(QUIZ_LENGTH, lang))}</p>
          </div>
          {!canListen && <p className="warn">{blocked ? t.micBlocked : t.noListen}</p>}
          {canListen && !hasVoice && <p className="warn">{t.noVoice(LANG_NAMES[lang].long)}</p>}
        </div>

        <aside className="preview" aria-label={subjectName}>
          <div className="pv-art">
            <AnimatePresence mode="wait">
              <motion.div key={cfg.subject} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.28 }}>
                <SubjectArt subject={cfg.subject} hue={hue} size={300} />
              </motion.div>
            </AnimatePresence>
          </div>
          <p className="pv-kicker">{t.yourQuiz}</p>
          <p className="pv-title">{subjectName}</p>
          <p className="say">{SUBJECT_TEXT[cfg.subject][lang].topics}</p>
          <div className="pv-chips">
            <span className="chip">{t.classN(num(cfg.grade, lang))}</span>
            <span className="chip">{cfg.mode === 'practice' ? t.practice : t.test}</span>
            <span className="chip">{t.questionsN(num(QUIZ_LENGTH, lang))}</span>
          </div>
          <button className="pv-lang" onClick={openLang}>
            <Globe size={16} />
            <span>
              {t.langLabel}: <b lang={lang}>{LANG_NAMES[lang].long}</b>
            </span>
            <span className="pv-change">{t.langChange}</span>
          </button>
        </aside>
      </main>
    </div>
  )
}
