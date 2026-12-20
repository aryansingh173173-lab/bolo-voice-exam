import { memo, useState, type CSSProperties } from 'react'

/**
 * The KarmYog Ashram around the Acharyas (Aryan, 20 Dec 2026: "design Karmayog Ashram
 * elements… everything in the background very very cool", bright colours children like,
 * animated, "taking care of the loading"). Everything here is drawn in code: a few KB, no
 * pictures to load except the courtyard, which comes after the first paint.
 *
 * Motion is transform and opacity only (the compositor does it), and none of it runs for
 * people who ask their device for less motion (styles.css hides the moving parts).
 */

/** The same "random" every time: the layout never jumps between renders or tests. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const PETAL_COLOURS = ['#ff8c1a', '#ffb81f', '#ff6a2b', '#ffd23f', '#ff5fa0']

/**
 * Falling marigold petals: each drifts sideways and flutters as it falls. `sides` keeps
 * them to the left and right fifths (over an Acharya, never across their face).
 */
const Petals = memo(function Petals({ count, seed, slow = 1, sides = false }: { count: number; seed: number; slow?: number; sides?: boolean }) {
  const rnd = seeded(seed)
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const style = {
          '--x': `${(sides ? (i % 2 ? 78 : 2) + rnd() * 20 : rnd() * 100).toFixed(1)}%`,
          '--dx': `${(rnd() * 80 - 40).toFixed(0)}px`,
          '--t': `${((9 + rnd() * 8) * slow).toFixed(1)}s`,
          '--d': `${(-rnd() * 16 * slow).toFixed(1)}s`,
          '--s': `${(8 + rnd() * 8).toFixed(0)}px`,
          '--c': PETAL_COLOURS[i % PETAL_COLOURS.length],
          '--sw': `${(2.4 + rnd() * 2).toFixed(1)}s`,
        } as CSSProperties
        return (
          <span key={i} className="petal" style={style}>
            <span className="petal-sway">
              <i />
            </span>
          </span>
        )
      })}
    </>
  )
})

/** A butterfly: two wings that flap, flying a slow loop across the picture. */
function Butterfly({ hue, path, delay }: { hue: 'orange' | 'blue'; path: 'a' | 'b' | 'c'; delay: number }) {
  const [wing, edge] = hue === 'orange' ? ['#ff9f1c', '#c2410c'] : ['#38bdf8', '#0e7490']
  return (
    <span className={`butterfly fly-${path}`} style={{ animationDelay: `${delay}s` } as CSSProperties}>
      <svg viewBox="0 0 40 32" width="34" height="27" aria-hidden="true">
        <g className="wing l">
          <path d="M20 16 C12 2 2 2 3 10 C4 16 12 17 20 16 Z" fill={wing} stroke={edge} strokeWidth="1.4" />
          <path d="M20 16 C13 18 5 22 9 28 C13 31 18 24 20 16 Z" fill={wing} stroke={edge} strokeWidth="1.4" />
          <circle cx="8" cy="9" r="1.8" fill="#fff" />
        </g>
        <g className="wing r">
          <path d="M20 16 C28 2 38 2 37 10 C36 16 28 17 20 16 Z" fill={wing} stroke={edge} strokeWidth="1.4" />
          <path d="M20 16 C27 18 35 22 31 28 C27 31 22 24 20 16 Z" fill={wing} stroke={edge} strokeWidth="1.4" />
          <circle cx="32" cy="9" r="1.8" fill="#fff" />
        </g>
        <rect x="19" y="9" width="2" height="15" rx="1" fill="#3b2412" />
      </svg>
    </span>
  )
}

