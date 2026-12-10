import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Grade, Lang, SubjectId } from './content/types'
import { QUIZ_LENGTH } from './content/session'
import { recall, withComeBack } from './lib/record'
import { ExamRunner } from './lib/runner'
import { UI_TEXT } from './lib/i18n'
import { Speaker } from './voice/speaker'
import { listenSupport } from './voice/listener'
import { SarvamListener, SarvamSpeaker, canRecord, probeSarvam } from './voice/cloud'
import { sarvamChat } from './voice/talk'
import { unlockAudio } from './voice/sfx'
import { Home } from './screens/Home'
import { Exam } from './screens/Exam'
import { Results } from './screens/Results'
import { Login } from './screens/Login'
import { authReady, restore, signOut, type Session } from './lib/auth'

type View = 'home' | 'talk' | 'results'
/** The question banks: a chunk of their own, fetched after the first screen is up. */
const loadQuiz = () => import('./content/quiz')
/** The browser's own voice: used until Sarvam AI answers, and whenever it can't. */
const browserVoice = new Speaker()
interface Sarvam {
  speaker: SarvamSpeaker
  listener: SarvamListener
}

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
  // Sign-in (Supabase "voice" project): undefined while the saved sign-in is checked.
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    void restore().then((s) => live && setSession(s))
    return () => {
      live = false
    }
  }, [])
  const support = useRef(listenSupport()).current
  // Sarvam AI voice, if the server has a key (see api/). Until then, and without it, the browser's voice.
  const [sarvam, setSarvam] = useState<Sarvam | null>(null)
  // Fetch the questions while the child looks at the first screen; a quiz needs them only after the subject.
  useEffect(() => {
    const id = setTimeout(() => void loadQuiz(), 1200)
    return () => clearTimeout(id)
  }, [])
  useEffect(() => {
    let live = true
    void probeSarvam().then((voice) => {
      if (live && voice) setSarvam({ speaker: new SarvamSpeaker(voice, browserVoice), listener: new SarvamListener() })
    })
    return () => {
      live = false
    }
  }, [])
  const speaker = sarvam?.speaker ?? browserVoice
  const sarvamEars = !!sarvam && canRecord() && support !== 'blocked'
  const listen = support === 'ok' || sarvamEars
  const quiet = useCallback(() => {
    browserVoice.cancel()
    sarvam?.speaker.cancel()
  }, [sarvam])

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
    quiet()
    setView('home')
    // Leaving the quiz replaces its history entry, so Back doesn't reopen it.
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    window.scrollTo(0, 0)
  }, [runner, quiet])

  useEffect(() => {
    window.addEventListener('pagehide', quiet)
    return () => window.removeEventListener('pagehide', quiet)
  }, [quiet])

  // Phone back button: leave the quiz and go home, quietly.
  useEffect(() => {
    const onPop = () => {
      runner?.exit()
      quiet()
      setView('home')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [runner, quiet])

  /** Start talking. Called inside a tap, so phones allow speech and the mic. */
  const start = (l: Lang, known: { grade?: Grade; subject?: SubjectId; more?: boolean } = {}) => {
    runner?.exit()
    quiet()
    unlockAudio()
    setLang(l)
    // Once the child has switched to tapping (mic blocked), keep tapping for the next round.
    const tapMode = !listen || (runner?.getState().tapMode ?? false)
    const r = new ExamRunner({
      lang: l,
      mode: 'practice',
      speaker,
      listener: sarvamEars ? sarvam!.listener : undefined,
      tapMode,
      // What the child missed last time on this subject comes first ("the same child, next week").
      build: async (s, g) => withComeBack((await loadQuiz()).buildQuiz(s, g), recall(s, g)?.last.comeBack ?? [], QUIZ_LENGTH),
      // The Acharyas' conversation lines come from Sarvam too, when the server has it.
      chat: sarvam ? sarvamChat : undefined,
      ...known,
    })
    setRunner(r)
    // Handy for tests and debugging: which runner, and which voice it uses.
    Object.assign(window, { __boloRunner: r, __boloVoice: sarvam ? 'sarvam' : 'browser' })
    setView('talk')
    if (location.hash !== '#talk') history.pushState(null, '', '#talk') // so the back button leaves the quiz
    window.scrollTo(0, 0)
    r.start()
  }

  const onDone = useCallback(() => setView('results'), [])

  const note = support === 'blocked' ? UI_TEXT[lang].micBlocked : !listen ? UI_TEXT[lang].noListen : null

  if (session === undefined) return null
  if (!session) return <Login lang={lang} setLang={setLang} ready={authReady()} onSignedIn={setSession} />

  const leave = () => {
    goHome()
    void signOut()
    setSession(null)
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
        {view === 'home' && <Home lang={lang} onStart={(l) => start(l)} hasVoice={(l) => speaker.hasVoice(l)} note={note} onSignOut={leave} />}
        {view === 'talk' && runner && <Exam runner={runner} lang={lang} onExit={goHome} onDone={onDone} />}
        {view === 'results' && runner && (
          <Results
            runner={runner}
            lang={lang}
            onMore={() => {
              const { grade, subject } = runner.getState()
              start(lang, { grade: grade ?? undefined, subject: subject ?? undefined, more: true })
            }}
            onAnother={() => start(lang, { grade: runner.getState().grade ?? undefined })}
            onHome={goHome}
          />
        )}
      </motion.div>
    </AnimatePresence>
  )
}
