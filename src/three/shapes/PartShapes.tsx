import { RoundedBox } from '@react-three/drei'
import { DoubleSide } from 'three'
import { MATERIALS } from '../../data/materials'
import type { PartDef } from '../../types/object'
import { CUT_PLANE, PenShapes } from './PenShapes'

const SEG = 28

interface Props {
  part: PartDef
  cutaway: boolean
  live: boolean
  compression?: number
}

/**
 * Renders procedural 3D geometry for all verified objects:
 * - Click Ballpoint Pen (Stage 1)
 * - Torch & Ceiling Fan (reused & adapted from RebuildIt, with cutaway support)
 */
export function PartShapes({ part, cutaway, live, compression = 0 }: Props) {
  if (part.shape.startsWith('pen_')) {
    return <PenShapes part={part} cutaway={cutaway} compression={compression} />
  }

  const preset = MATERIALS[part.material]
  const roughness = part.roughness ?? preset.roughness
  const metalness = part.metalness ?? preset.metalness
  const clip = cutaway && part.cuttable ? [CUT_PLANE] : []

  const mat = (
    <meshStandardMaterial
      color={part.color}
      roughness={roughness}
      metalness={metalness}
      clippingPlanes={clip}
    />
  )

  switch (part.shape) {
    // -------------------------------------------------------------- Torch
    case 'torch_casing': {
      const h = 1.92
      const outerR = 0.27
      const innerR = 0.22
      const wall = outerR - innerR
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[outerR, outerR, h, SEG, 1, true]} />
            <meshStandardMaterial
              color={part.color}
              roughness={0.38}
              metalness={0.2}
              transparent={!cutaway}
              opacity={cutaway ? 1 : 0.34}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          <mesh position={[0, -h / 2, 0]}>
            <cylinderGeometry args={[outerR, outerR, 0.05, SEG]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.3} clippingPlanes={clip} />
          </mesh>
          {cutaway && (
            <>
              <mesh position={[-(innerR + wall / 2), 0, 0]}>
                <planeGeometry args={[wall, h]} />
                <meshStandardMaterial color="#7cc4ff" roughness={0.4} side={DoubleSide} />
              </mesh>
              <mesh position={[innerR + wall / 2, 0, 0]}>
                <planeGeometry args={[wall, h]} />
                <meshStandardMaterial color="#7cc4ff" roughness={0.4} side={DoubleSide} />
              </mesh>
            </>
          )}
        </group>
      )
    }

    case 'torch_spring': {
      const turns = 7
      return (
        <group>
          {Array.from({ length: turns }, (_, i) => (
            <mesh
              key={i}
              position={[0, -0.09 + (i / (turns - 1)) * 0.18, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <torusGeometry args={[0.12, 0.018, 7, 20]} />
              {mat}
            </mesh>
          ))}
        </group>
      )
    }

    case 'torch_batteries':
      return (
        <group>
          {[-0.27, 0.27].map((y) => (
            <group key={y} position={[0, y, 0]}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.17, 0.17, 0.48, SEG]} />
                {mat}
              </mesh>
              <mesh position={[0, 0.19, 0]}>
                <cylinderGeometry args={[0.172, 0.172, 0.07, SEG]} />
                <meshStandardMaterial color="#2c3550" roughness={0.6} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0.265, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
                <meshStandardMaterial color="#cdd4de" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>
      )

    case 'torch_switch':
      return (
        <group>
          <RoundedBox args={[0.14, 0.22, 0.12]} radius={0.03} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color={part.color} roughness={0.5} metalness={0.1} />
          </RoundedBox>
          <mesh position={[0.05, live ? 0.04 : -0.04, 0]} castShadow>
            <boxGeometry args={[0.06, 0.08, 0.1]} />
            <meshStandardMaterial color="#2c3550" roughness={0.5} />
          </mesh>
        </group>
      )

    case 'torch_bulb':
      return (
        <group>
          <mesh position={[0, 0.05, 0]} castShadow>
            <sphereGeometry args={[0.12, 20, 16]} />
            <meshStandardMaterial
              color={part.color}
              roughness={0.08}
              metalness={0}
              transparent
              opacity={live ? 0.95 : 0.42}
              emissive={live ? '#ffe9a8' : '#000000'}
              emissiveIntensity={live ? 3.5 : 0}
            />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <torusGeometry args={[0.035, 0.009, 6, 12]} />
            <meshStandardMaterial
              color="#ffd36b"
              emissive={live ? '#fff0b8' : '#5a4a1e'}
              emissiveIntensity={live ? 4.5 : 0.3}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, -0.09, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.055, 0.12, 16]} />
            <meshStandardMaterial color="#b9a46a" metalness={0.85} roughness={0.35} />
          </mesh>
          {live && <pointLight position={[0, 0.15, 0]} intensity={4.5} distance={4.5} color="#ffeec2" />}
        </group>
      )

    case 'torch_reflector':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.3, 0.1, 0.28, SEG, 1, true]} />
            <meshStandardMaterial
              color={part.color}
              roughness={0.18}
              metalness={0.78}
              clippingPlanes={clip}
              side={DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.015, 8, SEG]} />
            <meshStandardMaterial color="#ffffff" metalness={0.9} roughness={0.15} clippingPlanes={clip} />
          </mesh>
        </group>
      )

    // -------------------------------------------------------------- Ceiling Fan
    case 'fan_canopy':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.25, 0.35, 0.25, SEG]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.335, 0.022, 10, SEG]} />
            <meshStandardMaterial color="#d7dae3" roughness={0.3} metalness={0.5} clippingPlanes={clip} />
          </mesh>
        </group>
      )

    case 'fan_downrod':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.05, 0.05, 1.0, 18]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.48, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.085, 0.09, 18]} />
            <meshStandardMaterial color="#7d8696" roughness={0.35} metalness={0.7} />
          </mesh>
        </group>
      )

    case 'fan_stator':
      return (
        <group>
          <mesh castShadow receiveShadow rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.12, 14, SEG]} />
            {mat}
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.19, 0.19, 0.26, SEG]} />
            <meshStandardMaterial color="#5c6472" roughness={0.6} metalness={0.5} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              rotation={[Math.PI / 2, 0, (i * Math.PI) / 3]}
              position={[Math.cos((i * Math.PI) / 3) * 0.3, 0, Math.sin((i * Math.PI) / 3) * 0.3]}
            >
              <torusGeometry args={[0.125, 0.015, 8, 14]} />
              <meshStandardMaterial color="#8d4f26" roughness={0.5} metalness={0.4} />
            </mesh>
          ))}
        </group>
      )

    case 'fan_rotor':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.5, 0.3, SEG, 1, true]} />
            <meshStandardMaterial
              color="#aeb6c4"
              roughness={0.32}
              metalness={0.5}
              side={DoubleSide}
              clippingPlanes={clip}
            />
          </mesh>
          <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.45, 0.04, SEG]} />
            <meshStandardMaterial color="#8d96a5" roughness={0.3} metalness={0.6} clippingPlanes={clip} />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.5, 0.02, 10, SEG]} />
            <meshStandardMaterial color="#cdd4de" roughness={0.25} metalness={0.7} clippingPlanes={clip} />
          </mesh>
        </group>
      )

    case 'fan_capacitor':
      return (
        <group>
          <RoundedBox args={[0.18, 0.3, 0.12]} radius={0.035} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color={part.color} roughness={0.5} metalness={0.1} />
          </RoundedBox>
          {[-0.05, 0.05].map((x) => (
            <mesh key={x} position={[x, -0.19, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
              <meshStandardMaterial color="#555b66" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>
      )

    case 'fan_blades':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.05, SEG]} />
            <meshStandardMaterial color="#d7dae3" roughness={0.3} metalness={0.4} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
              <mesh position={[0.26, 0, 0]} castShadow>
                <boxGeometry args={[0.34, 0.03, 0.11]} />
                <meshStandardMaterial color="#d7dae3" roughness={0.3} metalness={0.4} />
              </mesh>
              <group position={[0.82, -0.01, 0]} rotation={[-0.19, 0, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.78, 0.022, 0.26]} />
                  {mat}
                </mesh>
              </group>
            </group>
          ))}
        </group>
      )
  }

  return null
}
