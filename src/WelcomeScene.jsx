import { createMeteorShower } from './welcomeMeteors'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import WelcomeTitle from './WelcomeTitle'
import './WelcomeScene.css'

import originalArt from './assets/welcome-art.png'

const stars = [
  [4, 22, 2], [7, 58, 2], [12, 14, 4], [17, 36, 2], [20, 6, 2],
  [25, 19, 2], [29, 67, 2], [32, 10, 3], [39, 7, 2], [45, 61, 2],
  [50, 15, 2], [57, 6, 2], [63, 12, 2], [67, 71, 2], [73, 5, 3],
  [77, 16, 2], [83, 37, 2], [87, 18, 4], [92, 9, 2], [97, 47, 2], [93, 59, 2],
]

function Traveler() {
  return <svg viewBox="82 324 389 635" aria-hidden="true"><image href={originalArt} width="1536" height="1024" /></svg>
}

function Sign() {
  return <svg viewBox="1138 502 355 455" aria-hidden="true"><image href={originalArt} width="1536" height="1024" /></svg>
}

export default function WelcomeScene({ onStart, onEntered, phase, returning, logoTarget }) {
  const [written, setWritten] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const finishTitle = useCallback(() => setWritten(true), [])
  const [meteors, setMeteors] = useState([])
  const heading = useRef(null), logo = useRef(null)
  const starField = useRef(null), copyArea = useRef(null)

  useLayoutEffect(() => {
    if (phase === 'welcome') return
    const target = logoTarget.current, artwork = logo.current
    if (!target || !artwork) return
    const alignLogo = () => {
      const rect = target.getBoundingClientRect()
      artwork.style.setProperty('--header-logo-left', `${rect.left}px`)
      artwork.style.setProperty('--header-logo-top', `${rect.top}px`)
      artwork.style.setProperty('--header-logo-width', `${rect.width}px`)
    }
    alignLogo()
    const observer = new ResizeObserver(alignLogo)
    observer.observe(target)
    window.addEventListener('resize', alignLogo)
    window.addEventListener('scroll', alignLogo, { passive: true })
    return () => { observer.disconnect(); window.removeEventListener('resize', alignLogo); window.removeEventListener('scroll', alignLogo) }
  }, [phase, logoTarget])

  useLayoutEffect(() => {
    if (returning && phase === 'welcome') heading.current?.focus({ preventScroll: true })
  }, [returning, phase])

  useEffect(() => {
    if (!written || phase !== 'welcome') return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    const schedule = () => {
      if (motion.matches) return
      timer = setTimeout(() => {
        setMeteors(createMeteorShower(window.innerWidth, window.innerHeight))
        schedule()
      }, 2000 + Math.random() * 13000)
    }
    const update = () => { clearTimeout(timer); schedule() }
    schedule()
    motion.addEventListener('change', update)
    return () => { clearTimeout(timer); motion.removeEventListener('change', update) }
  }, [written, phase])

  useLayoutEffect(() => {
    const field = starField.current, copy = copyArea.current
    if (!field || !copy) return
    let active = true
    const positionStars = () => {
      if (!active) return
      const bounds = field.getBoundingClientRect(), text = copy.getBoundingClientRect()
      const safe = { left: text.left - bounds.left - 20, right: text.right - bounds.left + 20, top: text.top - bounds.top - 20, bottom: text.bottom - bounds.top + 20 }
      stars.forEach(([x, y, size], index) => {
        const node = field.children[index]
        let left = bounds.width * x / 100, top = bounds.height * y / 100
        if (left + size > safe.left && left < safe.right && top + size > safe.top && top < safe.bottom) {
          const candidates = [
            { left, top: safe.top - size - 1 }, { left, top: safe.bottom + 1 },
            { left: safe.left - size - 1, top }, { left: safe.right + 1, top },
          ].filter(point => point.left >= 2 && point.top >= 2 && point.left + size <= bounds.width - 2 && point.top + size <= bounds.height - 2)
          candidates.sort((a, b) => Math.hypot(a.left - left, a.top - top) - Math.hypot(b.left - left, b.top - top))
          if (candidates.length) ({ left, top } = candidates[0])
        }
        node.style.left = `${left}px`
        node.style.top = `${top}px`
      })
    }
    positionStars()
    const observer = new ResizeObserver(positionStars)
    observer.observe(field)
    observer.observe(copy)
    document.fonts?.ready.then(positionStars)
    document.fonts?.addEventListener('loadingdone', positionStars)
    return () => { active = false; observer.disconnect(); document.fonts?.removeEventListener('loadingdone', positionStars) }
  }, [])

  useEffect(() => {
    if (phase !== 'leaving') return
    const timer = setTimeout(onEntered, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200)
    return () => clearTimeout(timer)
  }, [phase, onEntered])

  return <div className={`welcome-scene welcome-${phase}${written ? ' welcome-written' : ''}`} lang="en" role={phase === 'welcome' ? 'main' : undefined} aria-labelledby={phase === 'welcome' ? 'welcome-heading' : undefined} aria-hidden={phase === 'explore' || undefined}>
    <div className="welcome-curtain">
    {phase === 'welcome' && meteors.map(meteor => <span key={meteor.id} className="welcome-idle-meteor" aria-hidden="true" style={{ left: meteor.startX, top: meteor.startY, '--meteor-angle': `${meteor.angle}deg`, '--meteor-dx': `${meteor.dx}px`, '--meteor-dy': `${meteor.dy}px`, '--meteor-color': meteor.color, '--meteor-duration': `${meteor.duration}ms` }} onAnimationEnd={() => setMeteors(items => items.filter(item => item.id !== meteor.id))} />)}
    <div className="welcome-stars" ref={starField} aria-hidden="true">
      {stars.map(([x, y, size], index) => <span key={x} style={{
        left: `${x}%`, top: `${y}%`, '--star-size': `${size}px`,
        '--star-duration': `${2.8 + index % 5 * 0.55}s`, '--star-delay': `-${index * 0.63}s`,
      }} />)}
    </div>
    <div className="welcome-copy" ref={copyArea}>
      <h1 id="welcome-heading" className="sr-only" tabIndex={-1} ref={heading}>Seoul Side</h1>
      <span className="welcome-title-space" aria-hidden="true" />
      <p className="welcome-description">Discover Seoul’s local neighborhoods and find new places to explore.</p>
    </div>
    </div>
    <div className="welcome-logo" ref={logo}><WelcomeTitle onWritten={finishTitle} /></div>
    <div className="welcome-traveler"><Traveler /></div>
    <div className="welcome-sign">
      <Sign />
      <button className="welcome-start" type="button" onClick={onStart} disabled={phase !== 'welcome'} tabIndex={phase === 'welcome' ? 0 : -1}>Start</button>
    </div>
    <div className="welcome-ground" aria-hidden="true" />
  </div>
}
