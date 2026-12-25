import { useRef, useState } from 'react'
import { Mic, MicOff, Send } from 'lucide-react'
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

const QUICK_CHIPS = [
  'isko beech se kaato',
  'spring dikhao',
  'spring hata do',
  'explode',
]

export function VoiceDock() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const listening = useAppStore((s) => s.listening)
  const caption = useAppStore((s) => s.caption)
  const setListening = useAppStore((s) => s.setListening)
  const setCaption = useAppStore((s) => s.setCaption)
  const setLastTranscript = useAppStore((s) => s.setLastTranscript)
  const interruptVoice = useAppStore((s) => s.interruptVoice)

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
          ? `"${clean}" — इसे समझने के लिए Sarvam Voice Agent स्टेज 2 में जुड़ रहा है। अभी "बीच से काटो", "स्प्रिंग दिखाओ" या "स्प्रिंग हटाओ" बोलें।`
          : `Heard "${clean}". Try "cut in half", "show spring", "remove spring", or "explode".`,
      )
    }
  }

  const toggleMic = () => {
    playClick()
    interruptVoice()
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
      setCaption('Browser mic not supported here — type a command below!')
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

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-md space-y-2">
      {/* Live captions bar */}
      {caption && (
        <div className="glass anim-fade rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-slate-100">
          {caption}
        </div>
      )}

      {/* Quick voice test chips */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => {
              playClick()
              runUtterance(chip)
            }}
            className="shrink-0 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-sky-300 ring-1 ring-slate-700/80 transition hover:bg-slate-800 active:scale-95"
          >
            “{chip}”
          </button>
        ))}
      </div>

      {/* Mic + Command Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          runUtterance(draft)
          setDraft('')
        }}
        className="glass-strong flex items-center gap-2 rounded-2xl p-1.5"
      >
        <button
          type="button"
          onClick={toggleMic}
          aria-label="Voice control"
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition active:scale-95 ${
            listening
              ? 'animate-pulse bg-rose-500 text-white'
              : 'bg-sky-400 text-slate-950'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={listening ? t('listening', lang) : t('voicePlaceholder', lang)}
          className="min-w-0 flex-1 bg-transparent px-1 text-xs text-white placeholder:text-slate-400 focus:outline-none"
        />

        <button
          type="submit"
          aria-label="Send command"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-800 text-slate-200 transition hover:bg-slate-700"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  )
}
