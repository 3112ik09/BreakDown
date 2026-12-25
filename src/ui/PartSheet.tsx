import { Volume2, Square, Trash2, X } from 'lucide-react'
import { MATERIALS } from '../data/materials'
import { t } from '../data/strings'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { dispatchAction } from '../store/dispatchAction'
import { playClick, speak, stopSpeaking } from '../lib/audio'

export function PartSheet() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const selectedPartId = useAppStore((s) => s.selectedPartId)
  const selectPart = useAppStore((s) => s.selectPart)
  const speaking = useAppStore((s) => s.speaking)
  const setSpeaking = useAppStore((s) => s.setSpeaking)

  const part = object.parts.find((p) => p.id === selectedPartId)
  if (!part) return null

  const mat = MATERIALS[part.material]

  const toggleRead = () => {
    playClick()
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    const done = () => useAppStore.getState().setSpeaking(false)
    speak(`${part.name[lang]}. ${part.job[lang]} ${part.scienceFact[lang]}`, lang, {
      onEnd: done,
      // The full text is already on screen above, and this button stays as the retry.
      onFail: done,
    })
  }

  return (
    <div className="glass-strong anim-fade pointer-events-auto mx-auto w-full max-w-md rounded-3xl p-4">
      <div className="flex items-start gap-3">
        <span
          className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white/20"
          style={{ background: part.color }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-bold text-white">{part.name[lang]}</h3>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-950"
              style={{ background: mat.badgeColor }}
            >
              {mat.label[lang]}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{part.job[lang]}</p>
          <p className="mt-1.5 rounded-xl bg-sky-400/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-sky-200">
            <span className="font-bold text-sky-300">{t('scienceLabel', lang)}: </span>
            {part.scienceFact[lang]}
          </p>
        </div>
        <button
          onClick={() => {
            playClick()
            stopSpeaking()
            setSpeaking(false)
            selectPart(null)
          }}
          aria-label="Close"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-800 text-slate-300"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={toggleRead}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
            speaking ? 'bg-sky-400/25 text-sky-300' : 'bg-slate-800 text-slate-200'
          }`}
        >
          {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          <span>{speaking ? t('stopReading', lang) : t('readAloud', lang)}</span>
        </button>

        {part.onRemove && (
          <button
            onClick={() => {
              playClick()
              dispatchAction({ type: 'remove_part', id: part.id })
            }}
            className="ml-auto flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-2 text-xs font-bold text-amber-300 ring-1 ring-amber-400/35 transition active:scale-95"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t('removePartBtn', lang)}</span>
          </button>
        )}
      </div>
    </div>
  )
}
