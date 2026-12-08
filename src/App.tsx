import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Lang, SubjectId } from './content/types'
import { buildQuiz } from './content/session'
import { ExamRunner } from './lib/runner'
import { Speaker } from './voice/speaker'
import { listenSupport } from './voice/listener'
import { unlockAudio } from './voice/sfx'
import { Home } from './screens/Home'
import { Setup, type QuizConfig } from './screens/Setup'
import { Exam } from './screens/Exam'
import { Results } from './screens/Results'

type View = 'home' | 'setup' | 'exam' | 'results'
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

function initialConfig(): QuizConfig {
  try {
    const c = JSON.parse(localStorage.getItem('bolo.cfg') ?? 'null')
    if (c && c.grade >= 2 && c.grade <= 6 && c.subject && c.mode) return c
  } catch {
    /* ignore */
  }
  return { grade: 4, subject: 'physics', mode: 'practice' }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [view, setView] = useState<View>(() => (location.hash === '#quiz' ? 'setup' : 'home'))
  const [cfg, setCfg] = useState<QuizConfig>(initialConfig)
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
  useEffect(() => {
    try {
      localStorage.setItem('bolo.cfg', JSON.stringify(cfg))
    } catch {
      /* ignore */
    }
  }, [cfg])

  const go = useCallback((v: View) => {
    setView(v)
    const hash = v === 'home' ? '' : '#quiz'
    if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search)
    window.scrollTo(0, 0)
  }, [])

  // Phone back button: leave the quiz and return home.
  useEffect(() => {
    const onPop = () => {
      if (location.hash !== '#quiz') {
        runner?.exit()
        speaker.cancel()
        setView('home')
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [runner])

  const changeLang = (l: Lang) => {
    speaker.cancel()
    setLang(l)
  }

  const startQuiz = (c: QuizConfig = cfg) => {
    runner?.exit()
    unlockAudio()
    const r = new ExamRunner({ ...c, lang, questions: buildQuiz(c.subject, c.grade), speaker, tapMode: !listen })
    setRunner(r)
    ;(window as unknown as { __boloRunner?: ExamRunner }).__boloRunner = r // handy for tests and debugging
    setView('exam')
    window.scrollTo(0, 0)
    r.start() // inside the tap, so phones allow speech
  }

  const exitQuiz = () => {
    runner?.exit()
    setRunner(null)
    go('setup')
  }

  const onDone = useCallback(() => setView('results'), [])

  const openSetup = (subject?: SubjectId) => {
    speaker.cancel()
    if (subject) setCfg((c) => ({ ...c, subject }))
    go('setup')
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      >
        {view === 'home' && <Home lang={lang} onLang={changeLang} onStart={openSetup} speaker={speaker} />}
        {view === 'setup' && (
          <Setup lang={lang} onLang={changeLang} cfg={cfg} onCfg={setCfg} onBack={() => go('home')} onGo={() => startQuiz()} speaker={speaker} canListen={listen} blocked={support === 'blocked'} />
        )}
        {view === 'exam' && runner && <Exam runner={runner} lang={lang} cfg={cfg} onExit={exitQuiz} onDone={onDone} />}
        {view === 'results' && runner && (
          <Results
            runner={runner}
            lang={lang}
            onLang={changeLang}
            cfg={cfg}
            onAgain={() => startQuiz()}
            onAnother={() => {
              runner.exit()
              speaker.cancel()
              go('setup')
            }}
            onHome={() => {
              runner.exit()
              speaker.cancel()
              go('home')
            }}
          />
        )}
      </motion.div>
    </AnimatePresence>
  )
}
