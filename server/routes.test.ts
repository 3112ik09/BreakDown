import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { handleAct, handleSay, handleVoiceSample } from './routes'
import { LIMITS, _reset, allowed, visitorOf } from './limit'

/**
 * Only the paths that never reach Sarvam: validation, limits and error wording.
 * The calls that cost credit are exercised by hand, not in the suite.
 */

const post = (body: FormData | string, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api/act', {
    method: 'POST',
    body,
    headers: { 'x-forwarded-for': `test-${Math.random()}`, ...headers },
  })

const form = (fields: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.set(k, v)
  return f
}

beforeEach(() => _reset())

describe('who is asking', () => {
  it('reads the first hop of x-forwarded-for', () => {
    const r = new Request('http://x', { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' } })
    expect(visitorOf(r)).toBe('1.2.3.4')
  })

  it('falls back to a name rather than lumping everyone together silently', () => {
    expect(visitorOf(new Request('http://x'))).toBe('local')
  })
})

describe('rate limits', () => {
  it(`lets one visitor through ${LIMITS.visitorPerMinute} times a minute, then stops them`, () => {
    const r = new Request('http://x', { headers: { 'x-forwarded-for': '9.9.9.9' } })
    for (let i = 0; i < LIMITS.visitorPerMinute; i++) expect(allowed(r), `call ${i + 1}`).toBe(true)
    expect(allowed(r)).toBe(false)
  })

  it('one heavy visitor does not block another', () => {
    const heavy = new Request('http://x', { headers: { 'x-forwarded-for': '1.1.1.1' } })
    const other = new Request('http://x', { headers: { 'x-forwarded-for': '2.2.2.2' } })
    for (let i = 0; i < LIMITS.visitorPerMinute + 5; i++) allowed(heavy)
    expect(allowed(heavy)).toBe(false)
    expect(allowed(other)).toBe(true)
  })

  it('the minute window reopens', () => {
    const r = new Request('http://x', { headers: { 'x-forwarded-for': '3.3.3.3' } })
    const t0 = Date.now()
    for (let i = 0; i < LIMITS.visitorPerMinute; i++) allowed(r, t0)
    expect(allowed(r, t0)).toBe(false)
    expect(allowed(r, t0 + 61_000)).toBe(true)
  })
})

describe('/api/act refuses bad input before spending credit', () => {
  it('rejects an oversized upload', async () => {
    const res = await handleAct(post(form({ objectId: 'ballpoint_pen' }), { 'content-length': '9000000' }))
    expect(res.status).toBe(413)
    expect((await res.json()).problem).toMatch(/20 seconds/)
  })

  it('rejects an object that is not ours', async () => {
    for (const objectId of ['', 'nope', '../../etc/passwd', 'Ballpoint_Pen']) {
      const res = await handleAct(post(form({ objectId, text: 'explode' })))
      expect(res.status, objectId).toBe(400)
    }
  })

  it('rejects an empty command', async () => {
    const res = await handleAct(post(form({ objectId: 'ballpoint_pen', text: '   ' })))
    expect(res.status).toBe(400)
    expect((await res.json()).problem).toMatch(/Say or type/)
  })

  it('rejects a body that is not a form', async () => {
    const res = await handleAct(post('not a form', { 'content-type': 'application/json' }))
    expect(res.status).toBe(400)
  })

  it('stops a flood with a plain sentence, not a stack trace', async () => {
    const ip = '7.7.7.7'
    let last: Response | undefined
    for (let i = 0; i < LIMITS.visitorPerMinute + 1; i++) {
      last = await handleAct(post(form({ objectId: 'ballpoint_pen', text: 'explode' }), { 'x-forwarded-for': ip }))
    }
    expect(last!.status).toBe(429)
    const body = await last!.json()
    expect(body.problem).toMatch(/Wait a minute/)
    expect(JSON.stringify(body)).not.toMatch(/Error|stack|sk_/)
  })
})

describe('/api/say refuses bad input before spending credit', () => {
  const say = (body: unknown) =>
    handleSay(
      new Request('http://localhost/api/say', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'x-forwarded-for': `say-${Math.random()}` },
      }),
    )

  it('needs something to say', async () => {
    expect((await say({ text: '', lang: 'en' })).status).toBe(400)
    expect((await say({ text: '   ', lang: 'en' })).status).toBe(400)
  })

  it('refuses a language this app does not speak', async () => {
    for (const lang of ['fr', 'ta-IN', '', null, 42]) {
      expect((await say({ text: 'hello', lang })).status, String(lang)).toBe(400)
    }
  })

  it('accepts our three languages as far as the Sarvam call', async () => {
    // No key in the test environment, so this proves validation passed and the
    // request reached the client, which then reports the missing key plainly.
    for (const lang of ['en', 'hi', 'hinglish']) {
      const res = await say({ text: 'The spring pushes the refill back.', lang })
      expect([503, 502, 200], lang).toContain(res.status)
      if (res.status === 503) {
        expect((await res.json()).problem).toMatch(/not switched on|refused|credit/)
      }
    }
  })
})

