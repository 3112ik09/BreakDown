/**
 * The two routes the browser calls. Neither returns a stack trace, and neither lets a
 * Sarvam failure reach the learner as anything but a plain sentence.
 *
 * Framework-agnostic: each takes a Request and returns a Response, so the same functions
 * serve the Vite dev server today and a serverless function on deploy.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { objectById } from '../src/data/objects'
import { OBJECTS } from '../src/data/objects'
import { matchLocalIntent } from '../src/lib/localVoice'
import { buildPrompt, keytermsFor, parseAction } from './intent'
import { allowed } from './limit'
import { SARVAM_LANG, SarvamError, listen, speakSample, speakStream, think } from './sarvam'
import { VOICE_CANDIDATES } from './voices'
import { deviceOf, peekScan, takeScan } from './scanQuota'
import type { Lang } from '../src/config/app'

const MAX_UPLOAD = 3_000_000
const MAX_SPOKEN = 400

const problem = (message: string, status: number) =>
  Response.json({ problem: message }, { status })

/** Turn any failure into something a 14-year-old can act on. Never leaks the key. */
function explain(e: unknown): Response {
  if (e instanceof SarvamError) {
    if (e.status === 0) return problem('Voice is not switched on here yet: this server has no Sarvam key.', 503)
    if (e.status === 401 || e.status === 403) return problem('Sarvam refused this server’s key, so voice cannot answer right now.', 503)
    if (e.status === 402) return problem('This app’s Sarvam credit has run out, so voice cannot answer right now.', 503)
    if (e.status === 429) return problem('A lot of people are talking right now. Try again in a few seconds.', 503)
    if (e.status === 408) return problem('Sarvam did not answer in time. Try again, or use the buttons.', 504)
  }
  console.error('Voice request failed:', e)
  return problem('Something went wrong. Try again, or use the buttons.', 502)
}

const isLang = (v: unknown): v is Lang => v === 'en' || v === 'hi' || v === 'hinglish'

/**
 * POST /api/act
 * A spoken or typed command for the open object. Replies with one validated action,
 * or with ok:false when the model picked something this app cannot do.
 */
export async function handleAct(request: Request): Promise<Response> {
  if (+(request.headers.get('content-length') ?? 0) > MAX_UPLOAD) {
    return problem('That recording is too long. Hold the button for up to 20 seconds.', 413)
  }
  if (!allowed(request)) {
    return problem('That is a lot of commands in a short time. Wait a minute and try again.', 429)
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return problem('The command did not arrive whole. Try again.', 400)
  }

  const objectId = String(form.get('objectId') ?? '')
  if (!OBJECTS.some((o) => o.id === objectId)) {
    return problem('That object is not open. Reopen it and try again.', 400)
  }
  const object = objectById(objectId)

  const audio = form.get('audio')
  const typed = String(form.get('text') ?? '').trim().slice(0, 300)
  const spoken = audio instanceof Blob && audio.size > 0
  if (!spoken && !typed) return problem('Say or type a command first.', 400)

  try {
    let heard = typed
    let language: string | null = null

    if (spoken) {
      // Part names are the words most likely to be misheard, so Saaras is told them.
      const got = await listen(audio, keytermsFor(object))
      heard = got.text
      language = got.language
      if (!heard) {
        return problem('We could not hear a command in that. Try again, closer to the microphone.', 400)
      }
    }

    // The same matcher the browser uses on typed text, run here on what Saaras heard.
    //
    // This is not only a saved call. Without it, speaking and typing the same words give
    // different results: "khol do" typed is matched locally as explode, while 105B reads
    // it as cut_in_half. One phrase must mean one thing however it arrives, and the
    // matcher is the side with tests behind it - so it goes first on both paths.
    const picked = matchLocalIntent(heard, object) ?? parseAction(await think(buildPrompt(object, heard)), object)

    // A model that invents a part or an action lands here, not in the 3D scene.
    if (!picked) {
      return Response.json({ ok: false, heard, language, action: null })
    }
    return Response.json({ ok: true, heard, language, action: picked })
  } catch (e) {
    return explain(e)
  }
}

