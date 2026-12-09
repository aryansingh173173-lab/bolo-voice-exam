import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useAnimationFrame } from 'motion/react'
import { ACHARYA, faceOf, photoOf, type AcharyaId } from '../content/acharyas'

/**
 * An Acharya's photo, framed like a teacher on a video call: Mahacharya Ji while the
 * class and subject are chosen, then the subject's Acharya.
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
  /** 'card' is the framed waist-up photo; 'face' a square head shot for round avatars. */
  crop?: 'card' | 'face'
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
      className={`guru mood-${mood} ${className}`}
      style={{ ['--c' as string]: ACHARYA[who].colour, ...style } as CSSProperties}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <i className="halo" />
      <div className="frame">
        <img src={photoOf(who)} alt="" draggable={false} />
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
