import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, ImageOff, Smartphone } from 'lucide-react'
import { mobileApps } from '../data/mobileApps.js'
import { showInStrip } from '../lib/showInStrip.js'
import './mobile-apps.css'

function AppGallery({ app }) {
  const [selected, setSelected] = useState(0)
  const [failed, setFailed] = useState([])
  const current = app.screenshots[selected]
  const pickerRef = useRef(null)
  useEffect(() => { showInStrip(pickerRef.current, '[aria-pressed="true"]') }, [selected])
  const move = (offset) => setSelected(index => (index + offset + app.screenshots.length) % app.screenshots.length)

  return (
    <div className="mobile-app-gallery" aria-label={`${app.title} screenshots`}>
      <div className="mobile-app-stage">
        <span className="mobile-app-stage-label"><Smartphone size={14} aria-hidden="true" /> {app.platforms}</span>
        <div className={`mobile-app-screen${current.platform === 'iPad' ? ' is-tablet' : ''}`} style={{ '--screen-frame': current.frame }}>
          {failed.includes(current.id) ? (
            <div className="mobile-app-unavailable" role="status">
              <ImageOff size={28} aria-hidden="true" />
              <strong>Preview unavailable</strong>
              <span>Choose another screen below. The project details and links are still available.</span>
            </div>
          ) : <img key={current.id} src={current.src} alt={current.alt} width={current.width} height={current.height} loading="lazy" decoding="async"
            onError={() => setFailed(ids => ids.includes(current.id) ? ids : [...ids, current.id])} />}
        </div>
        <div className="mobile-app-gallery-position">
          <button type="button" aria-label={`Previous ${app.title} screenshot`} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <p aria-live="polite" aria-atomic="true"><strong>{current.label}</strong><span>{String(selected + 1).padStart(2, '0')} / {app.screenshots.length}</span></p>
          <button type="button" aria-label={`Next ${app.title} screenshot`} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div ref={pickerRef} className="mobile-app-screen-picker" role="group" aria-label={`Choose a ${app.title} screen`}>
        {app.screenshots.map((item, index) => (
          <button type="button" key={item.id} aria-pressed={selected === index}
            onClick={() => setSelected(index)}>{item.label}</button>
        ))}
      </div>
      {!failed.includes(current.id) && <a className="mobile-app-full-screen" href={current.src} target="_blank" rel="noreferrer noopener" aria-label={`View full-size ${app.title} ${current.label} screenshot`}>View full-size screen <ArrowUpRight size={12} aria-hidden="true" /></a>}
      <p className="mobile-app-source">{app.mediaCaption}</p>
    </div>
  )
}

export default function MobileApps({ compact = false }) {
  return (
    <section id="mobile-apps" className={`mobile-apps-section${compact ? ' is-compact' : ''}`} aria-labelledby="mobile-apps-title">
      <div className="page-container">
        <header className="mobile-apps-heading">
          <div><p className="eyebrow">Selected mobile work</p><h2 id="mobile-apps-title">Built for the team.<br /><span>And the people they serve.</span></h2></div>
          <p>A workspace for gym teams, the app their members train with, and a sales pipeline for service businesses. I build the apps and the services behind them.</p>
        </header>
        <div className="mobile-apps-list">
          {mobileApps.map(app => (
            <article key={app.id} id={`app-${app.id}`} className="mobile-app-card" aria-labelledby={`${app.id}-title`}>
              <div className="mobile-app-copy">
                <p className="mobile-app-eyebrow">{app.eyebrow}</p>
                <h3 id={`${app.id}-title`}>{app.title}<span>{app.category}</span></h3>
                <p className="mobile-app-overview">{app.overview}</p>
                <p className="mobile-app-description">{app.description}</p>
                <ul className="mobile-app-features">{app.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
                <div className="mobile-app-contribution"><h4>My contribution</h4><p>{app.contribution}</p></div>
                <div className="mobile-app-stack" aria-label={`${app.title} technologies`}>{app.stack.map(item => <span key={item}>{item}</span>)}</div>
                <div className="mobile-app-links">
                  {app.links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer noopener" aria-label={`Open ${app.title} on ${link.label}`}>{link.label}<ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>)}
                  <a href={`/projects/${app.id}`} className="mobile-app-case-link">Engineering case study <ArrowUpRight size={16} aria-hidden="true" /></a>
                </div>
                {app.releaseNote && <p className="mobile-app-release">{app.releaseNote}</p>}
              </div>
              <AppGallery app={app} />
            </article>
          ))}
        </div>
        {!compact && <a className="mobile-apps-more" href="#product-studio-preview">Explore AI, CRM &amp; more client work <ArrowDown size={16} aria-hidden="true" /></a>}
      </div>
    </section>
  )
}
