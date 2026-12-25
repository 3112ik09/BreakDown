import { ChevronLeft, Box, Layers, Scissors, Play, RotateCcw, ShieldAlert } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { dispatchAction } from '../store/dispatchAction'
import { t } from '../data/strings'
import { playClick } from '../lib/audio'
import { SceneCanvas } from '../three/SceneCanvas'
import { ErrorBoundary, Scene3DFallback } from './ErrorBoundary'
import { LangSwitcher } from './LangSwitcher'
import { PartSheet } from './PartSheet'
import { WorkingBar } from './WorkingBar'
import { RemoveQuiz } from './RemoveQuiz'
import { VoiceDock } from './VoiceDock'

/**
 * Mirrors RebuildIt's exact uncluttered Lesson layout:
 * - TopBar + compact hint chip
 * - Full-bleed 3D hero in the center (zero overlap!)
 * - Bottom slot holds ONLY ONE active card (PartSheet OR WorkingBar)
 * - ModeSwitch slides off the bottom while WorkingBar is open
 */
export default function ViewerScreen() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)
  const viewMode = useAppStore((s) => s.viewMode)
  const working = useAppStore((s) => s.working)
  const selectedPartId = useAppStore((s) => s.selectedPartId)
  const removedPartIds = useAppStore((s) => s.removedPartIds)
  const setScreen = useAppStore((s) => s.setScreen)

  return (
    <div className="fixed inset-0 overflow-hidden bg-marigold text-ink">
      {/* If WebGL or the scene throws, fall back to the parts and their facts, not a blank page. */}
      <ErrorBoundary fallback={() => <Scene3DFallback />}>
        <SceneCanvas />
      </ErrorBoundary>

      {/* Top Bar — RebuildIt style */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 safe-top">
        <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2 px-4 py-2">
          <button
            onClick={() => {
              playClick()
              setScreen('scan')
            }}
            aria-label="Back"
            className="panel grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink active:scale-95 transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="panel-flat inline-block truncate rounded-full px-4 py-1 text-sm font-extrabold text-ink">
              {object.name[lang]}
            </div>
          </div>

          <LangSwitcher />
        </div>

        {/* Electrical Safety Banner */}
        {object.isElectrical && (
          <div className="mx-auto mt-1 max-w-md px-4">
            <div className="flex items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-ink px-3 py-1 text-[11px] font-bold text-marigold">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t('safetyElectrical', lang)}</span>
            </div>
          </div>
        )}

        {/* Removed Parts Restore Chips */}
        {removedPartIds.length > 0 && (
          <div className="pointer-events-auto mx-auto mt-1.5 flex max-w-md flex-wrap justify-center gap-1.5 px-4">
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
                  className="panel-flat flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-ink"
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

        {/* Single compact hint chip under top bar */}
        {!selectedPartId && !working && removedPartIds.length === 0 && (
          <div className="mt-1.5 flex justify-center px-4">
            <span className="panel-flat anim-chip rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-ink">
              {t('tapPartHint', lang)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom third — mirrors RebuildIt Lesson.tsx */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-4 pb-2">
        {selectedPartId && !working && <PartSheet />}
        {working && <WorkingBar />}

        {/* ModeSwitch + compact Voice mic button — slides away while WorkingBar is open */}
        <div
          className={`transition-all duration-300 ease-out ${
            working
              ? 'pointer-events-none max-h-0 translate-y-full opacity-0'
              : 'pointer-events-auto max-h-40 translate-y-0 opacity-100 safe-bottom'
          }`}
        >
          <div className="relative mx-auto flex w-full max-w-md flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="panel flex flex-1 gap-1 rounded-2xl p-1">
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
                  onClick={() => dispatchAction({ type: 'play_working' })}
                />
              </div>
              <VoiceDock />
            </div>
          </div>
        </div>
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
      className={`flex flex-1 items-center justify-center gap-1 rounded-xl px-1.5 py-2.5 text-[11px] font-bold transition active:scale-95 ${
        active ? 'bg-ink text-paper' : 'text-ink/70 active:bg-ink/10'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  )
}
