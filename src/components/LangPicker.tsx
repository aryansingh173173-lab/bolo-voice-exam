import { createContext, useContext, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Lang } from '../content/types'
import { LANGS } from '../content/types'
import { LANG_NAMES, UI_TEXT } from '../lib/i18n'
import { Check, Globe, Mic } from './Icons'

/** Opens the "choose your language" popup from anywhere (nav button, setup card). */
export const LangPickerContext = createContext<() => void>(() => {})
export const useLangPicker = () => useContext(LangPickerContext)

const GLYPH: Record<Lang, string> = { en: 'Aa', hi: 'अ', bn: 'অ' }
const HELLO: Record<Lang, string> = { en: 'Hello!', hi: 'नमस्ते!', bn: 'নমস্কার!' }

export function LangPicker({
  open,
  lang,
  onPick,
  onClose,
  onStart,
  hasVoice,
}: {
  open: boolean
  lang: Lang
  onPick: (l: Lang) => void
  onClose: () => void
  /** Set when the popup is the last step before a quiz: picking a card no longer closes it, and the main button starts the quiz. */
  onStart?: () => void
  /** Whether this device can read a language aloud; shown on each card before a quiz. */
  hasVoice?: (l: Lang) => boolean
}) {
  const t = UI_TEXT[lang]
  const first = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const id = setTimeout(() => first.current?.focus(), 60)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(id)
    }
  }, [open, onClose])

  const starting = !!onStart
  const pick = (l: Lang) => {
    onPick(l)
    if (!starting) setTimeout(onClose, 260)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="lp-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose}>
          <motion.div
            className="lp-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lp-title"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lp-icon">
              <Globe size={22} />
            </div>
            <h2 id="lp-title">{starting ? t.langStartTitle : t.langTitle}</h2>
            <p className="lp-others">
              {LANGS.filter((l) => l !== lang)
                .map((l) => (starting ? UI_TEXT[l].langStartTitle : UI_TEXT[l].langTitle))
                .join('  ·  ')}
            </p>
            <div className="lp-options">
              {LANGS.map((l) => (
                <button key={l} ref={l === lang ? first : undefined} className="lp-option" aria-pressed={l === lang} lang={l} onClick={() => pick(l)}>
                  <span className="lp-glyph">{GLYPH[l]}</span>
                  <span className="lp-name">{LANG_NAMES[l].long}</span>
                  <span className="lp-hello">{HELLO[l]}</span>
                  {starting && hasVoice && !hasVoice(l) && <span className="lp-note">{UI_TEXT[l].textOnly}</span>}
                  {l === lang && (
                    <motion.span className="lp-check" layoutId="lp-check" transition={{ type: 'spring', stiffness: 500, damping: 36 }}>
                      <Check size={14} />
                    </motion.span>
                  )}
                </button>
              ))}
            </div>
            <p className="lp-sub">{t.langSub}</p>
            {starting ? (
              <button className="primary lp-go lp-start" onClick={onStart}>
                <Mic size={18} />
                {t.go}
              </button>
            ) : (
              <button className="primary lp-go" onClick={onClose}>
                {t.langContinue}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
