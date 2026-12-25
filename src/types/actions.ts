import type { Lang } from '../config/app'

/**
 * The 10 validated actions that BOTH touch buttons and voice commands use.
 * Every voice intent is checked against this union + the active object's part IDs.
 */
export type ModelAction =
  | { type: 'show_part'; id: string }
  | { type: 'explode' }
  | { type: 'assemble' }
  | { type: 'cut_in_half' }
  | { type: 'close_cut' }
  | { type: 'play_working' }
  | { type: 'pause' }
  | { type: 'remove_part'; id: string }
  | { type: 'restore_part'; id: string }
  | { type: 'change_language'; code: Lang }

export interface ActionResult {
  ok: boolean
  message: string
}
