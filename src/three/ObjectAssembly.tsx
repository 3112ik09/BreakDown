import { useFrame } from '@react-three/fiber'
import type { ObjectDef } from '../types/object'
import { useAppStore } from '../store/useAppStore'
import { stepMachine } from '../lib/machine'
import { PartMesh } from './PartMesh'
import { PhysicsViz } from './PhysicsViz'

export function ObjectAssembly({ object }: { object: ObjectDef }) {
  const working = useAppStore((s) => s.working)
  const speed = useAppStore((s) => s.speed)
  const workStep = useAppStore((s) => s.workStep)

  useFrame((_, dt) => {
    stepMachine(dt, working, speed)
  })

  return (
    <group position={object.layout.offset}>
      {object.parts.map((part, i) => (
        <PartMesh key={part.id} part={part} index={i} />
      ))}
      {working && <PhysicsViz viz={object.cycle[workStep]?.viz} />}
    </group>
  )
}
