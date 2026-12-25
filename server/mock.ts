/**
 * Offline stand-ins for Sarvam, turned on with AI_PROVIDER=mock.
 *
 * The brief is explicit: repeated tests and demos must not spend credit. These mocks let
 * the whole voice pipeline run with no key and no network, so the core flow can be driven
 * a hundred times for free and only a handful of real calls are needed to prove the live
 * integration.
 *
 * They are deliberately thin, and they keep the SHAPE of a real reply - a transcript, a
 * well-formed ACTION/PART/LANG block, a stream of real MP3 bytes - so every code path they
 * feed (including parseAction, which still has to validate the block) is the same one
 * production uses. A mock that returned a pre-parsed action would prove nothing.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import type { Message } from './sarvam'

export const isMock = () => process.env.AI_PROVIDER === 'mock'

/**
 * What Saaras "heard". A test drives the spoken path by setting MOCK_TRANSCRIPT; with
 * nothing set it defaults to a Hinglish explode command, so a manual mock run shows the
 * spoken pipeline moving the model without anyone speaking.
 */
export function mockListen() {
  return { text: process.env.MOCK_TRANSCRIPT ?? 'ise kholo', language: 'en-IN' as const }
}

/**
 * A stand-in for Sarvam 105B that keeps the real reply format. It reads the part menu out
 * of the system prompt (the same menu the real model sees) and the transcript out of the
 * user turn, then emits ACTION/PART/LANG lines for parseAction to validate.
 *
 * Only reached when the local matcher has already shrugged, so it handles the long tail:
 * a few extra keywords in English, Hindi and Hinglish, and otherwise "unknown".
 */
export function mockThink(messages: Message[]): string {
  const system = messages.find((m) => m.role === 'system')?.content ?? ''
  const said = (messages.filter((m) => m.role === 'user').pop()?.content ?? '').toLowerCase()
  const has = (...words: string[]) => words.some((w) => said.includes(w))

  const block = (action: string, part = 'NONE', lang = 'NONE') =>
    `ACTION: ${action}\nPART: ${part}\nLANG: ${lang}`

  // The menu lines look like "  A. Outer Barrel / बाहरी बैरल / Outer Barrel".
  const menu = [...system.matchAll(/^\s*([A-Z])\.\s*(.+)$/gm)].map((m) => ({
    letter: m[1],
    label: m[2].toLowerCase(),
  }))
  const namedPart = () =>
    menu.find((p) =>
      p.label
        .split('/')
        .some((variant) => variant.trim().split(/\s+/).some((w) => w.length > 2 && said.includes(w))),
    )?.letter ?? 'NONE'

  if (has('remove', 'take out', 'nikaal', 'nikal', 'hata', 'निकाल', 'हटा'))
    return block('remove_part', namedPart())
  if (has('put back', 'restore', 'wapas', 'वापस', 'लगा'))
    return block('restore_part', namedPart())
  if (has('explode', 'apart', 'khol', 'kholo', 'खोल', 'अलग'))
    return block('explode')
  if (has('assemble', 'together', 'jod', 'जोड़', 'वापस जोड़'))
    return block('assemble')
  if (has('cut', 'inside', 'kaat', 'beech', 'काट', 'अंदर'))
    return block('cut_in_half')
  if (has('work', 'play', 'chal', 'चल', 'कैसे काम'))
    return block('play_working')
  if (has('pause', 'stop', 'ruk', 'band', 'रुक', 'बंद'))
    return block('pause')
  if (has('hindi', 'हिंदी')) return block('change_language', 'NONE', 'hi')
  if (has('english', 'अंग्रेज')) return block('change_language', 'NONE', 'en')
  if (has('part', 'dikha', 'show', 'दिखा')) return block('show_part', namedPart())

  return block('unknown')
}

/** Mayura stand-in: hand the text straight back, so nothing in the UI waits on a call. */
export function mockTranslate(text: string) {
  return text
}

const SILENT_MP3 = join(dirname(fileURLToPath(import.meta.url)), 'mock', 'silent.mp3')

/**
 * Bulbul stand-in: a stream of real (silent) MP3 bytes, so the browser gets playable audio
 * of the right content type and the streaming code path is exercised, at zero cost.
 */
export function mockSpeakStream(): ReadableStream<Uint8Array> {
  const bytes = new Uint8Array(readFileSync(SILENT_MP3))
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes)
      controller.close()
    },
  })
}
