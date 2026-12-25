import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, MicOff, Send, Volume2, X } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { dispatchAction } from '../store/dispatchAction'
import { matchLocalIntent } from '../lib/localVoice'
import { playClick, speak } from '../lib/audio'
import { ServerDown, askWithAudio, askWithText } from '../lib/api'
import { MAX_RECORDING_MS, type Recording, recordingSupported, startRecording } from '../lib/recorder'
import { t } from '../data/strings'

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}

/**
 * RebuildIt-minimal Voice Dock:
 * Stays as a compact floating Mic button so the 3D object is NEVER covered.
 * Expands into a slim command/caption bar only when tapped or actively listening.
 *
 * Two paths reach the same ten actions:
 *   typed  -> local matcher (instant, free) -> Sarvam 105B only if the matcher shrugs
 *   spoken -> recorded audio -> Saaras -> Sarvam 105B
 *
 * The local matcher goes first for typed text on purpose. It answers the common commands
 * with no network and no credit, and it is what keeps the app usable when the voice
 * server is down - a demo on conference wifi should degrade, not die.
 */
export function VoiceDock() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const listening = useAppStore((s) => s.listening)
  const caption = useAppStore((s) => s.caption)
  const setListening = useAppStore((s) => s.setListening)
  const setCaption = useAppStore((s) => s.setCaption)
  const setLastTranscript = useAppStore((s) => s.setLastTranscript)
  const interruptVoice = useAppStore((s) => s.interruptVoice)
  const voiceReplay = useAppStore((s) => s.voiceReplay)
  const setVoiceReplay = useAppStore((s) => s.setVoiceReplay)
  const setSpeaking = useAppStore((s) => s.setSpeaking)

  // Bulbul could not be played: the caption is on screen, this plays it on demand. No
  // browser-voice fallback — a failure here just shows the button again.
  const replayVoice = () => {
    if (!voiceReplay) return
    const { text, lang: l } = voiceReplay
    setSpeaking(true)
    speak(text, l, {
      onEnd: () => setSpeaking(false),
      onFail: () => {
        setSpeaking(false)
        setVoiceReplay({ text, lang: l })
      },
    })
    setVoiceReplay(null)
  }

  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [seconds, setSeconds] = useState(0)

  const recRef = useRef<SpeechRecognitionLike | null>(null)
  const recordingRef = useRef<Recording | null>(null)
  const meterRef = useRef<HTMLSpanElement | null>(null)

  // Never leave the microphone open when this dock unmounts (screen change, object swap).
  useEffect(
    () => () => {
      recordingRef.current?.cancel()
      recRef.current?.stop()
    },
    [],
  )

  /**
   * The level meter is written straight to the DOM instead of through state: at 60fps a
   * setState here would re-render the whole dock, and with it the caption, on every frame.
   */
  useEffect(() => {
    if (!listening || !recordingRef.current) return
    let raf = 0
    const tick = () => {
      const bar = meterRef.current
      if (bar) bar.style.transform = `scaleX(${recordingRef.current?.level() ?? 0})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const clock = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(clock)
    }
  }, [listening])

  const notUnderstood = (heard: string) =>
    setCaption(heard ? `"${heard}" — ${t('tryExamples', lang)}` : t('tryExamples', lang))

  /** Ask the server. Returns false when the server could not be reached at all. */
  const askServer = async (send: () => ReturnType<typeof askWithText>) => {
    setBusy(true)
    setCaption(t('thinking', lang))
    try {
      const reply = await send()
      if (reply.heard) setLastTranscript(reply.heard)
      if (reply.ok && reply.action) {
        dispatchAction(reply.action, { speakFeedback: true })
      } else if (reply.problem) {
        setCaption(reply.problem)
      } else {
        notUnderstood(reply.heard ?? '')
      }
      return true
    } catch (e) {
      if (e instanceof ServerDown) return false
      setCaption(t('voiceOffline', lang))
      return true
    } finally {
      setBusy(false)
    }
  }

  /** A typed or locally transcribed sentence. */
  const runUtterance = async (text: string) => {
    const clean = text.trim()
    if (!clean) return
    setLastTranscript(clean)

    const local = matchLocalIntent(clean, object)
    if (local) {
      dispatchAction(local, { speakFeedback: true })
      return
    }

    const reached = await askServer(() => askWithText(object.id, clean))
    if (!reached) setCaption(`${t('voiceOffline', lang)} ${t('tryExamples', lang)}`)
  }

  /** Chrome-only last resort, used when this browser cannot record audio. */
  const startBrowserSpeech = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Ctor) {
      setCaption(t('micUnavailable', lang))
      return
    }
    const rec = new Ctor()
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    rec.interimResults = false
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? ''
      setListening(false)
      void runUtterance(transcript)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  const stopRecording = async () => {
    const recording = recordingRef.current
    recordingRef.current = null
    setListening(false)
    if (!recording) return

    const spoke = recording.heardSomething()
    const audio = await recording.stop()

    // Saaras invents a transcript for silence rather than returning nothing, and with our
    // part names as keyterms it invents a part name - which would move the model on its
    // own. The server cannot tell that apart from a real command, so a recording nobody
    // spoke into is stopped here. The size check catches a mis-tap too fast to measure.
    if (!spoke || audio.size < 2000) {
      setCaption(t('nothingHeard', lang))
      return
    }

    const reached = await askServer(() => askWithAudio(object.id, audio))
    if (!reached) {
      // The recording cannot be replayed through another engine, so say what happened
      // and leave the typed path - which still works offline - in front of the learner.
      setCaption(`${t('voiceOffline', lang)} ${t('tryExamples', lang)}`)
    }
  }

  const beginRecording = async () => {
    if (!recordingSupported()) {
      startBrowserSpeech()
      return
    }
    try {
      setSeconds(0)
      recordingRef.current = await startRecording(() => void stopRecording())
      setListening(true)
      setCaption(t('recordingHint', lang))
    } catch {
      // Refused permission and "no microphone attached" both land here, but only the
      // first is worth advice, and it is the overwhelmingly common one.
      setCaption(t('micBlocked', lang))
      setListening(false)
    }
  }

  const toggleMic = () => {
    playClick()
    interruptVoice()
    setOpen(true)
    if (busy) return

    if (listening) {
      if (recordingRef.current) {
        void stopRecording()
      } else {
        recRef.current?.stop()
        setListening(false)
      }
      return
    }
    void beginRecording()
  }

  const left = Math.max(0, Math.ceil(MAX_RECORDING_MS / 1000) - seconds)

  // The collapsed mic stays inline next to the mode switch. The expanded bar is positioned
  // over the controls as its own full-width row (its container is `relative`), so it can
  // never be squeezed into the mic's flex cell and clipped off the right edge (BUG-02).
  return (
    <>
      <button
        onClick={toggleMic}
        aria-label="Talk to object"
        aria-expanded={open}
        className={`glass pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 transition active:scale-95 ${
          open ? 'bg-sky/40 text-white ring-sky/60' : 'bg-sky/20 text-sky ring-sky/40'
        }`}
      >
        <Mic className="h-4 w-4" />
      </button>

      {open && (
        <div className="glass-strong anim-fade pointer-events-auto absolute inset-x-0 bottom-full z-30 mb-2 rounded-2xl p-2">
      {/* role=status so a screen reader announces the answer without stealing focus. */}
      {caption && (
        <div
          role="status"
          className="mb-1.5 flex items-start gap-2 px-1.5 text-[11px] leading-snug text-white/80"
        >
          <span className="flex-1">{caption}</span>
          {voiceReplay && (
            <button
              onClick={replayVoice}
              className="shrink-0 text-sky hover:text-white"
              aria-label="Play answer"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => {
              setCaption(null)
              setOpen(false)
            }}
            className="shrink-0 text-white/40 hover:text-white"
            aria-label="Close voice bar"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {listening && (
        <div className="mb-1.5 flex items-center gap-2 px-1.5">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
            <span
              ref={meterRef}
              className="block h-full origin-left bg-rose-400"
              style={{ transform: 'scaleX(0)' }}
            />
          </span>
          <span className="w-6 text-right font-mono text-[10px] tabular-nums text-white/50">
            {left}s
          </span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void runUtterance(draft)
          setDraft('')
        }}
        className="flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={toggleMic}
          disabled={busy}
          aria-label={listening ? 'Stop recording' : 'Start recording'}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition active:scale-95 ${
            listening
              ? 'animate-pulse bg-rose-500 text-white'
              : busy
                ? 'bg-white/30 text-navy'
                : 'bg-white/90 text-navy'
          }`}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : listening ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>

        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            listening
              ? t('listening', lang)
              : busy
                ? t('thinking', lang)
                : t('voicePlaceholder', lang)
          }
          className="min-w-0 flex-1 bg-transparent px-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none"
        />

        <button
          type="submit"
          aria-label="Send"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10 text-white/80"
        >
          <Send className="h-3.5 w-3.5" />
        </button>

        {!caption && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white/45 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
          </form>
        </div>
      )}
    </>
  )
}
