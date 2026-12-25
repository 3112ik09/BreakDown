import { describe, expect, it } from 'vitest'
import { buildPrompt, keytermsFor, letterFor, parseAction, partMenu } from './intent'
import { objectById } from '../src/data/objects'

/**
 * The guard that stands between a language model and the 3D scene.
 * Everything a model could plausibly get wrong is asserted to produce null.
 */

const pen = objectById('ballpoint_pen')
const fan = objectById('ceiling_fan')

const reply = (action: string, part = 'NONE', lang = 'NONE') =>
  `ACTION: ${action}\nPART: ${part}\nLANG: ${lang}`

describe('the parts menu', () => {
  it('letters the parts from A', () => {
    expect(letterFor(0)).toBe('A')
    expect(letterFor(7)).toBe('H')
    expect(partMenu(pen)[0].letter).toBe('A')
    expect(partMenu(pen)).toHaveLength(pen.parts.length)
  })

  it('offers every part of the open object, in all three languages', () => {
    for (const row of partMenu(fan)) {
      expect(fan.parts.some((p) => p.id === row.id)).toBe(true)
      expect(row.label.split('/')).toHaveLength(3)
    }
  })
})

describe('the prompt', () => {
  it('lists only the open object’s parts', () => {
    const [system] = buildPrompt(pen, 'remove the spring')
    expect(system.content).toContain('Ballpoint')
    expect(system.content).toContain('Spring')
    // The pen has no capacitor; the model must not be shown one.
    expect(system.content).not.toContain('Capacitor')
  })

  it('carries the student’s words and truncates a very long one', () => {
    const [, user] = buildPrompt(pen, 'x'.repeat(5000))
    expect(user.content).toHaveLength(300)
  })
})

describe('valid replies', () => {
  it.each([
    ['explode', 'explode'],
    ['assemble', 'assemble'],
    ['cut_in_half', 'cut_in_half'],
    ['close_cut', 'close_cut'],
    ['play_working', 'play_working'],
    ['pause', 'pause'],
  ])('accepts %s', (name, expected) => {
    expect(parseAction(reply(name), pen)).toEqual({ type: expected })
  })

  it('resolves a part letter to the real part id', () => {
    const spring = partMenu(pen).find((p) => p.id === 'spring')!
    expect(parseAction(reply('remove_part', spring.letter), pen)).toEqual({
      type: 'remove_part',
      id: 'spring',
    })
  })

  it('also accepts the part id if the model writes that instead of a letter', () => {
    expect(parseAction(reply('show_part', 'spring'), pen)).toEqual({
      type: 'show_part',
      id: 'spring',
    })
  })

  it('accepts a language switch', () => {
    expect(parseAction(reply('change_language', 'NONE', 'hi'), pen)).toEqual({
      type: 'change_language',
      code: 'hi',
    })
  })
})

describe('the model cannot invent a part', () => {
  it.each([
    ['Z', 'a letter past the end of the list'],
    ['ZZ', 'nonsense'],
    ['flux_capacitor', 'an invented id'],
    ['NONE', 'no part at all'],
    ['', 'an empty value'],
  ])('refuses PART %j (%s)', (part) => {
    expect(parseAction(reply('remove_part', part), pen)).toBeNull()
    expect(parseAction(reply('show_part', part), pen)).toBeNull()
    expect(parseAction(reply('restore_part', part), pen)).toBeNull()
  })

  it('refuses a part that belongs to a different object', () => {
    // 'capacitor' is real - on the fan, not the pen. The object decides, not the word.
    expect(parseAction(reply('show_part', 'capacitor'), fan)).toEqual({
      type: 'show_part',
      id: 'capacitor',
    })
    expect(parseAction(reply('show_part', 'capacitor'), pen)).toBeNull()
  })

  it('refuses a letter valid on another object but not this one', () => {
    // The pen has 8 parts (A-H); the fan has 6 (A-F). 'H' must not resolve on the fan.
    expect(partMenu(pen).length).toBeGreaterThan(partMenu(fan).length)
    expect(parseAction(reply('show_part', 'H'), fan)).toBeNull()
    expect(parseAction(reply('show_part', 'H'), pen)).not.toBeNull()
  })
})

describe('the model cannot invent an action', () => {
  it.each([
    'delete_everything',
    'drop table parts',
    'SHOW_PART; rm -rf /',
    'explode the pen please',
    '',
    'yes',
  ])('refuses ACTION %j', (name) => {
    expect(parseAction(reply(name), pen)).toBeNull()
  })

  it('refuses "unknown", which is how the model says it could not help', () => {
    expect(parseAction(reply('unknown'), pen)).toBeNull()
  })

  it('refuses a language that is not one of our three', () => {
    for (const code of ['fr', 'ta', 'english', '']) {
      expect(parseAction(reply('change_language', 'NONE', code), pen)).toBeNull()
    }
  })
})

describe('messy replies', () => {
  it('refuses an empty or chatty reply with no labels', () => {
    expect(parseAction('', pen)).toBeNull()
    expect(parseAction('Sure! I can help with that.', pen)).toBeNull()
  })

  it('survives a leading blank line, which this model is known to emit', () => {
    expect(parseAction('\n\nACTION: explode\nPART: NONE', pen)).toEqual({ type: 'explode' })
  })

  it('takes the last answer when the model repeats itself', () => {
    // 105B has been observed returning its whole reply twice.
    const doubled = `${reply('explode')}\n${reply('pause')}`
    expect(parseAction(doubled, pen)).toEqual({ type: 'pause' })
  })

  it('ignores case and stray punctuation in the labels', () => {
    expect(parseAction('action: Explode.\npart: none', pen)).toEqual({ type: 'explode' })
  })

  it('ignores extra prose around a correct answer', () => {
    const chatty = `Okay, here is what I will do.\nACTION: cut_in_half\nPART: NONE\nHope that helps!`
    expect(parseAction(chatty, pen)).toEqual({ type: 'cut_in_half' })
  })
})

describe('keyterms given to Saaras', () => {
  it('are the real part names, so technical words are not misheard', () => {
    const terms = keytermsFor(pen)
    // The real name, read from the data rather than guessed.
    const springName = pen.parts.find((p) => p.id === 'spring')!.name.en
    expect(springName).toBe('Return Spring')
    expect(terms).toContain(springName)
    expect(terms.every((t) => t.length > 0)).toBe(true)
    // No duplicates: English and Hinglish names are often identical.
    expect(new Set(terms).size).toBe(terms.length)
  })
})

describe('anything parseAction returns is safe to dispatch', () => {
  it('every emitted part id exists on the object', () => {
    for (const obj of [pen, fan]) {
      for (const row of partMenu(obj)) {
        for (const act of ['show_part', 'remove_part', 'restore_part']) {
          const a = parseAction(reply(act, row.letter), obj)
          expect(a).not.toBeNull()
          if (a && 'id' in a) expect(obj.parts.map((p) => p.id)).toContain(a.id)
        }
      }
    }
  })
})
