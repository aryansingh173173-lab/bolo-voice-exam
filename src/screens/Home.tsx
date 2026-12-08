import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import type { Lang, SubjectId } from '../content/types'
import { SUBJECTS, sampleQuestion } from '../content/session'
import { AGENT, SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import { LangSwitch, Nav, REPO_URL } from '../components/Nav'
import { DemoChat, Marquee, ScrollProgress, SectionHead, Stat, TiltCard } from '../components/HomeParts'
import { SubjectArt } from '../components/SubjectArt'
import { ArrowRight, Bulb, ChevronDown, Globe, Hand, Hash, Mark, Mic, Speaker as SpeakerIcon, Play } from '../components/Icons'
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
  const subjectsRef = useRef<HTMLElement>(null)
  const [tab, setTab] = useState<SubjectId>('physics')
  const [swap, setSwap] = useState(false)
  const [shown, setShown] = useState<SubjectId>('physics')
  const [playing, setPlaying] = useState(false)
  const [demoStep, setDemoStep] = useState(0)
  const onDemoStep = useCallback((n: number) => setDemoStep(n), [])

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

  const reveal = {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-60px' },
    transition: { duration: 0.6, ease: [0.2, 0.7, 0.2, 1] as const },
  }
  const PERK_ICONS = [Globe, Hash, Bulb, Hand]
  const steps = [...t.how, t.learnStep]
  const scrollTo = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div className="page home">
      <ScrollProgress />
      <section className="hero" aria-label="Mahacharya">
        <div className="stage" ref={stage} aria-hidden="true">
          <canvas id="gl" ref={gl} />
          <canvas id="fx" ref={fx} />
        </div>
        <div className="veil" aria-hidden="true" />
        <Nav lang={lang} onLang={onLang} onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })} onStart={() => onStart()} onHow={() => scrollTo(how.current)} />
        <div className="copy" ref={copy}>
          <p className="eyebrow-pill rise">
            <i />
            {t.eyebrow}
          </p>
          <h1 className="wordmark rise">Mahacharya</h1>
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
          <div className="hero-lang rise">
            <span className="hl-label">
              <Globe size={15} /> {t.langLabel}
            </span>
            <LangSwitch lang={lang} onLang={onLang} long />
          </div>
        </div>
        <button className="scroll-cue" onClick={() => scrollTo(subjectsRef.current)} aria-label={t.scroll}>
          <span>{t.scroll}</span>
          <ChevronDown size={18} />
        </button>
      </section>

      <section className="band" aria-label={t.marqueeTitle}>
        <p className="band-label">{t.marqueeTitle}</p>
        <Marquee lang={lang} />
      </section>

      <section className="subjects-sec" ref={subjectsRef} aria-labelledby="subjects-title">
        <SectionHead index={1} label={t.sections[0]} title={t.subjectsTitle} sub={t.subjectsSub} lang={lang} />
        <div className="subject-cards">
          {TAB_ORDER.map((id, i) => {
            const hue = SUBJECTS.find((s) => s.id === id)!.hue
            return (
              <TiltCard key={id} className="s-card" style={{ ['--c' as string]: hue }} onClick={() => onStart(id)} delay={i * 0.08}>
                <span className="s-glare" aria-hidden="true" />
                <span className="s-art">
                  <SubjectArt subject={id} hue={hue} size={210} />
                </span>
                <span className="s-name">{SUBJECT_TEXT[id][lang].name}</span>
                <span className="s-topics">{SUBJECT_TEXT[id][lang].topics}</span>
                <span className="s-go">
                  {t.start} <ArrowRight size={15} />
                </span>
              </TiltCard>
            )
          })}
        </div>
      </section>

      <section className="how2" ref={how} aria-labelledby="how-title">
        <div className="how2-inner">
          <div className="how2-copy">
            <SectionHead index={2} label={t.sections[1]} title={t.nav.how} sub={t.howSub} lang={lang} align="left" />
            <ol className="steps">
              {steps.map(([title, body], i) => (
                <motion.li key={title} className={demoStep === i ? 'on' : ''} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }}>
                  <span className="step-dot">{num(i + 1, lang)}</span>
                  <span>
                    <strong>{title}</strong>
                    <p>{body}</p>
                  </span>
                </motion.li>
              ))}
            </ol>
          </div>
          <motion.div className="how2-demo" {...reveal}>
            <DemoChat lang={lang} onStep={onDemoStep} />
          </motion.div>
        </div>
      </section>

      <section className="perks" aria-labelledby="perks-title">
        <SectionHead index={3} label={t.sections[2]} title={t.perksTitle} lang={lang} />
        <div className="stats">
          <Stat value={5} label={t.statLabels[0]} lang={lang} hue={SUBJECTS[1].hue} />
          <Stat value={3} label={t.statLabels[1]} lang={lang} hue={SUBJECTS[2].hue} />
          <Stat value={120} suffix="+" label={t.statLabels[2]} lang={lang} hue={SUBJECTS[3].hue} />
          <Stat text={`${num(2, lang)}–${num(6, lang)}`} label={t.statLabels[3]} lang={lang} hue={SUBJECTS[4].hue} />
        </div>
        <div className="perk-grid">
          {t.perks.map(([title, body], i) => {
            const Icon = PERK_ICONS[i]
            return (
              <motion.div key={title} className="perk" style={{ ['--c' as string]: SUBJECTS[i].hue }} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }} whileHover={{ y: -4 }}>
                <span className="perk-icon">
                  <Icon size={20} />
                </span>
                <strong>{title}</strong>
                <p>{body}</p>
              </motion.div>
            )
          })}
        </div>
      </section>

      <section className="finale" aria-labelledby="finale-title">
        <motion.div className="finale-card" {...reveal}>
          <div className="finale-rays" aria-hidden="true" />
          <span className="eyebrow">
            <i />
            {num(0, lang)}
            {num(4, lang)} · {t.sections[3]}
          </span>
          <h2 id="finale-title">{t.endTitle}</h2>
          <p>{t.endSub}</p>
          <button className="big-cta" onClick={() => onStart(tab)}>
            <span className="big-cta-mic">
              <Mic size={24} />
            </span>
            {t.start}
            <ArrowRight size={22} />
          </button>
        </motion.div>
      </section>

      <footer className="site-foot">
        <div className="sf-top">
          <div className="sf-brand">
            <span className="sf-mark">
              <Mark size={18} />
            </span>
            <span>
              <b>Mahacharya</b>
              <span>{t.footTag}</span>
            </span>
          </div>
          <nav className="sf-links" aria-label="Footer">
            <button onClick={() => scrollTo(subjectsRef.current)}>{t.nav.subjects}</button>
            <button onClick={() => scrollTo(how.current)}>{t.nav.how}</button>
            <button onClick={() => onStart()}>{t.start}</button>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </nav>
          <LangSwitch lang={lang} onLang={onLang} long />
        </div>
        <p className="sf-note">{t.foot}</p>
      </footer>
    </div>
  )
}
