import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Grade, Lang, SubjectId } from './content/types'
import { QUIZ_LENGTH, TEST } from './content/session'
import { recall, withComeBack } from './lib/record'
import { ExamRunner, type RunnerOptions, type SavedTalk } from './lib/runner'
import { keepTalk, keptTalk } from './lib/keep'
import { UI_TEXT } from './lib/i18n'
import { Speaker } from './voice/speaker'
import { listenSupport } from './voice/listener'
import { SarvamListener, SarvamSpeaker, wakeServer, canRecord, probeSarvam } from './voice/cloud'
import { sarvamChat } from './voice/talk'
import { understandRemote } from './voice/understand'
import { unlockAudio } from './voice/sfx'
import { Home } from './screens/Home'
import { Exam } from './screens/Exam'
import { Results } from './screens/Results'
import { Evaluation } from './screens/Evaluation'
import { Login } from './screens/Login'
import { authReady, isAdmin, restore, signOut, type Session } from './lib/auth'
import { track, uuid } from './lib/telemetry'
import { cachedProfile, forgetProfile, loadProfile, saveProfile, type Profile } from './lib/about'
import { findPlace, placeHints, prefetchPlaces } from './lib/places'
import { forgetVisits, heardStory, stillHere, visitOf } from './lib/visits'

