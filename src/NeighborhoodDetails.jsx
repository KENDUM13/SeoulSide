import { useUiText } from './translation/translationContext'
import { hasValue, valuesOf } from './information'
import { LocalStorySections, LocalSummary, LocalTierBadge } from './LocalStory'
import { hasLocalStory } from './localStoryText'
import { localizedName } from './mainScreenData'
const validShare = value => Number.isFinite(value) && value >= 0 && value <= 1
const percent = value => `${(value * 100).toFixed(1).replace(/\.0$/, '')}%`

function MonthlyTrend({ values, demo }) {
  const ui = useUiText()
  values = valuesOf(values).filter(point => Number.isFinite(point?.value))
  if (!values.length) return null
  const ceiling = Math.max(1, ...values.map(point => point.value))
  const points = values.map((point, i) => [4 + i * 152 / Math.max(1, values.length - 1), 42 - point.value / ceiling * 36])
  const last = points.at(-1)
  return <figure className="monthly-trend"><svg viewBox="0 0 160 48" role="img" aria-label={demo ? ui("12-month local index trend, demonstration data", "12개월 로컬 지수 변화, 예시 데이터") : ui("12-month local index trend", "12개월 로컬 지수 변화")}><path d="M4 42H156" className="trend-baseline" /><polyline points={points.map(point => point.join(',')).join(' ')} /><circle cx={last[0]} cy={last[1]} r="3" /></svg><figcaption>{demo ? ui("12-month local index · demo", "12개월 로컬 지수 · 예시") : ui("12-month local index", "12개월 로컬 지수")}</figcaption><span className="sr-only">{values.map(point => [point.month, point.value.toFixed(3)].filter(hasValue).join(': ')).join(', ')}</span></figure>
}

const hasVisitorMetrics = metric => !!metric && (Number.isFinite(metric.localIndex) || validShare(metric.foreignShare) || validShare(metric.benchmarkShare) || valuesOf(metric.monthlyLocalIndex).some(point => Number.isFinite(point?.value)))

// Cards show the plain-language summary; numeric keeps the figures for the "about these figures" block.
export function VisitorMetrics({ item, numeric = false }) {
  const ui = useUiText()
  const metric = item.whyLocal
  if (!hasVisitorMetrics(metric)) return null
  if (!numeric && hasLocalStory(metric)) return <LocalSummary metric={metric} />
  const foreign = metric.foreignShare, benchmark = metric.benchmarkShare
  const fullPopulation = metric.foreignBasis === 'ALL_FOREIGN'
  return <div className="visitor-metrics">
    {!numeric && <LocalTierBadge tier={metric.localTier} />}
    {metric.isDemo && !numeric && <p className="local-index-guide">{ui("Demo data · Not actual visitor statistics", "시연용 임의 데이터 · 실제 통계 아님")}</p>}
    {(Number.isFinite(metric.localIndex) || valuesOf(metric.monthlyLocalIndex).some(point => Number.isFinite(point?.value))) && <div className="local-index-heading">{Number.isFinite(metric.localIndex) && <div><strong>{metric.localIndex.toFixed(2)}</strong><span>{ui("Local index vs. comparison areas", "비교 지역 대비 로컬 지수")}</span></div>}<MonthlyTrend values={metric.monthlyLocalIndex} demo={metric.isDemo} /></div>}
    {Number.isFinite(metric.localIndex) && <p className="local-index-guide">↓ {ui("Lower index = lower relative foreign visitor share.", "낮을수록 비교 지역 대비 외국인 비율이 낮습니다.")}</p>}
    {validShare(foreign) && fullPopulation && <div className="visitor-composition"><div className="visitor-composition-labels"><span><i />{ui("Domestic", "내국인")} <strong>{percent(1 - foreign)}</strong></span><span><i />{ui("Foreign", "외국인")} <strong>{percent(foreign)}</strong></span></div><div className="visitor-composition-track" aria-label={`${ui("Domestic", "내국인")} ${percent(1 - foreign)}, ${ui("Foreign", "외국인")} ${percent(foreign)}`}><span style={{ width: percent(1 - foreign) }} /><span style={{ width: percent(foreign) }} /></div></div>}
    {(validShare(foreign) || validShare(benchmark)) && <div className="visitor-comparison" aria-label={ui("Foreign visitor share comparison", "외국인 비율 비교")}>{[[ui("This neighborhood", "이 동네 외국인"), foreign], [ui("Comparison areas", "비교 지역 외국인"), benchmark]].map(([label, share], index) => validShare(share) && <div className={`visitor-comparison-row comparison-${index}`} key={label}><span>{label}</span><div className="visitor-comparison-track"><span style={{ width: percent(share) }} /></div><strong>{percent(share)}</strong></div>)}</div>}
  </div>
}

