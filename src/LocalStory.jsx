import { useContext, useState, useLayoutEffect, useRef } from 'react'
import { labelRows } from './labelRows'
import { TranslationContext, useUiText } from './translation/translationContext'
import { hasValue, valuesOf } from './information'
import { clock, localStory, monthName } from './localStoryText'

export function LocalTierBadge({ tier }) {
  const ui = useUiText()
  const label = { LOCAL: ui("Local", "로컬"), NEAR_LOCAL: ui("Near-local", "준로컬"), EVERYDAY: ui("Everyday area", "생활권"), KNOWN: ui("Well-known", "알려진 동네"), QUIET: ui("Quiet", "한산") }[tier]
  return label ? <span className={`local-tier-badge tier-${tier.toLowerCase().replace('_', '-')}`}>{label}</span> : null
}

// Card summary: one headline and two short lines instead of the raw index.
export function LocalSummary({ metric }) {
  const ui = useUiText(), { lang } = useContext(TranslationContext)
  const story = localStory(metric, ui, lang)
  return <div className="visitor-metrics local-summary">
    <LocalTierBadge tier={metric.localTier} />
    {metric.isDemo && <p className="local-index-guide">{ui("Demo data · Not actual visitor statistics", "시연용 임의 데이터 · 실제 통계 아님")}</p>}
    {hasValue(story.index) && <div className="local-index-heading"><div><strong>{story.index}</strong><span>{ui("Local index · lower means fewer foreign visitors", "로컬 지수 · 낮을수록 외국인이 적은 동네")}</span></div></div>}
    {hasValue(story.mood) && <p className="local-story-line">{story.mood}</p>}
    {hasValue(story.peak) && <p className="local-story-line">{story.peak}</p>}
  </div>
}

// Where this neighborhood sits between a locals' area and the famous tourist areas.
function PositionBar({ metric, name }) {
  const ui = useUiText()
  const trackRef = useRef(null)
  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    let active = true
    const layout = () => {
      if (!active) return
      for (const [selector, edge, base, margin] of [
        ['.local-position-name', 'bottom', 16, 'marginTop'],
        ['.local-position-value', 'top', 14, 'marginBottom'],
      ]) {
        const labels = [...track.querySelectorAll(selector)]
        const rows = labelRows(labels.map(label => {
          const rect = label.getBoundingClientRect()
          return { left: rect.left, right: rect.right }
        }), 8, selector === '.local-position-name' ? labels.findIndex(label => label.classList.contains('is-here')) : -1)
        labels.forEach((label, index) => { label.style[edge] = `${base + rows[index] * 18}px` })
        track.style[margin] = `${30 + Math.max(0, ...rows) * 18}px`
      }
    }
    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(track)
    document.fonts?.ready.then(layout)
    document.fonts?.addEventListener('loadingdone', layout)
    return () => { active = false; observer.disconnect(); document.fonts?.removeEventListener('loadingdone', layout) }
  }, [metric, name, ui])
  const marks = valuesOf(metric.benchmarks).filter(mark => Number.isFinite(mark?.localIndex)).sort((a, b) => a.localIndex - b.localIndex)
  if (!marks.length || !Number.isFinite(metric.localIndex)) return null
  const max = Math.max(metric.localIndex, ...marks.map(mark => mark.localIndex)) * 1.06
  const at = value => `${Math.min(100, Math.max(0, value / max * 100)).toFixed(1)}%`
  const summary = `${name}: ${metric.localIndex.toFixed(2)}. ${marks.map(mark => `${mark.name}: ${mark.localIndex.toFixed(2)}`).join(', ')}`
  return <figure className="local-position" role="img" aria-label={`${ui("Local index compared with famous tourist areas", "유명 관광지와 비교한 로컬 지수")}. ${summary}`}>
    <div className="local-position-track" ref={trackRef}>
      <svg className="local-position-dot is-here" style={{ left: at(metric.localIndex) }} viewBox="0 0 32 32" aria-hidden="true"><path d="m16 2 4.2 9 9.8 1.2-7.2 6.7 2 9.8-8.8-4.9-8.8 4.9 2-9.8L2 12.2l9.8-1.2Z" fill="#f5bd38" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></svg><span className="local-position-name is-here" style={{ left: at(metric.localIndex) }}>{name}</span><span className="local-position-value is-here" style={{ left: at(metric.localIndex) }}>{metric.localIndex.toFixed(2)}</span>
      {marks.map(mark => <span key={mark.name}><span className="local-position-dot" style={{ left: at(mark.localIndex) }} /><span className="local-position-name" style={{ left: at(mark.localIndex) }}>{mark.name}</span><span className="local-position-value" style={{ left: at(mark.localIndex) }}>{mark.localIndex.toFixed(2)}</span></span>)}
    </div>
    <figcaption><span>{ui("Locals' area", "현지인 동네")}</span><span>{ui("Tourist area", "외국인 관광지")}</span></figcaption>
  </figure>
}

