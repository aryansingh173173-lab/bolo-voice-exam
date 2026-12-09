import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useAnimationFrame } from 'motion/react'
import { MAHACHARYA_FACE, photoOf } from '../content/acharyas'

/**
 * Mahacharya Ji, from his real photo, framed like a teacher on a video call.
 *
 * While he speaks, the frame glows like the "active speaker" in a call and the
 * little voice bars on his name plate follow his voice (`level`, through `--lv`).
 * He leans in to listen and bounces when the child is right. The photo itself
 * drifts very slowly so he never looks frozen.
 */

export type Mood = 'idle' | 'listen' | 'happy' | 'kind'

export const MAHACHARYA_NAME = { en: 'Mahacharya Ji', hi: 'महाचार्य जी', bn: 'মহাচার্য জি' } as const

export function Mahacharya({
  mood = 'idle',
  level,
  crop = 'card',
  className = '',
  style,
  title,
}: {
  mood?: Mood
  /** 0..1 loudness of his voice: drives the glow and the voice bars. */
  level?: (now: number) => number
  /** 'card' is the framed waist-up photo; 'face' a square head shot for round avatars. */
  crop?: 'card' | 'face'
  className?: string
  style?: CSSProperties
  /** His name, shown on the plate and read by screen readers. */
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
    return <img className={`guru-face ${className}`} src={MAHACHARYA_FACE} alt={title ?? ''} style={style} draggable={false} />
  }
  return (
    <div ref={root} className={`guru mood-${mood} ${className}`} style={style} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <i className="halo" />
      <div className="frame">
        <img src={photoOf('mahacharya')} alt="" draggable={false} />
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
