import { useState } from 'react'
import { useUiText } from './translation/translationContext'
import SpotMap from './SpotMap'
import { VisitTimingNote } from './LocalStory'
import { hasValue as present, valuesOf, spotList, linesOf } from './information'
import { categoryTone, localizedName } from './mainScreenData'
import { coordinatesOf } from './mapLinks'

const valueText = value => Array.isArray(value) ? valuesOf(value).join(', ') : String(value)

function DetailSection({ title, children }) {
  return <section className="spot-detail-section"><h3>{title}</h3>{children}</section>
}

export default function SpotDetails({ spot, neighborhood, lang, t, categoryName, interactive = true, onOpenRelated }) {
  const ui = useUiText()
  const [selectedPin, setSelectedPin] = useState(null)
  const point = coordinatesOf(spot)
  const others = (spot.otherSpots === undefined ? spotList(neighborhood).filter(other => other.id !== spot.id) : valuesOf(spot.otherSpots)).filter(other => present(localizedName(other, lang)) || present(other?.category))
  const tips = linesOf(spot.visitTips), stays = valuesOf(spot.stays).filter(stay => present(localizedName(stay, lang)) || present(stay?.address) || present(stay?.description) || present(stay?.stayType) || present(stay?.source) || !!coordinatesOf(stay))
  const stayTypeName = code => ({ HOTEL: ui("Hotel", "호텔"), GUESTHOUSE: ui("Guesthouse", "게스트하우스"), HANOK: ui("Hanok", "한옥"), HOSTEL: ui("Hostel", "호스텔"), OTHER: ui("Other", "기타") })[code] || code
  const visitFields = ['hours', 'closedDays', 'admissionFee', 'timeToSpend', 'sourceLabel']
  const travel = spot.gettingThere
  const hasTravel = present(travel?.address) || present(travel?.nearestStation) || !!point
  if (!(tips.length || visitFields.some(key => present(spot.visitInfo?.[key])) || hasTravel || others.length || stays.length)) return null
  return <div className="spot-detail-info" aria-label={t.spotDetail} aria-hidden={!interactive} inert={!interactive ? true : undefined}>
    {tips.length > 0 && <DetailSection title={t.visitTips}><ul>{tips.map((tip, index) => <li key={index}>{tip}</li>)}</ul></DetailSection>}
    {visitFields.some((key) => present(spot.visitInfo?.[key])) && <DetailSection title={t.visitInfo}><dl>{visitFields.map((key) => present(spot.visitInfo?.[key]) && <div key={key}><dt>{t[key]}</dt><dd>{valueText(spot.visitInfo[key])}</dd></div>)}</dl></DetailSection>}
    <VisitTimingNote metric={neighborhood?.whyLocal} />
    {hasTravel && <DetailSection title={t.getting}><dl>{['nearestStation', 'address'].map((key) => present(travel?.[key]) && <div key={key}><dt>{t[key] || t.station}</dt><dd>{valueText(travel[key])}</dd></div>)}{point && <><div><dt>{ui("Latitude", "위도")}</dt><dd className="map-latitude">{point.latitude.toFixed(2)}</dd></div><div><dt>{ui("Longitude", "경도")}</dt><dd>{point.longitude}</dd></div></>}</dl>
      {point && <>
        <p className="map-demo-note">{ui("Fictional locations · Demo map", "가상 장소 · 시연 지도")}</p>
        <SpotMap key={spot.id} spot={spot} stays={stays.slice(0, 3)} lang={lang} selectedId={selectedPin} onSelect={setSelectedPin} />
        {stays.some(stay => coordinatesOf(stay)) && <p className="map-stay-legend">{ui("Stays", "숙소")}: {stays.slice(0, 3).filter(stay => coordinatesOf(stay)).map(stay => `${stays.indexOf(stay) + 1}. ${localizedName(stay, lang)}`).join(' · ')}</p>}
      </>}
    </DetailSection>}
    {stays.length > 0 && <DetailSection title={t.whereToStay}><ul className="stay-list">{stays.slice(0, 3).map((stay, index) => <li key={stay.id || index}>{present(localizedName(stay, lang)) && <strong>{index + 1}. {localizedName(stay, lang)}</strong>}{present(stay.stayType) && <p>{ui("Type", "숙소 유형")}: {stayTypeName(stay.stayType)}</p>}{present(stay.address) && <p>{stay.address}</p>}{present(stay.description) && <p>{stay.description}</p>}{present(stay.source) && <p>{t.sourceLabel}: {stay.source}</p>}{point && coordinatesOf(stay) && <button type="button" className="demo-stay-open" onClick={() => setSelectedPin(stay.id)}>{ui("Show on demo map", "시연 지도에서 보기")}</button>}</li>)}</ul></DetailSection>}
    {!!others.length && <DetailSection title={t.otherSpots}><ul className="other-spots">{others.map((other) => <li key={other.id}>{present(localizedName(other, lang)) && <strong>{other.id != null && onOpenRelated ? <button type="button" className="other-spot-link" disabled={!interactive} onClick={() => onOpenRelated(other)}>{localizedName(other, lang)}</button> : localizedName(other, lang)}</strong>}{other.category && <span className={`category-tag tone-${categoryTone(other.category)}`}>{categoryName(other.category)}</span>}</li>)}</ul></DetailSection>}
  </div>
}
