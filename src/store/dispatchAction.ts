import { objectById } from '../data/objects'
import { speak } from '../lib/audio'
import { t } from '../data/strings'
import type { ActionResult, ModelAction } from '../types/actions'
import { useAppStore } from './useAppStore'

/**
 * Single validated action dispatcher shared by BOTH touch buttons and voice.
 * Always validates part IDs against the active object before mutating state.
 */
export function dispatchAction(
  action: ModelAction,
  opts?: { speakFeedback?: boolean },
): ActionResult {
  const s = useAppStore.getState()
  const obj = objectById(s.objectId)
  const lang = s.lang
  const shouldSpeak = opts?.speakFeedback ?? false

  const reply = (text: string): ActionResult => {
    s.setCaption(text)
    s.setVoiceReplay(null)
    if (shouldSpeak) {
      s.setSpeaking(true)
      speak(text, lang, {
        onEnd: () => useAppStore.getState().setSpeaking(false),
        // Bulbul unavailable: the caption is already shown; offer a play button to retry.
        onFail: () => useAppStore.getState().setVoiceReplay({ text, lang }),
      })
    }
    return { ok: true, message: text }
  }

  switch (action.type) {
    case 'explode':
      s.setViewMode('exploded')
      return reply(t('fbExploded', lang))

    case 'assemble':
      s.setViewMode('assembled')
      return reply(t('fbAssembled', lang))

    case 'cut_in_half':
      s.setViewMode('cutaway')
      return reply(t('fbCut', lang))

    case 'close_cut':
      s.setViewMode('assembled')
      return reply(t('fbClosedCut', lang))

    case 'play_working':
      s.setWorking(true)
      return reply(obj.cycle[0]?.text[lang] ?? t('fbWorking', lang))

    case 'pause':
      s.setWorking(false)
      return reply(t('fbPaused', lang))

    case 'show_part': {
      const part = obj.parts.find((p) => p.id === action.id)
      if (!part) return { ok: false, message: `Unknown part: ${action.id}` }
      if (s.viewMode === 'assembled' && !part.cuttable) {
        s.setViewMode('cutaway')
      }
      s.selectPart(part.id)
      return reply(`${part.name[lang]}: ${part.job[lang]}`)
    }

    case 'remove_part': {
      const part = obj.parts.find((p) => p.id === action.id)
      if (!part) return { ok: false, message: `Unknown part: ${action.id}` }
      if (s.viewMode === 'assembled') s.setViewMode('cutaway')
      s.requestRemovePart(part.id)
      return reply(
        part.onRemove
          ? part.onRemove.question[lang]
          : t('fbRemoved', lang).replace('{part}', part.name[lang]),
      )
    }

    case 'restore_part': {
      const part = obj.parts.find((p) => p.id === action.id)
      if (!part) return { ok: false, message: `Unknown part: ${action.id}` }
      s.restorePart(part.id)
      return reply(t('fbRestored', lang).replace('{part}', part.name[lang]))
    }

    case 'change_language':
      s.setLang(action.code)
      return { ok: true, message: `Language switched to ${action.code}` }
  }
}
