import ApiState from './ApiState'
import { hasValue } from './information'
import { categoryTone, localizedName } from './mainScreenData'
import SpotPhoto from './SpotPhoto'
import SpotDetails from './SpotDetails'

export default function SpotChoices({ resource, spots, neighborhood, lang, t, categoryName, selectedId, detailPhase, detailGeometry, onOpen, onOpenRelated, cardWidth, cardHeight, availableWidth }) {
  const expanded = detailPhase !== 'list'
  const emptySpace = Math.max(0, (availableWidth - spots.length * cardWidth) / (spots.length + 1))
  const optionsStyle = {
    gridTemplateColumns: `repeat(${spots.length}, ${cardWidth}px)`,
    columnGap: `${emptySpace}px`,
    paddingInline: `${emptySpace}px`,
    '--list-card-height': `${cardHeight}px`,
    ...(expanded && detailGeometry ? { height: `${detailGeometry.listHeight}px`, '--detail-basic-width': `${detailGeometry.basicWidth}px`, '--detail-right-width': `${detailGeometry.rightWidth}px` } : {}),
  }
  return <>
    <h2 className="spot-panel-title">{expanded ? t.spotDetail : t.chooseSpot}</h2>
    {spots.length ? <div className={`spot-options ${expanded ? 'has-spot-detail' : ''}`} style={optionsStyle}>
      {spots.map((spot) => {
        const active = expanded && spot.id === selectedId
        const hidden = expanded && !active
        const pending = active && (resource.loading || resource.error)
        return <div className={`spot-option ${active ? 'active-spot-option' : ''}`} data-spot-id={spot.id} key={spot.id} aria-hidden={hidden} inert={hidden ? true : undefined}>
          <article className={`spot-info-card ${active ? 'spot-detail-active' : ''} ${pending ? 'api-card-pending' : ''}`} aria-label={localizedName(spot, lang)}>
            {!expanded && <button type="button" className="spot-card-open" aria-label={`${t.select} · ${localizedName(spot, lang)}`} onClick={() => onOpen(spot.id)} />}
            <div className="spot-basic">
              <SpotPhoto key={spot.id} spot={spot} t={t} />
              <div className="spot-basic-copy">
              {hasValue(localizedName(spot, lang)) && <h3 className="spot-name">{localizedName(spot, lang)}</h3>}
              {hasValue(localizedName(spot.district, lang)) && <p className="spot-district">{localizedName(spot.district, lang)}</p>}
              {hasValue(spot.summary) && <p className="spot-summary">{spot.summary}</p>}
              {hasValue(spot.description) && <p className="spot-description">{spot.description}</p>}
              {hasValue(spot.address) && <p className="spot-address">{spot.address}</p>}
              {hasValue(spot.category) && <span className={`badge spot-category-badge category-tag tone-${categoryTone(spot.category)}`}>{categoryName(spot.category)}</span>}
              </div>
            </div>
            {pending && <ApiState lang={lang} error={resource.error} onRetry={resource.retry} />}
            {active && <SpotDetails spot={spot} neighborhood={neighborhood} lang={lang} t={t} categoryName={categoryName} interactive={detailPhase === 'detail'} onOpenRelated={onOpenRelated} />}
          </article>
        </div>
      })}
    </div> : <p className="spot-empty">{t.emptyMatches}</p>}
  </>
}
