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
import { LangPicker, LangPickerContext } from './components/LangPicker'

type View = 'home' | 'setup' | 'exam' | 'results'
const speaker = new Speaker()

const storage = (s: Storage | undefined, key: string): string | null => {
  try {
    return s?.getItem(key) ?? null
  } catch {
    return null
  }
}
/** First visit: no language chosen yet, so the language popup opens straight away. */
const FIRST_VISIT = storage(globalThis.localStorage, 'bolo.lang') === null
const ASKED = 'vani.langAsked'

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
  const [view, setView] = useState<View>(() => (location.hash === '#quiz' || location.hash === '#exam' ? 'setup' : 'home'))
  const [cfg, setCfg] = useState<QuizConfig>(initialConfig)
  const [runner, setRunner] = useState<ExamRunner | null>(null)
  const support = useRef(listenSupport()).current
  const listen = support === 'ok'
  const [langOpen, setLangOpen] = useState(FIRST_VISIT)
  /** 'start': the popup is the last step before a quiz and its button starts it. */
  const [pickerMode, setPickerMode] = useState<'choose' | 'start'>('choose')
  const openLang = useCallback(() => {
    setPickerMode('choose')
    setLangOpen(true)
  }, [])
  const closeLang = useCallback(() => {
    setLangOpen(false)
    try {
      sessionStorage.setItem(ASKED, '1')
    } catch {
      /* ignore */
    }
  }, [])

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
    speaker.cancel()
    setView(v)
    const hash = v === 'home' ? '' : '#quiz'
    const url = hash || location.pathname + location.search
    // Leaving a finished or abandoned quiz replaces its history entry, so Back doesn't reopen it.
    if (location.hash === '#exam') history.replaceState(null, '', url)
    else if (location.hash !== hash) history.pushState(null, '', url)
    window.scrollTo(0, 0)
  }, [])

  // Leaving the quiz by any route (Exit, Back, the phone's back button): Mahacharya goes quiet.
  useEffect(() => {
    if (view === 'home' || view === 'setup') {
      runner?.exit()
      speaker.cancel()
    }
  }, [view, runner])
  useEffect(() => {
    const quiet = () => speaker.cancel()
    window.addEventListener('pagehide', quiet)
    return () => window.removeEventListener('pagehide', quiet)
  }, [])

  // Phone back button: leave the quiz and return home.
  useEffect(() => {
    const onPop = () => {
      runner?.exit()
      speaker.cancel()
      setView(location.hash ? 'setup' : 'home')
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
    if (location.hash !== '#exam') history.pushState(null, '', '#exam') // so the back button leaves the quiz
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

  // "Start speaking" asks which language first; the popup's button then starts the quiz
  // (inside that tap, so phones still allow speech).
  const askThenStart = () => {
    speaker.cancel()
    setPickerMode('start')
    setLangOpen(true)
  }

  return (
    <LangPickerContext.Provider value={openLang}>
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
            <Setup lang={lang} onLang={changeLang} cfg={cfg} onCfg={setCfg} onBack={() => go('home')} onGo={askThenStart} speaker={speaker} canListen={listen} blocked={support === 'blocked'} />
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
      <LangPicker
        open={langOpen}
        lang={lang}
        onPick={changeLang}
        onClose={closeLang}
        onStart={
          pickerMode === 'start'
            ? () => {
                closeLang()
                startQuiz()
              }
            : undefined
        }
        hasVoice={(l) => speaker.hasVoice(l)}
      />
    </LangPickerContext.Provider>
  )
}