type View = 'home' | 'talk' | 'results'
/** The admin panel: its own chunk, so children's phones never download it. */
const Admin = lazy(() => import('./admin/Admin'))
/** #/admin (admins), #/admin-demo (sample data, only in `npm run dev`). */
const adminRoute = () => (location.hash === '#/admin' ? 'admin' : import.meta.env.DEV && location.hash === '#/admin-demo' ? 'demo' : null)
/** The question banks: a chunk of their own, fetched after the first screen is up. */
const loadQuiz = () => import('./content/quiz')
/** The browser's own voice: used until Sarvam AI answers, and whenever it can't. */
const browserVoice = new Speaker()
/** The Acharyas' own voices (Sarvam). Made at once, so the tap that starts a talk can unlock its sound even before the server has answered. */
const cloudVoice = new SarvamSpeaker('v', browserVoice)
const cloudEars = new SarvamListener()
/** `asking`: the server hasn't said yet whether it has Sarvam. */
type Voice = 'asking' | 'sarvam' | 'browser'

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
  // In a ref, with the promise of its loading: a talk started in the first moments waits for it
  // (a child who has been here before must not be met as a new one).
  const profile = useRef<Profile | null>(null)
  const profileLoading = useRef<Promise<unknown>>(Promise.resolve())
  const who = session?.username ?? 'guest'
  useEffect(() => {
    let live = true
    profile.current = null
    if (session !== undefined) profileLoading.current = loadProfile(who).then((p) => void (live && (profile.current = p)))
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
  const [voice, setVoice] = useState<Voice>('asking')
  const asked = useRef<Promise<Voice> | null>(null)
  const askVoice = useCallback(
    () =>
      (asked.current ??= probeSarvam().then((tag) => {
        if (tag) {
          cloudVoice.voice = tag
          wakeServer() // so the first answer isn't slowed by a cold start
        }
        // Not reached (undefined): ask again next time, rather than keep the browser's voice for the whole visit.
        else if (tag === undefined) asked.current = null
        setVoice(tag ? 'sarvam' : 'browser')
        // Not reached: a talk still tries Sarvam line by line (voice/cloud.ts goes back to it as soon as it answers).
        return tag === null ? 'browser' : 'sarvam'
      })),
    [],
  )
  // Fetch the questions while the child looks at the first screen; a quiz needs them only after the subject.
  useEffect(() => {
    const id = setTimeout(() => {
      void loadQuiz()
      prefetchPlaces()
    }, 1200)
    return () => clearTimeout(id)
  }, [])
  useEffect(() => {
    void askVoice()
  }, [askVoice])
  const recording = canRecord() && support !== 'blocked'
  const listen = support === 'ok' || (voice === 'sarvam' && recording)
  const quiet = useCallback(() => {
    cloudVoice.cancel() // the browser's own voice too: it is its fallback
  }, [])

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

  /** The talk on screen, for keeping it (lib/keep.ts): its admin row and when it began. */
  const now = useRef<{ r: ExamRunner; id: string; startedAt: number } | null>(null)
  const keepNow = useCallback(
    (live: boolean) => {
      const n = now.current
      const talk = n?.r.snapshot()
      keepTalk(n && talk ? { who, live, id: n.id, startedAt: n.startedAt, talk } : null)
    },
    [who],
  )

  const leaveTalk = useCallback(() => {
    if (now.current) {
      keepNow(false)
      stillHere(who) // back within half an hour: no second story
    }
    now.current = null
    stopTrack.current()
    runner?.exit()
    quiet()
    setView('home')
  }, [runner, quiet, keepNow, who])

  const goHome = useCallback(() => {
    leaveTalk()
    // Leaving the quiz replaces its history entry, so Back doesn't reopen it.
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    window.scrollTo(0, 0)
  }, [leaveTalk])

  // Phone back button: leave the quiz and go home, quietly.
  useEffect(() => {
    window.addEventListener('popstate', leaveTalk)
    return () => window.removeEventListener('popstate', leaveTalk)
  }, [leaveTalk])

  // Keep the talk as it goes (each new line, and when the page is hidden or closed), so a reload goes on from there.
  useEffect(() => {
    if (view !== 'talk' || !runner) return
    let turns = runner.getState().turns
    const keep = () => now.current?.r === runner && keepNow(true)
    const unsub = runner.subscribe(() => {
      const s = runner.getState()
      if (s.phase === 'done') return keepTalk(null)
      if (s.turns === turns) return
      turns = s.turns
      keep()
    })
    const onHide = () => {
      keep()
      quiet()
    }
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', keep)
    return () => {
      unsub()
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', keep)
    }
  }, [view, runner, keepNow, quiet])

  type Known = { grade?: Grade; subject?: SubjectId; more?: boolean }

  const knownOf = (t: SavedTalk): Known => (t.more ? { grade: t.state.grade ?? undefined, subject: t.state.subject ?? undefined, more: true } : {})
  /** The talk (or test) in this language that was left with the X or Back in the last half hour. */
  const leftTalk = (l: Lang, test: boolean) => {
    const k = keptTalk(who)
    return k && k.talk.lang === l && k.talk.test === test && Date.now() - k.talk.at < 30 * 60_000 ? k : null
  }

  /** A runner for a talk or the test, speaking with `v`; `from`: one cut short by a reload. */
  const makeRunner = (l: Lang, known: Known, test: boolean, v: Voice, from?: SavedTalk) => {
    runner?.exit() // before the new one takes over the voice
    const sarvam = v === 'sarvam'
    const ears = sarvam && recording
    // An opening left half-way with the X goes on from there.
    const left = from ? null : keptTalk(who)?.talk
    // Which story this visit, and whether they were here a moment ago (then: a welcome only).
    const visit = visitOf(who, !!profile.current?.name)
    if (visit.same) stillHere(who)
    const options: RunnerOptions = {
      lang: l,
      mode: test ? 'test' : 'practice',
      speaker: sarvam ? cloudVoice : browserVoice,
      listener: ears ? cloudEars : undefined,
      // Once the child has switched to tapping (mic blocked), keep tapping for the next round.
      tapMode: !(support === 'ok' || ears) || (runner?.getState().tapMode ?? false),
      from,
      // The opening: a story, then the child's name, age, home, school, family (once per login); a child who is back: a new story and a few new questions.
      about: {
        known: profile.current,
        draft: left?.lang === l ? left.opening : null,
        ...visit,
        heard: (story) => heardStory(who, story),
        save: (p) => {
          profile.current = p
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
    }
    return new ExamRunner(options)
  }

  const show = (r: ExamRunner, v: Voice, more: boolean, row = { id: uuid(), startedAt: Date.now() }) => {
    stopTrack.current()
    stopTrack.current = track(r, { voice: v === 'sarvam' ? 'sarvam' : 'browser', more, ...row })
    now.current = { r, ...row }
    setRunner(r)
    // Handy for tests and debugging: which runner, and which voice it uses.
    Object.assign(window, { __boloRunner: r, __boloVoice: v })
    setView('talk')
    if (location.hash !== '#talk') history.pushState(null, '', '#talk') // so the back button leaves the quiz
    window.scrollTo(0, 0)
  }

  /**
   * Start talking (or the test: all subjects, timed). Called inside a tap, so phones allow
   * speech and the mic: the sound is unlocked first, then the server's answer about the
   * voices is waited for (normally long there), so no talk begins in the wrong voice.
   */
  const starting = useRef(false)
  const start = async (l: Lang, known: Known = {}, test = false, fresh = false) => {
    if (starting.current) return
    if (fresh) keepTalk(null)
    starting.current = true
    try {
      quiet()
      unlockAudio()
      cloudVoice.unlock()
      wakeServer()
      setLang(l)
      const [v] = await Promise.all([
        Promise.race([askVoice(), new Promise<Voice>((ok) => setTimeout(() => ok('sarvam'), 4000))]),
        // Offline or slow: what this browser remembers of them.
        Promise.race([profileLoading.current, new Promise((ok) => setTimeout(ok, 3000, 'late'))]).then((x) => x === 'late' && (profile.current ??= cachedProfile(who))),
      ])
      // A talk (or test) they left a moment ago goes on where it stopped, not from the greeting
      // (Aryan, 29 Dec 2026: "if I go back, it starts saying the same thing when I come back").
      const k = Object.keys(known).length ? null : leftTalk(l, test)
      const r = makeRunner(l, k ? knownOf(k.talk) : known, test, v, k?.talk)
      show(r, v, k ? k.talk.more : !!known.more, k ? { id: k.id, startedAt: k.startedAt } : undefined)
      if (k) r.resume()
      else r.start()
    } finally {
      starting.current = false
    }
  }

  // After a reload in the middle of a talk: the same talk, paused at the same question; the big button goes on.
  const looked = useRef(false)
  const guest = import.meta.env.DEV && new URLSearchParams(location.search).has('guest')
  useEffect(() => {
    if (looked.current || session === undefined || (!session && !guest) || voice === 'asking') return
    looked.current = true
    const k = keptTalk(who)
    if (!k?.live || starting.current || runner || adminRoute()) return
    const { talk } = k
    setLang(talk.lang)
    show(makeRunner(talk.lang, knownOf(talk), talk.test, voice, talk), voice, talk.more, { id: k.id, startedAt: k.startedAt })
  }, [session, voice, who]) // eslint-disable-line react-hooks/exhaustive-deps

  const onDone = useCallback(() => (stillHere(who), setView('results')), [who])

  // Said in words, where it can be read, instead of a small crossed-out speaker nobody understood.
  const mute = voice === 'browser' && !browserVoice.hasVoice(lang, 'mahacharya')
  const note = mute
    ? import.meta.env.DEV
      ? "Test copy on this computer: it has no Sarvam key, so the Acharyas' real voices are off. Hear them at mahacharya.vercel.app."
      : UI_TEXT[lang].voiceOff
    : support === 'blocked'
      ? UI_TEXT[lang].micBlocked
      : voice !== 'asking' && !listen
        ? UI_TEXT[lang].noListen
        : null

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
  if (!session && !guest) return <Login lang={lang} setLang={setLang} ready={authReady()} onSignedIn={setSession} />

  const leave = () => {
    goHome()
    keepTalk(null)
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
        {view === 'home' && <Home lang={lang} onStart={(l) => void start(l)} onTest={(l) => void start(l, {}, true)} onLang={setLang} onFresh={leftTalk(lang, false)?.talk.opened ? () => void start(lang, {}, false, true) : undefined} onForget={() => ((profile.current = null), keepTalk(null), forgetVisits(who), void forgetProfile(who))} note={note} onSignOut={leave} onAdmin={admin ? () => (location.hash = '#/admin') : undefined} />}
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
