import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { handleAct, handleSay } from './routes'
import { buildPrompt, parseAction } from './intent'
import { mockListen, mockThink } from './mock'
import { objectById } from '../src/data/objects'
import { _reset } from './limit'

/**
 * Mock mode (AI_PROVIDER=mock) must let the whole voice pipeline run with no key and no
 * network. These tests prove the mock keeps the real reply shape: parseAction still has to
 * validate what mockThink produces, so a mock that invented a bad part would be caught here
 * exactly as a real model would be.
 */

const pen = objectById('ballpoint_pen')

const think = (transcript: string) => mockThink(buildPrompt(pen, transcript))

describe('mockThink keeps the real ACTION/PART/LANG format', () => {
  it.each([
    ['pull it apart', { type: 'explode' }],
    ['cut it open to see inside', { type: 'cut_in_half' }],
    ['show me how it works', { type: 'play_working' }],
    ['stop the animation', { type: 'pause' }],
    ['switch to hindi', { type: 'change_language', code: 'hi' }],
    ['take out the spring', { type: 'remove_part', id: 'spring' }],
  ])('"%s" -> a block parseAction validates', (transcript, expected) => {
    const reply = think(transcript)
    // The reply is text in Sarvam's format, not a parsed action: validation is still run.
    expect(reply).toMatch(/^ACTION: /m)
    expect(parseAction(reply, pen)).toEqual(expected)
  })

  it('answers "unknown" for something the app cannot do, so nothing reaches the scene', () => {
    expect(parseAction(think('what is the capital of France'), pen)).toBeNull()
  })

  it('never names a part that is not on the object', () => {
    // "flux capacitor" is not a pen part; the menu lookup finds nothing and parseAction
    // rejects a part action with no valid part.
    expect(parseAction(think('remove the flux capacitor'), pen)).toBeNull()
  })
})

describe('mockListen', () => {
  afterEach(() => delete process.env.MOCK_TRANSCRIPT)

  it('returns the injected transcript so a test can drive the spoken path', () => {
    process.env.MOCK_TRANSCRIPT = 'ise kaato'
    expect(mockListen().text).toBe('ise kaato')
  })

  it('has a sensible default when nothing is injected', () => {
    expect(mockListen().text).toBeTruthy()
  })
})

describe('the routes in mock mode cost nothing and need no key', () => {
  const savedProvider = process.env.AI_PROVIDER
  const savedKey = process.env.SARVAM_API_KEY

  beforeEach(() => {
    _reset()
    process.env.AI_PROVIDER = 'mock'
    delete process.env.SARVAM_API_KEY // prove the mock path never needs it
  })
  afterEach(() => {
    if (savedProvider === undefined) delete process.env.AI_PROVIDER
    else process.env.AI_PROVIDER = savedProvider
    if (savedKey === undefined) delete process.env.SARVAM_API_KEY
    else process.env.SARVAM_API_KEY = savedKey
    delete process.env.MOCK_TRANSCRIPT
  })

  const act = (fields: Record<string, string | Blob>) => {
    const f = new FormData()
    for (const [k, v] of Object.entries(fields)) f.set(k, v)
    return handleAct(
      new Request('http://localhost/api/act', {
        method: 'POST',
        body: f,
        headers: { 'x-forwarded-for': `mock-${Math.random()}` },
      }),
    )
  }

  it('drives the spoken path end to end with a fake recording', async () => {
    process.env.MOCK_TRANSCRIPT = 'cut it open to see inside'
    const audio = new Blob([new Uint8Array(4096)], { type: 'audio/webm' })
    const res = await act({ objectId: 'ballpoint_pen', audio })
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      action: { type: 'cut_in_half' },
    })
  })

  it('reaches the mock model for a typed phrase the local matcher does not know', async () => {
    const res = await act({ objectId: 'ballpoint_pen', text: 'pull the whole thing apart' })
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({ ok: true, action: { type: 'explode' } })
  })

  it('/api/say returns real MP3 bytes, not an error', async () => {
    const res = await handleSay(
      new Request('http://localhost/api/say', {
        method: 'POST',
        body: JSON.stringify({ text: 'This tiny spring pushes the refill back inside.', lang: 'en' }),
        headers: { 'x-forwarded-for': `say-mock-${Math.random()}` },
      }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('audio/mpeg')
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect(bytes.byteLength).toBeGreaterThan(0)
  })
})
