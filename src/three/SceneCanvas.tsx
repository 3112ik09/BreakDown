import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Spherical, Vector3 } from 'three'
import { useActiveObject, useAppStore } from '../store/useAppStore'
import { damp } from '../lib/spring'
import { ObjectAssembly } from './ObjectAssembly'

function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null!)
  const { camera } = useThree()
  const object = useActiveObject()
  const viewMode = useAppStore((s) => s.viewMode)
  const working = useAppStore((s) => s.working)
  const selectedPartId = useAppStore((s) => s.selectedPartId)

  const recentreUntil = useRef(0)
  const distRef = useRef(5.4)
  const lookRef = useRef(new Vector3(0, 0.05, 0))
  const sph = useMemo(() => new Spherical(), [])
  const tmpTarget = useMemo(() => new Vector3(), [])
  const tmpFocus = useMemo(() => new Vector3(), [])

  useEffect(() => {
    recentreUntil.current = performance.now() + 850
  }, [viewMode, working, object.id])

  useFrame((_, dt) => {
    const c = controlsRef.current
    if (!c) return

    const view = working ? object.layout.working : object.layout[viewMode]
    tmpTarget.set(0, view.y, 0)

    const focusPart = selectedPartId ? object.parts.find((p) => p.id === selectedPartId) : null
    const want = focusPart
      ? tmpFocus
          .set(
            focusPart.position[0] + object.layout.offset[0],
            focusPart.position[1] + object.layout.offset[1],
            focusPart.position[2] + object.layout.offset[2],
          )
          .lerp(tmpTarget, 0.45)
      : tmpTarget

    lookRef.current.x = damp(lookRef.current.x, want.x, 3.2, dt)
    lookRef.current.y = damp(lookRef.current.y, want.y, 3.2, dt)
    lookRef.current.z = damp(lookRef.current.z, want.z, 3.2, dt)
    c.target.copy(lookRef.current)

    const r = camera.position.distanceTo(c.target)
    distRef.current = damp(distRef.current, view.dist, 2.4, dt)
    if (Math.abs(r - distRef.current) > 0.02) {
      camera.position
        .sub(c.target)
        .multiplyScalar(distRef.current / Math.max(r, 0.001))
        .add(c.target)
    }

    if (performance.now() < recentreUntil.current) {
      sph.setFromVector3(camera.position.clone().sub(c.target))
      sph.theta = damp(sph.theta, view.theta, 3.8, dt)
      sph.phi = damp(sph.phi, view.phi, 3.8, dt)
      camera.position.setFromSpherical(sph).add(c.target)
    }

    c.update()
  })

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={0.8}
      minDistance={2.8}
      maxDistance={10}
      minPolarAngle={0.35}
      maxPolarAngle={2.45}
      autoRotate={viewMode === 'assembled' && !selectedPartId && !working}
      autoRotateSpeed={0.55}
      makeDefault
    />
  )
}

export function SceneCanvas() {
  const object = useActiveObject()
  const selectPart = useAppStore((s) => s.selectPart)
  const interruptVoice = useAppStore((s) => s.interruptVoice)

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [1.8, 1.0, 6.8], fov: 46, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        localClippingEnabled: true,
        powerPreference: 'high-performance',
      }}
      onPointerDown={() => interruptVoice()}
      onPointerMissed={() => selectPart(null)}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={['#0b1026']} />
      <fog attach="fog" args={['#0b1026', 11, 24]} />

      <hemisphereLight args={['#a5c8ff', '#131d3b', 0.65]} />
      <directionalLight
        position={[3.5, 5.5, 3.5]}
        intensity={2.0}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 2, -2.5]} intensity={0.7} color="#38bdf8" />
      <directionalLight position={[0, -3, 2.5]} intensity={0.4} color="#f59e0b" />

      {/* 100% local procedural studio reflections — zero external CDN HDRI downloads */}
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 5, 2]}
          scale={[6, 2, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          color="#e0f2fe"
        />
        <Lightformer
          form="circle"
          intensity={1.5}
          position={[-5, 2, 2]}
          scale={3}
          color="#38bdf8"
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          position={[5, -1, -2]}
          scale={[4, 4, 1]}
          color="#fbbf24"
        />
      </Environment>

      <ObjectAssembly object={object} />

      <ContactShadows
        position={[0, -2.15, 0]}
        opacity={0.48}
        scale={7}
        blur={2.4}
        far={4}
        resolution={512}
        color="#020617"
      />

      <CameraRig />
    </Canvas>
  )
}
