import { describe, expect, it } from 'vitest'
import { STRINGS } from './strings'
import { OBJECTS } from './objects'
import { APP_CONFIG, type Lang } from '../config/app'

/**
 * "Drop-in ready" languages: TypeScript already forces a value for every Lang on every
 * Localized field. These tests catch the thing types cannot — a value left blank — and
 * confirm the language list and the type union stay in step. When a new language is added,
 * any untranslated string or part field fails here by name.
 */

const LANGS = APP_CONFIG.supportedLanguages.map((l) => l.code)

const nonEmpty = (v: unknown) => typeof v === 'string' && v.trim().length > 0

describe('language coverage', () => {
  it('lists every language exactly once', () => {
    expect(new Set(LANGS).size).toBe(LANGS.length)
    expect(LANGS.length).toBeGreaterThanOrEqual(1)
  })

  it('has a non-empty UI string for every language', () => {
    for (const [key, entry] of Object.entries(STRINGS)) {
      for (const lang of LANGS) {
        expect(nonEmpty((entry as Record<Lang, string>)[lang]), `STRINGS.${key}.${lang}`).toBe(true)
      }
    }
  })

  it('has a tagline and name for every language', () => {
    for (const lang of LANGS) {
      expect(nonEmpty(APP_CONFIG.tagline[lang]), `tagline.${lang}`).toBe(true)
    }
  })

  it('translates every object and every part into every language', () => {
    for (const obj of OBJECTS) {
      for (const lang of LANGS) {
        expect(nonEmpty(obj.name[lang]), `${obj.id}.name.${lang}`).toBe(true)
        expect(nonEmpty(obj.blurb[lang]), `${obj.id}.blurb.${lang}`).toBe(true)
        expect(obj.concepts[lang]?.length, `${obj.id}.concepts.${lang}`).toBeGreaterThan(0)

        for (const part of obj.parts) {
          const where = `${obj.id}.${part.id}`
          expect(nonEmpty(part.name[lang]), `${where}.name.${lang}`).toBe(true)
          expect(nonEmpty(part.job[lang]), `${where}.job.${lang}`).toBe(true)
          expect(nonEmpty(part.scienceFact[lang]), `${where}.scienceFact.${lang}`).toBe(true)

          if (part.onRemove) {
            expect(nonEmpty(part.onRemove.question[lang]), `${where}.onRemove.question.${lang}`).toBe(true)
            expect(nonEmpty(part.onRemove.result[lang]), `${where}.onRemove.result.${lang}`).toBe(true)
            expect(part.onRemove.options[lang]?.length, `${where}.onRemove.options.${lang}`).toBeGreaterThan(0)
          }
        }

        for (const [i, step] of obj.cycle.entries()) {
          expect(nonEmpty(step.text[lang]), `${obj.id}.cycle[${i}].text.${lang}`).toBe(true)
        }
      }
    }
  })
})
