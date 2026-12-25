import type { Localized, MaterialKind } from '../types/object'

export interface MaterialPreset {
  label: Localized
  roughness: number
  metalness: number
  badgeColor: string
}

export const MATERIALS: Record<MaterialKind, MaterialPreset> = {
  plastic: {
    label: { en: 'ABS Plastic', hi: 'प्लास्टिक (ABS)', hinglish: 'ABS Plastic' },
    roughness: 0.34,
    metalness: 0.05,
    badgeColor: '#38bdf8',
  },
  steel: {
    label: { en: 'Stainless Steel', hi: 'स्टेनलेस स्टील', hinglish: 'Stainless Steel' },
    roughness: 0.22,
    metalness: 0.88,
    badgeColor: '#cbd5e1',
  },
  copper: {
    label: { en: 'Copper', hi: 'ताँबा (कॉपर)', hinglish: 'Copper (Tamba)' },
    roughness: 0.28,
    metalness: 0.85,
    badgeColor: '#f59e0b',
  },
  brass: {
    label: { en: 'Brass', hi: 'पीतल (ब्रास)', hinglish: 'Brass (Peetal)' },
    roughness: 0.24,
    metalness: 0.86,
    badgeColor: '#eab308',
  },
  rubber: {
    label: { en: 'Soft Rubber', hi: 'मुलायम रबर', hinglish: 'Soft Rubber' },
    roughness: 0.82,
    metalness: 0.02,
    badgeColor: '#64748b',
  },
  ink: {
    label: { en: 'Oil-based Ink', hi: 'स्याही (इंक)', hinglish: 'Oil-based Ink' },
    roughness: 0.18,
    metalness: 0.1,
    badgeColor: '#3b82f6',
  },
  glass: {
    label: { en: 'Clear Polymer', hi: 'पारदर्शी प्लास्टिक', hinglish: 'Clear Plastic' },
    roughness: 0.12,
    metalness: 0.05,
    badgeColor: '#94a3b8',
  },
}
