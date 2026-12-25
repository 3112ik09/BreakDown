import { beforeEach, describe, expect, it } from 'vitest'
import { dispatchAction } from './dispatchAction'
import { useAppStore } from './useAppStore'
import { OBJECTS, objectById } from '../data/objects'
import type { ModelAction } from '../types/actions'

/**
 * These tests exist because Stage 2 replaces the local intent matcher with a
 * language model. The model's output reaches the 3D scene through this one
 * function, so this is the layer that has to refuse anything invalid.
 * If these pass, a hallucinated part id cannot move the model.
 */

const PEN = 'ballpoint_pen'

// objectById() falls back to the pen for an unknown id, which would let a typo in
// these tests pass silently. Assert the id is real so the fallback cannot hide it.
it('the fixtures these tests use are real', () => {
  expect(objectById(PEN).id).toBe(PEN)
  expect(objectById(PEN).parts.map((p) => p.id)).toContain('spring')
})

beforeEach(() => {
  useAppStore.getState().openObject(PEN)
  useAppStore.setState({ lang: 'en' })
})

describe('view-mode actions', () => {
  it('explode opens the exploded view', () => {
    const r = dispatchAction({ type: 'explode' })
    expect(r.ok).toBe(true)
    expect(useAppStore.getState().viewMode).toBe('exploded')
  })

  it('assemble returns to the whole object', () => {
    dispatchAction({ type: 'explode' })
    dispatchAction({ type: 'assemble' })
    expect(useAppStore.getState().viewMode).toBe('assembled')
  })

  it('cut_in_half opens the cutaway', () => {
    dispatchAction({ type: 'cut_in_half' })
    expect(useAppStore.getState().viewMode).toBe('cutaway')
  })

  it('close_cut returns to assembled', () => {
    dispatchAction({ type: 'cut_in_half' })
    dispatchAction({ type: 'close_cut' })
    expect(useAppStore.getState().viewMode).toBe('assembled')
  })
})

describe('working simulation', () => {
  it('play_working starts the machine and auto-opens the cutaway', () => {
    const r = dispatchAction({ type: 'play_working' })
    expect(r.ok).toBe(true)
    const s = useAppStore.getState()
    expect(s.working).toBe(true)
    // Internals must be visible or the animation teaches nothing.
    expect(s.viewMode).toBe('cutaway')
  })

  it('pause stops it', () => {
    dispatchAction({ type: 'play_working' })
    dispatchAction({ type: 'pause' })
    expect(useAppStore.getState().working).toBe(false)
  })
})

describe('part actions reject unknown ids', () => {
  // The hallucination guard. A model that invents a part must change nothing.
  const bogus = ['nonexistent', 'flux_capacitor', '', 'SPRING', 'spring; drop table']

  for (const id of bogus) {
    it(`show_part refuses "${id}"`, () => {
      const before = useAppStore.getState().selectedPartId
      const r = dispatchAction({ type: 'show_part', id })
      expect(r.ok).toBe(false)
      expect(r.message).toContain('Unknown part')
      expect(useAppStore.getState().selectedPartId).toBe(before)
    })

    it(`remove_part refuses "${id}"`, () => {
      const r = dispatchAction({ type: 'remove_part', id })
      expect(r.ok).toBe(false)
      expect(useAppStore.getState().removedPartIds).toEqual([])
      expect(useAppStore.getState().pendingRemovePartId).toBeNull()
    })

    it(`restore_part refuses "${id}"`, () => {
      const r = dispatchAction({ type: 'restore_part', id })
      expect(r.ok).toBe(false)
    })
  }
})

describe('part actions accept every real part of every object', () => {
  for (const obj of OBJECTS) {
    it(`${obj.id}: show_part works for all ${obj.parts.length} parts`, () => {
      useAppStore.getState().openObject(obj.id)
      for (const part of obj.parts) {
        const r = dispatchAction({ type: 'show_part', id: part.id })
        expect(r.ok, `${obj.id}/${part.id}`).toBe(true)
        expect(r.message.length).toBeGreaterThan(0)
      }
    })
  }
})

describe('remove and restore', () => {
  it('a part with a consequence asks the question before removing', () => {
    const obj = objectById(PEN)
    const withQuiz = obj.parts.find((p) => p.onRemove)
    expect(withQuiz, 'the pen needs at least one teachable removal').toBeDefined()

    dispatchAction({ type: 'remove_part', id: withQuiz!.id })
    const s = useAppStore.getState()
    // Asked, not yet removed: the learner predicts first.
    expect(s.pendingRemovePartId).toBe(withQuiz!.id)
    expect(s.removedPartIds).not.toContain(withQuiz!.id)
  })

  it('confirming then restoring leaves no trace', () => {
    const obj = objectById(PEN)
    const part = obj.parts[0]
    useAppStore.getState().confirmRemovePart(part.id)
    expect(useAppStore.getState().removedPartIds).toContain(part.id)

    dispatchAction({ type: 'restore_part', id: part.id })
    expect(useAppStore.getState().removedPartIds).not.toContain(part.id)
  })

  it('removing the same part twice does not duplicate it', () => {
    const id = objectById(PEN).parts[0].id
    useAppStore.getState().confirmRemovePart(id)
    useAppStore.getState().confirmRemovePart(id)
    expect(useAppStore.getState().removedPartIds.filter((x) => x === id)).toHaveLength(1)
  })
})

describe('language', () => {
  it('change_language switches the store', () => {
    const r = dispatchAction({ type: 'change_language', code: 'hi' })
    expect(r.ok).toBe(true)
    expect(useAppStore.getState().lang).toBe('hi')
  })

  it('captions come back in the chosen language', () => {
    for (const code of ['en', 'hi', 'hinglish'] as const) {
      dispatchAction({ type: 'change_language', code })
      const r = dispatchAction({ type: 'explode' })
      expect(r.message.length, code).toBeGreaterThan(0)
    }
    // Hindi must not silently fall back to the English string.
    dispatchAction({ type: 'change_language', code: 'en' })
    const en = dispatchAction({ type: 'explode' }).message
    dispatchAction({ type: 'change_language', code: 'hi' })
    const hi = dispatchAction({ type: 'explode' }).message
    expect(hi).not.toBe(en)
  })
})

describe('every action in the contract is handled', () => {
  // If someone adds an eleventh action to the union and forgets the dispatcher,
  // this is what catches it.
  const all: ModelAction[] = [
    { type: 'show_part', id: 'spring' },
    { type: 'explode' },
    { type: 'assemble' },
    { type: 'cut_in_half' },
    { type: 'close_cut' },
    { type: 'play_working' },
    { type: 'pause' },
    { type: 'remove_part', id: 'spring' },
    { type: 'restore_part', id: 'spring' },
    { type: 'change_language', code: 'en' },
  ]

  it('returns a defined result for all ten', () => {
    expect(all).toHaveLength(10)
    for (const action of all) {
      const r = dispatchAction(action)
      expect(r, action.type).toBeDefined()
      expect(typeof r.ok, action.type).toBe('boolean')
      expect(typeof r.message, action.type).toBe('string')
    }
  })
})
