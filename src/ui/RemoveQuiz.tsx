import { useState } from 'react'
import { X, AlertTriangle } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { t } from '../data/strings'
import { playClick, speakLocal } from '../lib/audio'

export function RemoveQuiz() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const pendingRemovePartId = useAppStore((s) => s.pendingRemovePartId)
  const confirmRemovePart = useAppStore((s) => s.confirmRemovePart)
  const cancelRemovePart = useAppStore((s) => s.cancelRemovePart)
  const setCaption = useAppStore((s) => s.setCaption)
  const setWorking = useAppStore((s) => s.setWorking)

  const [chosen, setChosen] = useState<number | null>(null)

  const part = object.parts.find((p) => p.id === pendingRemovePartId)
  if (!part?.onRemove) return null
  const outcome = part.onRemove

  const applyRemoval = () => {
    playClick()
    confirmRemovePart(part.id)
    setWorking(true)
    const msg = outcome.result[lang]
    setCaption(msg)
    speakLocal(msg, lang)
    setChosen(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-4 backdrop-blur-sm md:items-center">
      <div className="glass-strong anim-fade w-full max-w-md rounded-3xl p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {t('whatWillHappen', lang)}
            </span>
          </div>
          <button
            onClick={() => {
              setChosen(null)
              cancelRemovePart()
            }}
            className="grid h-7 w-7 place-items-center rounded-full bg-slate-800 text-slate-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mt-2 text-base font-bold text-white">{outcome.question[lang]}</h3>
        <p className="mt-1 text-xs text-slate-400">{t('guessPrompt', lang)}</p>

        <div className="mt-3 grid gap-2">
          {outcome.options[lang].map((opt, idx) => {
            const picked = chosen === idx
            const isRight = idx === outcome.correctIndex
            let style = 'bg-slate-800/80 text-slate-200 border-slate-700'
            if (chosen !== null && isRight) {
              style = 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
            } else if (picked && !isRight) {
              style = 'bg-rose-500/20 text-rose-200 border-rose-400/50'
            }
            return (
              <button
                key={idx}
                onClick={() => {
                  playClick()
                  setChosen(idx)
                }}
                className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${style}`}
              >
                {opt}
              </button>
            )
          })}
        </div>

        {chosen !== null && (
          <p className="mt-3 rounded-2xl bg-slate-900/90 p-3 text-xs leading-relaxed text-sky-200">
            {outcome.result[lang]}
          </p>
        )}

        <button
          onClick={applyRemoval}
          className="mt-4 w-full rounded-2xl bg-amber-400 py-3 text-sm font-bold text-slate-950 transition active:scale-[0.98]"
        >
          {t('seeResultBtn', lang)}
        </button>
      </div>
    </div>
  )
}
