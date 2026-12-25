import { create } from 'zustand'
import type { Lang } from '../config/app'
import { DEFAULT_OBJECT_ID, objectById } from '../data/objects'
import { resetMachine, SPEEDS, type Speed } from '../lib/machine'
import { stopSpeaking } from '../lib/audio'

export type Screen = 'scan' | 'viewer'
export type ViewMode = 'assembled' | 'exploded' | 'cutaway'

export interface ScanPreview {
  imageUrl: string
  status: 'confirm' | 'unsupported' | 'limit'
  matchedObjectId?: string
  detectedName?: string
  aiSummary?: string
}

interface AppState {
  screen: Screen
  objectId: string
  lang: Lang

  viewMode: ViewMode
  selectedPartId: string | null
  removedPartIds: string[]
  /** When set, shows "What will happen without this?" before removing the part */
  pendingRemovePartId: string | null

  working: boolean
  speed: Speed
  workStep: number

  /** Live voice & caption state. */
  listening: boolean
  speaking: boolean
  caption: string | null
  lastTranscript: string | null
  /** Set when Bulbul could not be played: the caption stays, and a play button can retry it. */
  voiceReplay: { text: string; lang: Lang } | null

  /** Camera / upload scan modal state */
  scanPreview: ScanPreview | null

  // Actions
  setScreen: (s: Screen) => void
  openObject: (id: string) => void
  setLang: (lang: Lang) => void
  setViewMode: (mode: ViewMode) => void
  selectPart: (id: string | null) => void

  requestRemovePart: (id: string) => void
  confirmRemovePart: (id: string) => void
  cancelRemovePart: () => void
  restorePart: (id: string) => void

  setWorking: (v: boolean) => void
  cycleSpeed: () => void
  goWorkStep: (step: number) => void
  stepWork: (delta: 1 | -1) => void

  setListening: (v: boolean) => void
  setSpeaking: (v: boolean) => void
  setCaption: (text: string | null) => void
  setLastTranscript: (text: string | null) => void
  setVoiceReplay: (v: { text: string; lang: Lang } | null) => void
  interruptVoice: () => void

  setScanPreview: (preview: ScanPreview | null) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  screen: 'scan',
  objectId: DEFAULT_OBJECT_ID,
  lang: 'en',

  viewMode: 'assembled',
  selectedPartId: null,
  removedPartIds: [],
  pendingRemovePartId: null,

  working: false,
  speed: 1,
  workStep: 0,

  listening: false,
  speaking: false,
  caption: null,
  lastTranscript: null,
  voiceReplay: null,

  scanPreview: null,

  setScreen: (screen) => {
    stopSpeaking()
    set({ screen, speaking: false, listening: false, voiceReplay: null })
  },

  openObject: (objectId) => {
    stopSpeaking()
    resetMachine()
    set({
      objectId,
      screen: 'viewer',
      viewMode: 'assembled',
      selectedPartId: null,
      removedPartIds: [],
      pendingRemovePartId: null,
      working: false,
      speed: 1,
      workStep: 0,
      caption: null,
      lastTranscript: null,
      scanPreview: null,
      speaking: false,
      voiceReplay: null,
    })
  },

  setLang: (lang) => {
    stopSpeaking()
    set({ lang, speaking: false, voiceReplay: null })
  },

  setViewMode: (viewMode) =>
    set({
      viewMode,
      working: false,
    }),

  selectPart: (selectedPartId) => set({ selectedPartId }),

  requestRemovePart: (id) => {
    const obj = objectById(get().objectId)
    const part = obj.parts.find((p) => p.id === id)
    if (!part) return
    if (part.onRemove) {
      set({ pendingRemovePartId: id, selectedPartId: null })
    } else {
      get().confirmRemovePart(id)
    }
  },

  confirmRemovePart: (id) =>
    set((s) => ({
      removedPartIds: s.removedPartIds.includes(id) ? s.removedPartIds : [...s.removedPartIds, id],
      pendingRemovePartId: null,
      selectedPartId: null,
    })),

  cancelRemovePart: () => set({ pendingRemovePartId: null }),

  restorePart: (id) =>
    set((s) => ({
      removedPartIds: s.removedPartIds.filter((x) => x !== id),
    })),

  setWorking: (working) => {
    if (working) resetMachine()
    set((s) => ({
      working,
      workStep: 0,
      selectedPartId: null,
      // Auto-open cutaway when playing working mode on a whole pen so internals are visible!
      viewMode: working && s.viewMode === 'assembled' ? 'cutaway' : s.viewMode,
    }))
  },

  cycleSpeed: () =>
    set((s) => ({
      speed: SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length],
    })),

  goWorkStep: (step) =>
    set((s) => {
      const n = objectById(s.objectId).cycle.length
      if (n === 0) return {}
      return { workStep: ((step % n) + n) % n }
    }),

  stepWork: (delta) => get().goWorkStep(get().workStep + delta),

  setListening: (listening) => set({ listening }),
  setSpeaking: (speaking) => set({ speaking }),
  setCaption: (caption) => set({ caption }),
  setLastTranscript: (lastTranscript) => set({ lastTranscript }),
  setVoiceReplay: (voiceReplay) => set({ voiceReplay }),

  interruptVoice: () => {
    stopSpeaking()
    set({ speaking: false, voiceReplay: null })
  },

  setScanPreview: (scanPreview) => set({ scanPreview }),
}))

export const useActiveObject = () => useAppStore((s) => objectById(s.objectId))
