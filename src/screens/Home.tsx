import { useEffect, useMemo, useRef, useState } from 'react'
import type { Lang, SubjectId } from '../content/types'
import { SUBJECTS, sampleQuestion } from '../content/session'
import { AGENT, UI_TEXT } from '../lib/i18n'
import { Nav } from '../components/Nav'
import { Speaker as SpeakerIcon, Play } from '../components/Icons'
import type { Speaker } from '../voice/speaker'

const SHORT: Record<SubjectId, Record<Lang, string>> = {
  maths: { en: 'Maths', hi: 'गणित', bn: 'গণিত' },
  physics: { en: 'Physics', hi: 'भौतिकी', bn: 'পদার্থ' },
  chemistry: { en: 'Chemistry', hi: 'रसायन', bn: 'রসায়ন' },
  biology: { en: 'Biology', hi: 'जीव विज्ञान', bn: 'জীববিদ্যা' },
  gk: { en: 'GK', hi: 'सामान्य ज्ञान', bn: 'সাধারণ জ্ঞান' },
}
const TAB_ORDER: SubjectId[] = ['maths', 'physics', 'chemistry', 'biology', 'gk']

export function Home({
  lang,
  onLang,
  onStart,
  speaker,
}: {
  lang: Lang
  onLang: (l: Lang) => void
  onStart: (subject?: SubjectId) => void
  speaker: Speaker
}) {
  const t = UI_TEXT[lang]
  const stage = useRef<HTMLDivElement>(null)
  const gl = useRef<HTMLCanvasElement>(null)
  const fx = useRef<HTMLCanvasElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const how = useRef<HTMLElement>(null)
  const [tab, setTab] = useState<SubjectId>('physics')
  const [swap, setSwap] = useState(false)
  const [shown, setShown] = useState<SubjectId>('physics')
  const [playing, setPlaying] = useState(false)

  // The light show loads after the page is usable (three.js is the heaviest part).
  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    void import('../prism/engine').then(({ startPrism }) => {
      if (cancelled || !stage.current || !gl.current || !fx.current) return
      stop = startPrism({
        stage: stage.current,
        gl: gl.current,
        fx: fx.current,
        copyBottom: () => {
          const c = copy.current
          const s = stage.current
          if (!c || !s) return 0
          return c.getBoundingClientRect().bottom - s.getBoundingClientRect().top
        },
      })
    })
    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  useEffect(() => {
    const off = speaker.onSpeaking((v) => {
      if (!v) setPlaying(false)
    })
    return () => {
      off()
    }
  }, [speaker])
  useEffect(() => () => speaker.cancel(), [speaker])

  const sample = useMemo(() => sampleQuestion(shown), [shown])
  const sampleText = useMemo(() => {
    const p = sample.prompt[lang]
    if (sample.kind !== 'mcq' || sample.listed) return p
    const names = sample.choices.map((c) => c.text[lang])
    return `${p} ${names.slice(0, -1).join(', ')}${AGENT.or[lang]}${names[names.length - 1]}?`
  }, [sample, lang])

  const pick = (id: SubjectId) => {
    if (id === tab) return
    setTab(id)
    setSwap(true)
    speaker.cancel()
    setTimeout(() => {
      setShown(id)
      setSwap(false)
    }, 160)
  }

  const hear = () => {
    if (playing) {
      speaker.cancel()
      setPlaying(false)
      return
    }
    speaker.unlock()
    setPlaying(true)
    void speaker.speak(sampleText, lang).then(() => setPlaying(false))
  }

  return (
    <div className="page">
      <section className="hero" aria-label="Vani Acharya">
        <div className="stage" ref={stage} aria-hidden="true">
          <canvas id="gl" ref={gl} />
          <canvas id="fx" ref={fx} />
        </div>
        <div className="veil" aria-hidden="true" />
        <Nav lang={lang} onLang={onLang} onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })} onStart={() => onStart()} onHow={() => how.current?.scrollIntoView({ behavior: 'smooth' })} />
        <div className="copy" ref={copy}>
          <h1 className="wordmark rise">Vani Acharya</h1>
          <p className="lede rise">
            <span>{t.heroTitle}</span>
            <span>{t.heroLine1}</span>
          </p>
          <div className="tabs rise" role="tablist" aria-label={t.subjectLabel}>
            {TAB_ORDER.map((id, i) => (
              <span key={id} style={{ display: 'contents' }}>
                {i > 0 && <span className="dot" aria-hidden="true">·</span>}
                <button
                  className="tab"
                  role="tab"
                  aria-selected={tab === id}
                  style={{ ['--c' as string]: SUBJECTS.find((s) => s.id === id)!.hue }}
                  onClick={() => pick(id)}
                >
                  {SHORT[id][lang]}
                </button>
              </span>
            ))}
          </div>
          <div className="cmd rise">
            <span className={`cmd-text${swap ? ' swap' : ''}`}>{sampleText}</span>
            <button className={`hear-btn${playing ? ' on' : ''}`} onClick={hear} aria-label={t.sampleLabel} title={t.sampleLabel}>
              <SpeakerIcon size={17} />
            </button>
          </div>
          <div className="cta-row rise">
            <button className="primary" onClick={() => onStart(tab)}>
              <Play size={16} />
              {t.start}
            </button>
            <span className="cta-note">{t.heroLine2}</span>
          </div>
        </div>
      </section>

      <section className="how" ref={how} aria-labelledby="how-title">
        <div className="how-inner">
          <h2 id="how-title">{t.nav.how}</h2>
          <ol>
            {t.how.map(([title, body]) => (
              <li key={title}>
                <strong>{title}</strong>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <footer className="foot">{t.foot}</footer>
    </div>
  )
}
