const languages = ['en', 'ko', 'ja', 'zh-Hans', 'zh-Hant']
const categoryRows = [
  ['HISTORY_HERITAGE', ['History & Heritage', '역사·유산', '歴史・文化遺産', '历史遗产', '歷史遺產']],
  ['ARTS_CULTURE', ['Arts & Culture', '예술·문화', '芸術・文化', '艺术文化', '藝術文化']],
  ['FAITH', ['Sacred Places', '종교 공간', '祈りの場', '宗教场所', '宗教場所']],
  ['MARKET_FOOD', ['Markets & Food', '시장·먹거리', '市場・グルメ', '市集美食', '市集美食']],
  ['NATURE_PARK', ['Nature & Parks', '자연·공원', '自然・公園', '自然公园', '自然公園']],
]

const areas = [
  ['Glasswillow', '유리버들동', 'ガラスヤナギ', '琉璃柳里', '琉璃柳里'],
  ['Amber Rooftops', '호박지붕동', '琥珀屋根の街', '琥珀屋里', '琥珀屋里'],
  ['Paper Lantern Hill', '종이등언덕동', '紙灯籠の丘', '纸灯丘', '紙燈丘'],
  ['Pebble Orchard', '조약돌과수동', '小石の果樹園', '石果园里', '石果園里'],
  ['Ribbon Brook', '리본시냇동', 'リボン小川', '丝带溪里', '絲帶溪里'],
  ['Moon Thread', '달실마을동', '月糸の街', '月线里', '月線里'],
]

const places = [
  ['Willow Archive', '버들기록관', 'ヤナギ資料館', '柳树档案馆', '柳樹檔案館'],
  ['Amber Print Studio', '호박판화실', '琥珀版画工房', '琥珀版画坊', '琥珀版畫坊'],
  ['Lantern Chapel', '등불예배당', '灯火の礼拝堂', '灯笼礼拜堂', '燈籠禮拜堂'],
  ['Pebble Oven Market', '조약돌화덕시장', '小石窯の市場', '石炉市集', '石爐市集'],
  ['Ribbon Reed Garden', '리본갈대정원', 'リボン葦の庭', '丝带芦苇园', '絲帶蘆葦園'],
]

const copy = [
  { district: 'Starlace Borough', intro: 'A walking district in a fictional city.', reason: 'Explore three themed stops and compare visiting patterns in this demo neighborhood.', detail: 'This fictional stop is part of the neighborhood’s walking route.', tip: 'Allow time to explore the nearby stops.', free: 'Free in this scenario', source: 'Fictional demo', station: 'Starlace Stop', address: 'Demo Lane', stay: 'Starlace Guesthouse', comparison: 'Reference quarter' },
  { district: '별레이스구', intro: '가상 도시의 산책 동네입니다.', reason: '테마가 다른 장소 세 곳을 둘러보고 시연용 방문 패턴을 비교할 수 있습니다.', detail: '이 가상 장소는 동네 산책 코스에 속합니다.', tip: '근처 장소도 둘러볼 시간을 남겨 두세요.', free: '시연 설정상 무료', source: '가상 시연 자료', station: '별레이스 정류장', address: '시연길', stay: '별레이스 게스트하우스', comparison: '가상 비교 구역' },
  { district: '星レース区', intro: '架空の都市にある散策エリアです。', reason: '3つのテーマのスポットを巡り、デモの訪問傾向を比べましょう。', detail: 'この架空のスポットは街の散策コースの一部です。', tip: '近くのスポットも巡る時間を取りましょう。', free: 'デモ設定では無料', source: '架空のデモデータ', station: '星レース停留所', address: 'デモ通り', stay: '星レースゲストハウス', comparison: '架空の比較地区' },
  { district: '星织区', intro: '虚构城市里的步行街区。', reason: '探索三个主题景点，比较演示中的到访规律。', detail: '这个虚构景点是街区步行路线的一站。', tip: '留一些时间逛逛附近的景点。', free: '演示设定为免费', source: '虚构演示数据', station: '星织站', address: '演示巷', stay: '星织旅馆', comparison: '虚构对比区' },
  { district: '星織區', intro: '虛構城市裡的步行街區。', reason: '探索三個主題景點，比較示範中的到訪規律。', detail: '這個虛構景點是街區步行路線的一站。', tip: '留一些時間逛逛附近的景點。', free: '示範設定為免費', source: '虛構示範資料', station: '星織站', address: '示範巷', stay: '星織旅館', comparison: '虛構比較區' },
]

