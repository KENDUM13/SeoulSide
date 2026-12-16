import { demoData } from './demoData'

const array = value => Array.isArray(value) ? value : []
const code = value => typeof value === 'string' ? value : value?.code ?? null
const id = value => value == null ? null : String(value)
export function categoryTone(value) {
  return ({ HISTORY_HERITAGE: 'history', ARTS_CULTURE: 'arts', FAITH: 'faith', MARKET_FOOD: 'food', NATURE_PARK: 'nature' })[code(value)] || 'all'
}
export function normalizeCategories(rows) { return array(rows).map(row => ({ ...row, tone: categoryTone(row.code) })) }
export function normalizeSpot(row, district) {
  return {
    ...row, id: id(row.id), category: code(row.category), district: row.district || district,
    images: Array.isArray(row.images) ? row.images : row.imageUrl ? [{ url: row.imageUrl, source: row.imageSource, license: row.imageLicense }] : [],
    gettingThere: row.gettingThere || { address: row.address, latitude: row.latitude, longitude: row.longitude },
    stays: array(row.stays).map(stay => ({ ...stay, id: id(stay.id) })),
    ...(Array.isArray(row.otherSpots) ? { otherSpots: row.otherSpots.map(other => normalizeSpot(other, row.district || district)) } : {}),
  }
}
// The list and detail APIs send a short whyLocal summary. isSample marks demonstration (SAMPLE) figures.
const peakFields = value => ({ peakDayType: value.peakTime?.dayType ?? null, peakHourFrom: value.peakTime?.hourFrom ?? null, peakHourTo: value.peakTime?.hourTo ?? null, peakTime: null })
function normalizeWhyLocal(value) {
  return value ? { ...value, ...peakFields(value), isDemo: value.isSample === true } : null
}
// Convert bundled metrics into the detail screen fields.
export function normalizeMetrics(metrics, summary) {
  if (!metrics) return summary
  const year = /^\d{4}/.exec(metrics.periodFrom || '')?.[0]
  const hours = /^(\d{1,2})-(\d{1,2})$/.exec(metrics.analysisHours || '')
  return {
    ...summary, ...metrics, isDemo: metrics.isSample === true,
    analysisHours: hours ? `${hours[1].padStart(2, '0')}:00–${hours[2].padStart(2, '0')}:00` : metrics.analysisHours,
    ...peakFields(metrics), quietHourFrom: metrics.quietTime?.hourFrom ?? null, quietHourTo: metrics.quietTime?.hourTo ?? null,
    monthlyCrowd: array(metrics.monthly).filter(row => Number.isFinite(row.seasonIndex)).map(row => ({ month: row.month, value: row.seasonIndex })),
    monthlyLocalIndex: array(metrics.monthly).filter(row => row.valid !== false).map(row => ({ month: [year, String(row.month).padStart(2, '0')].filter(Boolean).join('-'), value: row.localIndex })),
  }
}
export function normalizeNeighborhood(row) {
  const roles = row.categories
  const categories = Array.isArray(roles)
    ? { primary: code(roles.find(role => role.role === 'PRIMARY')), secondary: roles.filter(role => role.role === 'SECONDARY').map(code).filter(Boolean) }
    : { primary: code(roles?.primary), secondary: array(roles?.secondary).map(code).filter(Boolean) }
  return { ...row, id: id(row.id), categories, whyLocal: normalizeWhyLocal(row.whyLocal),
    ...(Array.isArray(row.spots) ? { spots: row.spots.map(spot => normalizeSpot(spot, { id: id(row.id), name: row.name, nameKo: row.nameKo, nameEn: row.nameEn })) } : {}),
  }
}
function getNeighborhood(id, lang) {
  const row = demoData(lang).neighborhoods.find(item => item.id === String(id))
  if (!row) throw new Error('Unknown demo neighborhood')
  return row
}

export const api = {
  async overview(lang) {
    const { categories, neighborhoods } = demoData(lang)
    return { categories: normalizeCategories(categories), neighborhoods: neighborhoods.map(normalizeNeighborhood) }
  },
  async metrics(id, lang) {
    return normalizeMetrics(getNeighborhood(id, lang).whyLocal, null)
  },
  async neighborhood(id, lang) {
    const raw = getNeighborhood(id, lang)
    const item = normalizeNeighborhood(raw)
    return { ...item, whyLocal: normalizeMetrics(raw.whyLocal, item.whyLocal) }
  },
  async spot(id, lang) {
    const owner = demoData(lang).neighborhoods.find(item => item.spots.some(spot => spot.id === String(id)))
    if (!owner) throw new Error('Unknown demo attraction')
    const row = owner.spots.find(spot => spot.id === String(id))
    return normalizeSpot({ ...row, otherSpots: owner.spots.filter(spot => spot.id !== row.id) })
  },
}
