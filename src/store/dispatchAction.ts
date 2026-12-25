import { objectById } from '../data/objects'
import { speak } from '../lib/audio'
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
      return reply(
        lang === 'hi'
          ? 'सभी हिस्से खोल दिए गए हैं। किसी भी हिस्से पर टैप करो।'
          : lang === 'hinglish'
            ? 'Saare parts khol diye hain. Kisi bhi part par tap karo.'
            : 'Exploded view opened. Tap any part to inspect it.',
      )

    case 'assemble':
      s.setViewMode('assembled')
      return reply(
        lang === 'hi'
          ? 'सभी हिस्से वापस जोड़ दिए गए हैं।'
          : lang === 'hinglish'
            ? 'Saare parts wapas jod diye hain.'
            : 'Reassembled into the whole object.',
      )

    case 'cut_in_half':
      s.setViewMode('cutaway')
      return reply(
        lang === 'hi'
          ? 'बीच से आधा काट दिया — अब अंदर का मैकेनिज़्म साफ़ दिख रहा है।'
          : lang === 'hinglish'
            ? 'Beech se aadha kaat diya — ab andar ka mechanism saaf dikh raha hai.'
            : 'Cut in half so you can see the inside mechanism clearly.',
      )

    case 'close_cut':
      s.setViewMode('assembled')
      return reply(
        lang === 'hi'
          ? 'कट बंद कर दिया गया है।'
          : lang === 'hinglish'
            ? 'Cutaway band kar diya hai.'
            : 'Closed the cutaway view.',
      )

    case 'play_working':
      s.setWorking(true)
      return reply(
        obj.cycle[0]?.text[lang] ??
          (lang === 'hi' ? 'धीमी गति में काम करते देखो।' : 'Playing slow-motion working mode.'),
      )

    case 'pause':
      s.setWorking(false)
      return reply(lang === 'hi' ? 'रोक दिया।' : lang === 'hinglish' ? 'Rok diya.' : 'Paused.')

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
          : lang === 'hi'
            ? `${part.name.hi} हटा दिया गया।`
            : `Removed ${part.name[lang]}.`,
      )
    }

    case 'restore_part': {
      const part = obj.parts.find((p) => p.id === action.id)
      if (!part) return { ok: false, message: `Unknown part: ${action.id}` }
      s.restorePart(part.id)
      return reply(
        lang === 'hi'
          ? `${part.name.hi} वापस लगा दिया गया।`
          : lang === 'hinglish'
            ? `${part.name.hinglish} wapas laga diya.`
            : `Restored ${part.name.en}.`,
      )
    }

    case 'change_language':
      s.setLang(action.code)
      return { ok: true, message: `Language switched to ${action.code}` }
  }
}
