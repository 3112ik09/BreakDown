/**
 * The ONLY file that talks to Sarvam.
 *
 * It runs on the server. The key is read from SARVAM_API_KEY, which has no VITE_ prefix,
 * so Vite can never inline it into the browser bundle. scripts/check-key.mjs fails the
 * build if that ever stops being true.
 *
 * With AI_PROVIDER=mock every call here short-circuits to server/mock.ts instead of the
 * network, so the flow and the tests run with no key and no credit. The branch is at the
 * top of each function, before the key is even read.
 */
import { isMock, mockListen, mockSpeakStream, mockThink, mockTranslate } from './mock'
import type { Lang } from '../src/config/app'

const BASE = 'https://api.sarvam.ai'

/** Every language code Bulbul v4 Flash / Saaras speak. Widen as the app grows. */
export type SarvamLangCode =
  | 'en-IN'
  | 'hi-IN'
  | 'bn-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'gu-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'mr-IN'
  | 'pa-IN'
  | 'od-IN'

/**
 * Each app language mapped to the code Sarvam speaks. Typed as Record<Lang, ...>, so adding
 * a Lang is a compile error until its Sarvam code is filled in here — one of the steps in
 * the "add a language" checklist in src/config/app.ts.
 */
export const SARVAM_LANG: Record<Lang, SarvamLangCode> = {
  en: 'en-IN',
  // Hinglish is Hindi written in Latin letters. Bulbul's hi-IN voice expects Devanagari,
  // so Latin-script Hinglish is spoken with the en-IN voice, matching src/lib/audio.ts.
  hinglish: 'en-IN',
  hi: 'hi-IN',
}

export type Message = { role: 'system' | 'user' | 'assistant'; content: string }

export class SarvamError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly endpoint: string,
  ) {
    super(message)
    this.name = 'SarvamError'
  }
}

/**
 * One helper for every call. It adds the key, gives up after a limit, retries once when
 * the connection never opened (but never after a timeout - the learner has waited long
 * enough), and strips the key out of error text so it can never reach a log.
 */
async function call(path: string, init: RequestInit, limit = 30_000): Promise<Response> {
  const key = process.env.SARVAM_API_KEY
  if (!key) {
    throw new SarvamError(
      'SARVAM_API_KEY is not set. Copy .env.example to .env and add your key.',
      0,
      path,
    )
  }

  const send = () =>
    fetch(BASE + path, {
      ...init,
      signal: AbortSignal.timeout(limit),
      headers: { ...init.headers, 'api-subscription-key': key },
    })

  const res = await send().catch((e: Error) => {
    if (e.name === 'TimeoutError') throw new SarvamError(`${path} timed out`, 408, path)
    return send()
  })

  if (!res.ok) {
    const raw = await res.text().catch(() => '')
    const safe = raw.split(key).join('[key]').slice(0, 300)
    throw new SarvamError(`Sarvam ${path} answered ${res.status}: ${safe}`, res.status, path)
  }
  return res
}

const asJson = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/** Extension to the exact MIME string Saaras accepts for it. */
const AUDIO_TYPES: Record<string, string> = {
  webm: 'audio/webm',
  mp4: 'audio/mp4',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  mp3: 'audio/mpeg',
  mpeg: 'audio/mpeg',
  wav: 'audio/wav',
}

/** The one extension we send for each type, so the two always agree. */
const EXT_FOR_TYPE: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/mp4': 'mp4',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
}

/**
 * Decide what to call the upload.
 *
 * Browsers label a recording correctly, so the declared type is tried first. Anything
 * else - curl, a proxy that rewrites the part, an old Android webview - sends
 * "application/octet-stream", which Saaras refuses outright, so the filename is tried
 * next and plain webm is the last resort.
 *
 * Pure, and unit tested, because getting this wrong is a 400 that only shows up live.
 */
export function audioTypeFor(declared: string, filename = ''): { type: string; ext: string } {
  const fromType = /webm|mp4|ogg|mpeg|mp3|wav/.exec(declared.split(';')[0] ?? '')?.[0]
  const fromName = /\.(webm|mp4|m4a|ogg|mpeg|mp3|wav)$/i.exec(filename)?.[1]?.toLowerCase()
  const type = AUDIO_TYPES[fromType ?? fromName ?? ''] ?? 'audio/webm'
  // The extension is read back off the chosen type, never carried through from the
  // input, so the filename and the MIME string can never disagree - ".m4a" with
  // "audio/mp4" is exactly the kind of mismatch that reads as a corrupt upload.
  return { type, ext: EXT_FOR_TYPE[type] }
}

