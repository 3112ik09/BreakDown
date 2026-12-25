/**
 * The Bulbul v4 Flash personas auditioned on the dev-only voice picker (/?voices).
 *
 * All six are documented teaching / conversational personas (edtech and conversational
 * styles), deliberately NOT the ads or customer-service styles, and NOT the default
 * `shubh_enhi_ads`. Names and IDs are taken from the Sarvam docs voice catalogue, not
 * guessed. Three female, three male. One is chosen and wired in as APP_SPEAKER.
 *
 * Pure data, imported by the server route and the (dev-only, lazy-loaded) picker, so the
 * list stays in one place.
 */
export interface VoiceCandidate {
  id: string
  name: string
  gender: 'female' | 'male'
  note: string
}

export const VOICE_CANDIDATES: VoiceCandidate[] = [
  { id: 'aparna_en_edtech', name: 'Aparna', gender: 'female', note: 'EdTech tutor (English)' },
  { id: 'ishita_hi_edtech', name: 'Ishita', gender: 'female', note: 'EdTech tutor (Hindi)' },
  { id: 'shreya_hi_conversational', name: 'Shreya', gender: 'female', note: 'Conversational' },
  { id: 'dev_en_conversational', name: 'Dev', gender: 'male', note: 'Conversational (English)' },
  { id: 'tarun_hi_conversational', name: 'Tarun', gender: 'male', note: 'Conversational (Hindi)' },
  { id: 'aditya_hi_conversational', name: 'Aditya', gender: 'male', note: 'Conversational (Hindi)' },
]
