/**
 * App languages. Adding one is a config + content drop-in — TypeScript forces most of it:
 *
 *   1. Add the code to this union.
 *   2. Add a chip to `supportedLanguages` below (code, label, fullName).
 *   3. Fill the new key in every entry of src/data/strings.ts         (type error until done)
 *   4. Fill it in every Localized field of src/data/{pen,torch,fan}.ts (type error until done)
 *   5. Map it to a Sarvam code in SARVAM_LANG (server/sarvam.ts)        (type error until done)
 *   6. If Ishita is weak in that language, pick a stronger persona (server/sarvam.ts).
 *
 * Saaras (speech-to-text) auto-detects the spoken language, so the input side needs no work.
 * src/data/strings.test.ts fails if any translation is left blank.
 */
export type Lang = 'en' | 'hi' | 'hinglish'

export const APP_CONFIG = {
  /** Single source of truth for the app name so rebranding is a 1-line edit. */
  name: 'BreakDown',
  tagline: {
    en: 'Scan it. Open it in 3D. Talk to it.',
    hi: 'स्कैन करो। 3D में खोलो। इससे बात करो।',
    hinglish: 'Scan karo. 3D mein kholo. Isse baat karo.',
  },
  /**
   * Which engine answers a command. Descriptive, not a switch: since Stage 2 the app
   * asks our own /api, and it falls back to the local matcher by itself when that
   * cannot be reached, so there is nothing here to flip. Kept because the README and
   * the demo script both refer to it.
   */
  aiProvider: 'sarvam' as 'local' | 'sarvam',
  supportedLanguages: [
    { code: 'en' as Lang, label: 'EN', fullName: 'English' },
    { code: 'hi' as Lang, label: 'हिं', fullName: 'हिन्दी' },
    { code: 'hinglish' as Lang, label: 'Hing', fullName: 'Hinglish' },
  ],
} as const
