import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Grade, Lang, SubjectId } from './content/types'
import { QUIZ_LENGTH, TEST } from './content/session'
import { recall, withComeBack } from './lib/record'
import { ExamRunner } from './lib/runner'
import { UI_TEXT } from './lib/i18n'
import { Speaker } from './voice/speaker'
import { listenSupport } from './voice/listener'
import { SarvamListener, SarvamSpeaker, canRecord, probeSarvam } from './voice/cloud'
import { sarvamChat } from './voice/talk'
import { understandRemote } from './voice/understand'
import { unlockAudio } from './voice/sfx'
import { Home } from './screens/Home'
import { Exam } from './screens/Exam'
import { Results } from './screens/Results'
import { Evaluation } from './screens/Evaluation'
import { Login } from './screens/Login'
import { authReady, isAdmin, restore, signOut, type Session } from './lib/auth'
import { track } from './lib/telemetry'
import { forgetProfile, loadProfile, saveProfile, type Profile } from './lib/about'
import { findPlace, placeHints, prefetchPlaces } from './lib/places'

type View = 'home' | 'talk' | 'results'
/** The admin panel: its own chunk, so children's phones never download it. */
const Admin = lazy(() => import('./admin/Admin'))
/** #/admin (admins), #/admin-demo (sample data, only in `npm run dev`). */
const adminRoute = () => (location.hash === '#/admin' ? 'admin' : import.meta.env.DEV && location.hash === '#/admin-demo' ? 'demo' : null)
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
  const [route, setRoute] = useState(adminRoute)
  useEffect(() => {
    const on = () => setRoute(adminRoute())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  // What this child told Mahacharya Ji in the opening (lib/about.ts); null: not yet.
  const [profile, setProfile] = useState<Profile | null>(null)
  const who = session?.username ?? 'guest'
  useEffect(() => {
    let live = true
    if (session !== undefined) void loadProfile(who).then((p) => live && setProfile(p))
    return () => {
      live = false
    }
  }, [session, who])
  // Whether this login may open the admin panel (public.admins).
  const [admin, setAdmin] = useState(false)
  useEffect(() => {
    let live = true
    if (session) void isAdmin().then((a) => live && setAdmin(a))
    else setAdmin(false)
    return () => {
      live = false
    }
  }, [session])
  const support = useRef(listenSupport()).current
  /** Saves the current talk's numbers for the admin panel (lib/telemetry.ts). */
  const stopTrack = useRef<() => void>(() => {})
  // Sarvam AI voice, if the server has a key (see api/). Until then, and without it, the browser's voice.
  const [sarvam, setSarvam] = useState<Sarvam | null>(null)
  // Fetch the questions while the child looks at the first screen; a quiz needs them only after the subject.
  useEffect(() => {
    const id = setTimeout(() => {
      void loadQuiz()
      prefetchPlaces()
    }, 1200)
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
    if (location.hash && !adminRoute()) history.replaceState(null, '', location.pathname + location.search)
  }, [])

  const goHome = useCallback(() => {
    stopTrack.current()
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
      stopTrack.current()
      runner?.exit()
      quiet()
      setView('home')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [runner, quiet])

  /**
   * Start talking (or the test: all subjects, timed). Called inside a tap, so phones allow
   * speech and the mic.
   */
  const start = (l: Lang, known: { grade?: Grade; subject?: SubjectId; more?: boolean } = {}, test = false) => {
    runner?.exit()
    quiet()
    unlockAudio()
    setLang(l)
    // Once the child has switched to tapping (mic blocked), keep tapping for the next round.
    const tapMode = !listen || (runner?.getState().tapMode ?? false)
    const r = new ExamRunner({
      lang: l,
      mode: test ? 'test' : 'practice',
      speaker,
      listener: sarvamEars ? sarvam!.listener : undefined,
      tapMode,
      // The opening: a story, then the child's name, age, home, brothers and sisters (once per login).
      about: {
        known: profile,
        save: (p) => {
          setProfile(p)
          void saveProfile(who, p)
        },
        place: (said, l) => findPlace(said, l),
        placeHints,
        // The child's answers are read by Sarvam's chat model when it is there (the rules otherwise).
        understand: sarvam ? understandRemote : undefined,
      },
      ...(test
        ? {
            // One of the class's papers at random (never the one sat last time in this browser).
            test: {
              paper: async (g: Grade) => {
                const quiz = await loadQuiz()
                return quiz.makePaper(g, quiz.nextPaper(g))
              },
              questionMs: TEST.answerSeconds * 1000,
              totalMs: TEST.minutes * 60_000,
            },
            keep: false,
          }
        : {
            // What the child missed last time on this subject comes first ("the same child, next week").
            build: async (s: SubjectId, g: Grade) => withComeBack((await loadQuiz()).buildQuiz(s, g), recall(s, g)?.last.comeBack ?? [], QUIZ_LENGTH),
            // The Acharyas' conversation lines come from Sarvam too, when the server has it.
            chat: sarvam ? sarvamChat : undefined,
          }),
      ...known,
    })
    stopTrack.current()
    stopTrack.current = track(r, { voice: sarvam ? 'sarvam' : 'browser', more: !!known.more })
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

  const closeAdmin = () => {
    history.replaceState(null, '', location.pathname + location.search)
    setRoute(null)
  }
  if (route === 'demo')
    return (
      <Suspense fallback={null}>
        <Admin demo onExit={closeAdmin} />
      </Suspense>
    )
  if (session === undefined) return null
  // `npm run dev` only (compiled out of the live site): ?guest skips the sign-in, to try the app locally.
  const guest = import.meta.env.DEV && new URLSearchParams(location.search).has('guest')
  if (!session && !guest) return <Login lang={lang} setLang={setLang} ready={authReady()} onSignedIn={setSession} />

  const leave = () => {
    goHome()
    void signOut()
    setSession(null)
  }

  if (route === 'admin')
    return admin ? (
      <Suspense fallback={null}>
        <Admin demo={false} onExit={closeAdmin} />
      </Suspense>
    ) : (
      <div className="home login">
        <div className="login-card">
          <h1>Admins only</h1>
          <p>This login can't open the admin panel.</p>
          <button className="soft-btn login-go" onClick={closeAdmin}>
            Back
          </button>
        </div>
      </div>
    )

  return (
    <AnimatePresence mode="wait">
      <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
        {view === 'home' && <Home lang={lang} onStart={(l) => start(l)} onTest={(l) => start(l, {}, true)} onLang={setLang} onForget={() => (setProfile(null), void forgetProfile(who))} hasVoice={(l) => speaker.hasVoice(l)} note={note} onSignOut={leave} onAdmin={admin ? () => (location.hash = '#/admin') : undefined} />}
        {view === 'talk' && runner && <Exam runner={runner} lang={lang} onExit={goHome} onDone={onDone} />}
        {view === 'results' && runner?.testing && (
          <Evaluation runner={runner} lang={lang} onAgain={() => start(lang, { grade: runner.getState().grade ?? undefined }, true)} onHome={goHome} />
        )}
        {view === 'results' && runner && !runner.testing && (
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
