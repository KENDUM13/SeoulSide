import { useEffect, useRef } from 'react'

const strokes = [
  'M 95 34 C 122 7 59 8 35 35 C 5 69 101 61 82 103 C 65 139 -2 140 13 117 Q 24 102 51 101',
  'M 79 111 C 106 108 129 86 116 82 C 101 78 83 109 94 118 C 109 130 138 103 145 89 C 132 89 120 116 136 120 C 150 124 169 93 158 86 C 151 81 144 89 147 96 C 151 105 171 104 183 90 C 176 105 164 120 178 120 C 192 120 206 99 213 89 C 205 106 196 122 207 120 C 221 117 250 78 264 53 C 290 7 271 10 246 53 C 231 79 213 122 234 121 Q 253 120 274 99',
  'M 389 34 C 416 7 353 8 329 35 C 299 69 395 61 376 103 C 359 139 292 140 307 117 Q 318 102 345 101',
  'M 374 112 Q 398 105 411 89 C 402 104 392 120 405 120 C 416 120 431 104 440 91 C 452 76 463 85 456 94 C 438 75 415 117 431 120 C 452 123 480 72 494 44 C 510 9 498 8 477 46 C 465 71 445 113 454 119 C 467 128 495 105 506 90 C 522 73 535 81 529 91 C 523 101 501 110 494 109 C 492 126 511 132 554 100',
  'M 425 72 l 1 -1',
]

const flyIn = 'M -460 68 C -250 14 -62 0 95 34'
const liftTime = 80

export default function WelcomeTitle({ onWritten }) {
  const paths = useRef([])
  const approach = useRef(null)
  const comet = useRef(null)
  const trail = useRef(null)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) {
      onWritten()
      return
    }

    const lines = paths.current.map(path => ({ path, length: path.getTotalLength() }))
    const total = lines.reduce((sum, line) => sum + line.length, 0)
    const travelLength = approach.current.getTotalLength()
    const travelTime = 420
    const writingTime = 1950
    const startedAt = performance.now()
    let frame

    function move(point, tail) {
      comet.current.setAttribute('transform', `translate(${point.x} ${point.y})`)
      trail.current.setAttribute('d', `M ${tail.x} ${tail.y} Q ${(tail.x + point.x) / 2} ${(tail.y + point.y) / 2 + 3} ${point.x} ${point.y}`)
    }

    function finish() {
      cancelAnimationFrame(frame)
      lines.forEach(({ path }) => { path.style.visibility = 'visible'; path.style.strokeDashoffset = '0' })
      onWritten()
    }

    function draw(now) {
      let elapsed = now - startedAt
      if (elapsed < travelTime) {
        const distance = travelLength * Math.max(0, elapsed / travelTime)
        move(approach.current.getPointAtLength(distance), approach.current.getPointAtLength(Math.max(0, distance - 70)))
      } else {
        elapsed -= travelTime
        let current = false
        for (const [index, { path, length }] of lines.entries()) {
          const duration = length / total * writingTime
          const progress = Math.max(0, Math.min(1, elapsed / duration))
          path.style.visibility = progress > 0 ? 'visible' : 'hidden'
          path.style.strokeDashoffset = String(1 - progress)
          if (!current && elapsed >= 0 && elapsed < duration) {
            const distance = length * progress
            move(path.getPointAtLength(distance), path.getPointAtLength(Math.max(0, distance - 26)))
            current = true
          } else if (!current && elapsed >= duration && elapsed < duration + liftTime && lines[index + 1]) {
            const from = path.getPointAtLength(length)
            const to = lines[index + 1].path.getPointAtLength(0)
            const mix = (elapsed - duration) / liftTime
            const point = { x: from.x + (to.x - from.x) * mix, y: from.y + (to.y - from.y) * mix }
            move(point, point)
            current = true
          }
          elapsed -= duration + liftTime
        }
        if (!current) {
          finish()
          return
        }
      }
      frame = requestAnimationFrame(draw)
    }

    function changeMotion(event) {
      if (event.matches) finish()
    }
    frame = requestAnimationFrame(draw)
    motion.addEventListener('change', changeMotion)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', changeMotion)
    }
  }, [onWritten])

  return <svg className="welcome-title-art" viewBox="0 0 565 145" aria-hidden="true">
    <path ref={approach} d={flyIn} fill="none" stroke="none" />
    {strokes.map((d, index) => <path className="welcome-title-stroke" key={d} ref={node => { paths.current[index] = node }} d={d} pathLength="1" />)}
    <path className="welcome-comet-trail" ref={trail} />
    <g className="welcome-comet" ref={comet} transform="translate(-460 68)">
      <circle r="6" fill="#ffe873" />
      <circle r="3" fill="#fff9e2" />
    </g>
  </svg>
}
