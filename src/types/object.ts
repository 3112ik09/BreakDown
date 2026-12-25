import type { Lang } from '../config/app'

export type Vec3 = [number, number, number]
export type Localized = Record<Lang, string>

export type MaterialKind = 'plastic' | 'steel' | 'copper' | 'brass' | 'rubber' | 'ink' | 'glass'

export type ShapeId =
  | 'pen_barrel'
  | 'pen_grip'
  | 'pen_tip_cone'
  | 'pen_clicker'
  | 'pen_cam'
  | 'pen_refill'
  | 'pen_spring'
  | 'pen_clip'
  | 'torch_casing'
  | 'torch_spring'
  | 'torch_batteries'
  | 'torch_switch'
  | 'torch_bulb'
  | 'torch_reflector'
  | 'fan_canopy'
  | 'fan_downrod'
  | 'fan_stator'
  | 'fan_rotor'
  | 'fan_capacitor'
  | 'fan_blades'

export interface RemoveOutcome {
  question: Localized
  options: Record<Lang, string[]>
  correctIndex: number
  result: Localized
  effect: 'no_retract' | 'no_click' | 'no_power' | 'no_start' | 'no_airflow'
}

export interface PartDef {
  id: string
  shape: ShapeId
  name: Localized
  material: MaterialKind
  color: string
  roughness?: number
  metalness?: number
  position: Vec3
  rotation?: Vec3
  explodeOffset: Vec3
  cuttable?: boolean
  spinAxis?: 'x' | 'y' | 'z'
  glows?: boolean
  job: Localized
  scienceFact: Localized
  onRemove?: RemoveOutcome
}

export type PhysicsViz =
  | { kind: 'force'; arrows: { at: Vec3; dir: Vec3; color?: string; scale?: number }[] }
  | { kind: 'spin'; at: Vec3; axis: 'x' | 'y' | 'z'; radius?: number; color?: string }
  | { kind: 'current'; path: Vec3[]; color?: string; broken?: boolean }
  | { kind: 'field'; at: Vec3; radius?: number; color?: string; spin?: boolean }

export interface CycleStep {
  partId?: string
  viz?: PhysicsViz
  phase?: number
  text: Localized
}

export interface CameraView {
  dist: number
  y: number
  theta: number
  phi: number
}

export interface ObjectDef {
  id: string
  name: Localized
  blurb: Localized
  icon: string
  source: 'verified' | 'ai-generated'
  isElectrical: boolean
  available: boolean
  concepts: Record<Lang, string[]>
  layout: {
    offset: Vec3
    assembled: CameraView
    exploded: CameraView
    cutaway: CameraView
    working: CameraView
  }
  cycle: CycleStep[]
  parts: PartDef[]
}
