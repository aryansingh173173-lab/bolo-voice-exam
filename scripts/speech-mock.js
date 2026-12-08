// Test double for the Web Speech API: Vani Acharya "speaks" instantly and a fake child answers.
(() => {
  const voices = [
    { name: 'Google English India', lang: 'en-IN', localService: false, default: true, voiceURI: 'en' },
    { name: 'Google हिन्दी', lang: 'hi-IN', localService: false, default: false, voiceURI: 'hi' },
    { name: 'Google বাংলা', lang: 'bn-IN', localService: false, default: false, voiceURI: 'bn' },
  ]
  window.__spoken = []
  const synth = {
    speaking: false,
    getVoices: () => voices,
    addEventListener() {},
    removeEventListener() {},
    cancel() { synth._q = [] },
    speak(u) {
      window.__spoken.push(u.text)
      const ms = Math.min(900, 60 + u.text.length * 6)
      setTimeout(() => { u.onboundary && u.onboundary({}) }, 30)
      setTimeout(() => { u.onend && u.onend({}) }, ms)
    },
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
  window.SpeechSynthesisUtterance = function (text) { this.text = text }

  window.__answers = [] // queue of strings; if empty, __answerFn() decides
  class FakeRec {
    constructor() { this.lang = 'en-IN' }
    start() {
      if (window.__hold) { this._t = setTimeout(() => this.start(), 100); return }
      const say = window.__answers.length ? window.__answers.shift() : (window.__answerFn ? window.__answerFn(this.lang) : '')
      this._t = setTimeout(() => {
        if (!say) { this.onend && this.onend(); return }
        this.onspeechstart && this.onspeechstart()
        const res = [{ isFinal: true, length: 1, 0: { transcript: say, confidence: 0.9 } }]
        this.onresult && this.onresult({ resultIndex: 0, results: Object.assign(res, { length: 1 }) })
      }, 400)
    }
    stop() { setTimeout(() => this.onend && this.onend(), 50) }
    abort() { clearTimeout(this._t); setTimeout(() => this.onend && this.onend(), 10) }
  }
  window.webkitSpeechRecognition = FakeRec
  window.SpeechRecognition = FakeRec
})()
