import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAnimationFrame } from 'motion/react'
import type { Turn } from '../lib/runner'

/**
 * The talk written on an old scroll lying over the picture (Mahacharya Ji, call of
 * 23 Dec 2026: "let the screen be the visual", the words in a translucent box over it; Aryan:
 * "an ancient scroll on which all the text is getting written"). The picture fills the screen
 * behind it.
 *
 * The scroll unrolls when the talk opens. The Acharya's newest line is written word by word
 * in step with their voice (`said`, 0..1), a quill moving along with it; the child's own words
 * follow in green ink. Older lines roll up under the top edge. The paper grows and shrinks
 * with what is on it: the class balloons, subject tiles and choices sit on it too (`children`).
 */
export function Scroll({
  turns,
  live,
  thinking,
  said,
  children,
}: {
  turns: Turn[]
  /** The child's words while they are still talking. */
  live: string
  /** Label for the three dots while the Acharya thinks; null when they aren't. */
  thinking: string | null
  said: () => number
  children: ReactNode
}) {
  const paper = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const convo = useRef<HTMLDivElement>(null)
  const quill = useRef<SVGSVGElement>(null)
  const [height, setHeight] = useState<number>()
  const newest = turns[turns.length - 1]

  // The paper's height follows its content smoothly.
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const fit = () => setHeight(el.offsetHeight)
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // A new line comes into view from its first word (a long story is then followed as it is
  // written); the child's words and the dots are always in view.
  useEffect(() => {
    const box = convo.current
    if (!box) return
    const show = () => {
      const last = box.querySelector<HTMLElement>('.line:last-of-type')
      if (!last) return
      const fits = last.offsetHeight <= box.clientHeight - 20
      box.scrollTo({ top: fits ? box.scrollHeight : last.offsetTop - 14, behavior: 'smooth' })
    }
    show()
    const id = setTimeout(show, 480) // again once the paper has finished growing
    return () => clearTimeout(id)
  }, [newest?.n, live, thinking])

  /** The quill's nib goes to the end of the word just written; the paper rolls on to keep it in view. */
  const follow = (word: HTMLElement | null) => {
    const q = quill.current
    if (!q) return
    if (!word) {
      q.classList.remove('on')
      return
    }
    const box = convo.current!
    const low = word.offsetTop + word.offsetHeight + 12
    if (low > box.scrollTop + box.clientHeight) box.scrollTo({ top: low - box.clientHeight + word.offsetHeight, behavior: 'smooth' })
    const w = word.getBoundingClientRect()
    const p = paper.current!.getBoundingClientRect()
    // While the paper is still rolling up to this word, the quill waits at the last line in view.
    const c = box.getBoundingClientRect()
    const y = Math.max(c.top + 24, Math.min(w.bottom, c.bottom - 10, p.bottom - 16)) - p.top - 7
    q.style.transform = `translate(${(w.right - p.left).toFixed(1)}px, ${y.toFixed(1)}px)`
    q.classList.add('on')
  }

  return (
    <div className="scroll">
      <i className="roller ra" aria-hidden="true" />
      <div className="scroll-paper" ref={paper} style={{ height }}>
        <i className="parchment" aria-hidden="true" />
        <div className="scroll-in" ref={inner}>
          <div className="convo" ref={convo} aria-live="polite">
            {turns.map((t) =>
              t === newest && t.by === 'acharya' ? (
                <Written key={t.n} text={t.text} said={said} follow={follow} />
              ) : (
                <p key={t.n} className={`line ${t.by}`}>
                  {t.text}
                </p>
              ),
            )}
            {live && <p className="line child live">{live}</p>}
            {thinking && (
              <p className="line acharya thinking" aria-label={thinking}>
                <i />
                <i />
                <i />
              </p>
            )}
          </div>
          {children}
        </div>
        <Quill innerRef={quill} />
      </div>
      <i className="roller rb" aria-hidden="true" />
    </div>
  )
}

/** One line of the Acharya's, its words appearing in ink as they are said. */
function Written({ text, said, follow }: { text: string; said: () => number; follow: (word: HTMLElement | null) => void }) {
  const root = useRef<HTMLParagraphElement>(null)
  const done = useRef(0)
  const resting = useRef(false)
  // Each word with the share of the line said once it has been said.
  const words = useMemo(() => {
    let at = 0
    const list = text.split(/\s+/).map((w) => ({ w, from: at, to: (at += w.length + 1) }))
    return list.map(({ w, from }) => ({ w, from: from / Math.max(1, at) }))
  }, [text])

  useAnimationFrame(() => {
    const el = root.current
    if (!el || resting.current) return
    const p = said()
    let n = done.current
    // A word is written as the voice reaches it.
    while (n < words.length && (p >= 1 || p > words[n].from)) el.children[n++].classList.add('on')
    if (n !== done.current) {
      done.current = n
      follow(el.children[n - 1] as HTMLElement)
    }
    if (p >= 1) {
      resting.current = true
      follow(null)
    }
  })
  useEffect(() => () => follow(null), []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <p ref={root} className="line acharya">
      {words.map(({ w }, i) => (
        <span key={i} className="ink">
          {w}{' '}
        </span>
      ))}
    </p>
  )
}

/** A peacock-blue quill; its nib is at 0,0. */
function Quill({ innerRef }: { innerRef: React.RefObject<SVGSVGElement | null> }) {
  return (
    <svg ref={innerRef} className="quill" width="44" height="52" viewBox="0 0 44 52" aria-hidden="true">
      <path d="M2 50 L13 34" stroke="#4a2a10" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M11 37C8 24 18 8 41 2c1 17-6 31-24 36-2 .6-4 .3-6-1z" fill="#1f8f8a" />
      <path d="M11 37C18 25 27 13 41 2 40 19 34 32 17 38z" fill="#136a72" />
      <path d="M12 36C20 25 29 13 40 3" stroke="#f3dfae" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  )
}
