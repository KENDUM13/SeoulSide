// Generate one or two separate paths from quadrant II to quadrant IV.
export function createMeteorShower(width, height, random = Math.random, timestamp = Date.now()) {
  const count = random() < .5 ? 1 : 2
  return Array.from({ length: count }, (_, index) => {
    const startX = (5 + index * 22 + random() * (count === 2 ? 18 : 40)) / 100 * width
    const startY = (5 + random() * 35) / 100 * height
    const endX = (55 + random() * 40) / 100 * width
    const endY = (55 + random() * 35) / 100 * height
    const dx = endX - startX, dy = endY - startY
    return { id: `${timestamp}-${index}`, startX, startY, dx, dy,
      angle: Math.atan2(dy, dx) * 180 / Math.PI,
      duration: 1000 + random() * 500,
      color: random() < .5 ? '#ffe873' : '#cfc9f5' }
  })
}