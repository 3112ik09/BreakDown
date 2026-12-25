import { ChevronLeft, Box, Layers, Scissors, Play, RotateCcw, ShieldAlert } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { dispatchAction } from '../store/dispatchAction'
import { t } from '../data/strings'
import { playClick } from '../lib/audio'
import { SceneCanvas } from '../three/SceneCanvas'
import { LangSwitcher } from './LangSwitcher'
import { PartSheet } from './PartSheet'
import { WorkingBar } from './WorkingBar'
import { RemoveQuiz } from './RemoveQuiz'
import { VoiceDock } from './VoiceDock'

export default function ViewerScreen() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const viewMode = useAppStore((s) => s.viewMode)
  const working = useAppStore((s) => s.working)
  const selectedPartId = useAppStore((s) => s.selectedPartId)
  const removedPartIds = useAppStore((s) => s.removedPartIds)
  const setScreen = useAppStore((s) => s.setScreen)

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#080d1a]">
      {/* Full-bleed 3D Hero */}
      <SceneCanvas />

      {/* Top Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 safe-top">
        <div className="pointer-events-auto mx-auto flex max-w-2xl items-center gap-2 px-3 py-2">
          <button
            onClick={() => {
              playClick()
              setScreen('scan')
            }}
            aria-label="Back"
            className="glass grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-100 active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-white">{object.name[lang]}</div>
            <div className="text-[10px] font-semibold text-emerald-300">
              {object.source === 'verified' ? t('verifiedTag', lang) : t('aiGeneratedTag', lang)}
            </div>
          </div>

          <LangSwitcher />
        </div>

        {/* Electrical Safety Banner (active for Fan / mains devices) */}
        {object.isElectrical && (
          <div className="mx-auto mt-1 max-w-md px-3">
            <div className="flex items-center gap-2 rounded-2xl bg-amber-500/20 px-3 py-1.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>{t('safetyElectrical', lang)}</span>
            </div>
          </div>
        )}

        {/* Removed Parts Restore Chips */}
        {removedPartIds.length > 0 && (
          <div className="pointer-events-auto mx-auto mt-1.5 flex max-w-md flex-wrap justify-center gap-1.5 px-3">
            {removedPartIds.map((id) => {
              const p = object.parts.find((x) => x.id === id)
              if (!p) return null
              return (
                <button
                  key={id}
                  onClick={() => {
                    playClick()
                    dispatchAction({ type: 'restore_part', id })
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-200 ring-1 ring-amber-400/40"
                >
                  <span>
                    {t('removedBanner', lang)} {p.name[lang]}
                  </span>
                  <RotateCcw className="h-3 w-3" />
                  <span>{t('restorePartBtn', lang)}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Gentle tap hint when nothing is open */}
        {!selectedPartId && !working && removedPartIds.length === 0 && (
          <div className="mt-1.5 flex justify-center px-4">
            <span className="glass rounded-full px-3 py-1 text-[11px] text-slate-300">
              {t('tapPartHint', lang)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Thumb-Zone Controls */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-3 safe-bottom">
        {selectedPartId && !working && <PartSheet />}
        {working && <WorkingBar />}

        {/* 4 Primary Mode Buttons (all routed through shared dispatchAction) */}
        <div className="glass pointer-events-auto mx-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-2xl p-1">
          <ModeBtn
            active={!working && viewMode === 'assembled'}
            icon={<Box className="h-3.5 w-3.5" />}
            label={t('modeAssembled', lang)}
            onClick={() => dispatchAction({ type: 'assemble' })}
          />
          <ModeBtn
            active={!working && viewMode === 'exploded'}
            icon={<Layers className="h-3.5 w-3.5" />}
            label={t('modeExplode', lang)}
            onClick={() => dispatchAction({ type: 'explode' })}
          />
          <ModeBtn
            active={!working && viewMode === 'cutaway'}
            icon={<Scissors className="h-3.5 w-3.5" />}
            label={t('modeCutaway', lang)}
            onClick={() => dispatchAction({ type: 'cut_in_half' })}
          />
          <ModeBtn
            active={working}
            icon={<Play className="h-3.5 w-3.5" />}
            label={t('modeWork', lang)}
            onClick={() => dispatchAction({ type: working ? 'pause' : 'play_working' })}
          />
        </div>

        <VoiceDock />
      </div>

      <RemoveQuiz />
    </div>
  )
}

function ModeBtn({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={() => {
        playClick()
        onClick()
      }}
      className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition active:scale-95 ${
        active ? 'bg-sky-400 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-slate-800/70'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  )
}
