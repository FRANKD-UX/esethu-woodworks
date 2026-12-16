import { useId, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function CabinetDrawing() {
  const figure = useRef<HTMLElement>(null)
  const hatch = useId()

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const svg = figure.current!
      const paths = Array.from(svg.querySelectorAll<SVGGeometryElement>('[data-ink]'))
      const lengths = paths.map(path => path.getTotalLength())
      gsap.fromTo(paths, {
        strokeDasharray: index => lengths[index], strokeDashoffset: index => lengths[index],
      }, {
        strokeDashoffset: 0, duration: 0.9, stagger: 0.026, ease: 'power1.inOut', clearProps: 'strokeDasharray,strokeDashoffset',
        scrollTrigger: { trigger: svg, start: 'top 92%', once: true },
      })
      gsap.from(svg.querySelectorAll('[data-annotation]'), { opacity: 0, duration: 0.65, delay: 0.35 })
    }, figure)
    return () => media.revert()
  }, [])

  return <figure className="cabinet-figure" ref={figure}>
    <svg viewBox="0 0 640 520" role="img" aria-label="Exploded cabinet blueprint showing the top, side panel and two drawers">
      <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(42)">
        <path d="M0 0V5" stroke="currentColor" strokeWidth=".7" opacity=".55" />
      </pattern></defs>
      <g fill="none" stroke="currentColor" strokeWidth="1" opacity=".62" data-annotation="">
        <path d="M110 139V119M457 74V54M164 158V207M461 109V150M110 135H67M125 391H67" strokeDasharray="4 5" />
        <path d="M111 99 457 37m-347 52v22m347-85v23m-343 46-3 4 5 3m338-69 3 4-3 5M499 49 548 74m-49-34v25m49 0v22m-45-32-4-6 6 1m37 18 6 6-7-1M81 135v256m-12-256h24m-24 256h24m-15-250 3-6 3 6m-6 244 3 6 3-6" />
        <path d="M564 245q30-4 37-39m-30 35-7 4 7 2M515 422q25 34 54 11m-51-3-3-8 8 4" />
      </g>
      <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7">
        <path data-ink="" d="M124 128 467 66 544 101 186 171Z M124 128v13l62 42 358-70v-12m-358 70v12" />
        <path data-ink="" d="M124 128 467 66 544 101 186 171Z" fill={`url(#${hatch})`} fillOpacity=".68" />
        <path data-ink="" d="M466 140 478 134 552 173V345l-11 4V180l-75-40Zm75 40 11-7m-86-33v118" />
        <path data-ink="" d="M118 178 129 173 186 205v226l-10 4-58-37Zm0 0 58 34v223m0-223 10-7" fill={`url(#${hatch})`} fillOpacity=".82" />
        <path data-ink="" d="M130 173 464 112m-276 95 277-53 7 4-283 54m-1 110 330-67m-52-102v108m-47-100v114" />
        <path data-ink="" d="M323 186 334 183 380 209v75l-10 2v-72l-47-28Zm47 28 10-5m-57-23v101" />
        <path data-ink="" d="M187 321 469 262l53 24-302 66-33-20Zm0 0 33 20 302-55v10l-302 66-33-20m33-1v21" />
        <path data-ink="" d="M213 361 529 294v49l-316 74-18-10v-54Zm0 0v56m-18-64 18 8" />
        <path data-ink="" d="M213 417 529 343v47l-316 77-18-12v-48m18 10v50" />
        <path data-ink="" d="M362 365q25-5 47-11 9-2 5 5-4 5-49 13-5 1-3-7ZM362 418q25-6 47-12 9-2 5 5-4 5-49 14-5 1-3-7Z" />
        <path data-ink="" d="M130 406l-10 45 8 3 21-38m66 51-8 45 9-1 15-48m263-65 18 45 8-3-9-46" />
      </g>
      <g data-annotation="" fill="currentColor" className="svg-notes">
        <text x="248" y="48">Top panel</text><text x="512" y="40">300 mm</text>
        <text x="33" y="266" className="dimension-label">600 mm</text>
        <text x="551" y="199">Side panel</text><text x="547" y="421">Drawer (×2)</text>
      </g>
    </svg>
    <figcaption>FIG. 01 — CABINET ASSEMBLY</figcaption>
  </figure>
}

export function WorkshopDrawing() {
  const hatch = useId()
  return <figure className="workshop-drawing">
    <svg viewBox="0 0 650 335" role="img" aria-label="Illustrated woodworking bench with timber, a set square and layout marks">
      <defs><pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
        <path d="M0 0V5" stroke="currentColor" strokeWidth="1" opacity=".65" />
      </pattern></defs>
      <g fill="none" stroke="currentColor" strokeWidth="1" opacity=".48">
        <path d="M21 47H629M21 284H629M89 26V311M542 26V312M128 99V303M508 104V309M215 22v267M53 177l507-115M35 247 619 106" strokeDasharray="3 6" />
        <path d="M36 79v136m-8-136h16m-16 136h16m-12-129 4-7 4 7m-8 122 4 7 4-7M560 134h62m-62-9v18m62-18v18" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round">
        <path d="M100 214 460 126 562 171 199 266Z M100 214v18l99 53 363-97v-17m-363 95v19" fill={`url(#${hatch})`} />
        <path d="m116 242 1 75 22 9 17-7v-55m-17 62v-71m66 28v38l19 9 20-7v-50m-20 57v-51m306-82v80l16 8 16-7v-90m-16 97v-94M242 304l288-79m-288 91 288-79" />
        <path d="M145 184 396 122l47 22-250 65Zm0 0v10l48 26 250-65v-11m-250 65v11M246 164l47 23m4-36 47 23m-32-27 47 23" fill="#092c70" />
        <path d="M304 62 304 151 453 111Zm17 25v45l79-21Zm-9-10v69m19-10 2 5m10-8 2 5m10-8 2 5m10-8 2 5m10-8 2 5m10-8 2 5m10-8 2 5m10-8 2 5" fill={`url(#${hatch})`} />
        <path d="M173 112 220 97l49 23-47 15Zm0 0v47l49 23 47-15v-47m-47 15v47m-38-58v30l24 12v-34m27 13 22-7v20l-22 7Z" />
      </g>
      <g fill="currentColor" className="svg-notes"><text x="64" y="62">SECTION A—A</text><text x="461" y="104">SET SQUARE</text><text x="499" y="307">DETAIL / 02</text></g>
    </svg>
    <figcaption>WORKSHOP STUDY / ILLUSTRATION</figcaption>
  </figure>
}
