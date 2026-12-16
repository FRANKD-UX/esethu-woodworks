import { StrictMode, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import { WhatsAppButton } from './components'
import { asset, locationName, phone } from './content'
import { About, Contact, Home, Studio, Training } from './pages'
import './tokens.css'
import './styles.css'

const pages = [
  ['/', 'Home', 'The Living Blueprint'], ['/training', 'Training', 'Learn the Trade'],
  ['/design-studio', 'Design Studio', 'Custom Furniture'], ['/about', 'About', 'The Maker'],
  ['/contact', 'Contact', 'Start Your Build'],
] as const

function Header() {
  const menu = useRef<HTMLDetailsElement>(null)
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)
  useEffect(() => {
    if (previousPath.current !== pathname && menu.current) menu.current.open = false
    previousPath.current = pathname
  }, [pathname])
  const links = (onClick?: () => void) => pages.map(([path, label], index) =>
    <NavLink key={path} end to={path} onClick={onClick}><span aria-hidden="true">0{index + 1}</span> {label}</NavLink>)
  return <header className="site-header">
    <Link className="brand" to="/" aria-label="Esethu Woodworks home">
      <span className="brand-emblem"><img src={asset('brand/original-logo.webp')} alt="" width="1600" height="1600" /></span>
      <span className="brand-type">ESETHU <small>WOODWORKS</small></span>
    </Link>
    <nav className="desktop-nav" aria-label="Main navigation">{links()}</nav>
    <WhatsAppButton className="header-enquire">Enquire</WhatsAppButton>
    <details ref={menu} className="mobile-menu" onKeyDown={event => {
      if (event.key === 'Escape' && menu.current?.open) {
        menu.current.open = false
        menu.current.querySelector('summary')?.focus()
      }
    }}><summary><span className="sr-only">Menu</span><span className="menu-lines" aria-hidden="true" /></summary>
      <nav aria-label="Mobile navigation">{links(() => { if (menu.current) menu.current.open = false })}<WhatsAppButton>Enquire</WhatsAppButton></nav>
    </details>
  </header>
}

function Footer() {
  return <footer className="site-footer content-pad">
    <img className="footer-logo" src={asset('brand/original-logo.webp')} alt="Esethu Woodworks" width="1600" height="1600" loading="lazy" />
    <div><p className="eyebrow">The workshop</p><p>{locationName}<br /><a href="tel:+27762061830">{phone}</a></p></div>
    <div><p className="eyebrow">Follow the build</p><ul>
      <li><a href="https://www.tiktok.com/@esethu_woodworks">TikTok</a></li>
      <li><a href="https://web.facebook.com/profile.php?id=61562346958171">Facebook</a></li>
    </ul></div>
    <p className="footer-drawing">EW / 001<br />THE LIVING BLUEPRINT</p>
  </footer>
}

function App() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
  useEffect(() => {
    document.title = `${pages.find(([path]) => path === pathname)?.[2] ?? 'Page not found'} — Esethu Woodworks`
    if (previousPath.current !== pathname) {
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
      previousPath.current = pathname
    }
  }, [pathname])

  return <div className="site-shell">
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault()
      main.current?.focus()
    }}>Skip to content</a>
    <Header />
    <main id="main" ref={main} tabIndex={-1}>
      <div key={pathname} className="page-sheet">
        <Routes>
          <Route path="/" element={<Home />} /><Route path="/training" element={<Training />} />
          <Route path="/design-studio" element={<Studio />} /><Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<section className="paper content-pad section-pad"><h1>Sheet not found.</h1><Link to="/">Return to the blueprint</Link></section>} />
        </Routes>
      </div>
    </main>
    <Footer />
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><HashRouter><App /></HashRouter></StrictMode>)
