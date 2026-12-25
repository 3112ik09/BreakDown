import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, Group, Vector3 } from 'three'
import type { PartDef } from '../types/object'
import { useAppStore } from '../store/useAppStore'
import { Spring3 } from '../lib/spring'
import { machine } from '../lib/machine'
import { playClick } from '../lib/audio'
import { PartShapes } from './shapes/PartShapes'

interface Props {
  part: PartDef
  index: number
}

export function PartMesh({ part, index }: Props) {
  const groupRef = useRef<Group>(null!)
  const objectId = useAppStore((s) => s.objectId)
  const viewMode = useAppStore((s) => s.viewMode)
  const selectedPartId = useAppStore((s) => s.selectedPartId)
  const working = useAppStore((s) => s.working)
  const workStep = useAppStore((s) => s.workStep)
  const removedPartIds = useAppStore((s) => s.removedPartIds)
  const selectPart = useAppStore((s) => s.selectPart)
  const interruptVoice = useAppStore((s) => s.interruptVoice)

  const isSelected = selectedPartId === part.id
  const isRemoved = removedPartIds.includes(part.id)
  const springRemoved = removedPartIds.includes('spring')
  const camRemoved = removedPartIds.includes('cam')
  const switchRemoved = removedPartIds.includes('switch')
  const capacitorRemoved = removedPartIds.includes('capacitor')

  const [springCompression, setSpringCompression] = useState(0)
  const spinRef = useRef(0)

  const springRef = useRef<Spring3 | null>(null)
  if (!springRef.current) {
    springRef.current = new Spring3(part.position, { stiffness: 120, damping: 0.76 })
  }

  const restTarget = useMemo(() => {
    const base = new Vector3(...part.position)
    if (viewMode === 'exploded') {
      base.add(new Vector3(...part.explodeOffset))
    }
    return base
  }, [part.position, part.explodeOffset, viewMode])

  useEffect(() => {
    const delay = viewMode === 'exploded' ? index * 45 : 0
    const id = window.setTimeout(() => {
      springRef.current?.target.copy(restTarget)
    }, delay)
    return () => window.clearTimeout(id)
  }, [restTarget, viewMode, index])

  // Is the object's electrical/mechanical output currently active?
  const torchLit = objectId === 'torch' && working && !switchRemoved && !springRemoved
  const fanSpinning = objectId === 'ceiling_fan' && working && !capacitorRemoved
  const fanHumming = objectId === 'ceiling_fan' && working && capacitorRemoved

  useFrame((_, dt) => {
    const g = groupRef.current
    const sp = springRef.current
    if (!g || !sp) return

    sp.step(dt)
    g.position.copy(sp.current)

    const [rx, ry, rz] = part.rotation ?? [0, 0, 0]
    g.rotation.set(rx, ry, rz)

    // --- Ballpoint Pen working & fault physics ---
    if (objectId === 'ballpoint_pen') {
      let stroke = 0
      if (working) {
        const cycle = (machine.t * 0.45) % 1
        if (springRemoved) stroke = 1
        else if (camRemoved) stroke = Math.max(0, Math.sin(cycle * Math.PI * 2)) * 0.65
        else if (cycle < 0.25) stroke = cycle / 0.25
        else if (cycle < 0.65) stroke = 0.78
        else if (cycle < 0.8) stroke = 0.78 + ((cycle - 0.65) / 0.15) * 0.22
        else stroke = Math.max(0, 1 - (cycle - 0.8) / 0.2)
      } else if (springRemoved) {
        stroke = 0.85
      }

      if (part.id === 'clicker') g.position.y -= stroke * 0.22
      else if (part.id === 'cam') {
        g.position.y -= stroke * 0.22
        g.rotation.y += working ? machine.t * 0.8 : workStep * 0.55
      } else if (part.id === 'refill') g.position.y -= stroke * 0.28
      else if (part.id === 'spring') {
        g.position.y -= stroke * 0.1
        if (Math.abs(stroke - springCompression) > 0.04) setSpringCompression(stroke)
      }
    }

    // --- Ceiling Fan spinning & capacitor-removed humming jitter ---
    if (part.spinAxis) {
      if (fanSpinning) {
        spinRef.current += dt * machine.speed * 7.5
        g.rotation[part.spinAxis] += spinRef.current
      } else if (fanHumming) {
        // Without capacitor: hums/jitters back and forth without ever starting!
        g.rotation[part.spinAxis] += Math.sin(machine.t * 36) * 0.055
      }
    }

    if (isSelected) {
      g.position.y += Math.sin(performance.now() / 340) * 0.025
    }
  })

  if (isRemoved) return null

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    playClick()
    interruptVoice()
    selectPart(isSelected ? null : part.id)
  }

  return (
    <group ref={groupRef} name={part.id} onClick={onClick}>
      <PartShapes
        part={part}
        cutaway={viewMode === 'cutaway'}
        live={torchLit || fanSpinning}
        compression={springCompression}
      />
      {isSelected && (
        <mesh raycast={() => null} scale={[1.15, 1.04, 1.15]}>
          <sphereGeometry args={[0.32, 18, 14]} />
          <meshBasicMaterial
            color="#00e5ff"
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  )
}
