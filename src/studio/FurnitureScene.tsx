import { OrbitControls } from '@react-three/drei/core/OrbitControls.js'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from 'react'
import { Box3, Group, Mesh, OrthographicCamera, Spherical, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, createAssemblyCycle, finishes, heroTiming, materials, studioTiming, type Dimensions, type Finish, type FurnitureModel, type FurniturePart, type Material } from './model'

export type ViewMode = 'cycle' | 'assembled' | 'exploded'
export type CameraAction = 'left' | 'right' | 'in' | 'out' | 'reset'
export interface SceneProps {
  model: FurnitureModel
  dimensions: Dimensions
  material: Material
  finish: Finish
  active: boolean
  playing: boolean
  mode: ViewMode
  restart: number
  cameraCommand?: { action: CameraAction; serial: number }
  presentation?: boolean
  leader?: RefObject<SVGLineElement | null>
  onPhase: (phase: string) => void
  onUnavailable: () => void
}

export function modelCorners(parts: readonly FurniturePart[]) {
  const corners: Vector3[] = []
  for (const part of parts) {
    for (const position of [part.assembled, part.exploded]) {
      for (const piece of [{ size: part.size, offset: [0, 0, 0] as const }, ...part.children ?? []]) {
        const center = add(position, piece.offset)
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
          corners.push(new Vector3(
            center[0] + x * piece.size[0] / 2,
            center[1] + y * piece.size[1] / 2,
            center[2] + z * piece.size[2] / 2,
          ))
        }
      }
    }
  }
  return corners
}

function projectedExtents(corners: Vector3[], view: OrthographicCamera, target: Vector3) {
  const right = new Vector3().setFromMatrixColumn(view.matrixWorld, 0)
  const up = new Vector3().setFromMatrixColumn(view.matrixWorld, 1)
  const point = new Vector3()
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const corner of corners) {
    point.copy(corner).sub(target)
    const x = point.dot(right), y = point.dot(up)
    minX = Math.min(minX, x); maxX = Math.max(maxX, x)
    minY = Math.min(minY, y); maxY = Math.max(maxY, y)
  }
  return { minX, maxX, minY, maxY, right, up }
}

