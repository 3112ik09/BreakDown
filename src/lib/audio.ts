import type { Lang } from '../config/app'
import { fetchSpeech } from './api'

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

/**
 * Say one caption aloud with Bulbul, falling back to the browser's own voice.
 *
 * Bulbul is worth the round trip: the browser's built-in Hindi voice is missing on most
 * Android phones and robotic where it exists, and it cannot read Hinglish at all. But a
 * caption that is on screen must never wait on the network, so a failure here is silent
 * and the local voice takes over.
 *
 * Every call cancels the one before it, by token rather than by flag, so a slow reply
 * that arrives after the learner has moved on is thrown away instead of spoken.
 */
let speechToken = 0
let playing: HTMLAudioElement | null = null

export function speak(text: string, lang: Lang, onEnd?: () => void) {
  // stopSpeaking() bumps the same counter, so it must run before this call takes its
  // token - otherwise the call invalidates itself and never speaks.
  stopSpeaking()
  const token = ++speechToken

  const done = () => {
    if (token === speechToken) onEnd?.()
  }

  void fetchSpeech(text, lang).then((blob) => {
    if (token !== speechToken) return
    if (!blob) {
      speakLocal(text, lang, done)
      return
    }
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    const finish = () => {
      URL.revokeObjectURL(url)
      if (playing === audio) playing = null
      done()
    }
    audio.onended = finish
    // A blocked autoplay lands here, so the local voice still gets its turn.
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      if (token === speechToken) speakLocal(text, lang, done)
    }
    playing = audio
    audio.play().catch(() => {
      URL.revokeObjectURL(url)
      if (token === speechToken) speakLocal(text, lang, done)
    })
  })
}

export function stopSpeaking() {
  speechToken++
  if (playing) {
    playing.pause()
    playing = null
  }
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
