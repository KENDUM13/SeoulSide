import { useLayoutEffect, useRef } from 'react'
import { useUiText } from './translation/translationContext'
import { coordinatesOf } from './mapLinks'
import { localizedName } from './mainScreenData'

function PinMap({ places, selectedId, onSelect, lang, large = false }) {
  const ui = useUiText()
  const points = places.flatMap((place, index) => {
    const point = coordinatesOf(place)
    return point ? [{ place, point, index }] : []
  })
  const north = Math.max(...points.map(({ point }) => point.latitude))
  const south = Math.min(...points.map(({ point }) => point.latitude))
  const east = Math.max(...points.map(({ point }) => point.longitude))
  const west = Math.min(...points.map(({ point }) => point.longitude))

  function position(point, value, minimum, maximum) {
    return maximum > minimum ? 16 + 68 * (point[value] - minimum) / (maximum - minimum) : 50
  }

  return <div className={`spot-map-tiles demo-map ${large ? 'demo-map-large' : ''}`} role="group" aria-label={ui('Fictional locations map', '가상 장소 지도')}>
    {points.map(({ place, point, index }) => {
      const left = position(point, 'longitude', west, east)
      const top = 100 - position(point, 'latitude', south, north)
      const active = place.id === selectedId
      const name = localizedName(place, lang)
      return <button type="button" key={place.id} aria-pressed={active} aria-label={name} title={name}
        className={`location-pin ${index === 0 ? 'tourist-pin' : 'stay-pin'}`} style={{ left: left + '%', top: top + '%' }}
        onClick={() => onSelect(place.id)}>{index === 0 ? ui('Spot', '관광지') : index}</button>
    })}
  </div>
}

export default function SpotMap({ spot, stays, lang, selectedId, onSelect }) {
  const ui = useUiText()
  const dialog = useRef(null)
  const places = [spot, ...stays]
  const selected = places.find(place => place.id === selectedId) || spot

  useLayoutEffect(() => {
    const node = dialog.current
    if (selectedId && !node.open) node.showModal()
    if (!selectedId && node.open) node.close()
  }, [selectedId])

  return <>
    <div className="spot-map-preview">
      <PinMap places={places} selectedId={spot.id} onSelect={onSelect} lang={lang} />
      <button type="button" className="demo-map-open" onClick={() => onSelect(spot.id)}>{ui('Open demo map', '시연 지도 열기')}</button>
    </div>
    <dialog ref={dialog} className="demo-map-dialog" onClose={() => onSelect(null)} aria-label={ui('Demo map', '시연 지도')}>
      <div className="demo-map-dialog-heading"><strong>{ui('Fictional locations', '가상 장소')}</strong>
        <button type="button" autoFocus onClick={() => onSelect(null)}>{ui('Close', '닫기')}</button></div>
      <PinMap places={places} selectedId={selected.id} onSelect={onSelect} lang={lang} large />
      <p><strong>{localizedName(selected, lang)}</strong> · {selected.gettingThere?.address || selected.address}</p>
    </dialog>
  </>
}
