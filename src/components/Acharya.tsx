import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useAnimationFrame } from 'motion/react'
import type { CastId } from '../lib/cast'

/**
 * Mahacharya Ji and the acharyas, drawn in SVG so they can look at the child,
 * blink, talk in time with the voice and react to answers.
 *
 * Eye contact: the eyes look straight out of the screen; when the child moves
 * or taps, they glance at that spot for a moment and come back to the child.
 */

export type Mood = 'idle' | 'talk' | 'listen' | 'happy' | 'kind'
export type Pose = 'none' | 'namaste' | 'wave'

// ---- where the child is pointing (shared by every character on screen) -----

const gaze = { x: 0, y: 0, at: -1e9 }
if (typeof window !== 'undefined') {
  const seen = (e: PointerEvent) => {
    gaze.x = e.clientX
    gaze.y = e.clientY
    gaze.at = performance.now()
  }
  window.addEventListener('pointermove', seen, { passive: true })
  window.addEventListener('pointerdown', seen, { passive: true })
}

function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null)
  const [on, setOn] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, on] as const
}

// ---- looks ------------------------------------------------------------------

interface Look {
  skin: string
  shade: string
  hair: string
  brow: string
  browW: number
  /** Older faces: softer, half-closed eyelids and smile lines. */
  elder?: boolean
  lashes?: boolean
  mouthY: number
  /** Behind the body (long hair). */
  back?: ReactNode
  /** Clothes, drawn over the neck. */
  outfit: ReactNode
  /** Behind the head, moves with it (bun, bob). */
  headBack?: ReactNode
  hairFront: ReactNode
  /** Between the face and the mouth (beard). */
  beard?: ReactNode
  /** Over the mouth (moustache). */
  over?: ReactNode
  /** On top of everything on the face (glasses, bindi, earrings). */
  extras?: ReactNode
  /** Sleeves and joined hands for a namaste, in the outfit's colours. */
  sleeve: string
  trim: string
}

const BODY = 'M16 252C16 206 42 180 80 170Q100 179 120 170C158 180 184 206 184 252Z'

