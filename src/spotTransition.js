export const SPOT_TRANSITION_MS = 1400

export function measureSpotScene({ middle, tag, deck, main, select }) {
  const root = middle.getBoundingClientRect()
  const tagBox = tag.getBoundingClientRect()
  const mainBox = main.getBoundingClientRect()
  const deckBox = deck.getBoundingClientRect()
  const area = deck.parentElement.getBoundingClientRect()
  const button = select.getBoundingClientRect()
  const summaryWidth = main.querySelector('.card-overview').offsetWidth
  const style = getComputedStyle(main)
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 4
  const narrowWidth = summaryWidth + padding
  const stacked = window.innerWidth <= 900
  const rootPadding = parseFloat(getComputedStyle(middle).paddingRight)
  const panelX = stacked ? root.left + rootPadding : tagBox.left + narrowWidth + 40
  const panelY = stacked ? mainBox.bottom + 85 : mainBox.top
  return {
    width: mainBox.width, height: mainBox.height, summaryWidth,
    narrowWidth, firstTransform: getComputedStyle(main).transform,
    narrowTransform: `translateX(${mainBox.left - deckBox.left}px) scale(1, 1)`,
    finalTransform: `translateX(${tagBox.left - deckBox.left}px) scale(1, 1)`,
    gap: parseFloat(style.columnGap) || 0,
    buttonTransform: `translate(${tagBox.left + narrowWidth / 2 - button.width / 2 - button.left}px, ${mainBox.bottom + 5 - button.top}px)`,
    panelLeft: panelX - root.left, panelTop: panelY - root.top,
    panelWidth: Math.max(0, root.right - rootPadding - panelX),
    stacked,
    areaLeft: area.left - root.left, areaTop: area.top - root.top,
    areaWidth: area.width, rootHeight: root.height,
  }
}

// Keep these animation objects alive at the end, so BACK can reverse the
// identical timeline instead of reconstructing a different return animation.
export function buildSpotTransition({ main, tag, deck, select, panel, geometry }) {
  const g = geometry
  const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : SPOT_TRANSITION_MS
  const animations = []
  const add = (element, frames) => {
    if (element) animations.push(element.animate(frames, { duration, fill: 'both', easing: 'cubic-bezier(.4,0,.2,1)' }))
  }
  add(tag, [
    { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0 },
    { opacity: 0, transform: 'translateY(8px) scale(.96)', offset: .24 },
    { opacity: 0, transform: 'translateY(8px) scale(.96)', offset: 1 },
  ])
  for (const card of deck.querySelectorAll('.deck-support')) {
    const from = getComputedStyle(card)
    add(card, [
      { transform: from.transform, opacity: from.opacity, offset: 0 },
      { opacity: from.opacity, offset: .18 },
      { transform: g.firstTransform, opacity: 0, offset: .24 },
      { transform: g.firstTransform, opacity: 0, offset: 1 },
    ])
  }
  for (const element of [...deck.querySelectorAll('.deck-arrow'), deck.parentElement.querySelector('.result-line'), deck.parentElement.querySelector('.card-position')]) {
    add(element, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: .24 }, { opacity: 0, offset: 1 }])
  }
  add(main, [
    { width: `${g.width}px`, height: `${g.height}px`, columnGap: `${g.gap}px`, transform: g.firstTransform, overflow: 'hidden', offset: 0 },
    { width: `${g.width}px`, height: `${g.height}px`, columnGap: `${g.gap}px`, transform: g.firstTransform, offset: .24 },
    { width: `${g.narrowWidth}px`, height: `${g.height}px`, columnGap: '0px', transform: g.narrowTransform, offset: .5 },
    { width: `${g.narrowWidth}px`, height: `${g.height}px`, columnGap: '0px', transform: g.finalTransform, offset: .78 },
    { width: `${g.narrowWidth}px`, height: `${g.height}px`, columnGap: '0px', transform: g.finalTransform, overflow: 'hidden', offset: 1 },
  ])
  add(main.querySelector('.card-detail'), [
    { opacity: 1, offset: 0 }, { opacity: 1, offset: .24 },
    { opacity: 0, offset: .5 }, { opacity: 0, offset: 1 },
  ])
  add(select, [
    { transform: 'translate(0,0)', offset: 0 },
    { transform: 'translate(0,0)', offset: .5 },
    { transform: g.buttonTransform, offset: .78 },
    { transform: g.buttonTransform, offset: 1 },
  ])
  add(select.querySelector('.select-forward-label'), [
    { opacity: 1, offset: 0 }, { opacity: 1, offset: .5 },
    { opacity: 0, offset: .55 }, { opacity: 0, offset: 1 },
  ])
  add(select.querySelector('.select-back-label'), [
    { opacity: 0, offset: 0 }, { opacity: 0, offset: .5 },
    { opacity: 1, offset: .55 }, { opacity: 1, offset: 1 },
  ])
  add(panel, [
    { opacity: 0, transform: 'perspective(900px) translateZ(-45px) scale(.97)', offset: 0 },
    { opacity: 0, transform: 'perspective(900px) translateZ(-45px) scale(.97)', offset: .78 },
    { opacity: 1, transform: 'perspective(900px) translateZ(0) scale(1)', offset: 1 },
  ])
  return animations
}
