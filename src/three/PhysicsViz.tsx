import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, Group, Quaternion, Vector3 } from 'three'
import type { PhysicsViz as VizDef, Vec3 } from '../types/object'
import { machine } from '../lib/machine'

const UP = new Vector3(0, 1, 0)

function ForceArrow({
  at,
  dir,
  color = '#34d399',
  scale = 1,
}: {
  at: Vec3
  dir: Vec3
  color?: string
  scale?: number
}) {
  const gRef = useRef<Group>(null!)
  const quat = useMemo(() => {
    const d = new Vector3(...dir).normalize()
    return new Quaternion().setFromUnitVectors(UP, d)
  }, [dir])
  const c = useMemo(() => new Color(color), [color])

  useFrame(() => {
    if (gRef.current) {
      gRef.current.position.y = Math.sin(machine.t * 3.5) * 0.06
    }
  })

  return (
    <group position={at} quaternion={quat} scale={scale}>
      <group ref={gRef}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 0.36, 12]} />
          <meshBasicMaterial color={c} transparent opacity={0.92} depthTest={false} />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <coneGeometry args={[0.08, 0.17, 16]} />
          <meshBasicMaterial color={c} transparent opacity={0.96} depthTest={false} />
        </mesh>
      </group>
    </group>
  )
}

function SpinArrow({
  at,
  axis,
  radius = 0.45,
  color = '#f59e0b',
}: Extract<VizDef, { kind: 'spin' }>) {
  const gRef = useRef<Group>(null!)
  const rot: Vec3 =
    axis === 'y' ? [-Math.PI / 2, 0, 0] : axis === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0]

  useFrame(() => {
    if (gRef.current) gRef.current.rotation.z = machine.t * 1.4
  })

  return (
    <group position={at} rotation={rot}>
      <group ref={gRef}>
        <mesh>
          <torusGeometry args={[radius, 0.024, 8, 48, Math.PI * 1.4]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.88}
            depthTest={false}
            blending={AdditiveBlending}
          />
        </mesh>
        <mesh
          position={[Math.cos(Math.PI * 1.4) * radius, Math.sin(Math.PI * 1.4) * radius, 0]}
          rotation={[0, 0, Math.PI * 1.4]}
        >
          <coneGeometry args={[0.075, 0.2, 14]} />
          <meshBasicMaterial color={color} transparent opacity={0.95} depthTest={false} />
        </mesh>
      </group>
    </group>
  )
}

export function PhysicsViz({ viz }: { viz?: VizDef }) {
  if (!viz) return null
  if (viz.kind === 'force') {
    return (
      <>
        {viz.arrows.map((a, i) => (
          <ForceArrow key={i} {...a} />
        ))}
      </>
    )
  }
  if (viz.kind === 'spin') {
    return <SpinArrow {...viz} />
  }
  return null
}
