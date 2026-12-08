import { useId, useRef } from 'react'
import { useAnimationFrame, useInView } from 'motion/react'
import type { SubjectId } from '../content/types'
import { Agent } from './Agent'

/**
 * One animated picture per subject, all drawn on the same 320 x 240 canvas as
 * the physics prism so they swap in place:
 *   maths     a ring of digits orbiting the four operators
 *   physics   the glass prism (Mahacharya's own face)
 *   chemistry a bubbling flask with an atom above it
 *   biology   a turning DNA helix beside a swaying leaf
 *   gk        a spinning globe with a satellite in orbit
 */
export function SubjectArt({ subject, hue, size = 300 }: { subject: SubjectId; hue: string; size?: number }) {
  // Frame-by-frame drawing (helix, globe) only runs while the picture is on screen, to save phone batteries.
  const ref = useRef<SVGSVGElement>(null)
  const live = useInView(ref, { margin: '80px' })
  if (subject === 'physics') return <Agent hue={hue} state="idle" size={size} />
  const Art = { maths: Maths, chemistry: Chemistry, biology: Biology, gk: Globe }[subject]
  return (
    <svg ref={ref} className={`art art-${subject}`} viewBox="0 0 320 240" width={size} height={(size * 240) / 320} role="img" aria-hidden="true" style={{ overflow: 'visible', maxWidth: '100%', ['--c' as string]: hue }}>
      <Art hue={hue} live={live} />
    </svg>
  )
}

type ArtProps = { hue: string; live?: boolean }

function Glow({ hue, id, r = 96 }: { hue: string; id: string; r?: number }) {
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={hue} stopOpacity="0.42" />
          <stop offset="1" stopColor={hue} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={160} cy={120} r={r} fill={`url(#${id})`} className="art-breathe" />
    </>
  )
}

function useUid() {
  const uid = useId().replace(/:/g, '')
  return (n: string) => `${uid}-${n}`
}

// ---- maths ---------------------------------------------------------------------

function Maths({ hue }: ArtProps) {
  const id = useUid()
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '=', '%']
  const ops = ['+', '−', '×', '÷']
  return (
    <>
      <Glow hue={hue} id={id('glow')} />
      <circle cx={160} cy={120} r={96} fill="none" stroke="#fff" strokeOpacity={0.1} strokeDasharray="2 6" />
      <g className="art-orbit">
        {digits.map((d, i) => {
          const a = (i / digits.length) * Math.PI * 2
          return (
            <text key={d} x={160 + Math.cos(a) * 96} y={120 + Math.sin(a) * 96} className="art-digit" fill={i % 3 === 0 ? hue : '#fff'} fillOpacity={i % 3 === 0 ? 0.95 : 0.55}>
              {d}
            </text>
          )
        })}
      </g>
      <rect x={112} y={72} width={96} height={96} rx={22} fill="#fff" fillOpacity={0.05} stroke="#fff" strokeOpacity={0.45} strokeWidth={1.3} />
      {ops.map((o, i) => {
        const x = 136 + (i % 2) * 48
        const y = 96 + Math.floor(i / 2) * 48
        return (
          <g key={o} className="art-op" style={{ animationDelay: `${i * 0.6}s` }}>
            <rect x={x - 18} y={y - 18} width={36} height={36} rx={10} fill={hue} fillOpacity={0.32} />
            <text x={x} y={y} className="art-optext" fill="#fff">
              {o}
            </text>
          </g>
        )
      })}
    </>
  )
}

// ---- chemistry -----------------------------------------------------------------

