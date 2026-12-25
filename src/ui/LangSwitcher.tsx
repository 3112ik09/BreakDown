import { APP_CONFIG, type Lang } from '../config/app'
import { useAppStore } from '../store/useAppStore'
import { playClick } from '../lib/audio'

export function LangSwitcher() {
  const lang = useAppStore((s) => s.lang)
  const setLang = useAppStore((s) => s.setLang)

  return (
    <div className="glass flex items-center overflow-hidden rounded-full p-0.5 text-[11px] font-semibold">
      {APP_CONFIG.supportedLanguages.map((item) => {
        const active = lang === item.code
        return (
          <button
            key={item.code}
            onClick={() => {
              playClick()
              setLang(item.code as Lang)
            }}
            className={`rounded-full px-2.5 py-1 transition ${
              active ? 'bg-sky-400 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
