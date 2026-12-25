import { useMemo } from 'react'
import { DoubleSide, Plane, Vector3 } from 'three'
import { MATERIALS } from '../../data/materials'
import type { PartDef } from '../../types/object'

/** Shared half-section plane slicing away the front (+Z) half of outer shells. */
export const CUT_PLANE = new Plane(new Vector3(0, 0, -1), 0)

interface Props {
  part: PartDef
  cutaway: boolean
  /** 0 = retracted, 1 = fully pressed/extended (used for spring compression) */
  compression?: number
}

export function PenShapes({ part, cutaway, compression = 0 }: Props) {
  const preset = MATERIALS[part.material]
  const roughness = part.roughness ?? preset.roughness
  const metalness = part.metalness ?? preset.metalness
  const clip = cutaway && part.cuttable ? [CUT_PLANE] : []

  // Solid cut-face material for the cross-section wall along z = 0. A darker shade of the
  // part's own colour so the sliced face reads as solid material, not a coloured outline.
  const capColor = useMemo(() => {
    if (part.shape === 'pen_barrel') return '#15317f'
    if (part.shape === 'pen_grip') return '#101014'
    if (part.shape === 'pen_tip_cone') return '#aeb6c2'
    return part.color
  }, [part.shape, part.color])

  switch (part.shape) {
    case 'pen_barrel': {
      // Hollow outer shell (outer r=0.22, inner r=0.165, height=2.2)
      const h = 2.2
      const outerR = 0.22
      const innerR = 0.165
      const wall = outerR - innerR
      return (
        <group>
          {/* Outer cylinder */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[outerR, outerR, h, 36, 1, true]} />
            <meshStandardMaterial
              color={part.color}
              roughness={roughness}
              metalness={metalness}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          {/* Inner wall so cutaway shows real plastic thickness */}
          <mesh receiveShadow>
            <cylinderGeometry args={[innerR, innerR, h, 32, 1, true]} />
            <meshStandardMaterial
              color="#0f2340"
              roughness={0.55}
              metalness={0.05}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          {/* Top & bottom annular rims */}
          {[h / 2, -h / 2].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[innerR, outerR, 36]} />
              <meshStandardMaterial
                color={part.color}
                roughness={roughness}
                metalness={metalness}
                clippingPlanes={clip}
                side={DoubleSide}
              />
            </mesh>
          ))}
          {/* Solid cross-section cut faces along z=0 when sliced in half */}
          {cutaway && (
            <>
              <mesh position={[-(innerR + wall / 2), 0, 0]}>
                <planeGeometry args={[wall, h]} />
                <meshStandardMaterial color={capColor} roughness={0.45} metalness={0.1} side={DoubleSide} />
              </mesh>
              <mesh position={[innerR + wall / 2, 0, 0]}>
                <planeGeometry args={[wall, h]} />
                <meshStandardMaterial color={capColor} roughness={0.45} metalness={0.1} side={DoubleSide} />
              </mesh>
            </>
          )}
        </group>
      )
    }

    case 'pen_grip': {
      const h = 0.72
      const outerR = 0.245
      const innerR = 0.215
      const wall = outerR - innerR
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[outerR, outerR, h, 36, 1, true]} />
            <meshStandardMaterial
              color={part.color}
              roughness={roughness}
              metalness={metalness}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          {/* Subtle tactile grip rings */}
          {[-0.22, -0.11, 0, 0.11, 0.22].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[outerR, 0.011, 8, 36]} />
              <meshStandardMaterial
                color="#1e293b"
                roughness={0.9}
                metalness={0}
                clippingPlanes={clip}
              />
            </mesh>
          ))}
          {cutaway && (
            <>
              <mesh position={[-(innerR + wall / 2), 0, 0]}>
                <planeGeometry args={[wall, h]} />
                <meshStandardMaterial color={capColor} roughness={0.75} side={DoubleSide} />
              </mesh>
              <mesh position={[innerR + wall / 2, 0, 0]}>
                <planeGeometry args={[wall, h]} />
                <meshStandardMaterial color={capColor} roughness={0.75} side={DoubleSide} />
              </mesh>
            </>
          )}
        </group>
      )
    }

    case 'pen_tip_cone': {
      const h = 0.72
      return (
        <group>
          {/* Outer metallic nose cone */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.215, 0.068, h, 36, 1, true]} />
            <meshStandardMaterial
              color={part.color}
              roughness={roughness}
              metalness={metalness}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          {/* Inner cone wall */}
          <mesh>
            <cylinderGeometry args={[0.17, 0.048, h, 32, 1, true]} />
            <meshStandardMaterial
              color="#64748b"
              roughness={0.4}
              metalness={0.7}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          {/* Solid tapered cut faces on left and right at z=0 */}
          {cutaway && (
            <>
              <mesh position={[-0.125, 0, 0]} rotation={[0, 0, -0.2]}>
                <planeGeometry args={[0.04, h]} />
                <meshStandardMaterial color={capColor} roughness={0.25} metalness={0.85} side={DoubleSide} />
              </mesh>
              <mesh position={[0.125, 0, 0]} rotation={[0, 0, 0.2]}>
                <planeGeometry args={[0.04, h]} />
                <meshStandardMaterial color={capColor} roughness={0.25} metalness={0.85} side={DoubleSide} />
              </mesh>
            </>
          )}
        </group>
      )
    }

    case 'pen_clicker':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.125, 0.135, 0.48, 28]} />
            <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
          </mesh>
          {/* Rounded thumb cap */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <sphereGeometry args={[0.125, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
          </mesh>
          {/* Sawtooth crown at the bottom */}
          {[0, 1, 2, 3].map((i) => {
            const a = (i * Math.PI) / 2
            return (
              <mesh key={i} position={[Math.cos(a) * 0.095, -0.26, Math.sin(a) * 0.095]}>
                <coneGeometry args={[0.032, 0.08, 4]} />
                <meshStandardMaterial color="#bae6fd" roughness={0.35} metalness={0.1} />
              </mesh>
            )
          })}
        </group>
      )

    case 'pen_cam':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.34, 24]} />
            <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
          </mesh>
          {/* 4 ratchet guide ribs */}
          {[0, 1, 2, 3].map((i) => {
            const a = (i * Math.PI) / 2
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.125, 0, Math.sin(a) * 0.125]}
                rotation={[0, -a, 0]}
              >
                <boxGeometry args={[0.045, 0.28, 0.038]} />
                <meshStandardMaterial color="#fbbf24" roughness={0.35} metalness={0.15} />
              </mesh>
            )
          })}
        </group>
      )

    case 'pen_refill':
      return (
        <group>
          {/* Translucent outer refill tube */}
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.056, 2.35, 22]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.05} transparent opacity={0.48} />
          </mesh>
          {/* Blue ink column inside */}
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 1.82, 20]} />
            <meshStandardMaterial color={part.color} roughness={0.18} metalness={0.1} />
          </mesh>
          {/* Crimp shoulder where the return spring rests */}
          <mesh position={[0, -0.82, 0]} castShadow>
            <cylinderGeometry args={[0.082, 0.082, 0.055, 22]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.28} metalness={0.8} />
          </mesh>
          {/* Brass conical writing tip */}
          <mesh position={[0, -1.25, 0]} castShadow>
            <cylinderGeometry args={[0.052, 0.022, 0.42, 22]} />
            <meshStandardMaterial color="#eab308" roughness={0.22} metalness={0.88} />
          </mesh>
          {/* Tiny stainless steel writing ball */}
          <mesh position={[0, -1.47, 0]}>
            <sphereGeometry args={[0.024, 16, 16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.1} metalness={0.95} />
          </mesh>
        </group>
      )

    case 'pen_spring': {
      // Helix built from tilted torus coils; compresses smoothly with `compression` (0..1)
      const turns = 11
      const baseH = 0.56
      const curH = baseH * (1 - compression * 0.36)
      return (
        <group>
          {Array.from({ length: turns }, (_, i) => {
            const frac = i / (turns - 1) - 0.5
            return (
              <mesh
                key={i}
                position={[0, frac * curH, 0]}
                rotation={[Math.PI / 2 + 0.08, 0, 0]}
                castShadow
              >
                <torusGeometry args={[0.092, 0.014, 10, 24]} />
                <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
              </mesh>
            )
          })}
        </group>
      )
    }

    case 'pen_clip':
      return (
        <group>
          {/* Collar arm */}
          <mesh position={[-0.08, 0.46, 0]} castShadow>
            <boxGeometry args={[0.18, 0.05, 0.09]} />
            <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
          </mesh>
          {/* Long springy clip bar */}
          <mesh position={[0.01, 0, 0]} castShadow>
            <boxGeometry args={[0.036, 0.96, 0.088]} />
            <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
          </mesh>
          {/* Rounded pocket bead */}
          <mesh position={[-0.015, -0.45, 0]} castShadow>
            <sphereGeometry args={[0.044, 16, 16]} />
            <meshStandardMaterial color={part.color} roughness={roughness} metalness={metalness} />
          </mesh>
        </group>
      )
  }
}
