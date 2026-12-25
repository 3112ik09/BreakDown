import { useRef, useState } from 'react'
import { Mic, MicOff, Send, X } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { dispatchAction } from '../store/dispatchAction'
import { matchLocalIntent } from '../lib/localVoice'
import { playClick } from '../lib/audio'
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

  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const recRef = useRef<SpeechRecognitionLike | null>(null)

  const runUtterance = (text: string) => {
    const clean = text.trim()
    if (!clean) return
    setLastTranscript(clean)
    const action = matchLocalIntent(clean, object)
    if (action) {
      dispatchAction(action, { speakFeedback: true })
    } else {
      setCaption(
        lang === 'hi'
          ? `"${clean}" — "बीच से काटो", "खोलो" या किसी हिस्से का नाम बोलें।`
          : `Heard "${clean}". Try "cut in half", "explode", or a part name.`,
      )
    }
  }

  const toggleMic = () => {
    playClick()
    interruptVoice()
    setOpen(true)
    if (listening) {
      recRef.current?.stop()
      setListening(false)
      return
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Ctor) {
      setCaption('Mic unavailable in this browser — type a command below.')
      return
    }
    const rec = new Ctor()
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    rec.interimResults = false
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? ''
      setListening(false)
      runUtterance(transcript)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  if (!open) {
    return (
      <button
        onClick={toggleMic}
        aria-label="Talk to object"
        className="glass pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky/20 text-sky ring-1 ring-sky/40 transition active:scale-95"
      >
        <Mic className="h-4 w-4" />
      </button>
    )
  }

  return (
    <div className="glass-strong anim-fade pointer-events-auto mx-auto w-full max-w-md rounded-2xl p-2">
      {caption && (
        <div className="mb-1.5 flex items-start gap-2 px-1.5 text-[11px] leading-snug text-white/80">
          <span className="flex-1">{caption}</span>
          <button
            onClick={() => {
              setCaption(null)
              setOpen(false)
            }}
            className="text-white/40 hover:text-white"
            aria-label="Close voice bar"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          runUtterance(draft)
          setDraft('')
        }}
        className="flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={toggleMic}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition active:scale-95 ${
            listening ? 'animate-pulse bg-rose-500 text-white' : 'bg-white/90 text-navy'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={listening ? t('listening', lang) : t('voicePlaceholder', lang)}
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
  )
}
