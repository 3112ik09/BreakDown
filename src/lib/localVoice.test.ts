import { describe, expect, it } from 'vitest'
import { matchLocalIntent } from './localVoice'
import { objectById } from '../data/objects'

/**
 * Stage 2 replaces this matcher with Sarvam 105B. These cases then become the
 * acceptance suite the model has to satisfy, so they are written as
 * "a learner says X, the model should do Y" rather than as regex checks.
 */

const pen = objectById('ballpoint_pen')
const torch = objectById('torch')
const fan = objectById('ceiling_fan')

/** Say a phrase to an object and get back the action type, or null. */
const say = (phrase: string, obj = pen) => matchLocalIntent(phrase, obj)?.type ?? null
const part = (phrase: string, obj = pen) => {
  const a = matchLocalIntent(phrase, obj)
  return a && 'id' in a ? a.id : null
}

describe('nothing in, nothing out', () => {
  it.each(['', '   ', '\n'])('ignores empty input %j', (q) => {
    expect(matchLocalIntent(q, pen)).toBeNull()
  })

  it('returns null for speech it does not understand, rather than guessing', () => {
    expect(say('what is the weather in mumbai')).toBeNull()
    expect(say('hello how are you')).toBeNull()
  })
})

describe('English commands', () => {
  it.each([
    ['explode it', 'explode'],
    ['tear apart', 'explode'],
    ['open it up', 'explode'],
    ['assemble', 'assemble'],
    ['put back together', 'assemble'],
    ['cut in half', 'cut_in_half'],
    ['show me a cutaway', 'cut_in_half'],
    ['cross section please', 'cut_in_half'],
    ['close cut', 'close_cut'],
    ['how does it work', 'play_working'],
    ['pause', 'pause'],
    ['stop', 'pause'],
  ])('"%s" to %s', (phrase, expected) => {
    expect(say(phrase)).toBe(expected)
  })
})

describe('Hindi commands', () => {
  it.each([
    ['खोल दो', 'explode'],
    ['अलग करो', 'explode'],
    ['जोड़ दो', 'assemble'],
    ['बीच से काटो', 'cut_in_half'],
    ['आधा काटो', 'cut_in_half'],
    ['कैसे काम करता है', 'play_working'],
    ['चलते दिखाओ', 'play_working'],
    ['रुको', 'pause'],
  ])('"%s" to %s', (phrase, expected) => {
    expect(say(phrase)).toBe(expected)
  })
})

describe('Hinglish commands', () => {
  it.each([
    ['kholo', 'explode'],
    ['khol do', 'explode'],
    ['alag karo', 'explode'],
    ['jod do', 'assemble'],
    ['beech se kaat do', 'cut_in_half'],
    ['aadha kaat do', 'cut_in_half'],
    ['chalte dikhao', 'play_working'],
    ['roko', 'pause'],
  ])('"%s" to %s', (phrase, expected) => {
    expect(say(phrase)).toBe(expected)
  })
})

describe('naming a part selects it', () => {
  it.each([
    ['show me the spring', 'spring'],
    ['what is the refill', 'refill'],
    ['tell me about the clicker', 'clicker'],
    ['the cam', 'cam'],
  ])('"%s" selects %s', (phrase, id) => {
    expect(say(phrase)).toBe('show_part')
    expect(part(phrase)).toBe(id)
  })

  it('works per object, not just the pen', () => {
    expect(part('show me the capacitor', fan)).toBe('capacitor')
    expect(part('the bulb', torch)).toBe('bulb')
  })

  it('does not match a part that belongs to a different object', () => {
    // The pen has no capacitor. Better to understand nothing than the wrong thing.
    expect(part('show me the capacitor', pen)).toBeNull()
  })
})

describe('remove and restore beat plain selection', () => {
  it.each([
    ['remove the spring', 'remove_part', 'spring'],
    ['take out the spring', 'remove_part', 'spring'],
    ['what happens without the spring', 'remove_part', 'spring'],
    ['spring hata do', 'remove_part', 'spring'],
    ['स्प्रिंग हटा दो', 'remove_part', 'spring'],
    ['put back the spring', 'restore_part', 'spring'],
    ['spring wapas lagao', 'restore_part', 'spring'],
  ])('"%s" to %s on %s', (phrase, type, id) => {
    expect(say(phrase)).toBe(type)
    expect(part(phrase)).toBe(id)
  })

  it('the teaching case: removing the fan capacitor', () => {
    const a = matchLocalIntent('remove the capacitor', fan)
    expect(a).toEqual({ type: 'remove_part', id: 'capacitor' })
  })
})

describe('language switching', () => {
  it.each([
    ['speak in hindi', 'hi'],
    ['hindi mein bolo', 'hi'],
    ['switch to hinglish', 'hinglish'],
    ['speak in english', 'en'],
  ])('"%s" to %s', (phrase, code) => {
    const a = matchLocalIntent(phrase, pen)
    expect(a).toEqual({ type: 'change_language', code })
  })
})

describe('the same words mean the same thing in both scripts', () => {
  // Hindi is spoken by students who type in Latin letters and students who type in
  // Devanagari. A phrase must not change meaning with the keyboard.
  // This caught a real bug: "band karo" mapped to assemble while "बंद करो" mapped to
  // pause, because the Latin spelling sat in the assemble pattern, which is tested first.
  it.each([
    ['band karo', 'बंद करो'],
    ['khol do', 'खोल दो'],
    ['jod do', 'जोड़ दो'],
    ['roko', 'रुको'],
    ['aadha kaat do', 'आधा काटो'],
    ['chalte dikhao', 'चलते दिखाओ'],
    ['alag karo', 'अलग करो'],
  ])('"%s" and "%s" agree', (latin, devanagari) => {
    const a = say(latin)
    const b = say(devanagari)
    expect(a, `"${latin}" was not understood at all`).not.toBeNull()
    expect(a, `"${latin}" -> ${a}, but "${devanagari}" -> ${b}`).toBe(b)
  })

  it('band karo pauses, because that is what it means', () => {
    expect(say('band karo')).toBe('pause')
    expect(say('बंद करो')).toBe('pause')
  })

  it('but "band karo cut" still closes the cutaway', () => {
    // close_cut is tested before pause, so the longer phrase keeps its own meaning.
    expect(say('band karo cut')).toBe('close_cut')
  })

  it('assemble is still reachable', () => {
    expect(say('jod do')).toBe('assemble')
    expect(say('जोड़ दो')).toBe('assemble')
    expect(say('put back together')).toBe('assemble')
  })
})

describe('robustness', () => {
  it('ignores case and surrounding whitespace', () => {
    expect(say('  EXPLODE IT  ')).toBe('explode')
    expect(say('Cut In Half')).toBe('cut_in_half')
  })

  it('every action it can emit carries a part id that really exists', () => {
    const phrases = [
      'show me the spring',
      'remove the spring',
      'put back the spring',
      'the refill',
      'the clicker',
    ]
    const ids = pen.parts.map((p) => p.id)
    for (const phrase of phrases) {
      const a = matchLocalIntent(phrase, pen)
      if (a && 'id' in a) expect(ids, phrase).toContain(a.id)
    }
  })
})
