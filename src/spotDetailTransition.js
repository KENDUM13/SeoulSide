export const SPOT_DETAIL_MS = 1050

function documentBox(element) {
  const box = element.getBoundingClientRect()
  return { left: box.left + window.scrollX, top: box.top + window.scrollY, width: box.width, height: box.height }
}

export function measureSpotDetail(panel, id) {
  const options = panel.querySelector('.spot-options')
  const option = [...options.querySelectorAll('.spot-option')].find(node => node.dataset.spotId === id)
  const card = option.querySelector('.spot-info-card')
  const listBox = options.getBoundingClientRect(), cardBox = card.getBoundingClientRect()
  const sourceBasicWidth = card.querySelector('.spot-basic').offsetWidth
  const style = getComputedStyle(card)
  const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 4
  const basicWidth = Math.min(sourceBasicWidth, Math.max(1, (listBox.width - horizontalPadding - 26) * .42))
  return {
    sourceCard: documentBox(card),
    sourceOptions: [...options.querySelectorAll('.spot-option')].map(node => ({ id: node.dataset.spotId, ...documentBox(node.querySelector('.spot-info-card')) })),
    stacked: window.innerWidth <= 760 || window.matchMedia('(orientation: portrait)').matches,
    sourceWidth: cardBox.width, sourceHeight: cardBox.height,
    listHeight: listBox.height, targetWidth: listBox.width,
    basicWidth, sourceBasicWidth, rightWidth: Math.max(1, listBox.width - horizontalPadding - basicWidth - 26),
  }
}

export function buildSpotDetailTransition(panel, id, geometry) {
  const g = geometry, options = panel.querySelector('.spot-options')
  const option = [...options.querySelectorAll('.spot-option')].find(node => node.dataset.spotId === id)
  const card = option.querySelector('.spot-info-card'), detail = card.querySelector('.spot-detail-info')
  const listBox = documentBox(options), cardBox = documentBox(card)
  const anchorX = g.sourceCard.left + g.sourceCard.width / 2
  const anchorY = g.sourceCard.top + g.sourceCard.height / 2
  const startX = g.sourceCard.left - cardBox.left, startY = g.sourceCard.top - cardBox.top
  const endX = (g.targetCard?.left ?? listBox.left) - cardBox.left, endY = (g.targetCard?.top ?? listBox.top) - cardBox.top
  const animations = [], restored = new Map()
  const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : SPOT_DETAIL_MS
  const add = (element, frames) => element && animations.push(element.animate(frames, { duration, fill: 'both', easing: 'cubic-bezier(.4,0,.2,1)' }))
  const set = (element, style) => {
    restored.set(element, element.getAttribute('style'))
    Object.assign(element.style, style)
  }
  const cleanup = () => restored.forEach((style, element) => { if (style === null) element.removeAttribute('style'); else element.setAttribute('style', style) })
  if (g.compactGhost) add(g.compactGhost, [{ opacity: 1 }, { opacity: 0, offset: .32 }, { opacity: 0 }])

  for (const other of options.querySelectorAll('.spot-option')) {
    if (other === option) continue
    const otherCard = other.querySelector('.spot-info-card')
    const original = g.sourceOptions.find(node => node.id === other.dataset.spotId)
    // Absolute frames use the same document-space anchor as the selected card.
    // Removing the neighborhood card cannot change their convergence point.
    set(otherCard, { position: 'absolute', margin: '0', transformOrigin: 'center', zIndex: '1' })
    const size = { width: `${original.width}px`, height: `${original.height}px` }
    const from = { left: `${original.left - listBox.left}px`, top: `${original.top - listBox.top}px` }
    const to = { left: `${anchorX - listBox.left - original.width / 2}px`, top: `${anchorY - listBox.top - original.height / 2}px` }
    add(otherCard, [
      { ...size, ...from, transform: 'scale(1)', opacity: 1, offset: 0 },
      { ...size, ...to, transform: 'scale(.97)', opacity: 1, offset: .28 },
      { ...size, ...to, transform: 'scale(.97)', opacity: 0, offset: .32 },
      { ...size, ...to, transform: 'scale(.97)', opacity: 0, offset: 1 },
    ])
  }

  const style = getComputedStyle(card)
  const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + 4
  const height = g.targetHeight ?? (g.stacked ? Math.max(g.sourceHeight, card.scrollHeight + 4) : Math.max(g.sourceHeight, (detail?.scrollHeight ?? 0) + padding, card.querySelector('.spot-basic').scrollHeight + padding))
  const columns = g.stacked ? {} : { gridTemplateColumns: `${g.sourceBasicWidth}px ${g.rightWidth}px` }
  // Reserve the visible content bounds, including cards translated out of flow.
  // The footer must follow those bounds, not just the untransformed grid height.
  const sourceBottoms = [g.sourceCard.top + g.sourceCard.height]
  for (const original of g.sourceOptions) {
    sourceBottoms.push(original.top + original.height, anchorY + original.height / 2)
  }
  if (g.compactGhost) {
    const ghostBox = documentBox(g.compactGhost)
    sourceBottoms.push(ghostBox.top + ghostBox.height)
  }
  const sourceContentHeight = Math.max(0, ...sourceBottoms.map(bottom => bottom - listBox.top))
  const targetContentHeight = Math.max(height, endY + height)
  add(options, [{ height: `${sourceContentHeight}px`, offset: 0 }, { height: `${sourceContentHeight}px`, offset: .32 }, { height: `${targetContentHeight}px`, offset: 1 }])
  add(card, [
    { width: `${g.sourceWidth}px`, height: `${g.sourceHeight}px`, ...columns, transform: `translate(${startX}px, ${startY}px)`, overflow: 'hidden', offset: 0 },
    { width: `${g.sourceWidth}px`, height: `${g.sourceHeight}px`, ...columns, transform: `translate(${startX}px, ${startY}px)`, overflow: 'hidden', offset: .32 },
    { width: `${g.targetWidth}px`, height: `${height}px`, ...(g.stacked ? {} : { gridTemplateColumns: `${g.basicWidth}px ${g.rightWidth}px` }), transform: `translate(${endX}px, ${endY}px)`, overflow: 'hidden', offset: 1 },
  ])
  if (!g.stacked) add(card.querySelector('.spot-basic'), [{ width: `${g.sourceBasicWidth}px`, offset: 0 }, { width: `${g.sourceBasicWidth}px`, offset: .32 }, { width: `${g.basicWidth}px`, offset: 1 }])
  add(detail, [{ opacity: 0, transform: 'translateX(20px)', offset: 0 }, { opacity: 0, transform: 'translateX(20px)', offset: .32 }, { opacity: 1, transform: 'translateX(0)', offset: 1 }])
  return { animations, cleanup }
}
