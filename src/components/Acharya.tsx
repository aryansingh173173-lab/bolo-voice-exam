import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion, useAnimationFrame } from 'motion/react'
import { ACHARYA, faceOf, photoOf, sceneOf, tallOf, type AcharyaId } from '../content/acharyas'
import { Air } from './Ashram'

/**
 * An Acharya in their own world (ashram verandah, kitchen lab, school veranda, workshop,
 * garden pond), framed like a teacher on a video call: Mahacharya Ji while the class and
 * subject are chosen, then the subject's Acharya.
 *
 * While they speak, the frame glows like the "active speaker" in a call and the little
 * voice bars on the name plate follow the voice (`level`, through `--lv`). The frame
 * leans in and turns green to listen, and bounces when the child is right. The photo
 * itself drifts very slowly so nobody looks frozen.
 */

export type Mood = 'idle' | 'listen' | 'happy' | 'kind'

export function Acharya({
  who = 'mahacharya',
  mood = 'idle',
  level,
  crop = 'card',
  className = '',
  style,
  title,
}: {
  who?: AcharyaId
  mood?: Mood
  /** 0..1 loudness of their voice: drives the glow and the voice bars. */
  level?: (now: number) => number
  /** 'card' 4:5 and 'scene' 3:2 show them in their world; 'face' is a square head shot for round avatars. */
  crop?: 'card' | 'scene' | 'face'
  className?: string
  style?: CSSProperties
  /** Their name, shown on the plate and read by screen readers. */
  title?: string
}) {
  const root = useRef<HTMLDivElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  const sm = useRef(0)

  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useAnimationFrame(() => {
    if (!level || !onScreen) return
    const v = mood === 'listen' ? 0 : level(performance.now())
    sm.current += (v - sm.current) * (v > sm.current ? 0.35 : 0.12)
    root.current?.style.setProperty('--lv', sm.current.toFixed(3))
  })

  if (crop === 'face') {
    return <img className={`guru-face ${className}`} src={faceOf(who)} alt={title ?? ''} style={style} draggable={false} />
  }
  return (
    <div
      ref={root}
      className={`guru mood-${mood} ${crop} ${className}`}
      style={{ ['--c' as string]: ACHARYA[who].colour, ...style } as CSSProperties}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <i className="halo" />
      <div className="frame">
        <img src={crop === 'scene' ? sceneOf(who) : photoOf(who)} alt="" draggable={false} decoding="async" />
        <i className="sheen" />
        {title && (
          <span className="plate" aria-hidden="true">
            <span className="bars">
              <i />
              <i />
              <i />
            </span>
            {title}
          </span>
        )}
      </div>
    </div>
  )
}

/**
 * The talk screen's stage: the Acharya standing in their own world, large (on a phone
 * held upright the 4:5 view, otherwise the wide one). It crossfades to the next Acharya
 * at the handover. The edge glows in their colour with their voice, green while the
 * child talks; their name plate sits on their table.
 */
export function AcharyaStage({
  who,
  mood = 'idle',
  level,
  title,
  children,
}: {
  who: AcharyaId
  mood?: Mood
  level?: (now: number) => number
  title: string
  children?: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const sm = useRef(0)
  // A right answer in a talk (mood "happy"; never in the test) throws up a handful of petals.
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    if (mood === 'happy') setBurst((n) => n + 1)
  }, [mood])
  useAnimationFrame(() => {
    if (!level) return
    const v = mood === 'listen' ? level(performance.now()) * 0.6 : level(performance.now())
    sm.current += (v - sm.current) * (v > sm.current ? 0.35 : 0.12)
    root.current?.style.setProperty('--lv', sm.current.toFixed(3))
  })
  return (
    <div ref={root} className={`stage mood-${mood}`} style={{ ['--c' as string]: ACHARYA[who].colour } as CSSProperties} role="img" aria-label={title}>
      <AnimatePresence initial={false}>
        <motion.div
          key={who}
          className="stage-pic"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <picture>
            <source media="(orientation: portrait)" srcSet={tallOf(who)} />
            <img src={sceneOf(who)} alt="" draggable={false} decoding="async" fetchPriority="high" />
          </picture>
        </motion.div>
      </AnimatePresence>
      <Air kind="stage" burst={burst} />
      <i className="stage-glow" />
      <span className="plate" aria-hidden="true">
        <span className="bars">
          <i />
          <i />
          <i />
        </span>
        {title}
      </span>
      {children}
    </div>
  )
}
