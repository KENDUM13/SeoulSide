import { isTourPhoto, photoSourceText } from './photoSources'
import { hasValue } from './information'
import { useState } from 'react'

export default function SpotPhoto({ spot, t }) {
  const [failed, setFailed] = useState([])
  const supplied = Array.isArray(spot.images) ? spot.images.filter(image => hasValue(image?.url)) : []
  const images = (supplied.length ? supplied : hasValue(spot.imageUrl) ? [{ url: spot.imageUrl, license: spot.imageLicense, source: spot.imageSource }] : [])
    .filter(image => !failed.includes(image.url)).slice(0, 3)
  const first = images[0]
  return <div className="spot-photo-group">
    {first ? <figure className="spot-photo-main"><img src={first.url} alt={t.spotPhoto} onError={() => setFailed((previous) => [...previous, first.url])} />{(first.license || first.source) && !isTourPhoto(first.source) && <figcaption>{photoSourceText(first)}</figcaption>}</figure>
      : <div className="spot-photo-placeholder"><svg viewBox="0 0 80 60" fill="none" aria-hidden="true"><rect x="5" y="5" width="70" height="50" rx="5" /><circle cx="25" cy="22" r="6" /><path d="m7 49 20-17 14 10 12-17 20 24" /></svg><span>{t.photoPending}</span></div>}
    {images.length > 1 && <div className="spot-photo-thumbnails">{images.slice(1).map((image, index) => <figure key={`${image.url}-${index}`}><img src={image.url} alt={`${t.spotPhoto} ${index + 2}`} onError={() => setFailed((previous) => [...previous, image.url])} />{(image.license || image.source) && !isTourPhoto(image.source) && <figcaption>{photoSourceText(image)}</figcaption>}</figure>)}</div>}
  </div>
}
