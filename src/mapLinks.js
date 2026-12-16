export function coordinatesOf(spot) {
  const source = spot?.gettingThere || spot
  const lat = source?.latitude
  const lon = source?.longitude
  const numeric = (value) => (typeof value === 'number' || typeof value === 'string') && String(value).trim() !== '' && Number.isFinite(Number(value))
  if (!numeric(lat) || !numeric(lon)) return null
  const latitude = Number(lat), longitude = Number(lon)
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
  return { latitude, longitude }
}
