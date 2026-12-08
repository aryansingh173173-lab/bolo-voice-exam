type P = { size?: number }
const s = (size = 18) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true })

export const Mark = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 3 22 20H2z" /></svg>
)
export const Speaker = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" /></svg>
)
export const Mic = ({ size }: P) => (
  <svg {...s(size)}><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" /></svg>
)
export const Repeat = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" /></svg>
)
export const Skip = ({ size }: P) => (
  <svg {...s(size)}><path d="m6 6 7 6-7 6zM17 6v12" /></svg>
)
export const Pause = ({ size }: P) => (
  <svg {...s(size)}><path d="M9 6v12M15 6v12" /></svg>
)
export const Play = ({ size }: P) => (
  <svg {...s(size)}><path d="m8 5.5 10.5 6.5L8 18.5z" /></svg>
)
export const Close = ({ size }: P) => (
  <svg {...s(size)}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const Back = ({ size }: P) => (
  <svg {...s(size)}><path d="M15 6l-6 6 6 6" /></svg>
)
export const Check = ({ size = 14 }: P) => (
  <svg {...s(size)} strokeWidth={2.2}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
export const Cross = ({ size = 12 }: P) => (
  <svg {...s(size)} strokeWidth={2}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const Menu = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 8h16M4 16h16" /></svg>
)
export const Done = ({ size }: P) => (
  <svg {...s(size)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
export const GitHub = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.7 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
)
export const Globe = ({ size }: P) => (
  <svg {...s(size)}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5" /></svg>
)
export const ChevronDown = ({ size = 14 }: P) => (
  <svg {...s(size)}><path d="m6 9 6 6 6-6" /></svg>
)
export const ArrowRight = ({ size }: P) => (
  <svg {...s(size)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)
export const Book = ({ size }: P) => (
  <svg {...s(size)}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /><path d="M8 7.5h8M8 11h5" /></svg>
)
export const Timer = ({ size }: P) => (
  <svg {...s(size)}><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 2M9.5 2.5h5M19 6l1.5-1.5" /></svg>
)
export const Bulb = ({ size }: P) => (
  <svg {...s(size)}><path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2v1.5h5V16c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" /></svg>
)
export const Hand = ({ size }: P) => (
  <svg {...s(size)}><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L4.3 15.6a1.6 1.6 0 0 1 2.6-1.9L8 15" /></svg>
)
export const Hash = ({ size }: P) => (
  <svg {...s(size)}><path d="M9 3.5 7 20.5M17 3.5l-2 17M4 8.5h16.5M3.5 15.5H20" /></svg>
)