/** A paper kite bobbing in the sky, its tail swinging. */
function Kite({ colours, className }: { colours: [string, string, string, string]; className: string }) {
  return (
    <span className={`kite ${className}`}>
      <svg viewBox="0 0 60 110" width="46" height="84" aria-hidden="true">
        <path d="M30 2 L56 30 L30 30 Z" fill={colours[0]} />
        <path d="M30 2 L4 30 L30 30 Z" fill={colours[1]} />
        <path d="M4 30 L30 66 L30 30 Z" fill={colours[2]} />
        <path d="M56 30 L30 66 L30 30 Z" fill={colours[3]} />
        <path d="M30 2 L30 66 M4 30 L56 30" stroke="#5b3a1a" strokeWidth="1.2" opacity="0.5" />
        <g className="kite-tail">
          <path d="M30 66 C24 76 36 84 30 94 C26 100 32 104 30 108" fill="none" stroke="#5b3a1a" strokeWidth="1.2" opacity="0.6" />
          <path d="M30 76 l-6 -3 l0 6 Z M30 76 l6 -3 l0 6 Z" fill={colours[0]} />
          <path d="M30 92 l-6 -3 l0 6 Z M30 92 l6 -3 l0 6 Z" fill={colours[2]} />
        </g>
      </svg>
    </span>
  )
}

/** A few birds crossing the sky now and then. */
function Birds() {
  return (
    <span className="birds" aria-hidden="true">
      <svg viewBox="0 0 90 40" width="80" height="36">
        {[
          [8, 20, 1],
          [30, 10, 0.8],
          [48, 24, 0.9],
          [70, 14, 0.7],
        ].map(([x, y, s], i) => (
          <path key={i} className="bird" style={{ animationDelay: `${-i * 0.22}s` } as CSSProperties} d={`M${x} ${y} q${5 * s} ${-6 * s} ${10 * s} 0 q${5 * s} ${-6 * s} ${10 * s} 0`} fill="none" stroke="#3b3245" strokeWidth="2" strokeLinecap="round" />
        ))}
      </svg>
    </span>
  )
}