const LOOKS: Record<CastId, Look> = {
  // Elder, white beard and round glasses, cream kurta under a saffron shawl.
  mahacharya: {
    skin: '#C98B5E',
    shade: '#AB7047',
    hair: '#F4F1EA',
    brow: '#EEE9DF',
    browW: 4.6,
    elder: true,
    mouthY: 131,
    sleeve: '#FFF3DC',
    trim: '#C98A1E',
    outfit: (
      <>
        <path d={BODY} fill="#FFF3DC" />
        <path d="M80 170Q100 179 120 170" fill="none" stroke="#C98A1E" strokeWidth="3" />
        <path d="M120 170C152 177 178 198 183 234L184 252H150C146 222 132 196 106 183Z" fill="#E8742A" />
        <path d="M80 170C48 177 22 198 17 234L16 252H50C54 222 68 196 94 183Z" fill="#E8742A" />
        <path d="M106 183C132 196 146 222 150 252M94 183C68 196 54 222 50 252" fill="none" stroke="#FFC95C" strokeWidth="3" />
        <path d="M110 186C134 200 146 224 149 252M90 186C66 200 54 224 51 252" fill="none" stroke="#B4451A" strokeWidth="1.6" strokeDasharray="2 3" />
      </>
    ),
    headBack: (
      <>
        <ellipse cx="51" cy="96" rx="11" ry="22" fill="#F4F1EA" />
        <ellipse cx="149" cy="96" rx="11" ry="22" fill="#F4F1EA" />
      </>
    ),
    hairFront: (
      <>
        <path d="M49 102C45 72 57 50 77 43C66 56 60 72 60 97Z" fill="#F4F1EA" />
        <path d="M151 102C155 72 143 50 123 43C134 56 140 72 140 97Z" fill="#F4F1EA" />
        <ellipse cx="90" cy="52" rx="14" ry="6" fill="#fff" opacity="0.22" transform="rotate(-14 90 52)" />
      </>
    ),
    beard: (
      <>
        <path d="M51 108C53 152 74 186 100 190C126 186 147 152 149 108C143 126 133 137 122 139C114 134 86 134 78 139C67 137 57 126 51 108Z" fill="#F4F1EA" />
        <path d="M70 150q6 10 4 22M100 160v20M130 150q-6 10-4 22M86 156q2 10 0 18M114 156q-2 10 0 18" fill="none" stroke="#DCD5C8" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
    over: <path d="M79 129C85 119 95 119 100 124C105 119 115 119 121 129C114 126 107 127 100 126C93 127 86 126 79 129Z" fill="#F4F1EA" />,
    extras: (
      <g fill="none" stroke="#5B3A1E" strokeWidth="2.4">
        <circle cx="81" cy="101" r="14" fill="#fff" fillOpacity="0.1" />
        <circle cx="119" cy="101" r="14" fill="#fff" fillOpacity="0.1" />
        <path d="M95 99Q100 95 105 99M67 99 51 95M133 99 149 95" strokeLinecap="round" />
      </g>
    ),
  },

  // Young woman, maths: long hair, teal kurta, pink dupatta.
  meera: {
    skin: '#DDA574',
    shade: '#C2875A',
    hair: '#24150F',
    brow: '#2A1810',
    browW: 3.2,
    lashes: true,
    mouthY: 128,
    sleeve: '#13A89E',
    trim: '#F6C445',
    back: <path d="M45 98C38 150 42 198 58 218H142C158 198 162 150 155 98C151 60 129 39 100 39C71 39 49 60 45 98Z" fill="#24150F" />,
    // Repeated with the head so her long hair still shows when only the face is drawn.
    headBack: <path d="M45 98C40 136 44 156 54 164H146C156 156 160 136 155 98C151 60 129 39 100 39C71 39 49 60 45 98Z" fill="#24150F" />,
    outfit: (
      <>
        <path d={BODY} fill="#13A89E" />
        <path d="M80 170Q100 179 120 170" fill="none" stroke="#F6C445" strokeWidth="3" />
        <path d="M100 179V214" stroke="#F6C445" strokeWidth="2.4" />
        <path d="M78 171C64 190 58 222 60 252H82C81 224 87 197 97 178Z" fill="#FF7AA8" />
        <path d="M60 252C58 222 64 190 78 171" fill="none" stroke="#FFD1E1" strokeWidth="2" />
      </>
    ),
    hairFront: <path d="M47 106C41 58 70 36 100 37C130 36 159 58 153 106C150 86 143 70 132 60C123 67 110 64 100 53C90 64 77 67 68 60C57 70 50 86 47 106Z" fill="#24150F" />,
    extras: (
      <>
        <circle cx="100" cy="83" r="2.6" fill="#E11D48" />
        <circle cx="48" cy="118" r="3.2" fill="#F5B301" />
        <circle cx="152" cy="118" r="3.2" fill="#F5B301" />
        <path d="M48 121v5M152 121v5" stroke="#F5B301" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },

  // Young man, physics: curly hair, mustard kurta with a pen in the pocket.
  arjun: {
    skin: '#A96B45',
    shade: '#8C5535',
    hair: '#1C120C',
    brow: '#1C120C',
    browW: 4,
    mouthY: 128,
    sleeve: '#F2B134',
    trim: '#1F6FB2',
    outfit: (
      <>
        <path d={BODY} fill="#F2B134" />
        <path d="M80 170Q100 179 120 170" fill="none" stroke="#1F6FB2" strokeWidth="3.4" />
        <path d="M100 179V204" stroke="#1F6FB2" strokeWidth="2.4" />
        <circle cx="100" cy="188" r="1.8" fill="#1F6FB2" />
        <circle cx="100" cy="198" r="1.8" fill="#1F6FB2" />
        <rect x="122" y="196" width="24" height="22" rx="4" fill="#D9952A" />
        <path d="M130 188v12" stroke="#1F6FB2" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    hairFront: (
      <g fill="#1C120C">
        <path d="M49 100C45 62 69 36 100 36C131 36 155 60 151 100C149 84 143 72 135 65C118 71 91 71 73 63C62 71 53 84 49 100Z" />
        <circle cx="64" cy="55" r="10" />
        <circle cx="79" cy="43" r="11" />
        <circle cx="97" cy="37" r="11" />
        <circle cx="115" cy="39" r="11" />
        <circle cx="131" cy="47" r="10" />
        <circle cx="142" cy="61" r="8" />
        <circle cx="56" cy="68" r="7" />
      </g>
    ),
  },

  // Middle-aged woman, chemistry: bob with a grey streak, purple glasses, lab coat.
  rekha: {
    skin: '#8C583A',
    shade: '#70432B',
    hair: '#1F1512',
    brow: '#1F1512',
    browW: 3.2,
    lashes: true,
    mouthY: 128,
    sleeve: '#FFFFFF',
    trim: '#7C4DFF',
    outfit: (
      <>
        <path d={BODY} fill="#FFFFFF" />
        <path d="M82 171L100 214L118 171Q100 179 82 171Z" fill="#7C4DFF" />
        <path d="M80 170L100 220L120 170M100 220V252" fill="none" stroke="#DADAE6" strokeWidth="2.4" />
        <rect x="128" y="204" width="24" height="24" rx="4" fill="none" stroke="#DADAE6" strokeWidth="2.4" />
        <rect x="134" y="192" width="6" height="18" rx="3" fill="#E9F6FF" stroke="#9FB8CC" strokeWidth="1.4" />
        <rect x="134.7" y="201" width="4.6" height="8.4" rx="2.3" fill="#2FA4E7" />
      </>
    ),
    headBack: <path d="M44 100C40 60 66 36 100 36C134 36 160 60 156 100L158 142C150 152 140 152 133 144H67C60 152 50 152 42 142Z" fill="#1F1512" />,
    hairFront: (
      <>
        <path d="M48 102C44 60 70 36 100 36C132 36 157 58 152 98C141 75 124 62 103 60C84 62 70 70 59 84C54 90 50 96 48 102Z" fill="#1F1512" />
        <path d="M106 40C96 46 87 55 80 66" fill="none" stroke="#B9B9B9" strokeWidth="4.5" strokeLinecap="round" />
      </>
    ),
    extras: (
      <>
        <circle cx="100" cy="84" r="2.2" fill="#9F1239" />
        <g fill="none" stroke="#7C4DFF" strokeWidth="2.6">
          <rect x="67" y="90" width="28" height="22" rx="8" fill="#fff" fillOpacity="0.1" />
          <rect x="105" y="90" width="28" height="22" rx="8" fill="#fff" fillOpacity="0.1" />
          <path d="M95 99Q100 96 105 99M67 98 51 95M133 98 149 95" strokeLinecap="round" />
        </g>
      </>
    ),
  },

  // Grandmother, biology: grey bun with a flower, green saree with a gold border.
  dadi: {
    skin: '#BC855B',
    shade: '#9D6A43',
    hair: '#D9D5CF',
    brow: '#B6AFA6',
    browW: 3.6,
    elder: true,
    lashes: true,
    mouthY: 129,
    sleeve: '#2E9F5B',
    trim: '#F2C14E',
    outfit: (
      <>
        <path d={BODY} fill="#2E9F5B" />
        <path d="M80 170Q100 179 120 170" fill="none" stroke="#F2C14E" strokeWidth="3" />
        <path d="M120 170C148 182 162 210 166 252H140C136 220 124 196 104 184Z" fill="#247F48" />
        <path d="M140 252C136 220 124 196 104 184" fill="none" stroke="#F2C14E" strokeWidth="4" />
        <path d="M146 252C142 222 130 196 110 182" fill="none" stroke="#F2C14E" strokeWidth="1.4" strokeDasharray="3 3" />
      </>
    ),
    headBack: (
      <>
        <circle cx="100" cy="36" r="17" fill="#D9D5CF" />
        <path d="M88 30q12-6 24 0" fill="none" stroke="#BDB8B0" strokeWidth="2" />
        <g transform="translate(118 28)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5.2" fill="#FF8FB1" transform={`rotate(${a})`} />
          ))}
          <circle r="3" fill="#FFD54A" />
        </g>
      </>
    ),
    hairFront: <path d="M47 104C42 60 70 38 100 39C130 38 158 60 153 104C149 84 141 69 128 60C119 66 108 64 100 55C92 64 81 66 72 60C59 69 51 84 47 104Z" fill="#D9D5CF" />,
    extras: (
      <>
        <circle cx="100" cy="83" r="3.4" fill="#D62839" />
        <circle cx="48" cy="117" r="3.4" fill="#F5B301" />
        <circle cx="152" cy="117" r="3.4" fill="#F5B301" />
        <path d="M82 124q-3 6 1 11M118 124q3 6-1 11M66 96l-4-2M66 102l-4 1M134 96l4-2M134 102l4 1" fill="none" stroke="#9D6A43" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
}

const HEAD = 'M100 40C133 40 153 63 153 98C153 131 131 153 100 153C69 153 47 131 47 98C47 63 67 40 100 40Z'
const EYES = [81, 119] as const

function mouthPath(y0: number, w: number, open: number, smile: number) {
  const top = y0 + 3 + 3 * smile
  const bot = y0 + 5 + 3 * smile + 24 * open
  return `M${100 - w} ${y0}Q100 ${top} ${100 + w} ${y0}Q100 ${bot} ${100 - w} ${y0}Z`
}

/** The resting mouth for each mood: [half-width, open, smile]. */
const MOUTH: Record<Mood, [number, number, number]> = {
  idle: [12, 0, 1],
  talk: [11, 0, 1],
  listen: [7, 0.22, 0.4],
  happy: [15, 0.62, 1.4],
  kind: [10, 0, 0.5],
}

const BROW_LIFT: Record<Mood, number> = { idle: 0, talk: -1, listen: -4, happy: -2, kind: -2 }

export function Acharya({
  id,
  mood = 'idle',
  pose = 'none',
  level,
  crop = 'bust',
  className = '',
  style,
  title,
}: {
  id: CastId
  mood?: Mood
  pose?: Pose
  /** 0..1 loudness while Mahacharya speaks: moves the lips. */
  level?: (now: number) => number
  crop?: 'bust' | 'head'
  className?: string
  style?: CSSProperties
  title?: string
}) {
  const L = LOOKS[id]
  const uid = useId().replace(/[:«»]/g, '')
  const [root, onScreen] = useOnScreen<SVGSVGElement>()
  const irises = useRef<SVGGElement>(null)
  const mouth = useRef<SVGPathElement>(null)
  const mouthClip = useRef<SVGPathElement>(null)
  const teeth = useRef<SVGRectElement>(null)
  const tongue = useRef<SVGEllipseElement>(null)
  const look = useRef({ x: 0, y: 0, open: 0 })
  const box = useRef({ cx: 0, cy: 0, at: -1e9 })

  const [w, rest, smile] = MOUTH[mood]

  useAnimationFrame(() => {
    if (!onScreen) return
    const now = performance.now()
    const s = look.current

    // Eyes: glance at the child's finger for a moment, then back to the child.
    let tx = 0
    let ty = 0
    if (now - gaze.at < 1800 && root.current) {
      if (now - box.current.at > 400) {
        const r = root.current.getBoundingClientRect()
        box.current = { cx: r.left + r.width / 2, cy: r.top + r.height * (crop === 'head' ? 0.5 : 0.4), at: now }
      }
      const dx = gaze.x - box.current.cx
      const dy = gaze.y - box.current.cy
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 260)
      tx = (dx / d) * 3.2 * k
      ty = (dy / d) * 2.6 * k
    }
    s.x += (tx - s.x) * 0.12
    s.y += (ty - s.y) * 0.12
    irises.current?.setAttribute('transform', `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)

    // Lips: follow the voice while talking.
    let open = rest
    if (mood === 'talk' && level) {
      const lv = level(now)
      open = Math.max(0, Math.min(0.75, (lv - 0.3) * 1.7))
    }
    s.open += (open - s.open) * (open > s.open ? 0.5 : 0.28)
    const d = mouthPath(L.mouthY, w, s.open, smile)
    mouth.current?.setAttribute('d', d)
    mouthClip.current?.setAttribute('d', d)
    teeth.current?.setAttribute('opacity', s.open > 0.28 ? '1' : '0')
    tongue.current?.setAttribute('opacity', s.open > 0.2 ? '1' : '0')
    tongue.current?.setAttribute('cy', String(L.mouthY + (5 + 3 * smile + 24 * s.open) / 2 - 1))
  })

  const happy = mood === 'happy'
  const lift = BROW_LIFT[mood]
  const inner = mood === 'kind' ? 3 : 0 // brows tilt up in the middle: gentle, not cross
  const viewBox = crop === 'head' ? '34 26 132 132' : '0 0 200 252'
  const d0 = mouthPath(L.mouthY, w, rest, smile)

  return (
    <svg
      ref={root}
      className={`acharya ac-${id} mood-${mood} ${className}`}
      viewBox={viewBox}
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        {EYES.map((cx, i) => (
          <clipPath id={`${uid}e${i}`} key={cx}>
            <ellipse cx={cx} cy="101" rx="10.5" ry="12" />
          </clipPath>
        ))}
        <clipPath id={`${uid}m`}>
          <path ref={mouthClip} d={d0} />
        </clipPath>
      </defs>

      {crop === 'bust' && (
        <g className="ac-body">
          {L.back}
          <path d="M86 132V168Q100 178 114 168V132Z" fill={L.shade} />
          {L.outfit}
          {pose === 'namaste' && (
            <g className="ac-namaste">
              <path d="M52 252C62 240 80 228 94 224L98 238C88 242 78 248 76 252Z" fill={L.sleeve} />
              <path d="M148 252C138 240 120 228 106 224L102 238C112 242 122 248 124 252Z" fill={L.sleeve} />
              <path d="M92 228L98 238M108 228L102 238" stroke={L.trim} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M100 188C92 198 89 214 92 232H108C111 214 108 198 100 188Z" fill={L.skin} />
              <path d="M100 192V230" stroke={L.shade} strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}
          {pose === 'wave' && (
            <g className="ac-wave">
              <path d="M156 212C164 196 170 180 172 166L186 168C186 184 180 202 172 216Z" fill={L.sleeve} />
              <path d="M172 166l14 2" stroke={L.trim} strokeWidth="3" strokeLinecap="round" />
              <g fill={L.skin}>
                <ellipse cx="179" cy="153" rx="10" ry="12" />
                <rect x="170" y="133" width="5" height="14" rx="2.5" />
                <rect x="176" y="130" width="5" height="16" rx="2.5" />
                <rect x="182" y="132" width="5" height="15" rx="2.5" />
                <rect x="187.5" y="137" width="4.5" height="12" rx="2.25" />
                <rect x="163" y="148" width="11" height="5" rx="2.5" transform="rotate(-30 168 150)" />
              </g>
            </g>
          )}
        </g>
      )}

      <g className="ac-head">
        {L.headBack}
        <ellipse cx="49" cy="104" rx="8" ry="11.5" fill={L.skin} />
        <ellipse cx="151" cy="104" rx="8" ry="11.5" fill={L.skin} />
        <path d="M47 98q-3 6 1 12M153 98q3 6-1 12" fill="none" stroke={L.shade} strokeWidth="2" strokeLinecap="round" />
        <path d={HEAD} fill={L.skin} />
        <ellipse cx="100" cy="150" rx="26" ry="4" fill={L.shade} opacity="0.35" />

        {/* cheeks */}
        <ellipse cx="69" cy="119" rx="8.5" ry="5.5" fill="#FF6F61" opacity={happy ? 0.42 : 0.26} />
        <ellipse cx="131" cy="119" rx="8.5" ry="5.5" fill="#FF6F61" opacity={happy ? 0.42 : 0.26} />

        {/* eyes */}
        {happy ? (
          <path d="M71 104Q81 92 91 104M109 104Q119 92 129 104" fill="none" stroke="#2A1A12" strokeWidth="3.6" strokeLinecap="round" />
        ) : (
          <g className="ac-eyes">
            {EYES.map((cx) => (
              <ellipse key={cx} cx={cx} cy="101" rx="10.5" ry="12" fill="#fff" />
            ))}
            <g ref={irises}>
              {EYES.map((cx, i) => (
                <g key={cx} clipPath={`url(#${uid}e${i})`}>
                  <circle cx={cx} cy="102" r="7.4" fill="#3A2418" />
                  <circle cx={cx} cy="102" r="3.8" fill="#120A06" />
                  <circle cx={cx + 2.5} cy="98.8" r="2.5" fill="#fff" />
                  <circle cx={cx - 2.2} cy="104.6" r="1.1" fill="#fff" />
                </g>
              ))}
            </g>
            {L.elder ? (
              <>
                {EYES.map((cx) => (
                  <path key={cx} d={`M${cx - 12} 99Q${cx} 77 ${cx + 12} 99Q${cx} 90 ${cx - 12} 99Z`} fill={L.skin} />
                ))}
                <path d="M70 97.5Q81 90 92 97.5M108 97.5Q119 90 130 97.5" fill="none" stroke="#3A2418" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <path d="M70.6 98Q81 80 91.4 98M108.6 98Q119 80 129.4 98" fill="none" stroke="#2A1A12" strokeWidth="2.2" strokeLinecap="round" />
            )}
            {L.lashes && <path d="M71 95.5l-3.4-2.6M129 95.5l3.4-2.6" stroke="#2A1A12" strokeWidth="2" strokeLinecap="round" />}
          </g>
        )}

        {/* brows */}
        <g transform={`translate(0 ${lift})`}>
          <path d={`M69 ${87 + inner * 0.2}Q80 ${80 - inner} 92 ${84 - inner}`} fill="none" stroke={L.brow} strokeWidth={L.browW} strokeLinecap="round" />
          <path d={`M108 ${84 - inner}Q120 ${80 - inner} 131 ${87 + inner * 0.2}`} fill="none" stroke={L.brow} strokeWidth={L.browW} strokeLinecap="round" />
        </g>

        {/* nose */}
        <path d="M99 104Q96 113 98.5 117Q101 118.5 104.5 116.5" fill="none" stroke={L.shade} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {L.beard}
        <path ref={mouth} d={d0} fill="#5B1A24" stroke="#6B2730" strokeWidth="2.4" strokeLinejoin="round" />
        <g clipPath={`url(#${uid}m)`}>
          <rect ref={teeth} x="80" y={L.mouthY - 2} width="40" height="7" fill="#fff" opacity={rest > 0.28 ? 1 : 0} />
          <ellipse ref={tongue} cx="100" cy={L.mouthY + 12} rx={w * 0.55} ry="4" fill="#E86A78" opacity={rest > 0.2 ? 1 : 0} />
        </g>
        {L.over}
        {L.hairFront}
        {L.extras}
      </g>
    </svg>
  )
}