function Chemistry({ hue }: ArtProps) {
  const id = useUid()
  // An Erlenmeyer flask: narrow neck, wide flat base.
  const flask = 'M146 52 L146 104 L104 186 Q98 200 112 200 L208 200 Q222 200 216 186 L174 104 L174 52 Z'
  const wave = (y: number) => {
    let d = `M0 ${y}`
    for (let x = 0; x < 720; x += 80) d += ` Q${x + 20} ${y - 7} ${x + 40} ${y} T${x + 80} ${y}`
    return d + ` L720 260 L0 260 Z`
  }
  const bubbles = [
    { x: 136, r: 4, d: 0 },
    { x: 158, r: 6, d: 0.9 },
    { x: 176, r: 3.5, d: 1.7 },
    { x: 190, r: 5, d: 0.4 },
    { x: 148, r: 3, d: 2.3 },
    { x: 168, r: 4.5, d: 3 },
  ]
  return (
    <>
      <Glow hue={hue} id={id('glow')} />
      <defs>
        <clipPath id={id('clip')}>
          <path d={flask} />
        </clipPath>
        <linearGradient id={id('liquid')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hue} stopOpacity="0.75" />
          <stop offset="1" stopColor={hue} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id('clip')})`}>
        <path d={wave(146)} fill={`url(#${id('liquid')})`} className="art-wave" />
        <path d={wave(150)} fill={hue} fillOpacity={0.25} className="art-wave slow" />
        {bubbles.map((b, i) => (
          <circle key={i} cx={b.x} cy={192} r={b.r} fill="#fff" fillOpacity={0.55} className="art-bubble" style={{ animationDelay: `${b.d}s` }} />
        ))}
      </g>
      <path d={flask} fill="#fff" fillOpacity={0.04} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.4} strokeLinejoin="round" />
      <rect x={140} y={44} width={40} height={10} rx={4} fill="#fff" fillOpacity={0.08} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.3} />
      <path d="M116 180 L134 146" stroke="#fff" strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" />
      {/* An atom floating above the flask */}
      <g transform="translate(236 62)">
        <g className="art-atom">
          {[0, 60, 120].map((r) => (
            <ellipse key={r} rx={30} ry={11} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.1} transform={`rotate(${r})`} />
          ))}
        </g>
        <circle r={5} fill={hue} />
        <circle r={10} fill={hue} fillOpacity={0.25} className="art-breathe" />
      </g>
      {/* rising vapour */}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={160 + (i - 1) * 8} cy={40} r={3 + i} fill="#fff" fillOpacity={0.25} className="art-vapour" style={{ animationDelay: `${i * 1.1}s` }} />
      ))}
    </>
  )
}

// ---- biology -------------------------------------------------------------------

