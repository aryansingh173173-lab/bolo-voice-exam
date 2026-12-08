import { useId, useRef } from 'react'
import { motion, useAnimationFrame } from 'motion/react'
import { SUBJECTS } from '../content/session'

export type AgentState = 'idle' | 'speaking' | 'listening' | 'correct' | 'wrong' | 'paused'

/**
 * Vani Acharya's face: a small prism. The child's voice comes in from the right as a
 * white beam; Vani Acharya answers by splitting it into the five subject colours.
 */
export function Agent({
  hue,
  state,
  level,
  size = 300,
}: {
  hue: string
  state: AgentState
  level?: (now: number) => number
  size?: number
}) {
  const beam = useRef<SVGLineElement>(null)
  const beamGlow = useRef<SVGLineElement>(null)
  const inner = useRef<SVGLineElement>(null)
  const rays = useRef<SVGGElement>(null)
  const smooth = useRef(0)
  const uid = useId().replace(/:/g, '')
  const id = (n: string) => `${uid}-${n}`

  useAnimationFrame((t) => {
    const target = level ? level(performance.now()) : 0
    const k = target > smooth.current ? 0.35 : 0.12
    smooth.current += (target - smooth.current) * k
    const lv = smooth.current
    const breath = 0.5 + 0.5 * Math.sin(t / 900)
    let beamA = 0.18 + 0.1 * breath
    let rayA = 0.3 + 0.12 * breath
    let rayLen = 0.75
    if (state === 'listening') {
      beamA = 0.35 + lv * 0.65
      rayA = 0.12
      rayLen = 0.5
    } else if (state === 'speaking') {
      beamA = 0.22
      rayA = 0.35 + lv * 0.65
      rayLen = 0.65 + lv * 0.35
    } else if (state === 'correct') {
      beamA = 0.4
      rayA = 0.95
      rayLen = 1
    } else if (state === 'wrong') {
      beamA = 0.15
      rayA = 0.18
      rayLen = 0.55
    } else if (state === 'paused') {
      beamA = 0.08
      rayA = 0.1
    }
    const width = state === 'listening' ? 1.5 + lv * 7 : 2
    beam.current?.setAttribute('stroke-opacity', String(beamA))
    beam.current?.setAttribute('stroke-width', String(width))
    beamGlow.current?.setAttribute('stroke-opacity', String(beamA * 0.35))
    beamGlow.current?.setAttribute('stroke-width', String(width * 4))
    inner.current?.setAttribute('stroke-opacity', String(Math.max(beamA, rayA) * 0.7))
    if (rays.current) {
      rays.current.style.opacity = String(rayA)
      rays.current.style.transform = `scaleX(${rayLen})`
    }
  })

  // Geometry (viewBox 320 x 240): prism centred at (176, 126).
  const top = [176, 62], right = [231, 157], left = [121, 157]
  const entry = [205, 112], exit = [148, 110]
  return (
    <motion.svg
      viewBox="0 0 320 240"
      width={size}
      height={(size * 240) / 320}
      role="img"
      aria-hidden="true"
      style={{ overflow: 'visible', maxWidth: '100%' }}
      animate={state === 'wrong' ? { x: [0, -6, 5, -3, 0] } : { x: 0 }}
      transition={{ duration: 0.45 }}
    >
      <defs>
        <linearGradient id={id('glass')} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.02" />
        </linearGradient>
        <radialGradient id={id('glow')}>
          <stop offset="0" stopColor={hue} stopOpacity="0.55" />
          <stop offset="1" stopColor={hue} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('beam')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        {SUBJECTS.map((s) => (
          <linearGradient key={s.id} id={id(`ray-${s.id}`)} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor={s.hue} stopOpacity="1" />
            <stop offset="1" stopColor={s.hue} stopOpacity="0" />
          </linearGradient>
        ))}
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <motion.circle
        cx={176}
        cy={122}
        r={92}
        fill={`url(#${id('glow')})`}
        animate={{ opacity: state === 'correct' ? 1 : state === 'wrong' || state === 'paused' ? 0.15 : 0.45, scale: state === 'correct' ? 1.15 : 1 }}
        transition={{ duration: 0.5 }}
        style={{ transformOrigin: '176px 122px' }}
      />

      {/* Incoming voice: white light from the right */}
      <line ref={beamGlow} x1={330} y1={88} x2={entry[0]} y2={entry[1]} stroke="#fff" strokeLinecap="round" filter={`url(#${id('soft')})`} />
      <line ref={beam} x1={330} y1={88} x2={entry[0]} y2={entry[1]} stroke={`url(#${id('beam')})`} strokeLinecap="round" />

      {/* Outgoing colours, warm to cool */}
      <g ref={rays} style={{ transformOrigin: `${exit[0]}px ${exit[1]}px`, transformBox: 'view-box' }}>
        {SUBJECTS.map((s, i) => {
          const y0 = 122 + i * 20
          const y1 = y0 + 16
          const isHue = s.hue.toLowerCase() === hue.toLowerCase()
          return (
            <path
              key={s.id}
              d={`M${exit[0]} ${exit[1]} L-10 ${y0} L-10 ${y1} Z`}
              fill={`url(#${id(`ray-${s.id}`)})`}
              opacity={isHue ? 1 : 0.55}
            />
          )
        })}
      </g>
      <line ref={inner} x1={entry[0]} y1={entry[1]} x2={exit[0]} y2={exit[1]} stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />

      {/* The glass */}
      <path
        d={`M${top[0]} ${top[1]} L${right[0]} ${right[1]} L${left[0]} ${left[1]} Z`}
        fill={`url(#${id('glass')})`}
        stroke="#fff"
        strokeOpacity={0.55}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path d={`M${top[0]} ${top[1] + 6} L${left[0] + 7} ${left[1] - 4}`} stroke="#fff" strokeOpacity={0.18} strokeWidth={1} />
      <circle cx={entry[0]} cy={entry[1]} r={2.2} fill="#fff" />
      <circle cx={exit[0]} cy={exit[1]} r={1.8} fill="#fff" fillOpacity={0.8} />
    </motion.svg>
  )
}
