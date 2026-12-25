/**
 * Pure parts of the Sarvam client. Nothing here touches the network.
 *
 * audioTypeFor is the one piece of sarvam.ts that can be wrong in a way no typecheck
 * catches: a bad MIME string is a 400 from Saaras that only appears with a live key and
 * a real microphone, which is the worst possible place to find it.
 */
import { describe, expect, it } from 'vitest'
import { SARVAM_LANG, audioTypeFor } from './sarvam'

describe('audioTypeFor', () => {
  it('cuts the codec off what Chrome and Firefox record', () => {
    // This exact string is what Saaras rejects with 400 "Invalid file type".
    expect(audioTypeFor('audio/webm;codecs=opus')).toEqual({ type: 'audio/webm', ext: 'webm' })
  })

  it('handles what Safari records, which has no webm encoder at all', () => {
    expect(audioTypeFor('audio/mp4')).toEqual({ type: 'audio/mp4', ext: 'mp4' })
  })

  it('falls back to the filename when the client sent a generic type', () => {
    // curl, and proxies that rewrite the part, both do this.
    expect(audioTypeFor('application/octet-stream', 'speech.wav')).toEqual({
      type: 'audio/wav',
      ext: 'wav',
    })
  })

  it('reads the filename case-insensitively', () => {
    expect(audioTypeFor('', 'RECORDING.MP3')).toEqual({ type: 'audio/mpeg', ext: 'mp3' })
  })

  it('normalises m4a, which Saaras does not know by that name', () => {
    expect(audioTypeFor('', 'clip.m4a')).toEqual({ type: 'audio/mp4', ext: 'mp4' })
  })

  it('prefers the declared type over a mismatched filename', () => {
    expect(audioTypeFor('audio/ogg', 'whatever.wav')).toEqual({ type: 'audio/ogg', ext: 'ogg' })
  })

  it('falls back to webm when it knows nothing', () => {
    expect(audioTypeFor('', '')).toEqual({ type: 'audio/webm', ext: 'webm' })
    expect(audioTypeFor('application/octet-stream', 'command')).toEqual({
      type: 'audio/webm',
      ext: 'webm',
    })
  })

  it('never returns a type Saaras has not been seen to accept', () => {
    const allowed = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav']
    for (const input of ['', 'text/plain', 'audio/flac', 'video/webm', 'audio/x-aiff']) {
      expect(allowed).toContain(audioTypeFor(input).type)
    }
  })
})

describe('SARVAM_LANG', () => {
  it('speaks Hinglish with the English voice', () => {
    // Bulbul's hi-IN voice expects Devanagari. Latin-script Hinglish fed to it comes out
    // as nonsense, so it goes to en-IN, matching src/lib/audio.ts.
    expect(SARVAM_LANG.hinglish).toBe('en-IN')
  })

  it('covers all three app languages', () => {
    expect(Object.keys(SARVAM_LANG).sort()).toEqual(['en', 'hi', 'hinglish'])
  })
})
