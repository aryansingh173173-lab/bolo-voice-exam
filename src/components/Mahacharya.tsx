import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { useAnimationFrame } from 'motion/react'

/**
 * Mahacharya Ji, drawn in SVG after his photo (assets/mahacharya-photo.jpg): the yellow
 * head cloth whose edge runs straight across just above his eyebrows (ears uncovered),
 * thick dark brows, calm deep-set eyes, clean-shaven, and the golden Karmyog polo with
 * green collar tipping and the green "karmyog" logo.
 *
 * Drawn rather than photographed so he can look at the child, blink, move his lips with
 * his voice and react to answers. Eye contact: the eyes look straight out of the screen
 * and glance at the child's finger for a moment when they touch or move.
 */

export type Mood = 'idle' | 'listen' | 'happy' | 'kind'
export type Pose = 'none' | 'namaste' | 'wave' | 'waveLeft'
/**
 * One Mahacharya per language, each in his or her own colours:
 * hi is the main Mahacharya Ji, as in the photo (yellow head cloth, yellow Karmyog polo);
 * en is a man in blue (blue head cloth and polo, a neat moustache);
 * bn is a woman in a white sari with a red border and a red blouse, the same head cloth in red,
 * a bindi and gold earrings.
 */
export type Look = 'hi' | 'en' | 'bn'

export const MAHACHARYA_NAME = { en: 'Mahacharya Ji', hi: 'महाचार्य जी', bn: 'মহাচার্য জি' } as const

// ---- where the child is pointing (shared by every drawing on screen) --------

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

// ---- colours ---------------------------------------------------------------------

interface Palette {
  skin: string
  shade: string
  /** Head cloth: [colour, folds, highlights]. All three wear it. */
  cloth: [string, string, string]
  /** Hair showing at the temples (the woman). */
  hair?: string
  shirt: string
  shirtDark: string
  /** Collar tipping and logo. */
  accent: string
  moustache?: boolean
  woman?: boolean
}

const LOOKS: Record<Look, Palette> = {
  // From the photo.
  hi: { skin: '#BC7B5F', shade: '#97583F', cloth: ['#F9C431', '#E2A21A', '#FFE07C'], shirt: '#F7B51D', shirtDark: '#E39F0E', accent: '#1F8A3E' },
  en: { skin: '#C98E6B', shade: '#A46A4C', cloth: ['#5AABF2', '#2F7FD0', '#B4DBFF'], shirt: '#3D8BDB', shirtDark: '#2C6CB4', accent: '#FFFFFF', moustache: true },
  bn: { skin: '#C48761', shade: '#A0654A', cloth: ['#D7344A', '#A71B2F', '#F497A3'], hair: '#1D130F', shirt: '#C61F33', shirtDark: '#A0162A', accent: '#F2C14E', woman: true },
}
const BROW = '#2A1A13'
const SARI = '#FFF8EE'
const SARI_BORDER = '#D21F3C'

const HEAD = 'M100 42C134 42 152 64 152 100C152 135 130 158 100 158C70 158 48 135 48 100C48 64 66 42 100 42Z'
const BODY = 'M16 252C16 206 42 180 80 170Q100 179 120 170C158 180 184 206 184 252Z'
const EYES = [81, 119] as const
const MOUTH_Y = 132

function mouthPath(w: number, open: number, smile: number) {
  const top = MOUTH_Y + 3 + 3 * smile
  const bot = MOUTH_Y + 5 + 3 * smile + 22 * open
  return `M${100 - w} ${MOUTH_Y}Q100 ${top} ${100 + w} ${MOUTH_Y}Q100 ${bot} ${100 - w} ${MOUTH_Y}Z`
}

/** The resting mouth for each mood: [half-width, open, smile]. */
const MOUTH: Record<Mood, [number, number, number]> = {
  idle: [11, 0, 0.7],
  listen: [7, 0.18, 0.3],
  happy: [14, 0.55, 1.4],
  kind: [10, 0, 0.5],
}
const BROW_LIFT: Record<Mood, number> = { idle: 0, listen: -2, happy: -1, kind: -1 }

