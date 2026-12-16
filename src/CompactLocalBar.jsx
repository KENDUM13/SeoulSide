import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { TranslationContext } from './translation/translationContext'
import './CompactLocalBar.css'

const help = {
  ko: '로컬 지수란?\n\n계산식\n해당 동네의 외국인 방문 비율 ÷ 비교 지역의 기준 외국인 방문 비율\n\n수치의 의미\n비교 지역 기준을 1로 보았을 때, 해당 동네의 외국인 방문 비율이 어느 수준인지 나타냅니다. 1보다 낮으면 기준보다 낮고, 1보다 높으면 기준보다 높습니다.',
  en: 'What is the local index?\n\nFormula\nThe neighborhood’s foreign visitor share ÷ the reference foreign visitor share in comparison areas\n\nMeaning\nThe comparison baseline is 1. Values below 1 indicate a lower foreign visitor share than the baseline; values above 1 indicate a higher share.',
  ja: 'ローカル指数とは？\n\n計算式\nこの街の外国人訪問比率 ÷ 比較地域の基準外国人訪問比率\n\n数値の意味\n比較地域の基準を1とした相対値です。1未満は基準より低く、1を超えると基準より高い外国人訪問比率を示します。',
  'zh-Hans': '什么是本地指数？\n\n计算公式\n该街区的外国访客占比 ÷ 对比地区的基准外国访客占比\n\n数值含义\n对比基准为1。低于1表示外国访客占比低于基准，高于1表示高于基准。',
  'zh-Hant': '什麼是本地指數？\n\n計算公式\n該街區的外國訪客占比 ÷ 比較地區的基準外國訪客占比\n\n數值意義\n比較基準為1。低於1表示外國訪客占比低於基準，高於1表示高於基準。',
}


function FloatingLocalInfo({ popup }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const node = ref.current, box = node.getBoundingClientRect()
    node.style.left = `${Math.max(8, Math.min(window.innerWidth - box.width - 8, popup.rect.left + popup.rect.width / 2 - box.width / 2))}px`
    node.style.top = `${Math.max(8, popup.rect.top - box.height - 10)}px`
  }, [popup])
  return createPortal(<span ref={ref} className={`local-floating-info${popup.wide ? ' is-explanation' : ''}`} role="tooltip">{popup.text}</span>, document.body)
}

export default function CompactLocalBar({ metric, name }) {
  const { lang } = useContext(TranslationContext)
  const [popup, setPopup] = useState(null)
  useEffect(() => {
    if (!popup) return
    const close = () => setPopup(null)
    const escape = event => { if (event.key === 'Escape') close() }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    window.addEventListener('keydown', escape)
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); window.removeEventListener('keydown', escape) }
  }, [popup])
  const info = (text, wide = false) => ({
    onMouseEnter: event => setPopup({ text, wide, lang, metric, name, rect: event.currentTarget.getBoundingClientRect() }),
    onMouseLeave: () => setPopup(null),
    onFocus: event => setPopup({ text, wide, lang, metric, name, rect: event.currentTarget.getBoundingClientRect() }),
    onBlur: () => setPopup(null),
    tabIndex: 0,
  })
  const marks = (metric?.benchmarks || []).filter(mark => Number.isFinite(mark.localIndex)).slice().sort((a, b) => a.localIndex - b.localIndex)
  if (!Number.isFinite(metric?.localIndex) || !marks.length) return null
  const max = Math.max(metric.localIndex, ...marks.map(mark => mark.localIndex)) * 1.06
  const at = value => `${max > 0 ? Math.min(100, Math.max(0, value / max * 100)) : 0}%`
  const markName = mark => mark.name
  const label = `${name}: ${metric.localIndex.toFixed(2)}`
  const explanation = help[lang] || help.en
  return <span className="compact-local-bar">
    <span className="compact-local-caption">{({ ko: '로컬 지수', en: 'Local index', ja: 'ローカル指数', 'zh-Hans': '本地指数', 'zh-Hant': '本地指數' })[lang] || 'Local index'}<span className="compact-local-info" {...info(explanation, true)} role="img" aria-label={explanation}>ⓘ</span></span>
    <span className="compact-local-track">
      {marks.map(mark => <span key={mark.name} className="compact-local-marker" style={{ left: at(mark.localIndex) }} {...info(`${markName(mark)}: ${mark.localIndex.toFixed(2)}`)} role="img" aria-label={`${markName(mark)}: ${mark.localIndex.toFixed(2)}`} />)}
      <span className="compact-local-current" style={{ left: at(metric.localIndex) }} {...info(label)} role="img" aria-label={label}>
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 2 4.2 9 9.8 1.2-7.2 6.7 2 9.8-8.8-4.9-8.8 4.9 2-9.8L2 12.2l9.8-1.2Z" fill="#f5bd38" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></svg>
        <span className="compact-local-number">{metric.localIndex.toFixed(2)}</span>
      </span>
    </span>
    {popup && popup.lang === lang && popup.metric === metric && popup.name === name && <FloatingLocalInfo popup={popup} />}
  </span>
}
