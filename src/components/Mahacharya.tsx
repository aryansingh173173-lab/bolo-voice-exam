import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useAnimationFrame } from 'motion/react'

/**
 * Mahacharya Ji: his real photo, cut out of its background
 * (public/mahacharya-*.webp, made by scripts/mahacharya_photo.py).
 *
 * He looks straight at the child. While he speaks, a warm glow behind him and
 * sound waves beside his head follow his voice; he tilts his head to listen
 * and bounces when the child is right.
 */

export type Mood = 'idle' | 'listen' | 'happy' | 'kind'

export const MAHACHARYA_NAME = { en: 'Mahacharya Ji', hi: 'महाचार्य जी', bn: 'মহাচার্য জি' } as const

const BASE = import.meta.env.BASE_URL

export function Mahacharya({
  mood = 'idle',
  level,
  crop = 'bust',
  className = '',
  style,
  title,
}: {
  mood?: Mood
  /** 0..1 loudness of his voice: drives the glow and the sound waves. */
  level?: (now: number) => number
  /** 'bust' is turban to chest; 'head' is a square head shot for round avatars. */
  crop?: 'bust' | 'head'
  className?: string
  style?: CSSProperties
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

  if (crop === 'head') {
    return <img className={`guru-face ${className}`} src={`${BASE}mahacharya-face.webp`} alt={title ?? ''} style={style} draggable={false} />
  }
  return (
    <div
      ref={root}
      className={`guru mood-${mood} ${className}`}
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <i className="halo" />
      <img src={`${BASE}mahacharya-bust.webp`} alt="" draggable={false} />
      <span className="waves">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}
