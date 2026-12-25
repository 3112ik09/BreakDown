import type { ObjectDef } from '../types/object'
import { BALLPOINT_PEN } from './pen'
import { TORCH } from './torch'
import { CEILING_FAN } from './fan'

export const OBJECTS: ObjectDef[] = [BALLPOINT_PEN, TORCH, CEILING_FAN]

export const DEFAULT_OBJECT_ID = BALLPOINT_PEN.id

export function objectById(id: string): ObjectDef {
  return OBJECTS.find((o) => o.id === id) ?? BALLPOINT_PEN
}
