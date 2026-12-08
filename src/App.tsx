import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Grade, Lang, SubjectId } from './content/types'
import { buildQuiz } from './content/session'
import { ExamRunner } from './lib/runner'
import { UI_TEXT } from './lib/i18n'
import { Speaker } from './voice/speaker'
import { listenSupport } from './voice/listener'
import { unlockAudio } from './voice/sfx'
import { Home } from './screens/Home'
import { Exam } from './screens/Exam'
import { Results } from './screens/Results'

type View = 'home' | 'talk' | 'results'
const speaker = new Speaker()

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('bolo.lang')
    if (saved === 'en' || saved === 'hi' || saved === 'bn') return saved
  } catch {
    /* ignore */
  }
  const nav = navigator.language?.toLowerCase() ?? ''
  return nav.startsWith('hi') ? 'hi' : nav.startsWith('bn') ? 'bn' : 'en'
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [view, setView] = useState<View>('home')
  const [runner, setRunner] = useState<ExamRunner | null>(null)
  const support = useRef(listenSupport()).current
  const listen = support === 'ok'

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('bolo.lang', lang)
    } catch {
      /* ignore */
    }
  }, [lang])

  // An old "#quiz" or "#exam" link lands on the home screen: a quiz can only start from a tap.
  useEffect(() => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  }, [])

  const goHome = useCallback(() => {
    runner?.exit()
    speaker.cancel()
    setView('home')
    // Leaving the quiz replaces its history entry, so Back doesn't reopen it.
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    window.scrollTo(0, 0)
  }, [runner])

  useEffect(() => {
    const quiet = () => speaker.cancel()
    window.addEventListener('pagehide', quiet)
    return () => window.removeEventListener('pagehide', quiet)
  }, [])

  // Phone back button: leave the quiz and go home, quietly.
  useEffect(() => {
    const onPop = () => {
      runner?.exit()
      speaker.cancel()
      setView('home')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [runner])

  /** Start talking. Called inside a tap, so phones allow speech and the mic. */
  const start = (l: Lang, known: { grade?: Grade; subject?: SubjectId } = {}) => {
    runner?.exit()
    speaker.cancel()
    unlockAudio()
    setLang(l)
    // Once the child has switched to tapping (mic blocked), keep tapping for the next round.
    const tapMode = !listen || (runner?.getState().tapMode ?? false)
    const r = new ExamRunner({ lang: l, mode: 'practice', speaker, tapMode, build: (s, g) => buildQuiz(s, g), ...known })
    setRunner(r)
    ;(window as unknown as { __boloRunner?: ExamRunner }).__boloRunner = r // handy for tests and debugging
    setView('talk')
    if (location.hash !== '#talk') history.pushState(null, '', '#talk') // so the back button leaves the quiz
    window.scrollTo(0, 0)
    r.start()
  }

  const onDone = useCallback(() => setView('results'), [])

  const note = support === 'blocked' ? UI_TEXT[lang].micBlocked : support === 'no-api' ? UI_TEXT[lang].noListen : null

  return (
    <AnimatePresence mode="wait">
      <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
        {view === 'home' && <Home lang={lang} onStart={(l) => start(l)} hasVoice={(l) => speaker.hasVoice(l)} note={note} />}
        {view === 'talk' && runner && <Exam runner={runner} lang={lang} onExit={goHome} onDone={onDone} />}
        {view === 'results' && runner && (
          <Results
            runner={runner}
            lang={lang}
            onAgain={() => {
              const { grade, subject } = runner.getState()
              start(lang, { grade: grade ?? undefined, subject: subject ?? undefined })
            }}
            onAnother={() => start(lang, { grade: runner.getState().grade ?? undefined })}
            onHome={goHome}
          />
        )}
      </motion.div>
    </AnimatePresence>
  )
}
