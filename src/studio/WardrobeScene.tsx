import { OrbitControls } from '@react-three/drei/core/OrbitControls.js'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react'
import { Group, OrthographicCamera, Spherical, Vector3 } from 'three'
import { createAssemblyCycle, finishes, materials, positionAt, wardrobe, type Dimensions, type Finish, type FurnitureModel, type Material } from './model'

export type ViewMode = 'cycle' | 'assembled' | 'exploded'
export type CameraAction = 'left' | 'right' | 'in' | 'out' | 'reset'
export interface SceneProps {
  dimensions: Dimensions
  material: Material
  finish: Finish
  active: boolean
  playing: boolean
  mode: ViewMode
  restart: number
  cameraCommand: { action: CameraAction; serial: number }
  onPhase: (phase: string) => void
  onUnavailable: () => void
}

function CameraRig({ command, onUnavailable }: { command: SceneProps['cameraCommand']; onUnavailable: SceneProps['onUnavailable'] }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera, size, invalidate, gl } = useThree()
  const view = camera as OrthographicCamera
  const defaultZoom = Math.min(size.height / 3.2, size.width / 3.1)
  const zoomBasis = useRef(0)

  useEffect(() => {
    const element = gl.domElement
    const lost = (event: Event) => { event.preventDefault(); onUnavailable() }
    element.addEventListener('webglcontextlost', lost)
    return () => element.removeEventListener('webglcontextlost', lost)
  }, [gl, onUnavailable])

  useLayoutEffect(() => {
    view.zoom = zoomBasis.current ? view.zoom * defaultZoom / zoomBasis.current : defaultZoom
    zoomBasis.current = defaultZoom
    view.updateProjectionMatrix()
    invalidate()
  }, [defaultZoom, invalidate, view])

  useLayoutEffect(() => {
    const orbit = controls.current!
    const zoom = zoomBasis.current
    if (command.action === 'reset') {
      view.position.set(3.8, 2.1, 6.4)
      orbit.target.set(0, 0, .12)
      view.zoom = zoom
    } else if (command.action === 'in' || command.action === 'out') {
      view.zoom = Math.min(zoom * 2.4, Math.max(zoom * .62, view.zoom * (command.action === 'in' ? 1.22 : 1 / 1.22)))
    } else {
      const coordinate = new Spherical().setFromVector3(view.position.clone().sub(orbit.target))
      coordinate.theta += command.action === 'left' ? -Math.PI / 8 : Math.PI / 8
      view.position.copy(orbit.target).add(new Vector3().setFromSpherical(coordinate))
    }
    view.updateProjectionMatrix()
    orbit.update()
    invalidate()
  }, [command, invalidate, view])

  return <OrbitControls ref={controls} enablePan={false} enableDamping={false}
    minPolarAngle={.07} maxPolarAngle={Math.PI * .92} minZoom={defaultZoom * .62} maxZoom={defaultZoom * 2.4} />
}

type AnimationProps = Pick<SceneProps, 'dimensions' | 'material' | 'finish' | 'active' | 'playing' | 'mode' | 'restart' | 'onPhase'>

function AnimatedFurniture({ model, dimensions, material, finish, active, playing, mode, restart, onPhase }: AnimationProps & { model: FurnitureModel }) {
  const parts = useMemo(() => model.createParts(dimensions), [model, dimensions])
  const cycle = useMemo(() => createAssemblyCycle(parts), [parts])
  const meshes = useRef(new Map<string, Group>())
  const elapsed = useRef(0)
  const phase = useRef('')
  const invalidate = useThree(state => state.invalidate)
  const scale = 1.85 / Math.max(dimensions.width / 1000, dimensions.height / 1000, dimensions.depth / 1000)
  const running = active && playing && mode === 'cycle'

  useLayoutEffect(() => { elapsed.current = 0 }, [restart])
  useLayoutEffect(() => { invalidate() }, [invalidate, parts, running, restart, mode, material, finish])

  useFrame((_, delta) => {
    const frame = mode === 'cycle' ? cycle.at(elapsed.current) : {
      phase: mode === 'exploded' ? 'Exploded' : 'Assembled', progress: mode === 'exploded' ? Infinity : 0,
    }
    parts.forEach((part, index) => meshes.current.get(part.id)?.position.set(...positionAt(part, index, frame.progress)))
    if (phase.current !== frame.phase) {
      phase.current = frame.phase
      onPhase(frame.phase)
    }
    if (running) {
      // Demand rendering sleeps when inactive. Cap the first delta after waking rather than jumping ahead.
      elapsed.current = (elapsed.current + Math.min(.05, delta)) % cycle.duration
      invalidate()
    }
  })

  return <group scale={scale}>
    {parts.map(part => <group key={part.id} name={part.id} ref={object => {
      if (object) meshes.current.set(part.id, object)
      else meshes.current.delete(part.id)
    }}>
      <mesh rotation={part.rotation ? [...part.rotation] : undefined}>
        {part.shape === 'cylinder' ? <cylinderGeometry args={[part.size[1] / 2, part.size[1] / 2, part.size[0], 18]} /> : <boxGeometry args={[...part.size]} />}
        <meshStandardMaterial color={part.surface === 'hardware' ? '#2c3441' : materials[material][part.surface]}
          roughness={part.surface === 'hardware' ? .37 : finishes[finish]} metalness={part.surface === 'hardware' ? .46 : .02} />
      </mesh>
    </group>)}
  </group>
}

export default function WardrobeScene(props: SceneProps) {
  return <Canvas orthographic camera={{ position: [3.8, 2.1, 6.4], near: .1, far: 50 }}
    dpr={[1, 1.65]} frameloop="demand" gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}>
    <hemisphereLight args={['#eaf1ff', '#516995', 1.1]} />
    <directionalLight position={[-3, 5, 5]} intensity={2.7} />
    <directionalLight position={[4, 2, -3]} intensity={.8} color="#a8bceb" />
    <gridHelper args={[7, 28, '#6c9df0', '#3a67b0']} position={[0, -1.47, 0]} />
    <CameraRig command={props.cameraCommand} onUnavailable={props.onUnavailable} />
    <AnimatedFurniture {...props} model={wardrobe} />
  </Canvas>
}