function metricsFor(index, words) {
  const benchmarkShare = 0.36
  const foreignShare = [0.045, 0.065, 0.097, 0.13, 0.057, 0.081][index]
  const localIndex = foreignShare / benchmarkShare
  const monthly = Array.from({ length: 12 }, (_, month) => ({
    month: month + 1,
    localIndex: Number((localIndex * (0.81 + ((month * 7 + index * 3) % 12) / 25)).toFixed(3)),
    seasonIndex: 48 + (month * 13 + index * 11) % 53,
  }))
  const peak = 13 + index % 5
  const hourly = shift => Array.from({ length: 24 }, (_, hour) => Math.max(6, 100 - Math.abs(hour - peak - shift) * 11))
  const benchmarks = [0.81, 1.03, 1.16].map((value, i) => ({ name: words.comparison + ' ' + (i + 1), localIndex: value }))
  return {
    isSample: true, benchmarkShare, foreignShare, localIndex, monthly,
    foreignBasis: 'ALL_FOREIGN', periodFrom: '2031-01-01', periodTo: '2031-12-31',
    analysisHours: '10-20', weekendRatio: [1.28, 1.09, 0.82, 1.36, 0.91, 1.17][index],
    localTier: ['LOCAL', 'NEAR_LOCAL', 'EVERYDAY', 'KNOWN', 'QUIET', 'NEAR_LOCAL'][index],
    moodType: ['QUIET_RESIDENTIAL', 'LOCAL_DESTINATION', 'WEEKDAY_EVERYDAY', 'BIG_HUB'][index % 4],
    scenarioTags: [['EVENING'], ['EVENT'], ['WEEKDAY_LIFE'], ['HUB'], [], ['EVENT', 'EVENING']][index],
    lowMonths: monthly.filter(month => month.localIndex <= 0.2).length,
    peakTime: { dayType: index === 2 || index === 4 ? 'WEEKDAY' : 'WEEKEND', hourFrom: peak, hourTo: peak + 2 },
    quietTime: { hourFrom: 10, hourTo: 12 },
    hourly: { weekday: hourly(-1), weekend: hourly(0) },
    benchmarks, benchmarkDistricts: benchmarks.map(benchmark => benchmark.name),
  }
}

const art = number => import.meta.env.BASE_URL + 'demo-art/scene-' + number + '.png'

function neighborhoodFor(names, index, language) {
  const words = copy[language]
  const id = 'demo-area-' + (index + 1)
  const categoryIndex = index % categoryRows.length
  const district = { id, name: names[language] }
  const spots = Array.from({ length: 3 }, (_, offset) => {
    const placeIndex = (categoryIndex + offset) % categoryRows.length
    const number = (index + 1) * 10 + offset + 1
    const spotId = 'demo-spot-' + number
    const latitude = (10 + index * 0.12 + offset * 0.019).toFixed(5)
    const longitude = (-40 + index * 0.13 + offset * 0.022).toFixed(5)
    const address = words.address + ' ' + number
    const stays = [1, 2].map(stay => ({
      id: spotId + '-stay-' + stay, name: words.stay + ' ' + number + '-' + stay,
      address: address + ' / ' + stay, description: words.detail,
      stayType: stay === 1 ? 'GUESTHOUSE' : 'HOSTEL', source: words.source,
      latitude: Number(latitude) + (stay === 1 ? 0.0026 : -0.0031),
      longitude: Number(longitude) + (stay === 1 ? -0.0033 : 0.0041),
    }))
    return {
      id: spotId, name: places[placeIndex][language] + ' ' + number,
      district, category: categoryRows[placeIndex][0],
      summary: words.intro, description: words.detail, address,
      images: [{ url: art(placeIndex + 1) }, { url: art((placeIndex + 1) % 5 + 1) }],
      visitTips: [words.tip], visitInfo: { hours: '10:00–18:00', admissionFee: words.free, sourceLabel: words.source },
      gettingThere: { address, nearestStation: words.station + ' ' + (index + 1), latitude, longitude },
      isDemoLocation: true, stays,
    }
  })
  return {
    ...district, guName: words.district, oneLine: words.intro, whyWeRecommend: words.reason,
    imageUrl: art(index % 5 + 1),
    categories: { primary: categoryRows[categoryIndex][0], secondary: spots.slice(1).map(spot => spot.category) },
    spots, spotCount: spots.length, whyLocal: metricsFor(index, words),
  }
}

const tierOrder = ['LOCAL', 'NEAR_LOCAL', 'EVERYDAY', 'KNOWN', 'QUIET']
const compareNeighborhoods = (first, second) => tierOrder.indexOf(first.whyLocal.localTier) - tierOrder.indexOf(second.whyLocal.localTier) || first.whyLocal.localIndex - second.whyLocal.localIndex

const byLanguage = Object.fromEntries(languages.map((lang, index) => [lang, {
  categories: categoryRows.map(([code, names]) => ({ code, name: names[index] })),
  neighborhoods: areas.map((names, area) => neighborhoodFor(names, area, index)).sort(compareNeighborhoods),
}]))

export const demoData = lang => byLanguage[lang] || byLanguage.en
