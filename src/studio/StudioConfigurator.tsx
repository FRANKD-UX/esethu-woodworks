import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { SectionLabel, TechnicalIcon, WhatsAppButton } from '../components'
import { asset, categories } from '../content'
import { dimensionFields, finishes, materials, readDimensions, wardrobe, type Dimensions, type Finish, type Material } from './model'
import type { CameraAction, ViewMode } from './WardrobeScene'

const WardrobeScene = lazy(() => import('./WardrobeScene'))
const defaultValues = {
  width: String(wardrobe.defaults.width), height: String(wardrobe.defaults.height), depth: String(wardrobe.defaults.depth),
}
const defaultMaterial: Material = 'Painted board'
const defaultFinish: Finish = 'Matte'
type Category = typeof categories[number]

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

function DimensionOverlay({ dimensions }: { dimensions: Dimensions }) {
  return <div className="dimension-overlay" role="img" aria-label={`Approximate dimensions: ${dimensions.width} millimetres wide, ${dimensions.height} millimetres high and ${dimensions.depth} millimetres deep`}>
    <div className="dimension-height" aria-hidden="true"><span>H / {dimensions.height} mm</span></div>
    <div className="dimension-width" aria-hidden="true"><span>W / {dimensions.width} mm</span></div>
    <span className="dimension-depth" aria-hidden="true">D / {dimensions.depth} mm</span>
  </div>
}

function TechnicalFigure({ category, exploded }: { category: Category; exploded: boolean }) {
  const view = exploded ? 'exploded' : 'assembled'
  return <img className="studio-illustration" src={asset(`furniture/${category.id}-${view}-blue.svg`)} alt={`${category.concept}, ${view} blueprint illustration`} width="720" height="610" />
}

