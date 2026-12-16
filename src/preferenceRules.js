export const defaultPreferences = { day: 'weekend', time: 'lunch', mood: 'ANY' }
export const timeSlots = { morning: [10, 12], lunch: [12, 15], afternoon: [15, 17], evening: [17, 20] }
export const moodCodes = ['QUIET_RESIDENTIAL', 'LOCAL_DESTINATION', 'WEEKDAY_EVERYDAY', 'BIG_HUB', 'ANY']

export function matchesMood(item, mood) {
  return mood === 'ANY' || item?.whyLocal?.moodType === mood
}

// Compare only within the same neighborhood and day type, during 10:00–20:00.
// Neutral boundaries are the midpoints between the minimum/mean and mean/maximum.
export function crowdLevel(metric, day, time) {
  const values = metric?.hourly?.[day], slot = timeSlots[time]
  if (!Array.isArray(values) || !slot) return null
  const baseline = values.slice(10, 20), chosen = values.slice(...slot)
  if (baseline.length !== 10 || !baseline.every(value => Number.isFinite(value) && value >= 0) || chosen.length !== slot[1] - slot[0]) return null
  const mean = list => list.reduce((sum, value) => sum + value, 0) / list.length
  const average = mean(baseline)
  const lower = (Math.min(...baseline) + average) / 2
  const upper = (average + Math.max(...baseline)) / 2
  const selected = mean(chosen)
  return selected < lower ? 'quiet' : selected > upper ? 'busy' : 'normal'
}
