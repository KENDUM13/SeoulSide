export const NEIGHBORHOOD_GATHER_MS = 460

// Keep the selected card in front while all other cards converge behind it.
// The filled end frames remain in place for the subsequent expansion snapshot.
export function gatherNeighborhoodCards(source, container, { paused = false } = {}) {
  const animations = []
  let reversing = false
  const previousPosition = source.style.position
  const previousZIndex = source.style.zIndex
  source.style.position = 'relative'
  source.style.zIndex = '5'
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const target = source.getBoundingClientRect()
    for (const card of container.querySelectorAll('.neighborhood-basic-card')) {
      if (card === source) continue
      const box = card.getBoundingClientRect()
      const x = target.left + target.width / 2 - box.left - box.width / 2
      const y = target.top + target.height / 2 - box.top - box.height / 2
      const initial = getComputedStyle(card).transform
      const base = initial === 'none' ? '' : initial
      const gathered = `translate(${x}px, ${y}px) ${base} scale(.94)`
      animations.push(card.animate([
        { transform: initial, opacity: 1, offset: 0 },
        { transform: gathered, opacity: .85, offset: .78 },
        { transform: gathered, opacity: 0, offset: 1 },
      ], { duration: NEIGHBORHOOD_GATHER_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }))
    }
  }
  if (paused) animations.forEach(animation => { animation.pause(); animation.currentTime = NEIGHBORHOOD_GATHER_MS })
  // A new viewport invalidates captured pixel offsets. Finish moving cards and
  // remeasure a paused gather immediately before it scatters.
  const resize = () => {
    if (!paused || reversing) animations.forEach(animation => { if (animation.playState !== 'finished') animation.finish() })
  }
  window.addEventListener('resize', resize)
  return {
    reverse(speed = 1) {
      reversing = true
      if (paused) {
        animations.forEach(animation => { animation.currentTime = 0 })
        const target = source.getBoundingClientRect()
        for (const animation of animations) {
          const card = animation.effect.target, box = card.getBoundingClientRect()
          const initial = getComputedStyle(card).transform
          const base = initial === 'none' ? '' : initial
          const gathered = `translate(${target.left + target.width / 2 - box.left - box.width / 2}px, ${target.top + target.height / 2 - box.top - box.height / 2}px) ${base} scale(.94)`
          animation.effect.setKeyframes([{ transform: initial, opacity: 1, offset: 0 }, { transform: gathered, opacity: .85, offset: .78 }, { transform: gathered, opacity: 0, offset: 1 }])
          animation.currentTime = NEIGHBORHOOD_GATHER_MS
        }
      }
      animations.forEach(animation => { animation.playbackRate = -speed; animation.play() })
      return Promise.all(animations.map(animation => animation.finished))
    },
    finished: Promise.all(animations.map(animation => animation.finished)),
    cancel() {
      window.removeEventListener('resize', resize)
      animations.forEach(animation => animation.cancel())
      source.style.position = previousPosition
      source.style.zIndex = previousZIndex
    },
  }
}
