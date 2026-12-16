import { useRef, useState } from 'react'
import { CabinetDrawing } from '../Blueprint'
import { CanvasLayer, DimensionOverlay, FurnitureScene, useFurniturePreview } from './FurniturePreview'
import { defaultFinish, defaultMaterial, wardrobe } from './model'

export function HeroWardrobe() {
  const viewport = useRef<HTMLDivElement>(null)
  const leader = useRef<SVGLineElement>(null)
  const [playing, setPlaying] = useState(true)
  const preview = useFurniturePreview(viewport)

  return <figure className="cabinet-figure hero-wardrobe" aria-label="Wardrobe assembly"
    data-phase={preview.ready ? preview.phase : preview.unavailable ? 'Blueprint' : 'Loading'}>
    <div className="hero-wardrobe-viewport" ref={viewport}>
      {preview.unavailable && <CabinetDrawing />}
      {preview.enabled && <CanvasLayer ready={preview.ready} onUnavailable={preview.onUnavailable}>
        <FurnitureScene model={wardrobe} dimensions={wardrobe.defaults} material={defaultMaterial} finish={defaultFinish}
          presentation leader={leader} active={preview.active} playing={playing} mode={preview.reduced ? 'assembled' : 'cycle'} restart={0}
          onPhase={preview.onPhase} onUnavailable={preview.onUnavailable} />
      </CanvasLayer>}
      {preview.ready && <>
        <DimensionOverlay dimensions={wardrobe.defaults} />
        <svg className="hero-guides" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M4 17V7h10M86 7h10v10M4 82v10h10M86 92h10V82M4 43h7m-3.5-2v4M89 55h7m-3.5-2v4" />
          <line ref={leader} x1="68" y1="12" x2="52" y2="19" />
        </svg>
        <span className="hero-panel-note" aria-hidden="true">Top panel</span>
      </>}
    </div>
    <figcaption className="hero-wardrobe-caption">
      <span>FIG. 01 — {preview.unavailable ? 'CABINET' : 'WARDROBE'} ASSEMBLY</span>
      {preview.ready && !preview.reduced && <button type="button" className="hero-motion" onClick={() => setPlaying(value => !value)}>
        {playing ? 'Pause' : 'Resume'}<span className="sr-only"> wardrobe animation</span>
      </button>}
    </figcaption>
  </figure>
}
