// Put each measured label on the nearest row with enough horizontal space.
export function labelRows(boxes, gap = 8, nearestIndex = -1) {
  const occupied = [], rows = Array(boxes.length).fill(0)
  boxes.map((box, index) => ({ ...box, index })).sort((a, b) =>
    a.index === nearestIndex ? -1 : b.index === nearestIndex ? 1 : a.left - b.left,
  ).forEach(box => {
    let row = 0
    while (occupied[row]?.some(other => box.left < other.right + gap && box.right + gap > other.left)) row++
    rows[box.index] = row
    ;(occupied[row] ||= []).push(box)
  })
  return rows
}