function Biology({ hue, live = true }: ArtProps) {
  const id = useUid()
  const a = useRef<SVGPathElement>(null)
  const b = useRef<SVGPathElement>(null)
  const rungs = useRef<(SVGLineElement | null)[]>([])
  const N = 13
  const top = 34
  const step = 13.5
  const cx = 150

  useAnimationFrame((t) => {
    if (!live && a.current?.getAttribute('d')) return
    const ph = t / 900
    let da = ''
    let db = ''
    for (let k = 0; k <= 60; k++) {
      const y = top + (k / 60) * (N - 1) * step
      const p = ph + (y - top) / 26
      const xa = cx + Math.sin(p) * 34
      const xb = cx - Math.sin(p) * 34
      da += `${k ? 'L' : 'M'}${xa.toFixed(1)} ${y.toFixed(1)}`
      db += `${k ? 'L' : 'M'}${xb.toFixed(1)} ${y.toFixed(1)}`
    }
    a.current?.setAttribute('d', da)
    b.current?.setAttribute('d', db)
    for (let i = 0; i < N; i++) {
      const el = rungs.current[i]
      if (!el) continue
      const y = top + i * step
      const p = ph + (y - top) / 26
      el.setAttribute('x1', (cx + Math.sin(p) * 34).toFixed(1))
      el.setAttribute('x2', (cx - Math.sin(p) * 34).toFixed(1))
      el.setAttribute('stroke-opacity', (0.25 + 0.5 * Math.abs(Math.cos(p))).toFixed(2))
    }
  })

  return (
    <>
      <Glow hue={hue} id={id('glow')} />
      {Array.from({ length: N }, (_, i) => (
        <line key={i} ref={(el) => void (rungs.current[i] = el)} y1={top + i * step} y2={top + i * step} stroke={i % 2 ? '#fff' : hue} strokeWidth={2.2} strokeLinecap="round" />
      ))}
      <path ref={a} fill="none" stroke={hue} strokeWidth={3} strokeLinecap="round" />
      <path ref={b} fill="none" stroke="#fff" strokeOpacity={0.75} strokeWidth={3} strokeLinecap="round" />
      {/* A leaf on the right, swaying */}
      <g className="art-leaf" style={{ transformOrigin: '226px 196px' }}>
        <path d="M226 196 C 206 160 214 112 252 92 C 268 130 258 176 226 196 Z" fill={hue} fillOpacity={0.22} stroke={hue} strokeWidth={1.5} strokeLinejoin="round" />
        <path d="M226 196 C 234 162 242 130 252 92" fill="none" stroke={hue} strokeOpacity={0.8} strokeWidth={1.2} />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${231 + i * 4.5} ${176 - i * 22} l${13 - i * 1.5} -${10 - i}`} stroke={hue} strokeOpacity={0.6} strokeWidth={1} fill="none" />
        ))}
      </g>
      {/* a small cell on the left */}
      <g className="art-cell">
        <circle cx={78} cy={80} r={24} fill="#fff" fillOpacity={0.04} stroke="#fff" strokeOpacity={0.4} strokeWidth={1.2} />
        <circle cx={84} cy={76} r={8} fill={hue} fillOpacity={0.55} />
        <circle cx={70} cy={90} r={2.5} fill="#fff" fillOpacity={0.5} />
        <circle cx={88} cy={92} r={2} fill="#fff" fillOpacity={0.4} />
      </g>
    </>
  )
}

// ---- general knowledge ---------------------------------------------------------

function Globe({ hue, live = true }: ArtProps) {
  const id = useUid()
  const meridians = useRef<(SVGEllipseElement | null)[]>([])
  const sat = useRef<SVGGElement>(null)
  const R = 74
  const M = 6

  useAnimationFrame((t) => {
    if (!live && meridians.current[0]?.getAttribute('rx') !== String(R)) return
    const ph = t / 2600
    for (let k = 0; k < M; k++) {
      const el = meridians.current[k]
      if (!el) continue
      const th = ph + (k * Math.PI) / M
      el.setAttribute('rx', (Math.abs(Math.cos(th)) * R).toFixed(1))
      el.setAttribute('stroke-opacity', (Math.sin(th) > 0 ? 0.55 : 0.15).toFixed(2))
    }
    // Satellite on a tilted orbit; dimmed while it passes behind the globe.
    const o = t / 1400
    const x = Math.cos(o) * 120
    const y = Math.sin(o) * 30
    const tilt = -0.32
    const px = 160 + x * Math.cos(tilt) - y * Math.sin(tilt)
    const py = 120 + x * Math.sin(tilt) + y * Math.cos(tilt)
    if (sat.current) {
      sat.current.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`)
      sat.current.style.opacity = Math.sin(o) < 0 && Math.abs(x) < R ? '0.2' : '1'
    }
  })

  return (
    <>
      <Glow hue={hue} id={id('glow')} />
      <defs>
        <radialGradient id={id('sea')} cx="0.38" cy="0.32">
          <stop offset="0" stopColor={hue} stopOpacity="0.35" />
          <stop offset="1" stopColor={hue} stopOpacity="0.06" />
        </radialGradient>
      </defs>
      <ellipse cx={160} cy={120} rx={124} ry={34} fill="none" stroke="#fff" strokeOpacity={0.14} strokeDasharray="3 5" transform="rotate(-18 160 120)" />
      <circle cx={160} cy={120} r={R} fill={`url(#${id('sea')})`} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.4} />
      {[-48, -24, 0, 24, 48].map((dy) => {
        const rx = Math.sqrt(R * R - dy * dy)
        return <ellipse key={dy} cx={160} cy={120 + dy} rx={rx} ry={rx * 0.16} fill="none" stroke="#fff" strokeOpacity={dy === 0 ? 0.45 : 0.22} strokeWidth={1} />
      })}
      {Array.from({ length: M }, (_, k) => (
        <ellipse key={k} ref={(el) => void (meridians.current[k] = el)} cx={160} cy={120} rx={R} ry={R} fill="none" stroke="#fff" strokeWidth={1} />
      ))}
      <g ref={sat}>
        <circle r={9} fill={hue} fillOpacity={0.25} />
        <circle r={4.5} fill={hue} />
        <path d="M-12 0h-6M12 0h6" stroke="#fff" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />
      </g>
      {[
        [62, 56, 0],
        [262, 180, 1.2],
        [250, 50, 2.1],
        [70, 190, 0.6],
      ].map(([x, y, d], i) => (
        <path key={i} d={`M${x} ${y - 6}L${x + 1.5} ${y - 1.5}L${x + 6} ${y}L${x + 1.5} ${y + 1.5}L${x} ${y + 6}L${x - 1.5} ${y + 1.5}L${x - 6} ${y}L${x - 1.5} ${y - 1.5}Z`} fill="#fff" className="art-twinkle" style={{ animationDelay: `${d}s` }} />
      ))}
    </>
  )
}

// ---- small line icons for cards ------------------------------------------------

export function SubjectIcon({ subject, size = 22 }: { subject: SubjectId; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (subject) {
    case 'maths':
      return (
        <svg {...p}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
          <path d="M8 7v4M6 9h4M14 9h4M6.6 14.6l2.8 2.8M9.4 14.6l-2.8 2.8M14 15h4M14 17.5h4" />
        </svg>
      )
    case 'physics':
      return (
        <svg {...p}>
          <path d="M12 4 20 18H4z" />
          <path d="M22 8.5 15.5 11M9 12 2 14.5M9 12.6 2 17" />
        </svg>
      )
    case 'chemistry':
      return (
        <svg {...p}>
          <path d="M9.5 3.5h5M10.5 3.5v6L5.2 18.2A1.6 1.6 0 0 0 6.6 20.5h10.8a1.6 1.6 0 0 0 1.4-2.3L13.5 9.5v-6" />
          <path d="M7.6 14.5h8.8" />
        </svg>
      )
    case 'biology':
      return (
        <svg {...p}>
          <path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15" />
          <path d="M5 19 14 10" />
        </svg>
      )
    case 'gk':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5" />
        </svg>
      )
  }
}
