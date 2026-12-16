import { useLayoutEffect, useRef, useState } from 'react'
import PersonalizationControls, { PreferenceSelection } from './Personalization.jsx'
import './AdaptiveTagPanel.css'

export default function AdaptiveTagPanel({ children, summaryIcons, preferences, onChange, label }) {
  const measure = useRef(null), panel = useRef(null)
  const [compact, setCompact] = useState(false)
  const [arrowTop, setArrowTop] = useState(0)
  const [page, setPage] = useState(0), [direction, setDirection] = useState(1)
  const [leaving, setLeaving] = useState(null)
  useLayoutEffect(() => {
    const check = () => {
      const box = measure.current, host = panel.current
      if (!box || !host) return
      const scale = host.getBoundingClientRect().width / host.offsetWidth || 1
      const style = getComputedStyle(host)
      const fullHeight = box.getBoundingClientRect().height + (parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + 4) * scale
      const top = Math.max(0, parseFloat(style.top) || 0)
      setCompact(fullHeight > window.innerHeight - top - 24)
      const categoryEnd = box.querySelector('.tag-help') || box.querySelector('.tag-grid')
      if (categoryEnd) setArrowTop((categoryEnd.getBoundingClientRect().bottom - box.getBoundingClientRect().top) / scale / 2)
    }
    const observer = new ResizeObserver(check)
    observer.observe(measure.current)
    observer.observe(panel.current)
    window.addEventListener('resize', check)
    window.visualViewport?.addEventListener('resize', check)
    document.fonts?.ready.then(check)
    check()
    return () => { observer.disconnect(); window.removeEventListener('resize', check); window.visualViewport?.removeEventListener('resize', check) }
  }, [])
  const move = step => { setDirection(step); setLeaving(page); setPage(current => (current + step + 3) % 3) }
  const controls = section => <PersonalizationControls value={preferences} onChange={onChange} section={section} />
  const content = index => index === 0 ? children : controls(index === 1 ? 'when' : 'mood')
  return <aside ref={panel} className={`tag-panel explorer-tags adaptive-tag-panel${compact ? ' tag-compact' : ''}`} aria-label={label}>
    <div ref={measure} className={compact ? 'tag-full-measure' : 'tag-full-content'} aria-hidden={compact || undefined} inert={compact || undefined}>
      {children}{controls()}
    </div>
    {compact && <>
      <div className="tag-carousel" style={{ '--tag-arrow-top': `${arrowTop}px` }}>
        <button type="button" className="tag-page-arrow" aria-label="Previous / 이전 항목" onClick={() => move(-1)}>◀</button>
        <div className="tag-page-window">
          {leaving !== null && <div key={`out-${leaving}`} aria-hidden="true" inert className={`tag-page tag-exit-${direction > 0 ? 'left' : 'right'}`}>{content(leaving)}</div>}
          <div key={page} onAnimationEnd={() => setLeaving(null)} className={`tag-page tag-enter-${direction > 0 ? 'right' : 'left'}`}>
          {content(page)}
        </div></div>
        <button type="button" className="tag-page-arrow" aria-label="Next / 다음 항목" onClick={() => move(1)}>▶</button>
      </div>
      <div className="tag-selection-summary" aria-live="polite">
        {page !== 0 && <div className="tag-summary-icons">{summaryIcons}</div>}
        {page !== 1 && <PreferenceSelection value={preferences} section="when" />}
        {page !== 2 && <PreferenceSelection value={preferences} section="mood" />}
      </div>
    </>}
  </aside>
}
