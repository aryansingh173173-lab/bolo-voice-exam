import type { SubjectId } from '../content/types'

type P = { size?: number }
const s = (size = 20, w = 2.2) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
})

export const Mic = ({ size }: P) => (
  <svg {...s(size)}><rect x="9" y="3" width="6" height="11.5" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
)
export const Repeat = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" /></svg>
)
export const Skip = ({ size }: P) => (
  <svg {...s(size)}><path d="m6 6 7 6-7 6z" fill="currentColor" /><path d="M17 6v12" /></svg>
)
export const Timer = ({ size }: P) => (
  <svg {...s(size)}><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6" /></svg>
)
export const Close = ({ size }: P) => (
  <svg {...s(size, 2.6)}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const Check = ({ size = 16 }: P) => (
  <svg {...s(size, 2.8)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
export const Cross = ({ size = 14 }: P) => (
  <svg {...s(size, 2.6)}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const Home = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 11.5 12 4.5l8 7M6.5 9.5V20h11V9.5" /><path d="M10 20v-5h4v5" /></svg>
)
export const Info = ({ size }: P) => (
  <svg {...s(size)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.2" /></svg>
)
export const SpeakerOff = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" /><path d="m16 9.5 5 5M21 9.5l-5 5" /></svg>
)
export const Star = ({ size = 28, filled = false }: P & { filled?: boolean }) => (
  <svg {...s(size, 1.8)} fill={filled ? 'currentColor' : 'none'}>
    <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" />
  </svg>
)
export const Sparkle = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M12 2c.6 4.6 2.4 7.4 10 10-7.6 2.6-9.4 5.4-10 10-.6-4.6-2.4-7.4-10-10 7.6-2.6 9.4-5.4 10-10Z" />
  </svg>
)

/** One bold picture per subject, recognisable before a child can read the name. */
export function SubjectIcon({ subject, size = 24 }: { subject: SubjectId; size?: number }) {
  const p = s(size, 2.2)
  switch (subject) {
    case 'maths':
      return (
        <svg {...p}>
          <path d="M7 4.5v6M4 7.5h6M14 7.5h6M5 15.5l4 4M9 15.5l-4 4M14 16h6M14 19h6" />
        </svg>
      )
    case 'physics':
      return (
        <svg {...p}>
          <path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2v1.5h5V16c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />
        </svg>
      )
    case 'chemistry':
      return (
        <svg {...p}>
          <path d="M9.5 3.5h5M10.5 3.5v6L5.2 18.2A1.6 1.6 0 0 0 6.6 20.5h10.8a1.6 1.6 0 0 0 1.4-2.3L13.5 9.5v-6" />
          <path d="M7.4 15h9.2" />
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
