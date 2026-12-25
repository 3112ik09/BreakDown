import type { ObjectDef } from '../types/object'
import { BALLPOINT_PEN } from './pen'

/**
 * Placeholder entries for Stage 4 objects so the Home / Scan screen shows the
 * full roadmap honestly while keeping Stage 1 focused on an excellent Pen.
 */
const TORCH_PREVIEW: ObjectDef = {
  id: 'torch',
  name: { en: 'LED Torch', hi: 'टॉर्च', hinglish: 'LED Torch' },
  blurb: {
    en: 'Open the switch to see the circuit break and the beam die.',
    hi: 'स्विच खोलो और देखो सर्किट टूटते ही रोशनी कैसे बुझती है।',
    hinglish: 'Switch kholo aur dekho circuit break hote hi light kaise band hoti hai.',
  },
  icon: '🔦',
  source: 'verified',
  isElectrical: false,
  available: false,
  concepts: { en: ['Series Circuit', 'Switch', 'Reflection'], hi: ['श्रेणी परिपथ', 'स्विच', 'परावर्तन'], hinglish: ['Series Circuit', 'Switch', 'Reflection'] },
  layout: BALLPOINT_PEN.layout,
  cycle: [],
  parts: [],
}

const FAN_PREVIEW: ObjectDef = {
  id: 'ceiling_fan',
  name: { en: 'Ceiling Fan', hi: 'छत का पंखा', hinglish: 'Ceiling Fan' },
  blurb: {
    en: 'Remove the capacitor: the motor hums but cannot start on its own.',
    hi: 'कैपेसिटर हटाओ: मोटर गुनगुनाएगी पर अपने आप नहीं घूमेगी।',
    hinglish: 'Capacitor hatao: motor hum karegi par apne aap start nahi hogi.',
  },
  icon: '🪭',
  source: 'verified',
  isElectrical: true,
  available: false,
  concepts: { en: ['Induction Motor', 'Phase Shift', 'Newton’s 3rd Law'], hi: ['प्रेरण मोटर', 'फेज़ शिफ्ट', 'न्यूटन का तीसरा नियम'], hinglish: ['Induction Motor', 'Phase Shift', 'Newton’s 3rd Law'] },
  layout: BALLPOINT_PEN.layout,
  cycle: [],
  parts: [],
}

export const OBJECTS: ObjectDef[] = [BALLPOINT_PEN, TORCH_PREVIEW, FAN_PREVIEW]

export const DEFAULT_OBJECT_ID = BALLPOINT_PEN.id

export function objectById(id: string): ObjectDef {
  return OBJECTS.find((o) => o.id === id) ?? BALLPOINT_PEN
}
