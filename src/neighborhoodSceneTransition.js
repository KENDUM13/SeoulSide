import { flushSync } from 'react-dom'

export const NEIGHBORHOOD_SCENE_MS = 1050

function measure(card) {
  const rect = card.getBoundingClientRect(), style = getComputedStyle(card)
  const parts = {}
  for (const [key, selector] of [['photo', '.neighborhood-cover'], ['summary', '.neighborhood-basic-body'], ['description', '.neighborhood-expanded-detail']]) {
    const element = card.querySelector(selector)
    if (!element) continue
    const box = element.getBoundingClientRect(), css = getComputedStyle(element)
    parts[key] = { left: box.left - rect.left - parseFloat(style.borderLeftWidth), top: box.top - rect.top - parseFloat(style.borderTopWidth), width: box.width, height: box.height, padding: css.padding }
  }
  const title = card.querySelector('.neighborhood-title-row h2')
  return { rect, ...parts, titleSize: title ? getComputedStyle(title).fontSize : '20px' }
}

// One visible photo and one visible summary move between the two real layouts.
// Both directions use the identical forward frames, played in opposite directions.
export async function animateNeighborhoodScene(update, { reverse = false } = {}) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { flushSync(update); return }
  const source = document.querySelector('.neighborhood-expanded')
  const before = measure(source)
  const oldDescription = !reverse ? source.querySelector('.neighborhood-expanded-detail')?.cloneNode(true) : null
  const oldSpots = reverse ? document.querySelector('.explorer-spot-stage') : null
  const spotsBox = oldSpots?.getBoundingClientRect(), spotsGhost = oldSpots?.cloneNode(true)
  const spotsCardBoxes = oldSpots ? [...oldSpots.querySelectorAll('.spot-info-card')].map(element => element.getBoundingClientRect()) : []
  // Keep the footer below the departing cards until their collapse is complete.
  const main = reverse ? source.closest('.explorer-main') : null
  const previousMainMinHeight = main?.style.minHeight
  if (main) main.style.minHeight = `${main.getBoundingClientRect().height}px`
  flushSync(update)
  const card = document.querySelector('.neighborhood-expanded'), after = measure(card)
  const detail = reverse ? after : before, compact = reverse ? before : after
  const saved = new Map(), animations = []
  const set = (element, values) => {
    if (!saved.has(element)) saved.set(element, element.getAttribute('style'))
    Object.assign(element.style, values)
  }
  const add = (element, frames) => {
    if (!element) return
    const animation = element.animate(frames, { duration: NEIGHBORHOOD_SCENE_MS, fill: 'both', easing: 'cubic-bezier(.4,0,.2,1)' })
    animation.pause()
    animation.currentTime = reverse ? NEIGHBORHOOD_SCENE_MS : 0
    animation.playbackRate = reverse ? -1 : 1
    animations.push(animation)
  }
  const box = geometry => ({ left: `${geometry.left}px`, top: `${geometry.top}px`, width: `${geometry.width}px`, height: `${geometry.height}px` })
  const finishOnResize = () => animations.forEach(animation => { if (animation.playState !== 'finished') animation.finish() })
  window.addEventListener('resize', finishOnResize)
  try {
    set(card, { position: 'relative', overflow: 'hidden' })
    set(card.querySelector('.neighborhood-expanded-basic'), { height: '100%', ...(reverse ? { backgroundColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: 'transparent' } : {}) })
    const detailTransform = `translate(${detail.rect.left - after.rect.left}px, ${detail.rect.top - after.rect.top}px)`
    const compactTransform = `translate(${compact.rect.left - after.rect.left}px, ${compact.rect.top - after.rect.top}px)`
    add(card, [
      { width: `${detail.rect.width}px`, height: `${detail.rect.height}px`, transform: detailTransform, offset: 0 },
      { width: `${compact.rect.width}px`, height: `${detail.rect.height}px`, transform: compactTransform, offset: .32 },
      { width: `${compact.rect.width}px`, height: `${compact.rect.height}px`, transform: compactTransform, offset: 1 },
    ])
    const photo = card.querySelector('.neighborhood-cover'), summary = card.querySelector('.neighborhood-basic-body')
    set(photo, { position: 'absolute', margin: '0', overflow: 'hidden' })
    // Let the visible media follow the animated cover height, not a layout-specific ratio.
    const media = photo.querySelector('.photo-placeholder, .neighborhood-photo')
    if (media) set(media, { width: '100%', height: '100%', aspectRatio: 'auto' })
    const image = photo.querySelector('img')
    if (image) set(image, { width: '100%', height: '100%', aspectRatio: 'auto', objectFit: 'cover' })
    set(summary, { position: 'absolute', margin: '0', overflow: 'hidden' })
    const landscape = window.matchMedia('(orientation: landscape)').matches
    add(photo, [
      { ...box(detail.photo), offset: 0 },
      { ...box({ ...compact.photo, height: landscape ? detail.photo.height : compact.photo.height }), offset: .32 },
      { ...box(compact.photo), offset: 1 },
    ])
    add(summary, [
      { ...box(detail.summary), padding: detail.summary.padding, offset: 0 },
      { ...box({ ...compact.summary, top: landscape ? detail.summary.top : compact.summary.top, height: landscape ? detail.summary.height : compact.summary.height }), padding: compact.summary.padding, offset: .32 },
      { ...box(compact.summary), padding: compact.summary.padding, offset: 1 },
    ])
    add(summary.querySelector('h2'), [{ fontSize: detail.titleSize }, { fontSize: compact.titleSize }])
    const description = reverse ? card.querySelector('.neighborhood-expanded-detail') : oldDescription
    if (description && detail.description) {
      if (!reverse) { description.inert = true; description.setAttribute('aria-hidden', 'true'); card.append(description) }
      set(description, { position: 'absolute', ...box(detail.description), pointerEvents: 'none', margin: '0' })
      add(description, [{ opacity: 1, transform: 'translateX(0)', offset: 0 }, { opacity: 1, offset: .10 }, { opacity: 0, transform: 'translateX(18px)', offset: .32 }, { opacity: 0, offset: 1 }])
    }
    let spots = document.querySelector('.explorer-spot-stage')
    if (spotsGhost) {
      spotsGhost.inert = true; spotsGhost.setAttribute('aria-hidden', 'true')
      Object.assign(spotsGhost.style, { position: 'absolute', left: `${spotsBox.left + window.scrollX}px`, top: `${spotsBox.top + window.scrollY}px`, width: `${spotsBox.width}px`, height: `${spotsBox.height}px`, pointerEvents: 'none', zIndex: '1', viewTransitionName: 'none' })
      document.body.append(spotsGhost)
      // Keep cloned cards inside the photo layout's existing CSS scope.
      const ghostPanel = spotsGhost.querySelector('.explorer-spot-panel') || spotsGhost
      ghostPanel.style.height = '100%'
      // Reveal less of each card from its top, keeping its original bottom fixed.
      for (const [index, spotCard] of [...spotsGhost.querySelectorAll('.spot-info-card')].entries()) {
        const rect = spotsCardBoxes[index], mask = document.createElement('div')
        Object.assign(mask.style, { position: 'absolute', left: `${rect.left - spotsBox.left}px`, bottom: `${spotsBox.bottom - rect.bottom}px`, width: `${rect.width}px`, height: `${rect.height}px`, overflow: 'hidden', borderRadius: getComputedStyle(spotCard).borderRadius })
        mask.className = 'spot-return-collapse-mask'
        Object.assign(spotCard.style, { position: 'absolute', left: '0', bottom: '0', width: '100%', height: `${rect.height}px`, margin: '0' })
        mask.append(spotCard); ghostPanel.append(mask)
        add(mask, [{ height: '0px', offset: 0 }, { height: '0px', offset: .6 }, { height: `${rect.height}px`, offset: 1 }])
      }
      add(spotsGhost.querySelector('.spot-panel-title'), [{ opacity: 0, offset: 0 }, { opacity: 0, offset: .6 }, { opacity: 1, offset: 1 }])
    } else {
      add(spots, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: .6 }, { opacity: 1, offset: 1 }])
    }
    animations.forEach(animation => animation.play())
    await Promise.all(animations.map(animation => animation.finished))
  } finally {
    window.removeEventListener('resize', finishOnResize)
    animations.forEach(animation => animation.cancel())
    oldDescription?.remove(); spotsGhost?.remove()
    saved.forEach((style, element) => { if (style === null) element.removeAttribute('style'); else element.setAttribute('style', style) })
    if (main) main.style.minHeight = previousMainMinHeight
  }
}
