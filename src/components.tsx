import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { asset, generalEnquiry, process, whatsapp } from './content'

export function TechnicalIcon({ name, tone = 'blue' }: { name: string; tone?: 'blue' | 'white' }) {
  return <img className="technical-icon" src={asset(`icons/${name}-${tone}.svg`)} alt="" width="64" height="64" />
}

export function FounderPortrait({ compact = false, eager = false }: { compact?: boolean; eager?: boolean }) {
  const sizes = compact
    ? '(max-width: 640px) 12rem, clamp(8rem, 19vw, 12rem)'
    : '(max-width: 640px) min(24rem, calc(100vw - 3.25rem)), min(24rem, 46vw)'
  return <picture className={compact ? 'founder-portrait founder-portrait-compact' : 'founder-portrait'}>
    <source type="image/webp" sizes={sizes}
      srcSet={[360, 720, 1080].map(width => `${asset(`brand/esethu-mashobane-${width}.webp`)} ${width}w`).join(', ')} />
    <img src={asset('brand/WhatsApp-Image-2026-08-12-at-13.54.55.jpeg')}
      alt="Esethu Mashobane wearing safety glasses and holding a drill beside a cabinet"
      width="1080" height="1080" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  </picture>
}

export function Arrow() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 12h16m-6-6 6 6-6 6" /></svg>
}

export function Cube() {
  return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5M3 7l9 5v10M7.5 4.5l9 5V15" /></svg>
}

export function WhatsAppIcon() {
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 11.7a8.6 8.6 0 0 1-12.7 7.5L3 20.6l1.4-5.1a8.6 8.6 0 1 1 16.4-3.8Z" /><path d="m9.6 7.6 1.1 2.3-1 1a7.3 7.3 0 0 0 3.4 3.3l1-1 2.3 1.1c-.1 1.4-.9 2-2.2 1.8-3.1-.5-5.7-2.8-6.4-5.9-.3-1.3.2-2.4 1.8-2.6Z" /></svg>
}

export function WhatsAppButton({ message = generalEnquiry, children, className = '' }: { message?: string; children: ReactNode; className?: string }) {
  return <a className={`button ${className}`} href={whatsapp(message)}><WhatsAppIcon />{children}</a>
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="section-label">{children}<span aria-hidden="true" /></p>
}

export function Process({ title = 'The build process' }: { title?: string }) {
  return <section className="paper process" aria-label={title}>
    <div className="draft-frame"><SectionLabel>{title}</SectionLabel>
      <ol className="process-list">
        {process.map(([name, description, icon], index) => <li key={name}>
          <TechnicalIcon name={icon} />
          <h3><span>0{index + 1}</span>{name}</h3>
          <p>{description}</p>
        </li>)}
      </ol>
    </div>
  </section>
}

export function PageIntro({ number, title, children, icon }: { number: string; title: ReactNode; children: ReactNode; icon: string }) {
  return <section className="paper page-intro content-pad">
    <div><p className="eyebrow">{number}</p><h1>{title}</h1><p className="intro-copy">{children}</p></div>
    <TechnicalIcon name={icon} />
  </section>
}

export function EnquiryBand() {
  return <section className="blue enquiry-band content-pad">
    <div className="band-tools" aria-hidden="true"><TechnicalIcon name="set-square" tone="white" /><TechnicalIcon name="tape-measure" tone="white" /></div>
    <div><p className="eyebrow">Ready to build something?</p><p>Enquire about upcoming training sessions, custom furniture or group workshops.</p></div>
    <WhatsAppButton className="button-paper">Enquire via WhatsApp</WhatsAppButton>
  </section>
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="text-link" to={to}>{children}<Arrow /></Link>
}
