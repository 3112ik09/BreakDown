/**
 * The browser side of the Sarvam integration.
 *
 * Nothing here knows the API key. Every call goes to our own /api routes, which hold the
 * key server-side (server/sarvam.ts). If that server is not running - a plain `vite
 * preview`, or a deploy where the key is missing - these functions fail softly and the
 * caller falls back to the local intent matcher, so the app never dead-ends.
 */
import type { Lang } from '../config/app'
import type { ModelAction } from '../types/actions'
import { getDeviceId } from './device'

export interface ActReply {
  /** True when the server returned an action it had validated against the open object. */
  ok: boolean
  /** What Saaras heard, when audio was sent. Null for typed commands. */
  heard: string | null
  /** The language code Saaras detected, e.g. "hi-IN". Null for typed commands. */
  language: string | null
  action: ModelAction | null
  /** Set when the server could not help: a sentence already safe to show a learner. */
  problem?: string
}

/** The server is unreachable, as opposed to reachable and unable to help. */
export class ServerDown extends Error {}

async function postAct(body: FormData): Promise<ActReply> {
  let res: Response
  try {
    res = await fetch('/api/act', { method: 'POST', body })
  } catch {
    // No server, no network, or the dev middleware is not mounted.
    throw new ServerDown('Could not reach the voice server.')
  }

  const data = (await res.json().catch(() => ({}))) as Partial<ActReply> & { problem?: string }

  if (!res.ok) {
    // 404 means the route does not exist at all: treat it as "no server", not "no answer",
    // so a build served without the API still falls back to local voice.
    if (res.status === 404) throw new ServerDown('The voice server is not mounted here.')
    return { ok: false, heard: null, language: null, action: null, problem: data.problem }
  }

  return {
    ok: Boolean(data.ok),
    heard: data.heard ?? null,
    language: data.language ?? null,
    action: data.action ?? null,
  }
}

/** Send a typed command. Sarvam 105B picks the action; the server validates it. */
export function askWithText(objectId: string, text: string) {
  const form = new FormData()
  form.append('objectId', objectId)
  form.append('text', text)
  return postAct(form)
}

/** Send a recording. Saaras transcribes it, then 105B picks the action. */
export function askWithAudio(objectId: string, audio: Blob) {
  const form = new FormData()
  form.append('objectId', objectId)
  // The filename matters: Saaras reads the extension. server/sarvam.ts normalises it.
  form.append('audio', audio, 'command.webm')
  return postAct(form)
}

/**
 * Dev-only: fetch one audition clip for the voice picker. The server caches each unique
 * (speaker, line, pace) to disk, so repeated plays cost nothing. Returns null on failure.
 */
export async function fetchVoiceSample(
  speaker: string,
  text: string,
  lang: Lang,
  pace: number,
): Promise<Blob | null> {
  try {
    const res = await fetch('/api/voice-sample', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ speaker, text, lang, pace }),
    })
    if (!res.ok) return null
    const blob = await res.blob()
    return blob.size > 0 ? blob : null
  } catch {
    return null
  }
}

export interface ScanQuota {
  /** False when this device has used all its scans. */
  ok: boolean
  used: number
  remaining: number
  limit: number
}

/** When the quota service can't be reached, don't block the demo — allow the scan. */
const SCAN_OPEN: ScanQuota = { ok: true, used: 0, remaining: -1, limit: -1 }

/** Spend one camera/photo scan for this device. Opening a listed object does not call this. */
export async function takeScanQuota(): Promise<ScanQuota> {
  try {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'x-device-id': getDeviceId() },
    })
    if (!res.ok) return SCAN_OPEN
    return (await res.json()) as ScanQuota
  } catch {
    return SCAN_OPEN
  }
}

/** Read how many scans this device has left, without spending one. */
export async function peekScanQuota(): Promise<ScanQuota> {
  try {
    const res = await fetch('/api/scan', { headers: { 'x-device-id': getDeviceId() } })
    if (!res.ok) return SCAN_OPEN
    return (await res.json()) as ScanQuota
  } catch {
    return SCAN_OPEN
  }
}

/**
 * Fetch one caption as speech from Bulbul.
 *
 * Returns null rather than throwing when voice is unavailable: a missing voice must never
 * stop the caption appearing, so every caller treats null as "show the text only".
 */
export async function fetchSpeech(text: string, lang: Lang): Promise<Blob | null> {
  try {
    const res = await fetch('/api/say', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang }),
    })
    if (!res.ok) return null
    const blob = await res.blob()
    return blob.size > 0 ? blob : null
  } catch {
    return null
  }
}