function CameraRig({ corners, command, presentation, onUnavailable }: {
  corners: Vector3[]
  command: SceneProps['cameraCommand']
  presentation: SceneProps['presentation']
  onUnavailable: SceneProps['onUnavailable']
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera, size, invalidate, gl } = useThree()
  const view = camera as OrthographicCamera
  const fit = useRef(1)
  const target = useRef(new Vector3())
  const applied = useRef<SceneProps['cameraCommand']>(undefined)
  const fitting = useRef(false)

  useEffect(() => {
    const element = gl.domElement
    const lost = (event: Event) => { event.preventDefault(); onUnavailable() }
    element.addEventListener('webglcontextlost', lost)
    return () => element.removeEventListener('webglcontextlost', lost)
  }, [gl, onUnavailable])

  function fitView(multiplier: number) {
    view.updateMatrixWorld()
    const bounds = projectedExtents(corners, view, target.current)
    const frame = presentation ? .87 : .80
    const horizontal = Math.max(-bounds.minX, bounds.maxX)
    const vertical = Math.max(-bounds.minY, bounds.maxY)
    fit.current = frame * Math.min(size.width / (2 * horizontal), size.height / (2 * vertical))
    view.zoom = fit.current * multiplier
    view.updateProjectionMatrix()
    if (controls.current) {
      controls.current.minZoom = fit.current * .62
      controls.current.maxZoom = fit.current * 2.4
    }
    invalidate()
  }

  useLayoutEffect(() => {
    const orbit = controls.current
    fitting.current = true
    const reset = () => {
      new Box3().setFromPoints(corners).getCenter(target.current)
      const direction = presentation ? new Vector3(3.3, 1.9, 6.5) : new Vector3(3.8, 2.1, 6.4)
      view.position.copy(target.current).add(direction)
      view.lookAt(target.current)
      view.updateMatrixWorld()
      const { minX, maxX, minY, maxY, right, up } = projectedExtents(corners, view, target.current)
      target.current.addScaledVector(right, (minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2)
      view.position.copy(target.current).add(direction)
      view.lookAt(target.current)
      orbit?.target.copy(target.current)
      fitView(1)
    }
    const firstFit = applied.current === undefined
    const newCommand = command !== applied.current
    applied.current = command
    if (firstFit || newCommand && command?.action === 'reset') {
      reset()
    } else {
      let multiplier = view.zoom / fit.current
      if (newCommand && command) {
        if (command.action === 'in' || command.action === 'out') {
          multiplier = Math.min(2.4, Math.max(.62, multiplier * (command.action === 'in' ? 1.22 : 1 / 1.22)))
        } else {
          const coordinate = new Spherical().setFromVector3(view.position.clone().sub(target.current))
          coordinate.theta += command.action === 'left' ? -Math.PI / 8 : Math.PI / 8
          view.position.copy(target.current).add(new Vector3().setFromSpherical(coordinate))
          view.lookAt(target.current)
        }
      }
      fitView(multiplier)
    }
    orbit?.update()
    fitting.current = false
  }, [command, corners, presentation, size, view]) // fitView uses the current camera, bounds and viewport.

  if (presentation) return null
  return <OrbitControls ref={controls} enablePan={false} enableDamping={false} minPolarAngle={.07}
    maxPolarAngle={Math.PI * .92} onChange={() => {
      if (!fitting.current) fitView(view.zoom / fit.current)
    }} />
}

type Piece = Pick<FurniturePart, 'size' | 'surface' | 'shape'>

function Panel({ piece, material, finish, position }: {
  piece: Piece; material: Material; finish: Finish; position?: [number, number, number]
}) {
  const { size, shape, surface } = piece
  // One small bevel keeps the board silhouette crisp while catching light along exposed edges.
  const geometry = useMemo(() => shape === 'cylinder' ? null : new RoundedBoxGeometry(...size, 1, .0016), [shape, size])
  useEffect(() => () => geometry?.dispose(), [geometry])
  return <mesh position={position} rotation={shape === 'cylinder' ? [0, 0, Math.PI / 2] : undefined}>
    {geometry ? <primitive object={geometry} attach="geometry" /> : <cylinderGeometry args={[size[1] / 2, size[1] / 2, size[0], 12]} />}
    <meshStandardMaterial color={surface === 'hardware' ? '#2c3441' : materials[material][surface]}
      roughness={surface === 'hardware' ? .37 : finishes[finish]} metalness={surface === 'hardware' ? .46 : .015} />
  </mesh>
}

function AnimatedFurniture({ parts, dimensions, material, finish, active, playing, mode, restart, presentation, leader, onPhase }:
  SceneProps & { parts: FurniturePart[] }) {
  const cycle = useMemo(() => createAssemblyCycle(parts, presentation ? heroTiming : studioTiming), [parts, presentation])
  const shadow = useRef<Mesh>(null)
  const meshes = useRef(new Map<string, Group>())
  const elapsed = useRef(0)
  const lastFrame = useRef<number | null>(null)
  const phase = useRef('')
  const camera = useThree(state => state.camera)
  const invalidate = useThree(state => state.invalidate)
  const anchor = useMemo(() => new Vector3(), [])
  const running = active && playing && mode === 'cycle'

  useLayoutEffect(() => { elapsed.current = 0; phase.current = '' }, [restart, cycle])
  useLayoutEffect(() => { lastFrame.current = null; invalidate() }, [invalidate, parts, running, restart, mode, material, finish])

  useFrame(() => {
    const now = performance.now()
    if (running && lastFrame.current !== null) elapsed.current = (elapsed.current + (now - lastFrame.current) / 1000) % cycle.duration
    lastFrame.current = running ? now : null
    const frame = mode === 'cycle' ? cycle.at(elapsed.current) : {
      phase: mode === 'exploded' ? 'Exploded' : 'Assembled', progress: mode === 'exploded' ? 1 : 0,
    }
    if (shadow.current) shadow.current.visible = frame.progress < .72
    parts.forEach((part, index) => meshes.current.get(part.id)?.position.set(...cycle.position(part, index, frame.progress)))
    if (leader?.current) {
      const top = meshes.current.get('top')
      if (top) {
        anchor.copy(top.position).project(camera)
        leader.current.setAttribute('x2', String((anchor.x + 1) * 50))
        leader.current.setAttribute('y2', String((1 - anchor.y) * 50))
      }
    }
    if (phase.current !== frame.phase) {
      phase.current = frame.phase
      onPhase(frame.phase)
    }
    if (running) invalidate()
  })

  return <>
    <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, -dimensions.height / 2000 - .003, 0]}>
      <planeGeometry args={[dimensions.width / 720, dimensions.depth / 430]} />
      <shaderMaterial transparent depthWrite={false}
        vertexShader={`varying vec2 uvPoint;
          void main(){ uvPoint = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`varying vec2 uvPoint;
          void main(){ float shade = 1.0 - smoothstep(0.1, 1.0, length(uvPoint * 2.0 - 1.0));
          gl_FragColor = vec4(0.018, 0.054, 0.15, shade * 0.52); }`} />
    </mesh>
    {parts.map(part => <group key={part.id} name={part.id} ref={object => {
      if (object) meshes.current.set(part.id, object)
      else meshes.current.delete(part.id)
    }}>
      <Panel piece={part} material={material} finish={finish} />
      {part.children?.map(piece => <Panel key={piece.id} piece={piece} position={[...piece.offset]} material={material} finish={finish} />)}
    </group>)}
  </>
}

export default function FurnitureScene(props: SceneProps) {
  const parts = useMemo(() => props.model.createParts(props.dimensions), [props.model, props.dimensions])
  const corners = useMemo(() => modelCorners(parts), [parts])
  const floor = corners.reduce((bottom, corner) => Math.min(bottom, corner.y), 0) - .008
  return <Canvas orthographic camera={{ position: [3.8, 2.1, 6.4], near: .1, far: 50 }}
    dpr={[1, 1.5]} frameloop="demand" gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}>
    <hemisphereLight args={['#f6faff', '#7795c3', 1.35]} />
    <directionalLight position={[-3, 5, 5]} intensity={2.35} />
    <directionalLight position={[4, 2, -3]} intensity={.85} color="#b9cbf4" />
    <gridHelper args={[7, 28, '#7399d4', '#335b98']} position={[0, floor, 0]} />
    <CameraRig key={`${props.dimensions.width}/${props.dimensions.height}/${props.dimensions.depth}`}
      corners={corners} command={props.cameraCommand} presentation={props.presentation} onUnavailable={props.onUnavailable} />
    <AnimatedFurniture {...props} parts={parts} />
  </Canvas>
}
