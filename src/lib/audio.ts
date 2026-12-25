import type { Lang } from '../config/app'

const LOCALE: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  hinglish: 'en-IN',
}

export const speechOutputSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window

export function speakLocal(text: string, lang: Lang, onEnd?: () => void) {
  if (!speechOutputSupported()) {
    onEnd?.()
    return
  }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = LOCALE[lang]
  const voices = window.speechSynthesis.getVoices()
  const base = lang === 'hi' ? 'hi' : 'en'
  const picked =
    voices.find((v) => v.lang.toLowerCase() === LOCALE[lang].toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(base))
  if (picked) u.voice = picked
  u.rate = lang === 'hi' ? 0.94 : 1.0
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (speechOutputSupported()) {
    window.speechSynthesis.cancel()
  }
}

/** Tiny Web Audio UI click so touch feels tactile without external mp3 files. */
let ctx: AudioContext | null = null
export function playClick() {
  try {
    if (!ctx) ctx = new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.05)
  } catch {
    // ignore audio restrictions before user gesture
  }
}