export function Mahacharya({
  look = 'hi',
  mood = 'idle',
  pose = 'none',
  level,
  crop = 'bust',
  className = '',
  style,
  title,
}: {
  look?: Look
  mood?: Mood
  pose?: Pose
  /** 0..1 loudness of his voice: moves his lips, the glow behind him and the sound waves. */
  level?: (now: number) => number
  /** 'bust' is head to chest; 'head' is a square head shot for round avatars. */
  crop?: 'bust' | 'head'
  className?: string
  style?: CSSProperties
  title?: string
}) {
  const uid = useId().replace(/[:«»]/g, '')
  const wrap = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const irises = useRef<SVGGElement>(null)
  const mouth = useRef<SVGPathElement>(null)
  const mouthClip = useRef<SVGPathElement>(null)
  const teeth = useRef<SVGRectElement>(null)
  const anim = useRef({ x: 0, y: 0, open: 0, lv: 0 })
  const box = useRef({ cx: 0, cy: 0, at: -1e9 })
  const [onScreen, setOnScreen] = useState(true)
  const [w, rest, smile] = MOUTH[mood]
  const P = LOOKS[look]
  const { skin: SKIN, shade: SHADE, shirt: SHIRT, shirtDark: SHIRT_DARK } = P

  useEffect(() => {
    const el = svg.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useAnimationFrame(() => {
    if (!onScreen) return
    const now = performance.now()
    const s = anim.current

    // Eyes: glance at the child's finger for a moment, then back to the child.
    let tx = 0
    let ty = 0
    if (now - gaze.at < 1800 && svg.current) {
      if (now - box.current.at > 400) {
        const r = svg.current.getBoundingClientRect()
        box.current = { cx: r.left + r.width / 2, cy: r.top + r.height * (crop === 'head' ? 0.5 : 0.4), at: now }
      }
      const dx = gaze.x - box.current.cx
      const dy = gaze.y - box.current.cy
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 260)
      tx = (dx / d) * 3 * k
      ty = (dy / d) * 2.2 * k
    }
    s.x += (tx - s.x) * 0.12
    s.y += (ty - s.y) * 0.12
    irises.current?.setAttribute('transform', `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)

    // Lips, glow and sound waves follow his voice (not the child's, while he listens).
    const lv = level && mood !== 'listen' ? level(now) : 0
    s.lv += (lv - s.lv) * (lv > s.lv ? 0.35 : 0.12)
    wrap.current?.style.setProperty('--lv', s.lv.toFixed(3))
    const open = Math.max(rest, Math.min(0.7, (lv - 0.3) * 1.6))
    s.open += (open - s.open) * (open > s.open ? 0.5 : 0.28)
    const d = mouthPath(w, s.open, smile)
    mouth.current?.setAttribute('d', d)
    mouthClip.current?.setAttribute('d', d)
    teeth.current?.setAttribute('opacity', s.open > 0.25 ? '1' : '0')
  })

  const happy = mood === 'happy'
  const lift = BROW_LIFT[mood]
  const inner = mood === 'kind' ? 2.5 : 0 // brows rise in the middle: gentle, not cross
  const d0 = mouthPath(w, rest, smile)

  const art = (
    <svg
      ref={svg}
      className={crop === 'head' ? `guru-face ${className}` : 'guru-art'}
      viewBox={crop === 'head' ? '28 16 144 144' : '0 0 200 252'}
      style={crop === 'head' ? style : undefined}
      role={crop === 'head' && title ? 'img' : undefined}
      aria-label={crop === 'head' ? title : undefined}
      aria-hidden={crop === 'head' && title ? undefined : true}
    >
      <defs>
        {EYES.map((cx, i) => (
          <clipPath id={`${uid}e${i}`} key={cx}>
            <ellipse cx={cx} cy="102" rx="10" ry="10.5" />
          </clipPath>
        ))}
        <clipPath id={`${uid}m`}>
          <path ref={mouthClip} d={d0} />
        </clipPath>
      </defs>

      {crop === 'bust' && (
        <g className="ac-body">
          <path d="M86 134V168Q100 178 114 168V134Z" fill={SHADE} />
          {P.woman ? (
            <>
              {/* red blouse, white sari with a red border over her shoulder */}
              <path d={BODY} fill={SHIRT} />
              <path d="M80 170Q100 182 120 170" fill="none" stroke={SHIRT_DARK} strokeWidth="3" />
              <path d="M118 170C148 181 165 208 169 252H133C129 222 120 198 103 183Z" fill={SARI} />
              <path d="M133 252C129 222 120 198 103 183" fill="none" stroke={SARI_BORDER} strokeWidth="6" />
              <path d="M169 252C165 208 148 181 118 170" fill="none" stroke={SARI_BORDER} strokeWidth="5" />
              <path d="M139 252C135 224 126 201 110 186" fill="none" stroke={P.accent} strokeWidth="1.4" strokeDasharray="3 3" />
            </>
          ) : (
            <>
              {/* Karmyog polo */}
              <path d={BODY} fill={SHIRT} />
              <path d="M16 252C16 214 32 194 56 182L50 252Z M184 252C184 214 168 194 144 182L150 252Z" fill={SHIRT_DARK} opacity="0.45" />
              <path d="M100 178V216" stroke={SHIRT_DARK} strokeWidth="2.2" />
              {[187, 198, 209].map((y) => (
                <circle key={y} cx="100" cy={y} r="1.9" fill={SHIRT_DARK} />
              ))}
              <path d="M81 168C77 177 72 186 67 194L91 188L100 178Z" fill={SHIRT} stroke={SHIRT_DARK} strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M119 168C123 177 128 186 133 194L109 188L100 178Z" fill={SHIRT} stroke={SHIRT_DARK} strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M70 190.5L89.5 185.8M72.4 186.6L89.8 182.4M130 190.5L110.5 185.8M127.6 186.6L110.2 182.4" stroke={P.accent} strokeWidth="1.4" strokeLinecap="round" />
              <g transform="translate(120 202)">
                <path d="M24 -8c-2.6 1.6-2.8 4.6 0 6.6c2.8-2 2.6-5 0-6.6z" fill={P.accent} />
                <text x="0" y="6" fontSize="11" fontWeight="800" fill={P.accent} fontFamily="'Baloo 2', ui-rounded, sans-serif">
                  karmyog
                </text>
                <path d="M1 10H44" stroke={P.accent} strokeWidth="0.8" opacity="0.7" />
              </g>
            </>
          )}
          {pose === 'namaste' && (
            <g>
              <path d="M52 252C62 240 80 228 94 224L98 238C88 242 78 248 76 252Z" fill={SHIRT} stroke={SHIRT_DARK} strokeWidth="1.2" />
              <path d="M148 252C138 240 120 228 106 224L102 238C112 242 122 248 124 252Z" fill={SHIRT} stroke={SHIRT_DARK} strokeWidth="1.2" />
              <path d="M100 188C92 198 89 214 92 232H108C111 214 108 198 100 188Z" fill={SKIN} />
              <path d="M100 192V230" stroke={SHADE} strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}
          {(pose === 'wave' || pose === 'waveLeft') && (
            <g transform={pose === 'waveLeft' ? 'translate(200 0) scale(-1 1)' : undefined}>
              <g className="ac-wave">
                <path d="M154 214C163 197 169 181 171 166L186 168C186 185 180 203 171 218Z" fill={SHIRT} stroke={SHIRT_DARK} strokeWidth="1.2" />
                <g fill={SKIN}>
                  <ellipse cx="179" cy="153" rx="10" ry="12" />
                  <rect x="170" y="133" width="5" height="14" rx="2.5" />
                  <rect x="176" y="130" width="5" height="16" rx="2.5" />
                  <rect x="182" y="132" width="5" height="15" rx="2.5" />
                  <rect x="187.5" y="137" width="4.5" height="12" rx="2.25" />
                  <rect x="163" y="148" width="11" height="5" rx="2.5" transform="rotate(-30 168 150)" />
                </g>
              </g>
            </g>
          )}
        </g>
      )}

      <g className="ac-head">
        {/* ears: the head cloth stops above them */}
        <ellipse cx="47" cy="106" rx="9" ry="13" fill={SKIN} />
        <ellipse cx="153" cy="106" rx="9" ry="13" fill={SKIN} />
        <path d="M45 99q-3 7 1 14M155 99q3 7-1 14" fill="none" stroke={SHADE} strokeWidth="2" strokeLinecap="round" />
        <path d={HEAD} fill={SKIN} />

        {/* a clean-shaven shadow round the mouth and chin (the men) */}
        {!P.woman && (
          <path d="M80 128C84 147 92 154 100 154C108 154 116 147 120 128C113 139 107 143 100 143C93 143 87 139 80 128Z" fill={SHADE} opacity="0.07" />
        )}
        {!P.woman && <ellipse cx="100" cy="126.5" rx="13" ry="3.5" fill={SHADE} opacity="0.08" />}
        <ellipse cx="69" cy="121" rx="8" ry="5" fill="#FF6F61" opacity={happy ? 0.32 : P.woman ? 0.24 : 0.14} />
        <ellipse cx="131" cy="121" rx="8" ry="5" fill="#FF6F61" opacity={happy ? 0.32 : P.woman ? 0.24 : 0.14} />

        {/* eyes: calm, a little heavy-lidded, looking straight at the child */}
        {happy ? (
          <path d="M71 104Q81 94 91 104M109 104Q119 94 129 104" fill="none" stroke={BROW} strokeWidth="3.4" strokeLinecap="round" />
        ) : (
          <g className="ac-eyes">
            {EYES.map((cx) => (
              <ellipse key={cx} cx={cx} cy="102" rx="10" ry="10.5" fill="#fff" />
            ))}
            <g ref={irises}>
              {EYES.map((cx, i) => (
                <g key={cx} clipPath={`url(#${uid}e${i})`}>
                  <circle cx={cx} cy="103" r="6.8" fill="#3B2216" />
                  <circle cx={cx} cy="103" r="3.5" fill="#110805" />
                  <circle cx={cx + 2.3} cy="100.2" r="2.2" fill="#fff" />
                  <circle cx={cx - 2} cy="105.4" r="1" fill="#fff" />
                </g>
              ))}
            </g>
            {P.woman ? (
              <>
                <path d="M71 99Q81 85 91 99M109 99Q119 85 129 99" fill="none" stroke="#24160F" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M71.5 97.5l-3.4-2.4M128.5 97.5l3.4-2.4" stroke="#24160F" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <>
                {EYES.map((cx) => (
                  <path key={cx} d={`M${cx - 11.5} 101Q${cx} 81 ${cx + 11.5} 101Q${cx} 92.5 ${cx - 11.5} 101Z`} fill={SKIN} />
                ))}
                <path d="M70 99.5Q81 92.5 92 99.5M108 99.5Q119 92.5 130 99.5" fill="none" stroke="#3A2418" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M73 112.5Q81 115.5 89 112.5M111 112.5Q119 115.5 127 112.5" fill="none" stroke={SHADE} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
              </>
            )}
          </g>
        )}

        {/* thick, nearly straight brows */}
        <g transform={`translate(0 ${lift})`}>
          <path d={`M67 ${90 + inner * 0.2}Q79 ${85 - inner} 93 ${88.5 - inner}`} fill="none" stroke={BROW} strokeWidth={P.woman ? 3.2 : 5} strokeLinecap="round" />
          <path d={`M107 ${88.5 - inner}Q121 ${85 - inner} 133 ${90 + inner * 0.2}`} fill="none" stroke={BROW} strokeWidth={P.woman ? 3.2 : 5} strokeLinecap="round" />
        </g>

        {/* broad nose and the lines beside it */}
        <path d="M97 102Q95 112 91 117Q95 121.5 100 120.5Q105 121.5 109 117Q105 112 103 102" fill="none" stroke={SHADE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M86 121Q81 129 84 137M114 121Q119 129 116 137" fill="none" stroke={SHADE} strokeWidth="1.6" strokeLinecap="round" opacity={P.woman ? 0.3 : 0.6} />

        {/* thin lips */}
        <path ref={mouth} d={d0} fill="#5A2424" stroke={P.woman ? '#B0414C' : '#7A3A33'} strokeWidth={P.woman ? 2.8 : 2.2} strokeLinejoin="round" />
        <g clipPath={`url(#${uid}m)`}>
          <rect ref={teeth} x="82" y={MOUTH_Y - 2} width="36" height="6.5" fill="#fff" opacity={rest > 0.25 ? 1 : 0} />
        </g>

        {P.moustache && (
          <path d="M85 126C91 120.5 96 120.5 100 123C104 120.5 109 120.5 115 126C109 127 104 126.2 100 125.4C96 126.2 91 127 85 126Z" fill={BROW} />
        )}

        {P.woman && (
          <>
            {/* a little hair at her temples below the cloth, bindi, gold earrings */}
            <path d="M47 86C45 95 46 103 49 108L55 104C53 98 53 92 55 86ZM153 86C155 95 154 103 151 108L145 104C147 98 147 92 145 86Z" fill={P.hair} />
            <circle cx="100" cy="90.5" r="3.2" fill="#C8102E" />
            <circle cx="46" cy="121" r="3.6" fill="#F2C14E" />
            <circle cx="154" cy="121" r="3.6" fill="#F2C14E" />
            <path d="M46 124.5v4M154 124.5v4" stroke="#F2C14E" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {/* the head cloth: wrapped over the top, its edge level just above the brows, ears uncovered */}
        <path d="M44 88C39 50 66 22 100 21C136 21 163 48 157 88C150 83 132 79.5 100 79.5C68 79.5 51 83 44 88Z" fill={P.cloth[0]} />
        {/* wrapped layers, each rising a little to the right, as in the photo */}
        <g fill="none" strokeLinecap="round">
          <path d="M45 79C80 64 124 58 156 64M47 63C80 49 122 43 154 48M55 47C84 35 118 31 146 34M70 33C92 26 114 24 132 26" stroke={P.cloth[1]} strokeWidth="2.6" />
          <path d="M47 75C80 61 122 55 155 60M50 59C82 46 120 40 152 45M60 43C86 33 116 29 142 31" stroke={P.cloth[2]} strokeWidth="1.7" opacity="0.85" />
        </g>
        <path d="M128 24C140 26 150 34 154 46C146 40 137 36 127 34Z" fill={P.cloth[1]} opacity="0.7" />
        <path d="M44 88C51 80 68 75.5 100 75.5C132 75.5 150 80 157 88C150 84.5 132 82 100 82C68 82 51 84.5 44 88Z" fill={P.cloth[1]} />
      </g>
    </svg>
  )

  if (crop === 'head') return art
  return (
    <div
      ref={wrap}
      className={`guru mood-${mood} ${className}`}
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <i className="halo" />
      {art}
      <span className="waves">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}
