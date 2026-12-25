import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, Color, Group, Points, Quaternion, Vector3 } from 'three'
import type { PhysicsViz as VizDef, Vec3 } from '../types/object'
import { machine } from '../lib/machine'

const UP = new Vector3(0, 1, 0)

function CurrentFlow({
  path,
  color = '#00e5ff',
}: Extract<VizDef, { kind: 'current' }>) {
  const ptsRef = useRef<Points>(null!)
  const N = 14

  const { nodes, lengths, total } = useMemo(() => {
    const nodes = path.map((p) => new Vector3(...p))
    const lengths: number[] = []
    let total = 0
    for (let i = 0; i < nodes.length - 1; i++) {
      const d = nodes[i].distanceTo(nodes[i + 1])
      lengths.push(d)
      total += d
    }
    return { nodes, lengths, total }
  }, [path])

  const positions = useMemo(() => new Float32Array(N * 3), [])
  const at = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const obj = ptsRef.current
    if (!obj || lengths.length === 0) return
    const attr = obj.geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < N; i++) {
      const u = (machine.t * 0.45 + i / N) % 1
      let d = u * total
      for (let j = 0; j < lengths.length; j++) {
        if (d <= lengths[j] || j === lengths.length - 1) {
          const k = lengths[j] > 0 ? Math.min(1, d / lengths[j]) : 0
          at.copy(nodes[j]).lerp(nodes[j + 1], k)
          break
        }
        d -= lengths[j]
      }
      arr[i * 3] = at.x
      arr[i * 3 + 1] = at.y
      arr[i * 3 + 2] = at.z
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={ptsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.1}
        color={color}
        transparent
        opacity={0.92}
        depthTest={false}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  )
}

function FieldRings({
  at,
  radius = 0.55,
  color = '#ffb547',
  spin,
}: Extract<VizDef, { kind: 'field' }>) {
  const gRef = useRef<Group>(null!)
  const rings = [0, 1, 2]

  useFrame(() => {
    const grp = gRef.current
    if (!grp) return
    if (spin) grp.rotation.y = machine.t * 1.6
    grp.children.forEach((child, i) => {
      const phase = (machine.t * 0.55 + i / rings.length) % 1
      child.scale.setScalar(0.35 + phase * 0.9)
    })
  })

  return (
    <group ref={gRef} position={at}>
      {rings.map((i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius, 0.02, 8, 40]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.45}
            depthTest={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  )
}

function ForceArrow({
  at,
  dir,
  color = '#5ee6b0',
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
    if (gRef.current) gRef.current.position.y = Math.sin(machine.t * 3.5) * 0.05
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
  color = '#00e5ff',
}: Extract<VizDef, { kind: 'spin' }>) {
  const gRef = useRef<Group>(null!)
  const rot: Vec3 =
    axis === 'y' ? [-Math.PI / 2, 0, 0] : axis === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0]

  useFrame(() => {
    if (gRef.current) gRef.current.rotation.z = machine.t * 1.3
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
  if (viz.kind === 'current') return <CurrentFlow {...viz} />
  if (viz.kind === 'field') return <FieldRings {...viz} />
  if (viz.kind === 'spin') return <SpinArrow {...viz} />
  return (
    <>
      {viz.arrows.map((a, i) => (
        <ForceArrow key={i} {...a} />
      ))}
    </>
  )
}
