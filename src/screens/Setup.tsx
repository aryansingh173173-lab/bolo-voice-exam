import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import type { Grade, Lang, SubjectId } from '../content/types'
import { GRADES } from '../content/types'
import { QUIZ_LENGTH, SUBJECTS, hueOf } from '../content/session'
import { LANG_NAMES, SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import { loadBest, type Mode } from '../lib/runner'
import { Nav } from '../components/Nav'
import { Agent } from '../components/Agent'
import { Back, Mic } from '../components/Icons'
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
    <div className="page" style={{ ['--hue' as string]: hue }}>
      <Nav lang={lang} onLang={onLang} onHome={onBack} />
      <main className="setup">
        <div>
          <button className="back" onClick={onBack}>
            <Back size={16} /> {t.back}
          </button>
          <h1 className="h1">{t.setupTitle}</h1>

          <div className="field">
            <div className="label" id="lbl-grade">{t.classLabel}</div>
            <div className="grades" role="radiogroup" aria-labelledby="lbl-grade">
              {GRADES.map((g) => (
                <button key={g} className="grade" role="radio" aria-checked={cfg.grade === g} aria-label={t.classN(num(g, lang))} onClick={() => onCfg({ ...cfg, grade: g })}>
                  {cfg.grade === g && <motion.i className="fill" layoutId="grade-fill" transition={spring} />}
                  <span>{num(g, lang)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <div className="label" id="lbl-subject">{t.subjectLabel}</div>
            <div className="subjects" role="radiogroup" aria-labelledby="lbl-subject">
              {ORDER.map((id) => {
                const b = best[`${id}-${cfg.grade}`]
                return (
                  <button
                    key={id}
                    className="subject"
                    role="radio"
                    aria-checked={cfg.subject === id}
                    style={{ ['--c' as string]: SUBJECTS.find((s) => s.id === id)!.hue }}
                    onClick={() => onCfg({ ...cfg, subject: id })}
                  >
                    {cfg.subject === id && <motion.i className="bar" layoutId="subject-bar" transition={spring} />}
                    <i className="sw" />
                    <span>
                      <span className="nm">{SUBJECT_TEXT[id][lang].name}</span>
                      <span className="tp">{SUBJECT_TEXT[id][lang].topics}</span>
                    </span>
                    <span className="best">{b !== undefined ? t.best(`${num(b, lang)}/${num(QUIZ_LENGTH, lang)}`) : ''}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="field">
            <div className="label" id="lbl-mode">{t.modeLabel}</div>
            <div className="modes" role="radiogroup" aria-labelledby="lbl-mode">
              {(['practice', 'test'] as Mode[]).map((m) => (
                <button key={m} className="mode" role="radio" aria-checked={cfg.mode === m} onClick={() => onCfg({ ...cfg, mode: m })}>
                  {cfg.mode === m && <motion.i className="fill" layoutId="mode-fill" transition={spring} />}
                  <span>{m === 'practice' ? t.practice : t.test}</span>
                </button>
              ))}
            </div>
            <p className="hint">{cfg.mode === 'practice' ? t.practiceHint : t.testHint}</p>
          </div>

          <div className="go-row">
            <button className="primary" onClick={onGo}>
              <Mic size={18} />
              {t.go}
            </button>
            <p className="note">{t.goHint(num(QUIZ_LENGTH, lang))}</p>
          </div>
          {!canListen && <p className="warn">{blocked ? t.micBlocked : t.noListen}</p>}
          {canListen && !hasVoice && <p className="warn">{t.noVoice(LANG_NAMES[lang].long)}</p>}
        </div>

        <aside className="preview" aria-label={subjectName}>
          <Agent hue={hue} state="idle" size={300} />
          <p className="who">
            {t.classN(num(cfg.grade, lang))}, {subjectName}
          </p>
          <p className="say">{SUBJECT_TEXT[cfg.subject][lang].topics}</p>
        </aside>
      </main>
    </div>
  )
}
