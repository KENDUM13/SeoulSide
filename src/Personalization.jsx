import CompactLocalBar from './CompactLocalBar'
import { useContext } from 'react'
import { PreferenceContext } from './preferenceContext'
import { TranslationContext } from './translation/translationContext'
import { LocalTierBadge } from './LocalStory'
import { crowdLevel, moodCodes, timeSlots } from './preferenceRules'
import './Personalization.css'


const words = {
  ko: { when: '언제 가세요?', mood: '어떤 분위기가 좋아요?', days: ['평일', '주말'], times: ['오전', '점심', '오후', '저녁'], moods: ['주민 위주의 조용한 동네', '현지인도 찾아오는 동네', '평일에 더 붐비는 동네', '북적이는 상권 동네', '상관없어요'], levels: { quiet: '비교적 여유로운 시간대예요.', normal: '보통 수준의 방문이 있는 시간대예요.', busy: '비교적 붐비는 시간대예요.' }, loading: '시간대 정보를 불러오는 중입니다.', missing: '이 시간대의 방문 정보를 확인할 수 없습니다.', note: '시연 데이터 · 동네 내 같은 요일 구분의 시간대 비교' },
  en: { when: 'When are you visiting?', mood: 'What kind of neighborhood?', days: ['Weekdays', 'Weekends'], times: ['Morning', 'Lunch', 'Afternoon', 'Evening'], moods: ['A quiet neighborhood for locals', 'A neighborhood locals also visit', 'Busier on weekdays', 'A bustling commercial neighborhood', 'Any'], levels: { quiet: 'A relatively relaxed time to visit.', normal: 'A time with typical visitor activity.', busy: 'A relatively busy time to visit.' }, loading: 'Loading visiting patterns.', missing: 'Visiting information is unavailable for this time.', note: 'Demo data · Compared with other hours in this neighborhood and day type' },
  ja: { when: 'いつ行きますか？', mood: 'どんな街が好きですか？', days: ['平日', '週末'], times: ['午前', '昼', '午後', '夕方'], moods: ['地元の人が中心の静かな街', '地元の人も訪れる街', '平日のほうがにぎわう街', 'にぎやかな商業エリア', 'こだわらない'], levels: { quiet: '比較的ゆったり過ごせる時間帯です。', normal: '普段と同程度の訪問がある時間帯です。', busy: '比較的混み合う時間帯です。' }, loading: '時間帯の情報を読み込んでいます。', missing: 'この時間帯の訪問情報はありません。', note: 'デモデータ · 同じ街・曜日区分の時間帯との比較' },
  'zh-Hans': { when: '什么时候去？', mood: '喜欢什么样的街区？', days: ['工作日', '周末'], times: ['上午', '午间', '下午', '傍晚'], moods: ['以居民为主的安静街区', '当地人也会到访的街区', '工作日更热闹的街区', '人来人往的商业街区', '都可以'], levels: { quiet: '这是相对悠闲的时段。', normal: '这是到访量较为平常的时段。', busy: '这是相对繁忙的时段。' }, loading: '正在加载时段信息。', missing: '暂无此时段的到访信息。', note: '演示数据 · 与同一街区、同类日期的其他时段比较' },
  'zh-Hant': { when: '什麼時候去？', mood: '喜歡什麼樣的街區？', days: ['平日', '週末'], times: ['上午', '午間', '下午', '傍晚'], moods: ['以居民為主的安靜街區', '當地人也會造訪的街區', '平日更熱鬧的街區', '人來人往的商業街區', '都可以'], levels: { quiet: '這是相對悠閒的時段。', normal: '這是造訪量較為平常的時段。', busy: '這是相對繁忙的時段。' }, loading: '正在載入時段資訊。', missing: '暫無此時段的造訪資訊。', note: '示範資料 · 與同一街區、同類日期的其他時段比較' },
}

export default function PersonalizationControls({ value, onChange, section }) {
  const { lang } = useContext(TranslationContext), text = words[lang] || words.en
  const select = (key, selected) => onChange({ ...value, [key]: selected })
  return <div className="personalization-controls">
    {section !== 'mood' && <fieldset><legend>{text.when}</legend>
      <div className="preference-days">{['weekday', 'weekend'].map((day, index) => <button type="button" key={day} aria-pressed={value.day === day} onClick={() => select('day', day)}>{text.days[index]}</button>)}</div>
      <div className="preference-times">{Object.entries(timeSlots).map(([time, hours], index) => <button type="button" key={time} aria-pressed={value.time === time} onClick={() => select('time', time)}><span>{text.times[index]}</span><small>{hours[0]}:00–{hours[1]}:00</small></button>)}</div>
    </fieldset>}
    {section !== 'when' && <fieldset><legend>{text.mood}</legend><div className="preference-moods">{moodCodes.map((mood, index) => <button type="button" key={mood} aria-pressed={value.mood === mood} onClick={() => select('mood', mood)}>{text.moods[index]}</button>)}</div></fieldset>}
  </div>
}

export function PreferenceSelection({ value, section }) {
  const { lang } = useContext(TranslationContext), text = words[lang] || words.en
  const hours = timeSlots[value.time]
  return section === 'when' ? <div className="tag-summary-time"><span>{text.days[value.day === 'weekend' ? 1 : 0]}</span><span>{text.times[Object.keys(timeSlots).indexOf(value.time)]} {hours[0]}:00–{hours[1]}:00</span></div> : <span className="tag-summary-mood">{text.moods[moodCodes.indexOf(value.mood)]}</span>
}

export function PersonalizedSummary({ metric, name, loading = false }) {
  const preferences = useContext(PreferenceContext), { lang } = useContext(TranslationContext)
  const text = words[lang] || words.en
  const moodIndex = moodCodes.indexOf(metric?.moodType)
  const level = crowdLevel(metric, preferences.day, preferences.time)
  const hours = timeSlots[preferences.time]
  return <div className="personalized-summary">
    {moodIndex >= 0 && moodIndex < 4 && <p className="personalized-mood">{text.moods[moodIndex]}</p>}
    <p className={`personalized-timing timing-${level || 'unknown'}`}><span>{text.days[preferences.day === 'weekend' ? 1 : 0]} {hours[0]}:00–{hours[1]}:00</span>{loading ? text.loading : level ? text.levels[level] : text.missing}</p>
    {!loading && level && <small className="personalized-note">{text.note}</small>}
    <div className="local-tier-comparison"><LocalTierBadge tier={metric?.localTier} /><CompactLocalBar metric={metric} name={name} /></div>
  </div>
}
