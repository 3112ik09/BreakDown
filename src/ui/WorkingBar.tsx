import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { playClick } from '../lib/audio'

export function WorkingBar() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const working = useAppStore((s) => s.working)
  const speed = useAppStore((s) => s.speed)
  const workStep = useAppStore((s) => s.workStep)
  const setWorking = useAppStore((s) => s.setWorking)
  const cycleSpeed = useAppStore((s) => s.cycleSpeed)
  const stepWork = useAppStore((s) => s.stepWork)
  const goWorkStep = useAppStore((s) => s.goWorkStep)

  if (!working || object.cycle.length === 0) return null
  const step = object.cycle[workStep] ?? object.cycle[0]

  return (
    <div className="glass anim-sheet pointer-events-auto mx-auto mb-1 w-full max-w-md rounded-3xl p-4 safe-bottom">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-amber-400" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
          Step {workStep + 1}/{object.cycle.length}
        </span>

        <button
          onClick={() => {
            playClick()
            cycleSpeed()
          }}
          className="ml-auto rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200"
        >
          {speed === 1 ? '1×' : speed === 0.5 ? '½×' : '¼×'}
        </button>

        <button
          onClick={() => {
            playClick()
            setWorking(false)
          }}
          aria-label="Close working mode"
          className="grid h-7 w-7 place-items-center rounded-full bg-slate-800 text-slate-300"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Step pips */}
      <div className="mt-2.5 flex gap-1">
        {object.cycle.map((_, i) => (
          <button
            key={i}
            onClick={() => {
              playClick()
              goWorkStep(i)
            }}
            className="flex-1 py-1"
            aria-label={`Step ${i + 1}`}
          >
            <span
              className={`block h-1 rounded-full transition ${
                i === workStep ? 'bg-amber-400' : i < workStep ? 'bg-slate-400' : 'bg-slate-700'
              }`}
            />
          </button>
        ))}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-100">{step.text[lang]}</p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          onClick={() => {
            playClick()
            stepWork(-1)
          }}
          className="grid h-9 w-11 place-items-center rounded-xl bg-slate-800 text-slate-200"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => {
            playClick()
            stepWork(1)
          }}
          className="flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-amber-400 text-xs font-bold text-slate-950"
        >
          <span>Next Step</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
