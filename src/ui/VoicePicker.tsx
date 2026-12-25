import { useRef, useState } from 'react'
import { Loader2, Play } from 'lucide-react'
import { VOICE_CANDIDATES } from '../../server/voices'
import { fetchVoiceSample } from '../lib/api'
import type { Lang } from '../config/app'

/**
 * Dev-only voice picker (open with /?voices). Plays the same three lines in six Bulbul v4
 * Flash teaching/conversational personas, at a slower / normal / faster pace, so a human
 * can choose by ear. The server caches every clip, so only the first play of each unique
 * combination spends a real Sarvam call.
 *
 * Lazy-loaded and gated on import.meta.env.DEV in App.tsx, so none of this ships to users.
 */

const LINES: { lang: Lang; label: string; text: string }[] = [
  { lang: 'en', label: 'English', text: 'This tiny spring pushes the refill back inside.' },
  { lang: 'hi', label: 'Hindi', text: 'यह छोटी स्प्रिंग रिफ़िल को वापस अंदर धकेलती है।' },
  {
    lang: 'hinglish',
    label: 'Hinglish',
    text: 'Spring hata do, toh pen ki tip wapas andar nahi jayegi.',
  },
]

const PACES = [
  { label: 'Slower', value: 0.9 },
  { label: 'Normal', value: 1.0 },
  { label: 'Faster', value: 1.1 },
]

// Hinglish is Latin-script Hindi; the app speaks it with the English voice (see audio.ts).
const langCode = (lang: Lang): Lang => (lang === 'hinglish' ? 'en' : lang)

export default function VoicePicker() {
  const [pace, setPace] = useState(1.0)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)

  const play = async (speaker: string, line: (typeof LINES)[number]) => {
    const tag = `${speaker}:${line.lang}:${pace}`
    setError(null)
    setBusy(tag)

    audioRef.current?.pause()
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)

    const blob = await fetchVoiceSample(speaker, line.text, langCode(line.lang), pace)
    setBusy(null)
    if (!blob) {
      setError(
        `Could not fetch ${speaker} (${line.label}). Is the dev server in real mode (AI_PROVIDER not "mock", key present)?`,
      )
      return
    }
    const url = URL.createObjectURL(blob)
    urlRef.current = url
    const audio = new Audio(url)
    audioRef.current = audio
    void audio.play().catch(() => setError('The browser blocked playback. Click again.'))
  }

  return (
    <div className="min-h-[100svh] bg-slate-950 px-5 py-8 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold">BreakDown — voice picker</h1>
        <p className="mt-1 text-sm text-slate-400">
          Dev only. Six Bulbul v4 Flash teaching/conversational personas read the same three
          lines. The first play of each clip makes one real Sarvam call, then it is cached.
        </p>

        <div className="mt-5 flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pace</span>
          {PACES.map((p) => (
            <button
              key={p.value}
              onClick={() => setPace(p.value)}
              className={`rounded-full px-3 py-1 text-sm font-semibold transition ${
                pace === p.value ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {p.label} ({p.value}×)
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-rose-500/15 px-4 py-2 text-sm text-rose-300">{error}</p>
        )}

        <div className="mt-6 space-y-3">
          {VOICE_CANDIDATES.map((v) => (
            <div key={v.id} className="rounded-2xl bg-slate-900 p-4 ring-1 ring-slate-800">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-lg font-bold">{v.name}</span>
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      v.gender === 'female'
                        ? 'bg-fuchsia-400/15 text-fuchsia-300'
                        : 'bg-sky-400/15 text-sky-300'
                    }`}
                  >
                    {v.gender}
                  </span>
                  <span className="ml-2 text-xs text-slate-400">{v.note}</span>
                </div>
                <code className="text-xs text-slate-500">{v.id}</code>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {LINES.map((line) => {
                  const tag = `${v.id}:${line.lang}:${pace}`
                  return (
                    <button
                      key={line.lang}
                      onClick={() => play(v.id, line)}
                      disabled={busy === tag}
                      className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-left text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:opacity-50"
                    >
                      {busy === tag ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 shrink-0 text-sky-400" />
                      )}
                      <span className="truncate">{line.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
