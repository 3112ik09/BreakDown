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
