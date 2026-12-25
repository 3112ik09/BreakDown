import { useEffect, useRef, useState } from 'react'
import { Camera, Upload, Sparkles, ChevronRight, CheckCircle2, HelpCircle, X } from 'lucide-react'
import { APP_CONFIG } from '../config/app'
import { OBJECTS } from '../data/objects'
import { t } from '../data/strings'
import { useAppStore } from '../store/useAppStore'
import { playClick } from '../lib/audio'
import { peekScanQuota, takeScanQuota } from '../lib/api'
import { LangSwitcher } from './LangSwitcher'

export function ScanScreen() {
  const lang = useAppStore((s) => s.lang)
  const openObject = useAppStore((s) => s.openObject)
  const scanPreview = useAppStore((s) => s.scanPreview)
  const setScanPreview = useAppStore((s) => s.setScanPreview)

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const uploadInputRef = useRef<HTMLInputElement>(null)

  // Scans left on this device. -1 means "unknown / unlimited" (quota server not reachable).
  const [scansLeft, setScansLeft] = useState(-1)
  useEffect(() => {
    void peekScanQuota().then((q) => setScansLeft(q.remaining))
  }, [])

  const handleFile = async (file?: File) => {
    if (!file) return
    playClick()
    const url = URL.createObjectURL(file)

    // Each photo/upload spends one scan for this device. Opening a listed object below does
    // not, so the demo is never blocked. Fails open if the quota server is unreachable.
    const quota = await takeScanQuota()
    setScansLeft(quota.remaining)
    if (!quota.ok) {
      setScanPreview({ imageUrl: url, status: 'limit' })
      return
    }

    // Phase A mock recognizer: filenames containing "pen" confirm Ballpoint Pen;
    // others preview the honest unsupported-object flow (Stage 3 wires Sarvam Vision + real-time 3D)
    const lower = file.name.toLowerCase()
    const looksLikePen = lower.includes('pen') || lower.includes('ballpoint') || lower.includes('click')
    if (looksLikePen) {
      setScanPreview({
        imageUrl: url,
        status: 'confirm',
        matchedObjectId: 'ballpoint_pen',
        detectedName: lang === 'hi' ? 'क्लिक बॉलपॉइंट पेन' : 'Click Ballpoint Pen',
      })
    } else {
      setScanPreview({
        imageUrl: url,
        status: 'unsupported',
        detectedName: file.name.replace(/\.[^.]+$/, ''),
        aiSummary:
          lang === 'hi'
            ? 'यह वस्तु अभी सत्यापित 3D सूची में नहीं है। स्टेज 3 में Sarvam Vision इसकी पहचान कर रीयल-टाइम 3D घटकों में तोड़ेगा।'
            : lang === 'hinglish'
              ? 'Ye object abhi verified 3D list mein nahi hai. Stage 3 mein Sarvam Vision isse pehchan kar real-time 3D parts mein break karega.'
              : 'This object is not in the verified 3D library yet. In Stage 3, Sarvam Vision + our 3D builder will identify its components and generate a live breakdown.',
      })
    }
  }

  return (
    <div
      className="fixed inset-0 overflow-y-auto"
      style={{
        background: 'radial-gradient(circle at 50% 0%, #1b2350 0%, #0b1026 60%)',
      }}
    >
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-4 safe-top safe-bottom md:max-w-2xl">
        {/* Header */}
        <header className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-400/15 text-base ring-1 ring-sky-400/30">
              ⚙️
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              {APP_CONFIG.name.slice(0, 5)}
              <span className="text-sky-400">{APP_CONFIG.name.slice(5)}</span>
            </span>
          </div>
          <LangSwitcher />
        </header>

        <p className="mb-4 text-sm text-slate-400">{APP_CONFIG.tagline[lang]}</p>

        {/* Primary Camera / Snapshot Hero Card */}
        <section className="glass relative mb-6 overflow-hidden rounded-3xl p-5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="relative">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-sky-400/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Camera → 3D</span>
            </div>
            <h1 className="text-xl font-bold text-white">{t('scanHeroTitle', lang)}</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{t('scanHeroSub', lang)}</p>

            {scansLeft >= 0 && (
              <p className="mt-2 text-[11px] font-semibold text-sky-300">
                {t('scanRemaining', lang).replace('{n}', String(scansLeft))}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  playClick()
                  cameraInputRef.current?.click()
                }}
                className="flex items-center justify-center gap-2 rounded-2xl bg-sky-400 py-3 text-sm font-bold text-slate-950 transition active:scale-[0.98]"
              >
                <Camera className="h-4 w-4" />
                <span>{t('scanCameraBtn', lang)}</span>
              </button>
              <button
                onClick={() => {
                  playClick()
                  uploadInputRef.current?.click()
                }}
                className="flex items-center justify-center gap-2 rounded-2xl bg-slate-800/90 py-3 text-sm font-semibold text-slate-100 ring-1 ring-slate-700 transition active:scale-[0.98]"
              >
                <Upload className="h-4 w-4" />
                <span>{t('scanUploadBtn', lang)}</span>
              </button>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </div>
        </section>

        {/* Verified Starter Objects (Backup List) */}
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {t('verifiedObjects', lang)}
          </h2>
          <span className="text-[11px] text-slate-500">Local Mode · ₹0</span>
        </div>

        <div className="grid gap-3 pb-8 md:grid-cols-2">
          {OBJECTS.map((obj) => (
            <button
              key={obj.id}
              disabled={!obj.available}
              onClick={() => {
                playClick()
                openObject(obj.id)
              }}
              className={`glass flex items-center gap-3.5 rounded-2xl p-4 text-left transition ${
                obj.available
                  ? 'hover:border-sky-400/40 active:scale-[0.985]'
                  : 'cursor-not-allowed opacity-50'
              }`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-slate-900/80 text-2xl ring-1 ring-slate-700/60">
                {obj.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-white">{obj.name[lang]}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      obj.available
                        ? 'bg-emerald-400/15 text-emerald-300'
                        : 'bg-slate-700/70 text-slate-300'
                    }`}
                  >
                    {obj.available ? t('liveBadge', lang) : t('comingStage4', lang)}
                  </span>
                </span>
                <span className="mt-0.5 block line-clamp-2 text-xs text-slate-400">
                  {obj.blurb[lang]}
                </span>
              </span>
              {obj.available && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
            </button>
          ))}
        </div>

        <footer className="mt-auto pb-4 pt-2 text-center text-[11px] text-slate-500">
          Sarvam Year-End Hackathon · Grew out of RebuildIt
        </footer>
      </div>

      {/* Scan Confirmation / Unsupported Object Modal */}
      {scanPreview && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-4 backdrop-blur-sm md:items-center">
          <div className="glass-strong anim-fade w-full max-w-md overflow-hidden rounded-3xl">
            <div className="relative h-44 bg-slate-900">
              <img
                src={scanPreview.imageUrl}
                alt="Scanned object"
                className="h-full w-full object-cover"
              />
              <button
                onClick={() => setScanPreview(null)}
                aria-label="Close"
                className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-slate-950/70 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              {scanPreview.status === 'limit' ? (
                <>
                  <div className="flex items-center gap-2 text-amber-300">
                    <HelpCircle className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t('scanLimitTitle', lang)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {t('scanLimitBody', lang)}
                  </p>
                  <div className="mt-4 flex gap-2.5">
                    <button
                      onClick={() => setScanPreview(null)}
                      className="flex-1 rounded-2xl bg-sky-400 py-3 text-sm font-bold text-slate-950"
                    >
                      {t('pickAnother', lang)}
                    </button>
                  </div>
                </>
              ) : scanPreview.status === 'confirm' && scanPreview.matchedObjectId ? (
                <>
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t('confirmScanTitle', lang)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-white">
                    {scanPreview.detectedName}
                  </h3>
                  <div className="mt-4 flex gap-2.5">
                    <button
                      onClick={() => openObject(scanPreview.matchedObjectId!)}
                      className="flex-1 rounded-2xl bg-sky-400 py-3 text-sm font-bold text-slate-950"
                    >
                      {t('openIn3D', lang)}
                    </button>
                    <button
                      onClick={() => setScanPreview(null)}
                      className="rounded-2xl bg-slate-800 px-4 py-3 text-xs font-semibold text-slate-300"
                    >
                      {t('pickAnother', lang)}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-amber-300">
                    <HelpCircle className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t('unsupportedTitle', lang)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {scanPreview.aiSummary}
                  </p>
                  <div className="mt-2 inline-block rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    {t('aiGeneralNotice', lang)}
                  </div>
                  <div className="mt-4 flex gap-2.5">
                    <button
                      onClick={() => openObject('ballpoint_pen')}
                      className="flex-1 rounded-2xl bg-sky-400 py-3 text-sm font-bold text-slate-950"
                    >
                      🖊️ {OBJECTS[0].name[lang]}
                    </button>
                    <button
                      onClick={() => setScanPreview(null)}
                      className="rounded-2xl bg-slate-800 px-4 py-3 text-xs font-semibold text-slate-300"
                    >
                      {t('pickAnother', lang)}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