describe('/api/voice-sample is a guarded dev-only audition', () => {
  const sample = (body: unknown) =>
    handleVoiceSample(
      new Request('http://localhost/api/voice-sample', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    )

  it('refuses in production', async () => {
    const saved = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      expect((await sample({ speaker: 'aparna_en_edtech', text: 'hi', lang: 'en' })).status).toBe(404)
    } finally {
      process.env.NODE_ENV = saved
    }
  })

  it('rejects a speaker that is not one of the vetted candidates', async () => {
    // The default ads persona must not be reachable through this endpoint.
    const res = await sample({ speaker: 'shubh_enhi_ads', text: 'hi', lang: 'en' })
    expect(res.status).toBe(400)
  })

  it('rejects a language this app does not speak', async () => {
    expect((await sample({ speaker: 'aparna_en_edtech', text: 'hi', lang: 'fr' })).status).toBe(400)
  })

  it('needs something to say', async () => {
    expect((await sample({ speaker: 'aparna_en_edtech', text: '  ', lang: 'en' })).status).toBe(400)
  })
})

/**
 * The matcher runs before Sarvam on both paths, so a phrase it knows costs nothing.
 *
 * These tests prove it without mocking the network: the key is removed first, so if the
 * request reached Sarvam at all it would come back as the 503 "no Sarvam key" error.
 * Getting a real action back is proof that it never got that far.
 */
describe('the local matcher short-circuits Sarvam', () => {
  const saved = process.env.SARVAM_API_KEY
  beforeEach(() => {
    _reset()
    delete process.env.SARVAM_API_KEY
  })
  afterEach(() => {
    if (saved === undefined) delete process.env.SARVAM_API_KEY
    else process.env.SARVAM_API_KEY = saved
  })

  it.each([
    ['explode it', { type: 'explode' }],
    ['khol do', { type: 'explode' }],
    ['खोल दो', { type: 'explode' }],
    ['cut in half', { type: 'cut_in_half' }],
    ['band karo', { type: 'pause' }],
    ['बंद करो', { type: 'pause' }],
    ['remove the spring', { type: 'remove_part', id: 'spring' }],
  ])('answers "%s" with no key and no network', async (text, expected) => {
    const res = await handleAct(post(form({ objectId: 'ballpoint_pen', text })))
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({
      ok: true,
      heard: text,
      language: null,
      action: expected,
    })
  })

  it('still needs Sarvam for a phrase the matcher does not know', async () => {
    const res = await handleAct(
      post(form({ objectId: 'ballpoint_pen', text: 'why is the sky blue' })),
    )
    // Without a key this is the honest answer: we could not ask.
    expect(res.status).toBe(503)
  })

  /**
   * Known and accepted: the matcher claims any sentence naming a part, so a real
   * question about a part is answered by opening that part rather than by Sarvam.
   *
   * It is kept because opening the part shows its job and the science behind it, which
   * is the answer most of the time, and because it costs nothing. If a later stage adds
   * a "just answer the question" action, this is the line that has to move.
   */
  it('claims a question that names a part, rather than passing it to Sarvam', async () => {
    const res = await handleAct(
      post(form({ objectId: 'ballpoint_pen', text: 'why does the ink dry out so fast' })),
    )
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      action: { type: 'show_part', id: 'refill' },
    })
  })
})
