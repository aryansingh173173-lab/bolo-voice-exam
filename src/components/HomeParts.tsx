import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useInView, useScroll, useSpring } from 'motion/react'
import type { Lang, McqQuestion } from '../content/types'
import { SUBJECTS, buildQuiz, sampleQuestion } from '../content/session'
import { AGENT, SUBJECT_TEXT, UI_TEXT, num } from '../lib/i18n'
import { Mark } from './Icons'

const EASE = [0.2, 0.7, 0.2, 1] as const

/** A thin rainbow bar across the top that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 })
  return <motion.div className="scroll-bar" style={{ scaleX }} aria-hidden="true" />
}

/** "01 · Subjects" label, heading and line, revealed on scroll. */
export function SectionHead({ index, label, title, sub, lang, align = 'center' }: { index: number; label: string; title: string; sub?: string; lang: Lang; align?: 'center' | 'left' }) {
  return (
    <motion.div className={`sec-head ${align}`} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6, ease: EASE }}>
      <span className="eyebrow">
        <i />
        {num(0, lang)}
        {num(index, lang)} · {label}
      </span>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </motion.div>
  )
}

/** Two rows of real quiz questions drifting past in opposite directions. */
export function Marquee({ lang }: { lang: Lang }) {
  const rows = useMemo(() => {
    const per = SUBJECTS.map((s) => ({ s, qs: buildQuiz(s.id, 4, 4) }))
    const mixed: { hue: string; q: (typeof per)[number]['qs'][number] }[] = []
    for (let k = 0; k < 4; k++) for (const { s, qs } of per) if (qs[k]) mixed.push({ hue: s.hue, q: qs[k] })
    return [mixed.filter((_, i) => i % 2 === 0), mixed.filter((_, i) => i % 2 === 1)]
  }, [])
  return (
    <div className="marquee" aria-hidden="true">
      {rows.map((row, r) => (
        <div key={r} className={`mq-row${r ? ' rev' : ''}`}>
          <div className="mq-track">
            {[...row, ...row].map((x, i) => (
              <span key={i} className="mq-pill" style={{ ['--c' as string]: x.hue }}>
                <i />
                {x.q.prompt[lang]}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/** A card that leans towards the mouse, with a soft light where the pointer is. */
export function TiltCard({ children, className, style, onClick, delay = 0 }: { children: ReactNode; className: string; style?: CSSProperties; onClick: () => void; delay?: number }) {
  const ref = useRef<HTMLButtonElement>(null)
  const rx = useSpring(0, { stiffness: 220, damping: 20 })
  const ry = useSpring(0, { stiffness: 220, damping: 20 })
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    ry.set((px - 0.5) * 14)
    rx.set((0.5 - py) * 12)
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
  }
  const leave = () => {
    rx.set(0)
    ry.set(0)
  }
  return (
    <motion.button
      ref={ref}
      className={className}
      style={{ ...style, rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={onClick}
      initial={{ opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.button>
  )
}

/** Sound bars that dance while someone is "talking". */
export function Wave({ active, bars = 5 }: { active: boolean; bars?: number }) {
  return (
    <span className={`wave${active ? ' on' : ''}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </span>
  )
}

interface Line {
  who: 'agent' | 'child'
  text: string
  step: number
}

/**
 * A quiz turn that plays itself while it is on screen: Mahacharya asks,
 * reads numbered options, the child says "option two", and Mahacharya
 * explains why. `onStep` tells the step list which step to light up.
 */
export function DemoChat({ lang, onStep }: { lang: Lang; onStep: (step: number) => void }) {
  const t = UI_TEXT[lang]
  const lines = useMemo<Line[]>(() => {
    const q = sampleQuestion('physics') as McqQuestion
    // Put the right answer second, so the child can say "option two".
    const order = [1, 0, 2].filter((i) => i < q.choices.length)
    const options = order.map((ci, i) => AGENT.option(lang, i, q.choices[ci].text[lang])).join(' ')
    const answer = q.choices[q.answer].text[lang]
    const praise = { en: 'Excellent!', hi: 'शाबाश!', bn: 'দারুণ!' }[lang]
    const said = { en: 'Option two!', hi: 'विकल्प दो!', bn: 'বিকল্প দুই!' }[lang]
    return [
      { who: 'agent', text: q.prompt[lang], step: 1 },
      { who: 'agent', text: options, step: 1 },
      { who: 'child', text: said, step: 2 },
      { who: 'agent', text: AGENT.right(lang, praise, answer), step: 3 },
      { who: 'agent', text: `${AGENT.why[lang]} ${q.explain?.[lang] ?? ''}`, step: 3 },
    ]
  }, [lang])

  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-80px' })
  const [n, setN] = useState(0)

  useEffect(() => setN(0), [lang])
  useEffect(() => {
    if (!inView) return
    const prev = lines[n - 1]
    const wait = n === 0 ? 900 : n >= lines.length ? 4500 : 900 + (prev ? prev.text.length * 22 : 0)
    const id = setTimeout(() => setN((v) => (v >= lines.length ? 0 : v + 1)), wait)
    return () => clearTimeout(id)
  }, [n, inView, lines])

  const step = n === 0 ? 0 : lines[n - 1].step
  useEffect(() => onStep(step), [step, onStep])

  const next = lines[n]
  const talking = (next && next.who === 'agent') || (n > 0 && lines[n - 1].who === 'agent' && n < lines.length)
  return (
    <div className="demo" ref={box}>
      <div className="demo-head">
        <span className="demo-avatar">
          <Mark size={18} />
        </span>
        <span className="demo-who">
          <b>Mahacharya</b>
          <span>
            {t.classN(num(4, lang))} · {SUBJECT_TEXT.physics[lang].name}
          </span>
        </span>
        <Wave active={!!talking} bars={6} />
      </div>
      <div className="demo-body">
        <AnimatePresence initial={false} mode="popLayout">
          {lines.slice(0, n).map((l, i) => (
            <motion.div
              key={`${lang}-${i}`}
              layout
              className={`bubble ${l.who}`}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              {l.who === 'child' && <span className="who">{t.child}</span>}
              {l.text}
            </motion.div>
          ))}
        </AnimatePresence>
        {next && inView && (
          <motion.div key={`typing-${n}`} layout className={`typing ${next.who}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <i />
            <i />
            <i />
          </motion.div>
        )}
      </div>
    </div>
  )
}

/** A number that counts up the first time it scrolls into view. */
export function Stat({ value, suffix = '', text, label, lang, hue }: { value?: number; suffix?: string; text?: string; label: string; lang: Lang; hue: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView || value === undefined) return
    const c = animate(0, value, { duration: 1.4, ease: EASE, onUpdate: (x) => setV(Math.round(x)) })
    return () => c.stop()
  }, [inView, value])
  return (
    <div className="stat" ref={ref} style={{ ['--c' as string]: hue }}>
      <b>{text ?? `${num(v, lang)}${suffix}`}</b>
      <span>{label}</span>
    </div>
  )
}