function CrowdBars({ values, labels, highlight, label }) {
  return <figure className="crowd-chart" role="img" aria-label={`${label}. ${values.map((value, index) => `${labels[index]}: ${Number.isFinite(value) ? Math.round(value) : '-'}`).join(', ')}`}>
    <div className="crowd-bars">{values.map((value, index) => <span key={index} className={highlight(index) ? 'is-peak' : undefined} style={{ height: `${Number.isFinite(value) ? Math.max(2, Math.min(100, value)) : 0}%` }} title={`${labels[index]} · ${Number.isFinite(value) ? Math.round(value) : '-'}`} />)}</div>
    <div className="crowd-axis" aria-hidden="true">{labels.map((text, index) => <span key={index}>{index % Math.ceil(labels.length / 6) === 0 ? text : ''}</span>)}</div>
  </figure>
}

// Detail screen: three questions a visitor would ask, answered from the population data.
export function LocalStorySections({ item, name }) {
  const ui = useUiText(), { lang } = useContext(TranslationContext)
  const metric = item.whyLocal, story = localStory(metric, ui, lang)
  const [dayType, setDayType] = useState(null)
  const shownDay = dayType || metric.peakDayType || 'WEEKEND'
  const hourly = valuesOf(shownDay === 'WEEKDAY' ? metric.hourly?.weekday : metric.hourly?.weekend).length ? (shownDay === 'WEEKDAY' ? metric.hourly.weekday : metric.hourly.weekend) : null
  const firstHour = 6, hours = hourly ? hourly.slice(firstHour, 24) : []
  const inPeak = index => shownDay === metric.peakDayType && Number.isInteger(metric.peakHourFrom) && index + firstHour >= metric.peakHourFrom && index + firstHour < metric.peakHourTo
  const crowd = valuesOf(metric.monthlyCrowd)
  const tierNote = {
    LOCAL: ui("The foreign visitor share stays low all year, and locals come here on weekends.", "외국인 비율이 1년 내내 낮고, 주말에 내국인이 즐겨 찾는 동네입니다."),
    NEAR_LOCAL: ui("Close to the local criteria. The foreign visitor share is low, but one condition falls slightly short.", "로컬 기준에 거의 닿은 동네입니다. 외국인 비율은 낮지만 일부 조건이 기준에 조금 못 미칩니다."),
    EVERYDAY: ui("Few foreign visitors, but it is busiest on weekdays as an everyday area.", "외국인은 적지만 평일·생활 위주로 붐비는 동네입니다."),
    KNOWN: ui("The foreign visitor share is above a quarter of the comparison areas, so it is already fairly well known.", "외국인 비율이 비교 지역의 4분의 1을 넘어, 이미 어느 정도 알려진 동네입니다."),
    QUIET: ui("A quiet area with few visitors overall.", "내국인 방문 자체가 적은 한산한 동네입니다."),
  }[metric.localTier]
  const tagNames = { HUB: ui("Major commercial hub", "대형 상권"), WORK: ui("Business district", "업무 지구"), WEEKDAY_LIFE: ui("Busier on weekdays", "평일 생활권"), EVENING: ui("Lively in the evening", "저녁에 붐빔"), EVENT: ui("Busy during events", "행사 때 붐빔") }
  const tags = valuesOf(metric.scenarioTags).map(tag => tagNames[tag]).filter(hasValue)
  return <>
    <section className="neighborhood-detail-section local-story">
      <h3>{ui("How local is it?", "얼마나 로컬한가요?")}</h3>
      <LocalTierBadge tier={metric.localTier} />
      {metric.isDemo && <p className="local-index-guide">{ui("Demo data · Not actual visitor statistics", "시연용 임의 데이터 · 실제 통계 아님")}</p>}
      {hasValue(story.index) && <p className="local-story-answer">{ui("Local index", "로컬 지수")} {story.index}</p>}
      <p>{ui("The average of famous tourist areas is 1. A lower index means a smaller share of foreign visitors.", "유명 관광지 평균이 1입니다. 낮을수록 외국인 비율이 낮은 동네예요.")}</p>
      <PositionBar metric={metric} name={name} />
      {hasValue(story.months) && <p>{story.months}</p>}
      {hasValue(tierNote) && <p>{tierNote}</p>}
    </section>
    {(hasValue(story.mood) || hasValue(story.weekend) || tags.length > 0) && <section className="neighborhood-detail-section local-story">
      <h3>{ui("What is the vibe?", "어떤 분위기인가요?")}</h3>
      {hasValue(story.mood) && <p className="local-story-answer">{story.mood}</p>}
      {hasValue(story.weekend) && <p>{story.weekend}</p>}
      {tags.length > 0 && <div className="local-character-tags" aria-label={ui("Neighborhood character (for reference)", "동네 성격 (참고)")}>{tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
    </section>}
    {(hasValue(story.peak) || hourly || crowd.length > 0) && <section className="neighborhood-detail-section local-story">
      <h3>{ui("When is a good time to go?", "언제 가면 좋은가요?")}</h3>
      {hasValue(story.peak) && <p className="local-story-answer">{story.peak}</p>}
      {hasValue(story.quiet) && <p>{story.quiet}</p>}
      {hourly && <>
        <div className="crowd-heading"><span>{ui("Crowd level by hour (busiest hour = 100)", "시간대별 붐빔 (가장 붐빌 때 = 100)")}</span>
          <span className="crowd-toggle" role="group" aria-label={ui("Day type", "요일 구분")}>{[['WEEKDAY', ui("Weekdays", "주중")], ['WEEKEND', ui("Weekends", "주말")]].map(([code, text]) => <button type="button" key={code} aria-pressed={shownDay === code} onClick={() => setDayType(code)}>{text}</button>)}</span></div>
        <CrowdBars values={hours} labels={hours.map((_, index) => clock(index + firstHour))} highlight={inPeak} label={ui("Crowd level by hour (busiest hour = 100)", "시간대별 붐빔 (가장 붐빌 때 = 100)")} />
      </>}
      {crowd.length > 0 && <>
        <div className="crowd-heading"><span>{ui("Crowd level by month (busiest month = 100)", "월별 붐빔 (가장 붐비는 달 = 100)")}</span></div>
        {hasValue(story.season) && <p>{story.season}</p>}
        <CrowdBars values={crowd.map(point => point.value)} labels={crowd.map(point => monthName(point.month, lang))} highlight={index => crowd[index].month === story.busiestMonth} label={ui("Crowd level by month (busiest month = 100)", "월별 붐빔 (가장 붐비는 달 = 100)")} />
      </>}
      <small>{ui("Based on domestic visitors across the whole neighborhood, not on individual attractions. Values are relative levels, not head counts.", "관광지별이 아니라 동네 전체의 내국인 방문 기준입니다. 값은 사람 수가 아닌 상대적인 붐빔 정도입니다.")}</small>
    </section>}
  </>
}

// Spot screen: the same timing advice, clearly marked as neighborhood-wide.
export function VisitTimingNote({ metric }) {
  const ui = useUiText(), { lang } = useContext(TranslationContext)
  const story = localStory(metric, ui, lang)
  if (!hasValue(story.peak)) return null
  return <section className="spot-detail-section local-timing"><h3>{ui("Good time to visit (neighborhood-wide)", "방문하기 좋은 시간 (동네 기준)")}</h3><p>{story.peak}</p>{hasValue(story.quiet) && <p>{story.quiet}</p>}</section>
}
