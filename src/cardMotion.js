  export const CARD_MOTION_MS = 820

export function visibleCardIndices(count, activeIndex) {
  if (count < 1) return []
  return Array.from({ length: count }, (_, index) => index)
    .filter((index) => Math.abs(index - activeIndex) <= 3)
}

export function transitionCardIndices(count, fromIndex, toIndex) {
  return [...new Set([
    ...visibleCardIndices(count, fromIndex),
    ...visibleCardIndices(count, toIndex),
  ])].sort((a, b) => a - b)
}

// A fourth slot is an invisible staging position for cards entering/leaving
// the three visible slots. Each visible card always represents one real item.
export function cardPose(index, activeIndex, width, height, compact = false) {
  const distance = index - activeIndex
  const level = Math.min(4, Math.abs(distance))
  const side = Math.sign(distance)
  const shrink = level * (compact ? 7 : 10)
  const offsets = compact ? [0, 16, 23, 28, 36] : [0, 30, 50, 60, 70]
  return {
    transform: `translateX(${side * (offsets[level] + shrink)}px) scale(${Math.max(0.1, 1 - 2 * shrink / Math.max(width, 1))}, ${Math.max(0.1, 1 - 2 * shrink / Math.max(height, 1))})`,
    opacity: level > 3 ? 0 : 1,
    zIndex: 20 - level,
    backgroundColor: ['#ffffff', '#f0eff4', '#dedde8', '#c9c7da', '#c9c7da'][level],
  }
}

export function resolvePreviewSide(activeIndex, count, preferred = 'right') {
  if (count < 2) return null
  if (preferred === 'left' && activeIndex > 0) return 'left'
  if (preferred === 'right' && activeIndex < count - 1) return 'right'
  return activeIndex > 0 ? 'left' : 'right'
}

export function isPreviewCard(index, activeIndex, side) {
  return side === 'left' ? index === activeIndex - 1 : side === 'right' ? index === activeIndex + 1 : false
}

export function cardPresentation(index, activeIndex, width, height, compact, side, panelWidth) {
  const pose = cardPose(index, activeIndex, width, height, compact)
  const distance = index - activeIndex
  const level = Math.min(4, Math.abs(distance))
  const extraOffset = [0, 0, 20, 30, 40][level]
  const shrink = level * (compact ? 7 : 10)
  const foldedOffset = compact ? 16 : 30
  const mainOffset = Math.max(0, (panelWidth - foldedOffset) / 2)
  // Both piles have fixed mirrored anchors. Only the main card responds to
  // pointer direction; navigation interpolates between these same anchors.
  const x = distance === 0
    ? side === 'left' ? mainOffset : side === 'right' ? -mainOffset : 0
    : Math.sign(distance) * ((panelWidth + foldedOffset) / 2 + extraOffset + shrink)
  const transform = pose.transform.replace(/^translateX\([^)]*\)/, `translateX(${x}px)`)
  return {
    ...pose,
    transform,
    clipPath: 'inset(0px 0px 0px 0px round 14px)',
  }
}