/** One loop of the garland: marigolds hanging between two ties, with the left tie's leaves and bead drop. */
const LOOP_W = 250
const LOOP_BEADS = Array.from({ length: 16 }, (_, k) => {
  const t = k / 15
  // A hanging curve: high at the two ties, lowest in the middle.
  return { x: t * LOOP_W, y: 10 + 46 * 4 * t * (1 - t), yellow: k % 2 === 1 }
})
function Tie({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} 4 q-18 6 -26 22 q16 -2 26 -22 Z`} fill="#2f9e44" />
      <path d={`M${x} 4 q18 6 26 22 q-16 -2 -26 -22 Z`} fill="#40b856" />
      <circle cx={x} cy={9} r={10} fill="url(#mg-o)" />
      <line x1={x} y1={17} x2={x} y2={40} stroke="#b45309" strokeWidth="1.5" />
      <circle cx={x} cy={45} r={6} fill="url(#mg-y)" />
      <circle cx={x} cy={58} r={5} fill="url(#mg-o)" />
    </g>
  )
}

/**
 * A marigold garland (toran) hung in loops across the top, each loop swaying a little:
 * the ashram dressed for a festival. Each loop is its own element, so the sway is done by
 * the compositor (no repainting); as many loops as fit, centred.
 */
export const Garland = memo(function Garland({ className = '' }: { className?: string }) {
  return (
    <div className={`garland ${className}`} aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <radialGradient id="mg-o" cx="40%" cy="35%" r="65%">
            <stop offset="0" stopColor="#ffd27a" />
            <stop offset="0.55" stopColor="#ff8a1a" />
            <stop offset="1" stopColor="#e2620a" />
          </radialGradient>
          <radialGradient id="mg-y" cx="40%" cy="35%" r="65%">
            <stop offset="0" stopColor="#fff2a8" />
            <stop offset="0.55" stopColor="#ffc21a" />
            <stop offset="1" stopColor="#e89b00" />
          </radialGradient>
        </defs>
      </svg>
      {Array.from({ length: 12 }, (_, l) => (
        <span key={l} className="loop" style={{ animationDelay: `${-l * 1.3}s`, animationDuration: `${5 + (l % 3)}s` } as CSSProperties}>
          <svg viewBox={`-28 0 ${LOOP_W + 28} 96`} preserveAspectRatio="xMinYMin meet">
            {LOOP_BEADS.map((b, k) => (
              <circle key={k} cx={b.x} cy={b.y} r={b.yellow ? 8.5 : 9.5} fill={b.yellow ? 'url(#mg-y)' : 'url(#mg-o)'} />
            ))}
            <Tie x={0} />
          </svg>
        </span>
      ))}
    </div>
  )
})

/**
 * The life in the air: petals, butterflies, kites and birds. `home` is the courtyard
 * (everything); `stage` is over an Acharya in their corner (a few petals and one
 * butterfly, so nothing pulls the child's eye from the talk). `burst` is a change of key
 * that throws a handful of petals up from the table (a right answer in a talk).
 */
export const Air = memo(function Air({ kind, burst }: { kind: 'home' | 'stage'; burst?: number }) {
  return (
    <div className={`air air-${kind}`} aria-hidden="true">
      {kind === 'home' && (
        <>
          <i className="sunrays" />
          <Kite className="k1" colours={['#ff5fa0', '#ffc21a', '#38bdf8', '#2fb36b']} />
          <Kite className="k2" colours={['#ff8a1a', '#13b5a8', '#ffd23f', '#8b5cf6']} />
          <Birds />
        </>
      )}
      <Petals count={kind === 'home' ? 14 : 6} seed={kind === 'home' ? 7 : 11} slow={kind === 'home' ? 1 : 1.25} sides={kind === 'stage'} />
      <Butterfly hue="orange" path={kind === 'home' ? 'a' : 'c'} delay={kind === 'home' ? -4 : -9} />
      {kind === 'home' && <Butterfly hue="blue" path="b" delay={-13} />}
      {burst ? <Burst key={burst} /> : null}
    </div>
  )
})

/** A handful of petals thrown up from the middle of the table, falling back down. */
function Burst() {
  const rnd = seeded(23)
  return (
    <span className="burst">
      {Array.from({ length: 16 }, (_, i) => {
        const a = (-160 + rnd() * 140) * (Math.PI / 180)
        const d = 130 + rnd() * 150
        const style = {
          '--bx': `${(Math.cos(a) * d).toFixed(0)}px`,
          '--by': `${(Math.sin(a) * d).toFixed(0)}px`,
          '--c': PETAL_COLOURS[i % PETAL_COLOURS.length],
          '--r': `${(rnd() * 540 - 270).toFixed(0)}deg`,
          animationDelay: `${(rnd() * 0.12).toFixed(2)}s`,
        } as CSSProperties
        return <i key={i} style={style} />
      })}
    </span>
  )
}

/**
 * The ashram courtyard behind the home page and the sign-in: a tiny blurred copy at once,
 * the real picture fading in when it has loaded (phones held upright get the tall one).
 */
export function Courtyard() {
  const [ready, setReady] = useState(false)
  const base = import.meta.env.BASE_URL
  return (
    <div className="courtyard" aria-hidden="true" style={{ ['--wash-wide' as string]: `url(${base}ashram/courtyard-wide-wash.webp)`, ['--wash-tall' as string]: `url(${base}ashram/courtyard-tall-wash.webp)` } as CSSProperties}>
      <picture>
        <source media="(orientation: portrait)" srcSet={`${base}ashram/courtyard-tall.webp`} />
        <img
          className={ready ? 'in' : ''}
          src={`${base}ashram/courtyard-wide.webp`}
          alt=""
          decoding="async"
          fetchPriority="low"
          onLoad={() => setReady(true)}
          ref={(el) => {
            if (el?.complete && el.naturalWidth && !ready) setReady(true)
          }}
        />
      </picture>
    </div>
  )
}
