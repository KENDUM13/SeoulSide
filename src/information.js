// Zero and false are data; missing values must not reserve a visible row.
export function hasValue(value) {
  if (value == null) return false
  if (typeof value === 'string') return value.trim().length > 0 && value.trim().toUpperCase() !== 'NULL'
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.some(hasValue)
  return true
}
export const valuesOf = value => Array.isArray(value) ? value.filter(hasValue) : []
export const spotList = item => valuesOf(item?.spots).filter(spot => typeof spot === 'object')
export const categoryCodes = item => [item?.categories?.primary, ...valuesOf(item?.categories?.secondary)].filter(hasValue)

export const linesOf = value => typeof value === 'string' ? value.split(/\r?\n/).map(line => line.trim()).filter(hasValue) : valuesOf(value)

// Use the same category filter and three-card limit for counts and choices.
export const matchingSpotChoices = (item, selected, categoryCount) => {
  const rows = Array.isArray(item?.spots) ? spotList(item) : valuesOf(item?.topSpots)
  return rows.filter(spot => selected.length === categoryCount || selected.includes(spot.category ?? spot.categoryCode)).slice(0, 3)
}