/**
 * POST /api/say
 * Reads one short caption aloud, streamed so the first words arrive in about a second.
 *
 * Hardening note: this speaks the text it is given. It is capped at 400 characters and
 * rate limited per visitor and per day, which stops our key being used as a free speech
 * service at any useful scale. Signing the text at /api/act, so only captions this server
 * produced can be spoken, is the stronger fix and is listed in BUILD_PROGRESS.md.
 */
export async function handleSay(request: Request): Promise<Response> {
  if (!allowed(request)) return problem('Too many requests. Wait a minute.', 429)

  let body: { text?: unknown; lang?: unknown }
  try {
    body = await request.json()
  } catch {
    return problem('That request did not arrive whole.', 400)
  }

  const text = String(body.text ?? '').trim().slice(0, MAX_SPOKEN)
  const lang = body.lang
  if (!text) return problem('There is nothing to say.', 400)
  if (!isLang(lang)) return problem('That is not a language this app speaks.', 400)

  try {
    const stream = await speakStream(text, SARVAM_LANG[lang])
    if (!stream) return problem('The voice did not arrive. The caption is on screen.', 502)
    return new Response(stream, {
      headers: {
        'Content-Type': 'audio/mpeg',
        // The same caption in the same language is always the same sound.
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (e) {
    return explain(e)
  }
}

/**
 * POST /api/voice-sample  (development only)
 *
 * Powers the voice picker (/?voices): one candidate persona reads one line at one pace.
 * Every unique (speaker, lang, pace, text) is cached to disk on first generation, so the
 * audition costs a handful of real Bulbul calls once and nothing on replay. Refused in
 * production and limited to the vetted candidate personas, so it can never become an open
 * text-to-speech service.
 */
const CACHE_DIR = join(dirname(fileURLToPath(import.meta.url)), '.cache', 'voices')

export async function handleVoiceSample(request: Request): Promise<Response> {
  if (process.env.NODE_ENV === 'production') return problem('Not available.', 404)

  let body: { speaker?: unknown; text?: unknown; lang?: unknown; pace?: unknown }
  try {
    body = await request.json()
  } catch {
    return problem('That request did not arrive whole.', 400)
  }

  const speaker = String(body.speaker ?? '')
  if (!VOICE_CANDIDATES.some((v) => v.id === speaker)) {
    return problem('That is not one of the audition voices.', 400)
  }
  const text = String(body.text ?? '').trim().slice(0, 500)
  const lang = body.lang
  if (!text) return problem('There is nothing to say.', 400)
  if (!isLang(lang)) return problem('That is not a language this app speaks.', 400)
  const pace = Math.min(2, Math.max(0.5, Number(body.pace) || 1))

  const key = createHash('sha1').update(`${speaker}|${lang}|${pace}|${text}`).digest('hex')
  const file = join(CACHE_DIR, `${key}.mp3`)

  try {
    if (existsSync(file)) {
      return new Response(readFileSync(file), {
        headers: { 'Content-Type': 'audio/mpeg', 'X-Cache': 'hit' },
      })
    }

    const stream = await speakSample(text, SARVAM_LANG[lang], speaker, pace)
    if (!stream) return problem('The voice did not arrive.', 502)
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer())

    mkdirSync(CACHE_DIR, { recursive: true })
    writeFileSync(file, bytes)
    return new Response(bytes, {
      headers: { 'Content-Type': 'audio/mpeg', 'X-Cache': 'miss' },
    })
  } catch (e) {
    return explain(e)
  }
}

/**
 * GET  /api/scan  — how many scans this device has left (shown on the scan screen).
 * POST /api/scan  — spend one scan. Replies ok:false when the device has used them all.
 *
 * This gates the camera/photo scan only; opening a verified object from the list never hits
 * this route, so the demo is never blocked. The scan itself is still recognised client-side
 * today — this is the server-side count that Stage 3's vision call will sit behind.
 */
export async function handleScan(request: Request): Promise<Response> {
  const device = deviceOf(request)
  if (request.method === 'GET') {
    return Response.json(peekScan(device))
  }
  return Response.json(takeScan(device))
}

export const ROUTES: Record<string, (r: Request) => Promise<Response>> = {
  '/api/act': handleAct,
  '/api/say': handleSay,
  '/api/scan': handleScan,
  '/api/voice-sample': handleVoiceSample,
}
