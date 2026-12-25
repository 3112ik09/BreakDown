import { Component, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { t } from '../data/strings'

/**
 * A render error must never leave a learner on a blank page (Step 2 fail-safe table).
 * Error boundaries have to be class components; everything else in the app is functional.
 *
 * `fallback` gets a `reset` so the chosen fallback can clear the error after it has moved
 * the user somewhere safe (back to the scan screen, usually).
 */
interface Props {
  children: ReactNode
  fallback: (reset: () => void) => ReactNode
}
interface State {
  failed: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    // For the dev console only — never surfaced to the learner.
    console.error('BreakDown caught a render error:', error)
  }

  render() {
    if (this.state.failed) return this.props.fallback(() => this.setState({ failed: false }))
    return this.props.children
  }
}

/** Full-screen "something broke, here is the way back" — the last line of defence. */
export function CrashFallback({ reset }: { reset: () => void }) {
  const lang = useAppStore((s) => s.lang)
  const setScreen = useAppStore((s) => s.setScreen)

  return (
    <div
      className="fixed inset-0 grid place-items-center bg-navy px-6 text-center"
      style={{ minHeight: '100svh' }}
      role="alert"
    >
      <div className="max-w-sm">
        <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-amber" />
        <h1 className="text-lg font-bold text-white">{t('errorTitle', lang)}</h1>
        <p className="mt-2 text-sm text-white/70">{t('errorBody', lang)}</p>
        <button
          onClick={() => {
            setScreen('scan')
            reset()
          }}
          className="mt-6 rounded-2xl bg-sky-400 px-6 py-3 text-sm font-bold text-slate-950"
        >
          {t('errorBack', lang)}
        </button>
      </div>
    </div>
  )
}

/**
 * When WebGL or the 3D scene fails, the lesson does not have to end: show every part and
 * what it does, so the learner still gets the facts (Step 2: "3D fails → show the parts and
 * their facts"). No canvas, no WebGL — just text that always renders.
 */
export function Scene3DFallback() {
  const object = useActiveObject()
  const lang = useAppStore((s) => s.lang)

  return (
    <div className="absolute inset-0 overflow-y-auto bg-navy px-5 pb-28 pt-24">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center gap-2 text-amber">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <h2 className="text-sm font-bold">{t('error3dTitle', lang)}</h2>
        </div>
        <p className="mb-4 text-xs text-white/60">{t('error3dBody', lang)}</p>
        <ul className="space-y-2.5">
          {object.parts.map((p) => (
            <li key={p.id} className="glass rounded-2xl p-3.5">
              <div className="text-sm font-bold text-white">{p.name[lang]}</div>
              <p className="mt-1 text-xs leading-relaxed text-white/70">{p.job[lang]}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
