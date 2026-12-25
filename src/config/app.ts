export type Lang = 'en' | 'hi' | 'hinglish'

export const APP_CONFIG = {
  /** Single source of truth for the app name so rebranding is a 1-line edit. */
  name: 'BreakDown',
  tagline: {
    en: 'Scan it. Open it in 3D. Talk to it.',
    hi: 'स्कैन करो। 3D में खोलो। इससे बात करो।',
    hinglish: 'Scan karo. 3D mein kholo. Isse baat karo.',
  },
  aiProvider: 'local' as 'local' | 'sarvam',
  supportedLanguages: [
    { code: 'en' as Lang, label: 'EN', fullName: 'English' },
    { code: 'hi' as Lang, label: 'हिं', fullName: 'हिन्दी' },
    { code: 'hinglish' as Lang, label: 'Hing', fullName: 'Hinglish' },
  ],
} as const
