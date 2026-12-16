import { categoryCodes } from './information'
export { categoryTone } from './api'
export function localizedName(value, lang) {
  return value?.name || value?.translatedName || value?.[lang === 'ko' ? 'nameKo' : 'nameEn'] || value?.nameEn || value?.nameKo || ''
}
export function filterNeighborhoods(items, selected, categoryCount) {
  if (!selected.length) return []
  return (items || []).filter(Boolean).filter(item => selected.length === categoryCount || categoryCodes(item).some(code => selected.includes(code)))
}
