import { spotList, matchingSpotChoices } from './information'
import useApiResource from './useApiResource'
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import SpotChoices from './SpotChoices'
import { buildSpotDetailTransition, measureSpotDetail } from './spotDetailTransition'

export default function SpotStage({ neighborhood, selected, lang, t, categoryName, ref, onPhaseChange, categoryCount, initialSelectedId = null, translationAttempt = 0, onResourceStateChange }) {
  const panelRef = useRef(null), animations = useRef([]), epoch = useRef(0)
  const [selectedId, setSelectedId] = useState(initialSelectedId)
  const [phase, setPhase] = useState(initialSelectedId ? 'detail' : 'list')
  const listSpots = matchingSpotChoices(neighborhood, selected, categoryCount)
  const [relatedAnchor, setRelatedAnchor] = useState(null)
  const [relatedSpot, setRelatedSpot] = useState(() => initialSelectedId && !listSpots.some(spot => spot.id === initialSelectedId)
    ? spotList(neighborhood).find(spot => spot.id === initialSelectedId) || { id: initialSelectedId } : null)
  const resource = useApiResource('spot', selectedId, lang, selectedId !== null, translationAttempt)
  useLayoutEffect(() => {
    onResourceStateChange?.({
      key: `${neighborhood.id}:${lang}:${selectedId}:${translationAttempt}`,
      loading: resource.loading, error: resource.error,
    })
  }, [neighborhood.id, lang, selectedId, translationAttempt, resource.loading, resource.error, onResourceStateChange])
  const [geometry, setGeometry] = useState(null)
  const [width, setWidth] = useState(900)
  const pendingBack = useRef(null), compactGhost = useRef(null), headingFade = useRef(null)
  const motionCleanup = useRef(null), scrollPin = useRef(null)
  const anchorId = relatedAnchor || listSpots[0]?.id
  const displayedSpots = relatedSpot ? listSpots.map(spot => spot.id === anchorId ? relatedSpot : spot).filter((spot, index, items) => items.findIndex(item => item.id === spot.id) === index) : listSpots
  const spots = displayedSpots.map(spot => spot.id === selectedId && resource.data ? resource.data : spot)

  function pinScroll() {
    if (scrollPin.current) return
    scrollPin.current = { minHeight: document.body.style.minHeight, bodyAnchor: document.body.style.overflowAnchor, rootAnchor: document.documentElement.style.overflowAnchor }
    document.body.style.overflowAnchor = 'none'
    document.documentElement.style.overflowAnchor = 'none'
    document.body.style.minHeight = `${Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)}px`
  }
  function releaseScrollPin() {
    if (!scrollPin.current) return
    document.body.style.minHeight = scrollPin.current.minHeight
    document.body.style.overflowAnchor = scrollPin.current.bodyAnchor
    document.documentElement.style.overflowAnchor = scrollPin.current.rootAnchor
    scrollPin.current = null
  }
  function clearMotion() {
    compactGhost.current?.remove(); compactGhost.current = null
    animations.current.forEach(animation => animation.cancel()); animations.current = []
    headingFade.current?.cancel(); headingFade.current = null
    motionCleanup.current?.(); motionCleanup.current = null
    releaseScrollPin()
  }
  function makeGhost() {
    const compact = panelRef.current.closest('.neighborhood-stage').querySelector('.neighborhood-compact')
    if (!compact) return
    const rect = compact.getBoundingClientRect(), ghost = compact.cloneNode(true)
    ghost.inert = true; ghost.setAttribute('aria-hidden', 'true')
    Object.assign(ghost.style, { position: 'absolute', left: `${rect.left + window.scrollX}px`, top: `${rect.top + window.scrollY}px`, width: `${rect.width}px`, height: `${rect.height}px`, margin: '0', zIndex: '40', pointerEvents: 'none', viewTransitionName: 'none' })
    ghost.classList.add('compact-transition-ghost')
    document.body.append(ghost); compactGhost.current = ghost
  }
  function measureDestination(id, before, nextPhase) {
    makeGhost()
    flushSync(() => onPhaseChange?.({ phase: nextPhase, selectedId: id }))
    flushSync(() => { setWidth(panelRef.current.clientWidth); setSelectedId(id); setGeometry(null); setPhase('detail') })
    const option = [...panelRef.current.querySelectorAll('.spot-option')].find(node => node.dataset.spotId === id)
    const card = option.querySelector('.spot-info-card'), basic = card.querySelector('.spot-basic'), info = card.querySelector('.spot-detail-info')
    const target = measureSpotDetail(panelRef.current, id)
    const measured = { ...target, sourceWidth: before.sourceWidth, sourceHeight: before.sourceHeight,
      sourceBasicWidth: before.sourceBasicWidth, sourcePanelWidth: before.targetWidth,
      sourceCard: before.sourceCard, sourceOptions: before.sourceOptions,
      targetCard: target.sourceCard, targetWidth: card.getBoundingClientRect().width, targetHeight: card.getBoundingClientRect().height,
      basicWidth: basic.getBoundingClientRect().width, rightWidth: info?.getBoundingClientRect().width ?? 0,
      stacked: getComputedStyle(card).display !== 'grid', compactGhost: compactGhost.current }
    flushSync(() => { setGeometry(measured); setPhase(nextPhase) })
    return measured
  }
  useEffect(() => { onPhaseChange?.({ phase, selectedId }) }, [phase, selectedId, onPhaseChange])
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(panelRef.current)
    // A resize during motion completes its current direction; settled layouts remain fluid.
    const resize = () => animations.current.forEach(animation => { if (animation.playState !== 'finished') animation.finish() })
    window.addEventListener('resize', resize)
    return () => { observer.disconnect(); window.removeEventListener('resize', resize) }
  }, [])
  useLayoutEffect(() => {
    if (phase !== 'opening' || !geometry) return
    const token = ++epoch.current
    const motion = buildSpotDetailTransition(panelRef.current, selectedId, geometry)
    animations.current = motion.animations; motionCleanup.current = motion.cleanup
    Promise.all(animations.current.map(animation => animation.finished)).then(() => {
      if (epoch.current !== token) return
      clearMotion()
      flushSync(() => { setGeometry(null); setPhase('detail') })
      panelRef.current?.closest('.explorer-content')?.querySelector('.neighborhood-return')?.focus({ preventScroll: true })
    }).catch(() => {})
  }, [phase, geometry, selectedId])
  useEffect(() => () => { epoch.current++; clearMotion() }, [])

  function open(id) {
    if (phase !== 'list') return
    pinScroll()
    const before = measureSpotDetail(panelRef.current, id)
    measureDestination(id, before, 'opening')
  }
  function openRelated(other) {
    if (phase !== 'detail' || resource.loading || other?.id == null || String(other.id) === selectedId) return
    setRelatedAnchor(previous => previous || listSpots.find(spot => spot.id === selectedId)?.id || listSpots[0]?.id)
    setRelatedSpot({ ...other, id: String(other.id) })
    setSelectedId(String(other.id))
    panelRef.current?.closest('.explorer-content')?.querySelector('.neighborhood-return')?.focus({ preventScroll: true })
  }
  function back() {
    if (phase === 'list') return Promise.resolve()
    if (phase === 'closing') return pendingBack.current
    const token = ++epoch.current, id = selectedId
    if (phase === 'detail') {
      pinScroll()
      // Measure the return list in the current viewport, rather than replaying old pixels.
      flushSync(() => { setPhase('list'); setGeometry(null); setSelectedId(null); onPhaseChange?.({ phase: 'list', selectedId: null }) })
      flushSync(() => setWidth(panelRef.current.clientWidth))
      const before = measureSpotDetail(panelRef.current, id)
      const fresh = measureDestination(id, before, 'closing')
      const motion = buildSpotDetailTransition(panelRef.current, id, fresh)
      animations.current = motion.animations; motionCleanup.current = motion.cleanup
      animations.current.forEach(animation => { animation.pause(); animation.currentTime = animation.effect.getTiming().duration })
    } else {
      setPhase('closing')
    }
    const heading = panelRef.current?.querySelector('.spot-panel-title')
    headingFade.current = heading?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 140, easing: 'ease-out', fill: 'forwards' })
    animations.current.forEach(animation => animation.reverse())
    pendingBack.current = Promise.all(animations.current.map(animation => animation.finished)).then(() => {
      if (epoch.current !== token) return
      clearMotion()
      flushSync(() => { setPhase('list'); setGeometry(null); setSelectedId(null); onPhaseChange?.({ phase: 'list', selectedId: null }) })
      flushSync(() => setWidth(panelRef.current.clientWidth))
      if (relatedSpot) {
        const returnId = relatedAnchor || listSpots[0]?.id
        flushSync(() => setRelatedSpot(null))
        setRelatedAnchor(null)
        requestAnimationFrame(() => [...(panelRef.current?.querySelectorAll('.spot-option') || [])].find(node => node.dataset.spotId === returnId)?.querySelector('.spot-card-open')?.focus({ preventScroll: true }))
      }
      requestAnimationFrame(() => [...(panelRef.current?.querySelectorAll('.spot-option') || [])].find(node => node.dataset.spotId === id)?.querySelector('.spot-card-open')?.focus({ preventScroll: true }))
    }).catch(() => {})
    return pendingBack.current
  }
  useImperativeHandle(ref, () => ({ returnToList: back }))
  return <div className={`explorer-spot-stage spot-phase-${phase}`} style={{ viewTransitionName: 'tourist-scene' }}>
    <div ref={panelRef} className="explorer-spot-panel"><SpotChoices resource={resource} spots={spots} neighborhood={neighborhood} lang={lang} t={t} categoryName={categoryName} selectedId={selectedId} detailPhase={phase} detailGeometry={geometry} onOpen={open} onOpenRelated={openRelated} cardWidth={Math.max(1, (width - 40) / 3)} cardHeight={620} availableWidth={width} /></div>
  </div>
}
