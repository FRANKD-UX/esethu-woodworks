import { useRef, useState } from 'react'
import { SectionLabel, TechnicalIcon, WhatsAppButton } from '../components'
import { asset, categories } from '../content'
import { CanvasLayer, DimensionOverlay, FurnitureScene, useFurniturePreview } from './FurniturePreview'
import { defaultFinish, defaultMaterial, finishes, materials, models, readDimensions, type Dimensions, type Finish, type Material } from './model'
import type { CameraAction, ViewMode } from './FurnitureScene'

type Category = typeof categories[number]

function dimensionDraft(dimensions: Dimensions) {
  return { width: String(dimensions.width), height: String(dimensions.height), depth: String(dimensions.depth) }
}

function TechnicalFigure({ category, exploded }: { category: Category; exploded: boolean }) {
  const view = exploded ? 'exploded' : 'assembled'
  return <img className="studio-illustration" src={asset(`furniture/${category.id}-${view}-blue.svg`)} alt={`${category.concept}, ${view} blueprint illustration`} width="720" height="610" />
}

export function StudioConfigurator() {
  const viewport = useRef<HTMLDivElement>(null)
  const preview = useFurniturePreview(viewport)
  const [category, setCategory] = useState<Category>(categories[0])
  const model = models[category.id]
  const [playing, setPlaying] = useState(true)
  const [mode, setMode] = useState<ViewMode>('cycle')
  const [restart, setRestart] = useState(0)
  const [camera, setCamera] = useState<{ action: CameraAction; serial: number }>({ action: 'reset', serial: 0 })
  const [material, setMaterial] = useState<Material>(defaultMaterial)
  const [finish, setFinish] = useState<Finish>(defaultFinish)
  const [draft, setDraft] = useState(() => dimensionDraft(model.defaults))
  const [dimensions, setDimensions] = useState(model.defaults)
  const [showDimensions, setShowDimensions] = useState(true)

  const liveMode = mode === 'cycle' && preview.reduced ? 'assembled' : mode
  const isExploded = liveMode === 'exploded'
  const nextDimensions = readDimensions(draft, model.fields)
  const cameraAction = (action: CameraAction) => setCamera(current => ({ action, serial: current.serial + 1 }))
  const switchView = (exploded: boolean) => {
    setMode(exploded ? 'exploded' : 'assembled')
    setPlaying(false)
  }
  const restartCycle = () => { setRestart(value => value + 1); setMode('cycle'); setPlaying(true) }
  const applyDimensions = (next: Dimensions) => {
    setDimensions(next)
    setDraft(dimensionDraft(next))
  }
  const reset = () => {
    applyDimensions(model.defaults)
    setMaterial(defaultMaterial); setFinish(defaultFinish)
    setShowDimensions(true); cameraAction('reset'); restartCycle()
  }

  const quotation = [
    'Hi Esethu Woodworks, I’d like to enquire about a custom furniture quotation.',
    `Concept: ${category.concept}`,
    `Approximate size (W × H × D): ${dimensions.width} × ${dimensions.height} × ${dimensions.depth} mm`,
    `Material preference: ${material}\nFinish: ${finish}`,
    'Could we discuss the design, available materials and next steps?',
  ].join('\n')

  return <>
    <section className="blue studio-stage" aria-label="Furniture preview" data-phase={preview.ready ? preview.phase : isExploded ? 'Exploded' : 'Assembled'}>
      <div className="stage-top"><span>FIG. {String(categories.indexOf(category) + 1).padStart(2, '0')} / {category.concept}</span>
        {(preview.ready || preview.unavailable) && <span>{preview.ready ? preview.phase : 'Technical illustration'}</span>}</div>
      <div ref={viewport} className="studio-viewport">
        {preview.unavailable && <TechnicalFigure category={category} exploded={isExploded} />}
        {preview.enabled && <CanvasLayer ready={preview.ready} onUnavailable={preview.onUnavailable}>
          <FurnitureScene model={model} dimensions={dimensions} material={material} finish={finish} active={preview.active}
            playing={playing} mode={liveMode} restart={restart} cameraCommand={camera} onPhase={preview.onPhase} onUnavailable={preview.onUnavailable} />
        </CanvasLayer>}
        {showDimensions && <DimensionOverlay dimensions={dimensions} />}
      </div>
      <div className="stage-controls">
        <div className="control-group" role="group" aria-label="Assembly controls">
          <button type="button" aria-pressed={preview.ready ? liveMode === 'assembled' : !isExploded} onClick={() => switchView(false)}>Assembled</button>
          <button type="button" aria-pressed={isExploded} onClick={() => switchView(true)}>Exploded</button>
          {preview.ready && !preview.reduced && <>
            <button type="button" onClick={() => {
              if (mode !== 'cycle') setRestart(value => value + 1)
              setMode('cycle'); setPlaying(!(playing && mode === 'cycle'))
            }}>{playing && mode === 'cycle' ? 'Pause' : 'Resume'}</button>
            <button type="button" onClick={restartCycle}>Restart</button>
          </>}
        </div>
        {preview.ready && <div className="control-group" role="group" aria-label="Camera controls">
          <button type="button" onClick={() => cameraAction('left')} aria-label="Orbit left">‹</button>
          <button type="button" onClick={() => cameraAction('right')} aria-label="Orbit right">›</button>
          <button type="button" onClick={() => cameraAction('out')} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => cameraAction('in')} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => cameraAction('reset')}>Reset camera</button>
        </div>}
      </div>
      <p className="stage-hint">{preview.ready ? preview.reduced ? 'Drag to orbit or use the camera buttons. Automatic motion is off.' : 'Drag to orbit 360°. Pinch or use + / − to zoom.' : preview.unavailable ? '3D is unavailable in this browser. These drawings show default proportions.' : 'Loading the interactive furniture preview…'}</p>
    </section>

    <section className="paper studio-categories" aria-label="Furniture categories">
      {categories.map(item => <button type="button" key={item.id} aria-pressed={item.id === category.id} onClick={() => {
        if (item.id === category.id) return
        setCategory(item)
        applyDimensions(models[item.id].defaults)
        cameraAction('reset'); restartCycle()
      }}><TechnicalIcon name={item.icon} tone={item.id === category.id ? 'white' : 'blue'} />{item.name}</button>)}
    </section>
    <section className="paper content-pad section-pad detail-split studio-spec">
      <div><SectionLabel>03.01 / Specification</SectionLabel><h2>Make it yours.</h2>
        <p>Illustrative design concepts. Dimensions and finishes are approximate preferences for an enquiry; these are not manufacturing drawings.</p>
      </div>
      <div className="draft-form">
        <div className="paired-fields">
          <div className="select-field"><label htmlFor="studio-material">Material / look</label><select id="studio-material" value={material} onChange={event => setMaterial(event.target.value as Material)}>{Object.keys(materials).map(item => <option key={item}>{item}</option>)}</select></div>
          <div className="select-field"><label htmlFor="studio-finish">Finish</label><select id="studio-finish" value={finish} onChange={event => setFinish(event.target.value as Finish)}>{Object.keys(finishes).map(item => <option key={item}>{item}</option>)}</select></div>
        </div>
        <form onSubmit={event => { event.preventDefault(); if (nextDimensions) applyDimensions(nextDimensions) }}>
          <fieldset className="dimension-fields"><legend>Approximate dimensions (mm)</legend>
            {model.fields.map(({ key, label, min, max }) => <label key={key}>{label}<input type="number" required min={min} max={max} step={1} inputMode="numeric" value={draft[key]} onChange={event => setDraft(current => ({ ...current, [key]: event.target.value }))} /></label>)}
          </fieldset>
          <button type="submit" className="button">Apply dimensions</button>
        </form>
        <label className="checkbox-label"><input type="checkbox" checked={showDimensions} onChange={event => setShowDimensions(event.target.checked)} /> Show dimensions</label>
        <button className="button" type="button" onClick={reset}>Reset configuration</button>
        {(!nextDimensions || model.fields.some(({ key }) => nextDimensions[key] !== dimensions[key])) && <p className="form-note">Apply valid dimensions to include them in your quotation.</p>}
        <WhatsAppButton className="button-blue" message={quotation}>Request a quotation</WhatsAppButton>
      </div>
    </section>
  </>
}
