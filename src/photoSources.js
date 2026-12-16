import { hasValue } from './information'

export const isTourPhoto = source => /tour\s*api|한국관광공사|korea tourism organization/i.test(source || '')
export const photoSourceText = photo => [photo.source, photo.license].filter(hasValue).join(' · ')