export function NeighborhoodDetails({ item, lang, t }) {
  const ui = useUiText()
  const metric = item.whyLocal
  const dayType = { WEEKDAY: ui("Weekdays", "주중"), WEEKEND: ui("Weekends", "주말") }[metric?.peakDayType]
  const hour = value => Number.isInteger(value) && value >= 0 && value <= 23 ? `${String(value).padStart(2, '0')}:00` : null
  const peakTime = [dayType, [hour(metric?.peakHourFrom), hour(metric?.peakHourTo)].filter(hasValue).join('–')].filter(hasValue).join(' ')
  const metricFields = [
    [ui("Analysis hours", "분석 시간대"), metric?.analysisHours],
    [ui("Weekend concentration", "주말 집중도"), Number.isFinite(metric?.weekendRatio) ? metric.weekendRatio.toFixed(2) : null],
    [ui("Months with a low local index", "로컬 지수가 낮게 유지된 달"), Number.isInteger(metric?.lowMonths) && metric.lowMonths >= 0 && metric.lowMonths <= 12 ? `${metric.lowMonths} / 12 ${ui("months", "개월")}` : null],
    [ui("Peak domestic visiting time", "내국인 방문이 가장 많은 시간"), peakTime || metric?.peakTime],
  ].filter(([, value]) => hasValue(value))
  const story = hasLocalStory(metric)
  const hasLocalDetails = metricFields.length > 0 || hasVisitorMetrics(metric) || valuesOf(metric?.benchmarkDistricts).length > 0 || hasValue(metric?.periodFrom) || hasValue(metric?.periodTo)
  return <>
    <p className="neighborhood-detail-eyebrow">{ui("A CLOSER LOOK", "동네 자세히 알아보기")}</p><h2>{t.detail}</h2>
    {hasValue(item.whyWeRecommend) && <section className="neighborhood-detail-section"><h3>{t.recommend}</h3><p>{item.whyWeRecommend}</p></section>}
    {story && <LocalStorySections item={item} name={localizedName(item, lang)} />}
    {hasLocalDetails && <section className={`neighborhood-detail-section ${story ? 'local-figures' : ''}`}><h3>{story ? ui("About these figures", "데이터 근거") : t.local}</h3><VisitorMetrics item={item} numeric={story} />{metricFields.length > 0 && <dl>{metricFields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}{Number.isFinite(metric.localIndex) && <p>{ui("The local index divides this neighborhood’s foreign visitor share by the share in comparison areas. A lower value indicates a lower relative foreign visitor share.", "로컬 지수는 이 동네 외국인 비율을 비교 지역의 외국인 비율로 나눈 값입니다. 값이 낮을수록 비교 지역에 비해 외국인 비율이 낮습니다.")}</p>}{metric.foreignBasis === 'SHORT_STAY_FOREIGN' && <p>{ui("Based on short-stay foreigners. The remaining share does not represent domestic visitors.", "단기 체류 외국인 기준이며, 나머지 비율을 내국인 비율로 해석할 수 없습니다.")}</p>}{valuesOf(metric.benchmarkDistricts).length > 0 && <p>{t.benchmark}: {valuesOf(metric.benchmarkDistricts).join(', ')}</p>}{(hasValue(metric.periodFrom) || hasValue(metric.periodTo)) && <p>{[metric.periodFrom, metric.periodTo].filter(hasValue).join(' – ')}</p>}{metric.isDemo && <small>{t.localNote} · {ui("Low-index months count months with an index of 0.2 or lower", "유지 개월 수는 월별 지수가 0.2 이하인 달 수")}</small>}</section>}
  </>
}
