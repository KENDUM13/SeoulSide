import { hasValue, valuesOf } from './information'

// Turns the analysis figures into plain sentences: how local, what vibe, when to go.
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '')
export const clock = value => Number.isInteger(value) && value >= 0 && value <= 24 ? `${String(value).padStart(2, '0')}:00` : null
const hourRange = (from, to) => clock(from) && clock(to) ? `${clock(from)}–${clock(to)}` : null
export const monthName = (month, lang) => new Intl.DateTimeFormat(lang, { month: 'long' }).format(new Date(2025, month - 1, 1))

export function localStory(metric, ui, lang) {
  if (!metric) return {}
  const index = Number.isFinite(metric.localIndex) ? metric.localIndex.toFixed(2) : null
  const mood = {
    QUIET_RESIDENTIAL: ui("A quiet, residential neighborhood", "주민 위주의 조용한 동네"),
    LOCAL_DESTINATION: ui("A neighborhood locals go out of their way to visit", "현지인이 일부러 찾아오는 동네"),
    WEEKDAY_EVERYDAY: ui("An everyday area that is busier on weekdays", "평일에 더 붐비는 일상 동네"),
    BIG_HUB: ui("A major hub that draws big crowds", "사람이 몰리는 큰 상권"),
  }[metric.moodType] ?? null
  const day = { WEEKDAY: ui("weekdays", "평일"), WEEKEND: ui("weekends", "주말") }[metric.peakDayType]
  const peakRange = hourRange(metric.peakHourFrom, metric.peakHourTo), quietRange = hourRange(metric.quietHourFrom, metric.quietHourTo)
  const peak = peakRange ? fill(ui("Busiest on {when}", "{when}에 가장 붐벼요"), { when: [day, peakRange].filter(hasValue).join(' ') }) : null
  const quiet = quietRange ? fill(ui("For a quieter visit, try {when}", "한적하게 보려면 {when}"), { when: quietRange }) : null
  const w = metric.weekendRatio
  const weekend = !Number.isFinite(w) || w <= 0 ? null
    : w >= 1.03 ? fill(ui("Weekends are about {p}% busier than weekdays", "주말이 평일보다 약 {p}% 더 붐벼요"), { p: Math.round((w - 1) * 100) })
      : w <= 0.97 ? fill(ui("Weekdays are about {p}% busier than weekends", "평일이 주말보다 약 {p}% 더 붐벼요"), { p: Math.round((1 / w - 1) * 100) })
        : ui("About as busy on weekdays as on weekends", "평일과 주말이 비슷하게 붐벼요")
  const low = metric.lowMonths
  const months = !Number.isInteger(low) || low < 1 ? null
    : low >= 12 ? ui("The foreign visitor share stayed low all 12 months", "12개월 내내 외국인 비율이 낮았어요")
      : fill(ui("The foreign visitor share stayed low in {n} of 12 months", "12개월 중 {n}개월 동안 외국인 비율이 낮았어요"), { n: low })
  const crowd = valuesOf(metric.monthlyCrowd).filter(point => Number.isFinite(point?.value))
  const busiest = crowd.reduce((best, point) => !best || point.value > best.value ? point : best, null)
  const quietest = crowd.reduce((best, point) => !best || point.value < best.value ? point : best, null)
  const season = busiest && quietest && busiest.month !== quietest.month
    ? fill(ui("Busiest in {a}, quietest in {b}", "{a}에 가장 붐비고 {b}에 가장 한적해요"), { a: monthName(busiest.month, lang), b: monthName(quietest.month, lang) }) : null
  return { index, mood, peak, quiet, weekend, months, season, busiestMonth: busiest?.month ?? null }
}
export const hasLocalStory = metric => !!metric && hasValue(metric.moodType)
