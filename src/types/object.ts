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

export interface RemoveOutcome {
  /** Question asked before showing the broken result */
  question: Localized
  /** 3 quick choices for tap-to-guess (students can also answer aloud) */
  options: Record<Lang, string[]>
  correctIndex: number
  /** Explanation shown + spoken after guessing */
  result: Localized
  /** Mechanical effect flag read by the 3D working simulation */
  effect: 'no_retract' | 'no_click' | 'no_ink' | 'loose_refill' | 'cosmetic'
}

export interface PartDef {
  id: string
  shape: ShapeId
  name: Localized
  material: MaterialKind
  color: string
  /** Optional custom PBR overrides */
  roughness?: number
  metalness?: number
  opacity?: number
  /** Assembled world position relative to object center */
  position: Vec3
  rotation?: Vec3
  /** Offset added in Exploded view */
  explodeOffset: Vec3
  /** Whether this part is sliced open in half-section cutaway (outer shells = true, tiny inner parts = false) */
  cuttable?: boolean
  /** What this part does (short, student-friendly) */
  job: Localized
  /** One concrete science/physics fact */
  scienceFact: Localized
  /** If defined, student can remove this part and test what breaks */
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
  /** Normalized progress 0..1 for the pen click cycle */
  phase: number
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
  /** 'verified' = hand-crafted & fact-checked; 'ai-generated' = real-time multi-agent build */
  source: 'verified' | 'ai-generated'
  /** If true, show "Open it here, not at home" safety banner */
  isElectrical: boolean
  /** Whether this object is live in the current build stage */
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