export function StudioConfigurator() {
  const stage = useRef<HTMLElement>(null)
  const [category, setCategory] = useState<Category>(categories[0])
  const [onScreen, setOnScreen] = useState(false)
  const [seen, setSeen] = useState(false)
  const [tabVisible, setTabVisible] = useState(!document.hidden)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [availability, setAvailability] = useState<'pending' | 'available' | 'fallback'>('pending')
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [mode, setMode] = useState<ViewMode>('cycle')
  const [phase, setPhase] = useState('Assembled')
  const [restart, setRestart] = useState(0)
  const [camera, setCamera] = useState<{ action: CameraAction; serial: number }>({ action: 'reset', serial: 0 })
  const [material, setMaterial] = useState<Material>(defaultMaterial)
  const [finish, setFinish] = useState<Finish>(defaultFinish)
  const [draft, setDraft] = useState(defaultValues)
  const [dimensions, setDimensions] = useState(wardrobe.defaults)
  const [showDimensions, setShowDimensions] = useState(true)
  const [staticExploded, setStaticExploded] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      setOnScreen(entry.isIntersecting)
      if (entry.isIntersecting) setSeen(true)
    }, { threshold: 0.05 })
    io.observe(stage.current!)
    const visibility = () => setTabVisible(!document.hidden)
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => setReduced(query.matches)
    document.addEventListener('visibilitychange', visibility)
    query.addEventListener('change', motion)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      query.removeEventListener('change', motion)
    }
  }, [])

  const isWardrobe = category.id === 'wardrobe'
  useEffect(() => {
    if (!seen || !isWardrobe || availability !== 'pending') return
    let context: WebGL2RenderingContext | null = null
    try { context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: false }) } catch { /* Static illustration remains available. */ }
    setAvailability(context ? 'available' : 'fallback')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [seen, isWardrobe, availability])

  const onUnavailable = useCallback(() => { setReady(false); setAvailability('fallback') }, [])
  const onPhase = useCallback((value: string) => { setReady(true); setPhase(value) }, [])
  const sceneEnabled = isWardrobe && availability === 'available'
  const interactive = sceneEnabled && ready
  const liveMode = mode === 'cycle' && reduced ? 'assembled' : mode
  const isExploded = interactive ? liveMode === 'exploded' : staticExploded
  const nextDimensions = readDimensions(draft)
  const cameraAction = (action: CameraAction) => setCamera(current => ({ action, serial: current.serial + 1 }))
  const switchView = (exploded: boolean) => {
    setStaticExploded(exploded)
    setMode(exploded ? 'exploded' : 'assembled')
    setPlaying(false)
  }
  const restartCycle = () => { setRestart(value => value + 1); setMode('cycle'); setPlaying(true) }
  const reset = () => {
    setDimensions(wardrobe.defaults); setDraft(defaultValues)
    setMaterial(defaultMaterial); setFinish(defaultFinish)
    setShowDimensions(true); setStaticExploded(false)
    cameraAction('reset'); restartCycle()
  }

  const quotation = [
    'Hi Esethu Woodworks, I’d like to enquire about a custom furniture quotation.',
    `Concept: ${category.concept}`,
    isWardrobe ? `Approximate size (W × H × D): ${dimensions.width} × ${dimensions.height} × ${dimensions.depth} mm` : '',
    isWardrobe ? `Material preference: ${material}\nFinish: ${finish}` : '',
    'Could we discuss the design, available materials and next steps?',
  ].filter(Boolean).join('\n')

  return <>
    <section ref={stage} className="blue studio-stage" aria-label="Furniture preview" data-phase={interactive ? phase : staticExploded ? 'Exploded' : 'Assembled'}>
      <div className="stage-top"><span>FIG. {String(categories.indexOf(category) + 1).padStart(2, '0')} / {category.concept}</span>
        <span>{interactive ? phase : 'Technical illustration'}</span></div>
      <div className="studio-viewport">
        {!interactive && <TechnicalFigure category={category} exploded={staticExploded} />}
        {sceneEnabled && <SceneBoundary onUnavailable={onUnavailable}><Suspense fallback={null}>
          <div className={`canvas-layer ${ready ? 'canvas-ready' : ''}`} aria-hidden="true">
            <WardrobeScene dimensions={dimensions} material={material} finish={finish} active={onScreen && tabVisible}
              playing={playing} mode={liveMode} restart={restart} cameraCommand={camera} onPhase={onPhase} onUnavailable={onUnavailable} />
          </div>
        </Suspense></SceneBoundary>}
        {isWardrobe && showDimensions && <DimensionOverlay dimensions={dimensions} />}
      </div>
      <div className="stage-controls">
        <div className="control-group" role="group" aria-label="Assembly controls">
          <button type="button" aria-pressed={interactive ? liveMode === 'assembled' : !staticExploded} onClick={() => switchView(false)}>Assembled</button>
          <button type="button" aria-pressed={isExploded} onClick={() => switchView(true)}>Exploded</button>
          {interactive && !reduced && <>
            <button type="button" onClick={() => { setMode('cycle'); setPlaying(!(playing && mode === 'cycle')) }}>{playing && mode === 'cycle' ? 'Pause' : 'Resume'}</button>
            <button type="button" onClick={restartCycle}>Restart</button>
          </>}
        </div>
        {interactive && <div className="control-group" role="group" aria-label="Camera controls">
          <button type="button" onClick={() => cameraAction('left')} aria-label="Orbit left">‹</button>
          <button type="button" onClick={() => cameraAction('right')} aria-label="Orbit right">›</button>
          <button type="button" onClick={() => cameraAction('out')} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => cameraAction('in')} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => cameraAction('reset')}>Reset camera</button>
        </div>}
      </div>
      <p className="stage-hint">{interactive ? reduced ? 'Drag to orbit or use the camera buttons. Automatic motion is off.' : 'Drag to orbit 360°. Pinch or use + / − to zoom.' : isWardrobe && availability === 'fallback' ? '3D is unavailable in this browser. These drawings show default proportions.' : isWardrobe ? 'Loading the interactive wardrobe…' : 'Static concept study / 3D configuration available for wardrobes.'}</p>
    </section>

    <section className="paper studio-categories" aria-label="Furniture categories">
      {categories.map(item => <button type="button" key={item.id} aria-pressed={item.id === category.id} onClick={() => {
        if (item.id === category.id) return
        setCategory(item); setReady(false); setStaticExploded(false); cameraAction('reset'); restartCycle()
      }}><TechnicalIcon name={item.icon} tone={item.id === category.id ? 'white' : 'blue'} />{item.name}</button>)}
    </section>
    <section className="paper content-pad section-pad detail-split studio-spec">
      <div><SectionLabel>03.01 / Specification</SectionLabel><h2>{isWardrobe ? 'Make it yours.' : category.concept}</h2>
        <p>Illustrative design concepts. Dimensions and finishes are approximate preferences for an enquiry; these are not manufacturing drawings.</p>
        {!isWardrobe && <p>Use the drawings to start a conversation about your space and what you’d like to build.</p>}
      </div>
      <div className="draft-form">
        {isWardrobe && <>
          <div className="paired-fields">
            <div className="select-field"><label htmlFor="studio-material">Material / look</label><select id="studio-material" value={material} onChange={event => setMaterial(event.target.value as Material)}>{Object.keys(materials).map(item => <option key={item}>{item}</option>)}</select></div>
            <div className="select-field"><label htmlFor="studio-finish">Finish</label><select id="studio-finish" value={finish} onChange={event => setFinish(event.target.value as Finish)}>{Object.keys(finishes).map(item => <option key={item}>{item}</option>)}</select></div>
          </div>
          <form onSubmit={event => { event.preventDefault(); if (nextDimensions) setDimensions(nextDimensions) }}>
            <fieldset className="dimension-fields"><legend>Approximate dimensions (mm)</legend>
              {dimensionFields.map(({ key, label, min, max }) => <label key={key}>{label}<input type="number" required min={min} max={max} step={1} inputMode="numeric" value={draft[key]} onChange={event => setDraft(current => ({ ...current, [key]: event.target.value }))} /></label>)}
            </fieldset>
            <button type="submit" className="button">Apply dimensions</button>
          </form>
          <label className="checkbox-label"><input type="checkbox" checked={showDimensions} onChange={event => setShowDimensions(event.target.checked)} /> Show dimensions</label>
          <button className="button" type="button" onClick={reset}>Reset configuration</button>
          {(!nextDimensions || dimensionFields.some(({ key }) => nextDimensions[key] !== dimensions[key])) && <p className="form-note">Apply valid dimensions to include them in your quotation.</p>}
        </>}
        <WhatsAppButton className="button-blue" message={quotation}>Request a quotation</WhatsAppButton>
      </div>
    </section>
  </>
}
