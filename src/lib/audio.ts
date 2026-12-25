import type { Lang } from '../config/app'
import { fetchSpeech } from './api'

/**
 * Speech output is Bulbul and only Bulbul.
 *
 * The browser's own speechSynthesis used to be a silent fallback here, but it is the
 * robotic voice this app is trying to get away from, it has no Hindi voice on most Android
 * phones, and it cannot read Hinglish at all. So when Bulbul cannot be reached the app does
 * NOT quietly substitute a worse voice: the caption is already on screen, and the caller is
 * told (onFail) so it can offer a play button to try again.
 *
 * Every call cancels the one before it, by token, so a slow reply that arrives after the
 * learner has moved on is thrown away instead of spoken. Two voices never overlap.
 */
export interface SpeakCallbacks {
  /** Fired once speech finishes, or when it could not play. Use to clear a "speaking" flag. */
  onEnd?: () => void
  /** Fired when Bulbul was unavailable or playback was blocked: show text + a play button. */
  onFail?: () => void
}

let speechToken = 0
let playing: HTMLAudioElement | null = null

export function speak(text: string, lang: Lang, cb: SpeakCallbacks = {}) {
  // stopSpeaking() bumps the same counter, so it must run before this call takes its token.
  stopSpeaking()
  const token = ++speechToken

  const settle = (failed: boolean) => {
    if (token !== speechToken) return
    cb.onEnd?.()
    if (failed) cb.onFail?.()
  }

  void fetchSpeech(text, lang).then((blob) => {
    if (token !== speechToken) return
    if (!blob) {
      settle(true)
      return
    }
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    const cleanup = () => {
      URL.revokeObjectURL(url)
      if (playing === audio) playing = null
    }
    audio.onended = () => {
      cleanup()
      settle(false)
    }
    // A blocked autoplay or a decode error both land here: tell the caller it did not play.
    audio.onerror = () => {
      cleanup()
      settle(true)
    }
    playing = audio
    audio.play().catch(() => {
      cleanup()
      settle(true)
    })
  })
}

export function stopSpeaking() {
  speechToken++
  if (playing) {
    playing.pause()
    playing = null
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
