import { Suspense, lazy } from 'react'
import { useAppStore } from './store/useAppStore'
import { ScanScreen } from './ui/ScanScreen'
import { CrashFallback, ErrorBoundary } from './ui/ErrorBoundary'

const ViewerScreen = lazy(() => import('./ui/ViewerScreen'))
const VoicePicker = lazy(() => import('./ui/VoicePicker'))

export default function App() {
  const screen = useAppStore((s) => s.screen)

  // Dev-only voice picker at /?voices. import.meta.env.DEV is false in the production
  // build, so this branch is removed and the picker never ships to users.
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('voices')) {
    return (
      <Suspense fallback={<div className="min-h-[100svh] bg-slate-950" />}>
        <VoicePicker />
      </Suspense>
    )
  }

  // One boundary around every screen: a render error anywhere shows the friendly
  // "back to start" page instead of a blank white screen (Step 2 fail-safe table).
  return (
    <ErrorBoundary fallback={(reset) => <CrashFallback reset={reset} />}>
      {screen === 'scan' ? (
        <ScanScreen />
      ) : (
        <Suspense
          fallback={
            <div className="fixed inset-0 grid place-items-center bg-[#080d1a]">
              <div className="flex flex-col items-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-400" />
                <span className="text-xs text-slate-400">Opening 3D model…</span>
              </div>
            </div>
          }
        >
          <ViewerScreen />
        </Suspense>
      )}
    </ErrorBoundary>
  )
}