/**
 * Saaras, speech to text. Detects the language itself, so the learner never picks one.
 *
 * Browsers record "audio/webm;codecs=opus", and Saaras answers 400 "Invalid file type"
 * for that exact label while accepting plain "audio/webm". The type is cut at the
 * semicolon for that reason.
 */
export async function listen(audio: Blob, keyterms: string[] = []) {
  if (isMock()) return mockListen()

  const { type, ext } = audioTypeFor(audio.type, (audio as File).name ?? '')

  const form = new FormData()
  form.append('file', new Blob([await audio.arrayBuffer()], { type }), `speech.${ext}`)
  form.append('model', 'saaras:v4')
  form.append('language_code', 'unknown')
  // Part names are the likeliest words to be misheard, so we tell Saaras to expect them.
  if (keyterms.length) form.append('keyterms', JSON.stringify(keyterms.slice(0, 40)))

  const r = await (await call('/speech-to-text', { method: 'POST', body: form })).json()
  return { text: String(r.transcript ?? '').trim(), language: (r.language_code ?? null) as string | null }
}

/**
 * Sarvam 105B. Returns the reply as text.
 *
 * reasoning_effort is "none" deliberately: max_tokens also covers reasoning tokens, and
 * with reasoning on, a short task can spend the whole budget thinking and come back with
 * empty content and finish_reason "length".
 */
export async function think(messages: Message[], maxTokens = 256) {
  if (isMock()) return mockThink(messages)

  const r = await (
    await call(
      '/v2/chat/completions',
      asJson({
        model: 'sarvam-105b',
        messages,
        temperature: 0,
        max_tokens: maxTokens,
        reasoning_effort: 'none',
      }),
      20_000,
    )
  ).json()

  const choice = r.choices?.[0]
  const text = String(choice?.message?.content ?? '').trim()
  if (!text) {
    throw new SarvamError(
      `Sarvam 105B returned no text (finish_reason: ${choice?.finish_reason}).`,
      502,
      '/v2/chat/completions',
    )
  }
  return text
}

/**
 * Mayura, translation.
 *
 * mode is "code-mixed" so technical words stay in English. In "formal" mode the model
 * translates the field's own vocabulary, which is useless to a student: a translated
 * "spring" or "capacitor" cannot be looked up in any textbook or video.
 */
export async function translate(text: string, to: 'hi-IN' | 'en-IN') {
  if (isMock()) return mockTranslate(text)

  const r = await (
    await call(
      '/translate',
      asJson({
        input: text.slice(0, 1000),
        source_language_code: 'en-IN',
        target_language_code: to,
        model: 'mayura:v1',
        mode: 'code-mixed',
      }),
      8_000,
    )
  ).json()
  return String(r.translated_text ?? '')
}

/**
 * Bulbul, text to speech, streamed as MP3 while it is still being made.
 *
 * The whole-file endpoint has been measured at 16-30s for one sentence; streaming reaches
 * first sound in about a second. For a demo that difference is the whole product.
 */
export async function speakStream(text: string, language: SarvamLangCode) {
  if (isMock()) return mockSpeakStream()

  const res = await call(
    '/text-to-speech/stream',
    asJson({
      text: text.slice(0, 2500),
      language_code: language,
      model: 'bulbul:v4-flash',
      speaker: APP_SPEAKER,
      output_audio_bitrate: '64k',
    }),
  )
  return res.body
}

/**
 * The one Bulbul v4 Flash persona the whole app speaks with: `ishita_hi_edtech`, an EdTech
 * tutor voice, chosen by ear on the dev-only voice picker (/?voices). Set here explicitly -
 * Bulbul's own default is `shubh_enhi_ads`, an ads persona, which is wrong for teaching.
 * Override with SARVAM_SPEAKER if ever needed.
 */
export const APP_SPEAKER = process.env.SARVAM_SPEAKER || 'ishita_hi_edtech'

/**
 * A dev-only audition of one persona reading one line. Always hits real Bulbul (even in
 * mock mode): the whole point is to hear the real voices. pace is Bulbul's own 0.5-2.0, so
 * the slower/faster previews keep the voice's identity instead of resampling it.
 */
export async function speakSample(
  text: string,
  language: SarvamLangCode,
  speaker: string,
  pace = 1.0,
) {
  const res = await call(
    '/text-to-speech/stream',
    asJson({
      text: text.slice(0, 500),
      language_code: language,
      model: 'bulbul:v4-flash',
      speaker,
      pace,
      output_audio_bitrate: '64k',
    }),
  )
  return res.body
}
