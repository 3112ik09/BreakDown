import type { ObjectDef } from '../types/object'
import type { ModelAction } from '../types/actions'

/**
 * Local zero-credit intent matcher used in Phase A (before switching to
 * Sarvam Prism on the backend). Handles English, Hindi, and Hinglish commands.
 */
export function matchLocalIntent(transcript: string, object: ObjectDef): ModelAction | null {
  const q = transcript.trim().toLowerCase()
  if (!q) return null

  // Language switches
  if (/\b(hindi|हिन्दी|हिंदी)\b/.test(q) && /\b(bol|speak|switch|change|mein|में|bhasha)\b/.test(q)) {
    return { type: 'change_language', code: 'hi' }
  }
  if (/\b(hinglish)\b/.test(q)) {
    return { type: 'change_language', code: 'hinglish' }
  }
  if (/\b(english)\b/.test(q) && /\b(speak|switch|change|mein|in)\b/.test(q)) {
    return { type: 'change_language', code: 'en' }
  }

  // Cutaway / half-section
  if (
    /(cut\s*in\s*half|half\s*section|cutaway|slice|cross\s*section|beech\s*se\s*kaat|aadha\s*kaat|बीच\s*से\s*काट|आधा\s*काट)/.test(
      q,
    )
  ) {
    return { type: 'cut_in_half' }
  }
  if (/(close\s*cut|un-?cut|whole\s*view|band\s*karo\s*cut|काट\s*बंद)/.test(q)) {
    return { type: 'close_cut' }
  }

  // Explode / Assemble
  if (/(explode|tear\s*apart|open\s*it\s*up|khol\s*do|kholo|alag\s*karo|खोल\s*दो|अलग\s*करो)/.test(q)) {
    return { type: 'explode' }
  }
  if (/(assemble|put\s*back\s*together|jod\s*do|जोड़\s*दो|पूरा\s*दिखाओ)/.test(q)) {
    return { type: 'assemble' }
  }

  // Working simulation
  if (/(play|see\s*it\s*work|how\s*does\s*it\s*work|chala\s*ke|chalte\s*dikhao|कैसे\s*काम|चलते\s*दिखाओ)/.test(q)) {
    return { type: 'play_working' }
  }
  // "band karo" and "बंद करो" are the same two words in two scripts, so they must mean
  // the same thing. "band karo" used to sit in the assemble pattern above, which is
  // checked first, so a learner typing in Latin letters got the object reassembled while
  // the same words in Devanagari paused it. "band karo cut" is still caught by close_cut
  // above, which runs before both.
  if (/(pause|stop|ruk|roko|band\s*karo|रुको|बंद\s*करो)/.test(q)) {
    return { type: 'pause' }
  }

  // Match a specific part by ID or name keywords
  const matchedPart = findPartInText(q, object)
  if (matchedPart) {
    if (/(remove|without|take\s*out|hata|bina|निकल|हटा|बिना)/.test(q)) {
      return { type: 'remove_part', id: matchedPart.id }
    }
    if (/(restore|put\s*back|wapas|वापस\s*लगा)/.test(q)) {
      return { type: 'restore_part', id: matchedPart.id }
    }
    return { type: 'show_part', id: matchedPart.id }
  }

  return null
}

function findPartInText(q: string, object: ObjectDef) {
  const aliases: Record<string, string[]> = {
    spring: ['spring', 'स्प्रिंग', 'coil'],
    barrel: ['barrel', 'body', 'cover', 'बैरल', 'खोल'],
    grip: ['grip', 'rubber', 'ग्रिप', 'रबर'],
    tip_cone: ['cone', 'tip cone', 'nozzle', 'नोक', 'टिप कोन'],
    clicker: ['clicker', 'button', 'plunger', 'क्लिकर', 'बटन'],
    cam: ['cam', 'ratchet', 'lock', 'कैम', 'लॉक'],
    refill: ['refill', 'ink', 'ball', 'रिफिल', 'स्याही'],
    clip: ['clip', 'pocket', 'क्लिप'],
    casing: ['casing', 'cover', 'shell', 'खोल'],
    batteries: ['battery', 'batteries', 'cell', 'cells', 'सेल', 'बैटरी'],
    switch: ['switch', 'स्विच'],
    bulb: ['bulb', 'filament', 'light', 'बल्ब', 'रोशनी'],
    reflector: ['reflector', 'mirror', 'परावर्तक', 'दर्पण'],
    canopy: ['canopy', 'कैनोपी'],
    downrod: ['downrod', 'rod', 'डाउनरोड', 'छड़'],
    stator: ['stator', 'copper', 'coil', 'स्टेटर', 'कुंडली'],
    rotor: ['rotor', 'रोटर'],
    capacitor: ['capacitor', 'condenser', 'कैपेसिटर', 'कंडेंसर'],
    blades: ['blade', 'blades', 'wing', 'पंखुड़ी', 'पंखुड़ियाँ'],
  }

  for (const part of object.parts) {
    const words = [
      part.id.replace('_', ' '),
      part.name.en.toLowerCase(),
      part.name.hi.toLowerCase(),
      part.name.hinglish.toLowerCase(),
      ...(aliases[part.id] ?? []),
    ]
    if (words.some((w) => w && q.includes(w))) {
      return part
    }
  }
  return null
}
