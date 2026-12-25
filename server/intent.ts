/**
 * Turns a spoken sentence into one of our ten actions - safely.
 *
 * The model never writes anything that reaches the 3D scene. It picks a label from a
 * fixed list and a part by letter, and everything is verified against the real object
 * before it leaves this file. A reply that names something that does not exist becomes
 * null, and the app says it did not understand rather than guessing.
 *
 * Pure functions only: no network, no state. All of it is unit tested.
 */
import type { Lang } from '../src/config/app'
import type { ModelAction } from '../src/types/actions'
import type { ObjectDef } from '../src/types/object'

const ACTIONS = [
  'show_part',
  'explode',
  'assemble',
  'cut_in_half',
  'close_cut',
  'play_working',
  'pause',
  'remove_part',
  'restore_part',
  'change_language',
  'unknown',
] as const
type ActionName = (typeof ACTIONS)[number]

const NEEDS_PART = new Set<ActionName>(['show_part', 'remove_part', 'restore_part'])
const LANGS: Lang[] = ['en', 'hi', 'hinglish']

/** Parts are offered as letters. Reusing numbers makes the model echo an earlier number. */
export const letterFor = (i: number) => String.fromCharCode(65 + i)

/** The part list the model chooses from, as letters. Only parts of the open object. */
export function partMenu(object: ObjectDef) {
  return object.parts.map((p, i) => ({
    letter: letterFor(i),
    id: p.id,
    label: `${p.name.en} / ${p.name.hi} / ${p.name.hinglish}`,
  }))
}

export function buildPrompt(object: ObjectDef, transcript: string) {
  const menu = partMenu(object)
    .map((p) => `  ${p.letter}. ${p.label}`)
    .join('\n')

  const system = `You control a 3D model of a ${object.name.en} in a learning app for Indian school students.
The student speaks English, Hindi or Hinglish. Choose exactly one action.

ACTIONS:
  show_part       - look at one part
  explode         - pull all the parts apart
  assemble        - put it back together
  cut_in_half     - cut it open to see inside
  close_cut       - close the cut
  play_working    - play it working in slow motion
  pause           - stop the animation
  remove_part     - take one part out, to see what goes wrong without it
  restore_part    - put a removed part back
  change_language - switch the app language
  unknown         - the student said something this app cannot do

PARTS of this ${object.name.en}:
${menu}

Reply with exactly these lines and nothing else:
ACTION: <one action name from the list>
PART: <one letter from the parts list, or NONE>
LANG: <en, hi or hinglish, only for change_language, otherwise NONE>

Rules:
- PART is required for show_part, remove_part and restore_part. Otherwise write NONE.
- Only use a letter that is in the PARTS list above. Never invent a part.
- If the student asks for something not in the ACTIONS list, answer ACTION: unknown.
- No explanation, no extra words.`

  return [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: transcript.slice(0, 300) },
  ]
}

/** Read one label out of the reply. Takes the LAST one: this model sometimes repeats itself. */
function label(reply: string, name: string): string | null {
  const re = new RegExp(`^\\s*${name}\\s*:\\s*(.+?)\\s*$`, 'gim')
  let last: string | null = null
  let m: RegExpExecArray | null
  while ((m = re.exec(reply)) !== null) last = m[1]
  return last
}

/**
 * Validate the model's reply against the real object.
 * Returns null for anything that is not a real, complete, possible action.
 */
export function parseAction(reply: string, object: ObjectDef): ModelAction | null {
  if (!reply) return null

  const rawAction = label(reply, 'ACTION')?.toLowerCase().replace(/[^a-z_]/g, '') ?? ''
  if (!(ACTIONS as readonly string[]).includes(rawAction)) return null
  const action = rawAction as ActionName
  if (action === 'unknown') return null

  if (action === 'change_language') {
    const code = label(reply, 'LANG')?.toLowerCase().replace(/[^a-z]/g, '') ?? ''
    return LANGS.includes(code as Lang) ? { type: 'change_language', code: code as Lang } : null
  }

  if (NEEDS_PART.has(action)) {
    const raw = label(reply, 'PART')?.trim().toUpperCase() ?? ''
    if (!raw || raw === 'NONE') return null

    const menu = partMenu(object)
    // Accept the letter, or the part id if the model wrote that instead.
    const hit =
      menu.find((p) => p.letter === raw) ??
      menu.find((p) => p.id.toUpperCase() === raw.replace(/\s+/g, '_'))
    if (!hit) return null

    // Belt and braces: the id must exist on the object we were given.
    if (!object.parts.some((p) => p.id === hit.id)) return null

    return { type: action as 'show_part' | 'remove_part' | 'restore_part', id: hit.id }
  }

  return { type: action } as ModelAction
}

/** Part names in every language, so Saaras is told which technical words to expect. */
export function keytermsFor(object: ObjectDef): string[] {
  const out = new Set<string>()
  for (const p of object.parts) {
    out.add(p.name.en)
    out.add(p.name.hinglish)
  }
  return [...out].filter(Boolean)
}
