import WelcomeScene from './WelcomeScene'
import AdaptiveTagPanel from './AdaptiveTagPanel'
import { matchingSpotChoices } from './information'
import TranslationGate from './translation/TranslationGate'
import { usesLocalizedLoading } from './translation/translationContext'
import { labels, uiCatalog } from './translation/uiCatalog'
import useTranslatedContent from './translation/useTranslatedContent'
import { TranslationContext, makeUiText, languageOptions, useUiText } from './translation/translationContext'
import ScrollRemote from './ScrollRemote'
import { isTourPhoto, photoSourceText } from './photoSources'
import { hasValue, categoryCodes, spotList } from './information'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { categoryTone, filterNeighborhoods, localizedName } from './mainScreenData'
import SpotStage from './SpotStage'
import { gatherNeighborhoodCards } from './neighborhoodTransition'
import { animateNeighborhoodScene } from './neighborhoodSceneTransition'
import { NeighborhoodDetails } from './NeighborhoodDetails'
import { PersonalizedSummary } from './Personalization.jsx'
import { PreferenceContext } from './preferenceContext'
import { defaultPreferences, matchesMood } from './preferenceRules'
import useNeighborhoodMetrics from './useNeighborhoodMetrics'
import './App.css'
import './NeighborhoodExplorer.css'

import useApiResource from './useApiResource'
import ApiState from './ApiState'

function CategoryIcon({ tone }) {
  return <span className={`category-icon icon-${tone}`} aria-hidden="true">{({ history: '⌂', arts: '◈', faith: '✧', food: '♧', nature: '❧', all: '✦' })[tone]}</span>
}

function NeighborhoodPhoto({ item, t }) {
  const [failed, setFailed] = useState(false)
  if (!hasValue(item.imageUrl) || failed) return <div className="photo-placeholder"><svg viewBox="0 0 80 60" fill="none" aria-hidden="true"><rect x="5" y="5" width="70" height="50" rx="5" /><circle cx="25" cy="22" r="6" /><path d="m7 49 20-17 14 10 12-17 20 24" /></svg><strong>{t.photo}</strong><span>{t.photoPending}</span></div>
  return <figure className="neighborhood-photo"><img src={item.imageUrl} alt={t.photo} onError={() => setFailed(true)} />{(item.imageLicense || item.imageSource) && !isTourPhoto(item.imageSource) && <figcaption>{photoSourceText({ source: item.imageSource, license: item.imageLicense })}</figcaption>}</figure>
}

// Reuse the same card identity in both directions, with mirrored reveal timings.
function transition(update, { afterCommit, reverse = false, speed = 1, scene = 'neighborhood' } = {}) {
  document.documentElement.dataset.neighborhoodDirection = reverse ? 'back' : 'forward'
  document.documentElement.dataset.neighborhoodScene = scene
  document.documentElement.style.setProperty('--neighborhood-motion-rate', String(speed))
  const commit = () => { flushSync(update); afterCommit?.() }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    commit()
    return { finished: Promise.resolve() }
  }
  if (document.startViewTransition) return document.startViewTransition(commit)
  const source = scene === 'spots' ? document.querySelector('.neighborhood-expanded')?.getBoundingClientRect() : null
  commit()
  if (source) {
    const card = document.querySelector('.neighborhood-expanded'), target = card.getBoundingClientRect()
    const originalOrigin = card.style.transformOrigin
    card.style.transformOrigin = 'top left'
    const motion = card.animate([
      { transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})` },
      { transform: 'translate(0,0) scale(1,1)' },
    ], { duration: 850 / speed, delay: reverse ? 150 / speed : 0, fill: 'backwards', easing: reverse ? 'cubic-bezier(.8,0,.6,1)' : 'cubic-bezier(.4,0,.2,1)' })
    const reveal = !reverse && document.querySelector('.explorer-spot-stage')?.animate([
      { opacity: 0, offset: 0 }, { opacity: 0, offset: .6 }, { opacity: 1, offset: 1 },
    ], { duration: 1000 / speed })
    return { finished: Promise.all([motion.finished, reveal?.finished]).finally(() => { card.style.transformOrigin = originalOrigin; motion.cancel() }) }
  }
  const animation = document.querySelector('.neighborhood-expanded, .explorer-grid')?.animate(
    [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 450 / speed, easing: 'cubic-bezier(.4,0,.2,1)' },
  )
  return { finished: animation?.finished || Promise.resolve() }
}

export default function App() {
  const [lang, setLang] = useState('en')
  const [showWelcome, setShowWelcome] = useState(true)
  const [leavingWelcome, setLeavingWelcome] = useState(false)
  const [welcomeRun, setWelcomeRun] = useState(0)
  const finishWelcome = useCallback(() => { setShowWelcome(false); setLeavingWelcome(false) }, [])
  const [returningToWelcome, setReturningToWelcome] = useState(false)
  const homeButton = useRef(null), logoTarget = useRef(null)
  const [translationAttempt, setTranslationAttempt] = useState(0)
  const uiTranslation = useTranslatedContent(uiCatalog, lang, translationAttempt)
  const ui = makeUiText(lang, uiTranslation.data.fixed)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [selectedCodes, setSelected] = useState(null)
  const [preferences, setPreferences] = useState(defaultPreferences)
  const overview = useApiResource('overview', null, lang, true, translationAttempt)
  const timing = useNeighborhoodMetrics(overview.data?.neighborhoods, lang)
  const categories = overview.data?.categories || []
  const allCodes = categories.map(category => category.code)
  const selected = selectedCodes ?? allCodes
  const [activeId, setActiveId] = useState(null)
  const detail = useApiResource('neighborhood', activeId, lang, activeId !== null, translationAttempt)
  const [sharedId, setSharedId] = useState(null)
  const [view, setView] = useState('list')
  const [spotStatus, setSpotStatus] = useState({ phase: 'list', selectedId: null })
  const [spotReadiness, setSpotReadiness] = useState(null)
  const spotStageRef = useRef(null)
  const languageBox = useRef(null), languageButton = useRef(null), contentRef = useRef(null)
  const lastCard = useRef(null), transitionBusy = useRef(false)
  const gathering = useRef(null)
  useEffect(() => () => gathering.current?.cancel(), [])
  const t = uiTranslation.data.labels || labels[lang]
  const autoLanguage = usesLocalizedLoading(lang)
  const needsSpot = view === 'spots' && spotStatus.phase !== 'list' && spotStatus.selectedId !== null
  const spotKey = `${activeId}:${lang}:${spotStatus.selectedId}:${translationAttempt}`
  const currentSpot = spotReadiness?.key === spotKey ? spotReadiness : null
  const screenError = uiTranslation.error || overview.error || (view !== 'list' ? detail.error : null) || (needsSpot ? currentSpot?.error : null)
  const screenLoading = uiTranslation.loading || overview.loading || (view !== 'list' && detail.loading) || (needsSpot && (!currentSpot || currentSpot.loading))
  const translationBlocked = autoLanguage && !!(screenLoading || screenError)
  const retryScreen = () => setTranslationAttempt(value => value + 1)
  const items = filterNeighborhoods(overview.data?.neighborhoods, selected, categories.length).filter(item => matchesMood(item, preferences.mood))
  const current = detail.data
  const categoryName = code => localizedName(categories.find(category => category.code === code), lang)
  const hasLocalIndices = items.some(item => Number.isFinite(item.whyLocal?.localIndex))
  const hasLocalTiers = items.some(item => hasValue(item.whyLocal?.localTier))
  const allActive = selectedCodes === null || selected.length === allCodes.length
  const groups = allActive ? [{ key: 'all', title: ui("All neighborhoods", "전체 동네"), items }] : [
    { key: 'primary', title: ui("Your tags lead here · BEST MATCH", "선택한 태그가 대표인 동네 · BEST MATCH"), items: items.filter(item => selected.includes(item.categories?.primary)) },
    { key: 'secondary', title: ui("Your tags are also here · ALSO HAS", "선택한 태그를 함께 즐길 수 있는 동네 · ALSO HAS"), items: items.filter(item => !selected.includes(item.categories?.primary)) },
  ]

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [showWelcome, view, spotStatus.phase, spotStatus.selectedId])
  useLayoutEffect(() => {
    if (!showWelcome) homeButton.current?.focus({ preventScroll: true })
  }, [showWelcome])
  useEffect(() => {
    document.documentElement.lang = showWelcome ? 'en' : lang
    document.title = showWelcome ? 'Seoul Side' : 'Seoul Side | Offline Demo'
  }, [lang, showWelcome])
  useEffect(() => {
    if (!languageOpen) return
    const outside = event => { if (!languageBox.current?.contains(event.target)) setLanguageOpen(false) }
    const escape = event => { if (event.key === 'Escape') { setLanguageOpen(false); languageButton.current?.focus() } }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [languageOpen])

  function navigate(update, after, options) {
    if (transitionBusy.current) return
    transitionBusy.current = true
    const result = transition(update, options)
    const done = () => { transitionBusy.current = false; after?.() }
    if (result) result.finished.then(done, done)
    else done()
  }
  async function openNeighborhood(item) {
    if (transitionBusy.current) return
    transitionBusy.current = true
    lastCard.current = item.id
    const source = document.getElementById(`neighborhood-${item.id}`)
    const sequence = gatherNeighborhoodCards(source, contentRef.current)
    gathering.current = sequence
    try {
      await sequence.finished
      // Capture the gathered cards before the selected card expands.
      if (!source.isConnected) return
      source.style.viewTransitionName = 'neighborhood-card'
      transitionBusy.current = false
      navigate(() => { setActiveId(item.id); setSharedId(item.id); setSpotStatus({ phase: 'list', selectedId: null }); setView('detail') }, () => {
        sequence.cancel()
        gathering.current = null
        contentRef.current?.querySelector('.explorer-back')?.focus({ preventScroll: true })
      })
    } catch {
      sequence.cancel()
      gathering.current = null
      transitionBusy.current = false
    }
  }
  async function goToSpots() {
    if (transitionBusy.current || view !== 'detail') return
    transitionBusy.current = true
    try { await animateNeighborhoodScene(() => setView('spots')) }
    finally { transitionBusy.current = false }
  }
  async function goToDetail() {
    if (transitionBusy.current || view !== 'spots') return
    transitionBusy.current = true
    try {
      await spotStageRef.current?.returnToList()
      await animateNeighborhoodScene(() => setView('detail'), { reverse: true })
      contentRef.current?.querySelector('.neighborhood-next')?.focus({ preventScroll: true })
    } finally { transitionBusy.current = false }
  }
  async function goToSpotList() {
    if (transitionBusy.current || view !== 'spots') return
    transitionBusy.current = true
    try { await spotStageRef.current?.returnToList() }
    finally { transitionBusy.current = false }
  }
  async function backToList(reset = false) {
    if (transitionBusy.current) return
    transitionBusy.current = true
    let scatter
    try {
      if (view === 'spots') {
        await spotStageRef.current?.returnToList()
      }
      await transition(() => {
        setView('list'); setActiveId(null)
        if (reset) setSelected(null)
      }, { reverse: true, speed: 1.5, scene: view === 'spots' ? 'spots-list' : 'neighborhood', afterCommit: () => {
        const source = document.getElementById(`neighborhood-${lastCard.current}`)
        if (source) {
          scatter = gatherNeighborhoodCards(source, contentRef.current, { paused: true })
          gathering.current = scatter
        }
      } }).finished
      await scatter?.reverse(1.5)
      const card = document.getElementById(`neighborhood-${lastCard.current}`)
      card?.focus({ preventScroll: true })
      card?.style.removeProperty('view-transition-name')
      setSharedId(null)
    } finally {
      scatter?.cancel(); gathering.current = null; transitionBusy.current = false
    }
  }
  async function home() {
    if (transitionBusy.current) return
    setLanguageOpen(false)
    if (view !== 'list') await backToList(true)
    else setSelected(null)
    setWelcomeRun(run => run + 1)
    setLeavingWelcome(false)
    setReturningToWelcome(true)
    setShowWelcome(true)
  }
  function toggleTag(code) {
    if (transitionBusy.current) return
    setSelected(previous => { const values = previous ?? allCodes; return code === 'ALL' ? (values.length === allCodes.length ? [] : null) : values.includes(code) ? values.filter(value => value !== code) : [...values, code] })
  }
  function chooseLanguage(value) { if (transitionBusy.current) return; setLang(value); setLanguageOpen(false); languageButton.current?.focus() }



  return <TranslationContext.Provider value={{ lang, dictionary: uiTranslation.data.fixed }}><PreferenceContext.Provider value={preferences}><div className={`site-shell explorer-shell ${translationBlocked ? 'translation-blocked' : ''}`}>
    <WelcomeScene key={welcomeRun} phase={showWelcome ? (leavingWelcome ? 'leaving' : 'welcome') : 'explore'} onStart={() => setLeavingWelcome(true)} onEntered={finishWelcome} returning={returningToWelcome} logoTarget={logoTarget} />
    <div className="explorer-surface" hidden={showWelcome && !leavingWelcome} inert={showWelcome || undefined}>
    <header className="top-banner">
      <div className="home-group" aria-hidden={translationBlocked || undefined} inert={translationBlocked || undefined}><button type="button" className="home-button" ref={homeButton} title="처음으로 돌아가기" aria-label={t.home} onClick={home}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 2 4.2 9 9.8 1.2-7.2 6.7 2 9.8-8.8-4.9-8.8 4.9 2-9.8L2 12.2l9.8-1.2Z" /></svg></button><span className="header-logo-slot" ref={logoTarget} role="img" aria-label="Seoul Side" /></div>
      <div className="language-control" ref={languageBox}>
        <button type="button" className="language-trigger" aria-label={t.language} aria-expanded={languageOpen} aria-controls="language-options" ref={languageButton} onClick={() => setLanguageOpen(value => !value)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z" /></svg><span>{languageOptions.find(option => option.code === lang)?.label}</span><span className="dropdown-chevron" aria-hidden="true" /></button>
        {languageOpen && <div className="language-options" id="language-options" role="group" aria-label={t.language}>{languageOptions.map(option => <button key={option.code} type="button" lang={option.code} aria-pressed={lang === option.code} onClick={() => chooseLanguage(option.code)}>{option.label} {lang === option.code ? '✓' : ''}</button>)}</div>}
      </div>
    </header>
    {translationBlocked && <TranslationGate lang={lang} error={screenError} onRetry={retryScreen} onOriginal={() => chooseLanguage('ko')} />}
    <main className={`explorer-main explorer-view-${view}`} aria-hidden={translationBlocked || undefined} inert={translationBlocked || undefined}>
      {view === 'list' && <AdaptiveTagPanel label={t.tags} preferences={preferences} onChange={value => { if (!transitionBusy.current) setPreferences(value) }} summaryIcons={<><span className={`tag-button tone-all${allActive ? '' : ' is-unselected'}`} data-selected={allActive} title={t.all}><CategoryIcon tone="all" /></span>{categories.map(category => <span className={`tag-button tone-${category.tone}${selected.includes(category.code) ? '' : ' is-unselected'}`} key={category.code} data-selected={selected.includes(category.code)} title={localizedName(category, lang)}><CategoryIcon tone={category.tone} /></span>)}</>}>
        <div className="tag-grid">
          <button type="button" className="tag-button tone-all" aria-pressed={allActive} onClick={() => toggleTag('ALL')}><CategoryIcon tone="all" /><span>{t.all}</span></button>
          {categories.map(category => <button type="button" className={`tag-button tone-${category.tone}`} aria-pressed={selected.includes(category.code)} key={category.code} onClick={() => toggleTag(category.code)}><CategoryIcon tone={category.tone} /><span>{localizedName(category, lang)}</span></button>)}
        </div><p className="tag-help">{t.categoryHelp}</p>

      </AdaptiveTagPanel>}
      <section className="explorer-content" ref={contentRef} aria-label={t.overview}>
        {view === 'list' ? <>
          <div className="explorer-heading"><div><p className="explorer-eyebrow">{ui('EXPLORE LOCAL SEOUL', '서울 로컬 동네 탐색')}</p><h1>{ui("Local neighborhoods", "로컬 동네 탐색")} <span className="explorer-count" role="status">{items.length}</span></h1></div><p>{ui("Compare neighborhoods. Open a card to discover more.", "동네를 비교하고, 카드를 눌러 자세히 알아보세요.")}</p></div>
          {hasLocalIndices && <p className="explorer-sort-note">{hasLocalTiers ? ui("Sorted by local tier, then by the lowest foreign visitor share compared with famous tourist areas.", "로컬 등급 순, 같은 등급에서는 유명 관광지 대비 외국인 비율이 낮은 순으로 보여 줍니다.") : ui("Lowest local index first · A lower index means a lower foreign visitor share relative to comparison areas.", "로컬 지수가 낮은 순 · 낮을수록 비교 지역 대비 외국인 비율이 낮습니다.")}</p>}
          {overview.loading || overview.error ? <div className="api-list-loading"><div className="explorer-grid" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div className="neighborhood-basic-card api-empty-card" key={i} />)}</div><ApiState lang={lang} error={overview.error} onRetry={overview.retry} /></div> : items.length ? groups.filter(group => group.items.length).map(group => <section className={`explorer-group group-${group.key}`} key={group.key}>{!allActive && <h2 className="explorer-group-title">{group.title}<span>{group.items.length}</span></h2>}<div className="explorer-grid">{group.items.map(item => <button type="button" id={`neighborhood-${item.id}`} key={item.id} className="neighborhood-basic-card" style={{ viewTransitionName: sharedId === item.id ? 'neighborhood-card' : undefined }} onClick={() => openNeighborhood(item)} aria-label={`${localizedName(item, lang)} · ${t.detail}`}>
            <NeighborhoodBasic selected={selected} categoryCount={categories.length} timingMetric={timing.data[item.id]} timingLoading={timing.loading} item={item} lang={lang} t={t} categoryName={categoryName} role={group.key} />
          </button>)}</div></section>) : <div className="explorer-empty"><h2>{selected.length ? t.emptyMatches : t.empty}</h2><p>{selected.length ? t.emptyMatchesHint : t.emptyHint}</p><button type="button" className="explorer-back" onClick={() => setSelected(null)}>{ui("Show all neighborhoods", "전체 동네 보기")}</button></div>}
        </> : !current ? <>
          <nav className="explorer-breadcrumb"><button type="button" className="explorer-back" onClick={() => backToList()}>← {ui("All neighborhoods", "동네 목록")}</button></nav>
          <article className="neighborhood-expanded api-detail-loading" style={{ viewTransitionName: 'neighborhood-card' }}><ApiState lang={lang} error={detail.error} onRetry={detail.retry} /></article>
        </> : <>
          <nav className="explorer-breadcrumb" aria-label={ui("Exploration steps", "탐색 단계")}>
            <button type="button" className="explorer-back" onClick={() => backToList()}>← {ui("All neighborhoods", "동네 목록")}</button><span>/</span>
            <button type="button" className="breadcrumb-link" aria-current={view === 'detail' ? 'page' : undefined} onClick={goToDetail}>{localizedName(current, lang)}</button>
            {view === 'spots' && <><span>/</span><button type="button" className="breadcrumb-link" aria-current={spotStatus.phase === 'list' ? 'page' : undefined} onClick={goToSpotList}>{t.recommended}</button>{spotStatus.selectedId && <><span>/</span><span aria-current="page">{localizedName(spotList(current).find(spot => spot.id === spotStatus.selectedId), lang)}</span></>}</>}
          </nav>
          <div className="spot-stage-heading neighborhood-toolbar"><h2>{localizedName(current, lang)}</h2>
            {view === 'detail' ? <div className="neighborhood-toolbar-actions"><button type="button" className="explorer-back neighborhood-list-return" onClick={() => backToList()}>← {ui("Another spots", "다른 동네")}</button><button type="button" className="explorer-back neighborhood-next" onClick={goToSpots}>{t.recommended} →</button></div> : <button type="button" className="explorer-back neighborhood-return" onClick={spotStatus.phase !== 'list' ? goToSpotList : goToDetail}>← {spotStatus.phase !== 'list' ? (ui("Another spots", "다른 관광지")) : t.detail}</button>}
          </div>
          <div className={`neighborhood-stage ${view === 'spots' ? `has-tourist-spots ${spotStatus.phase !== 'list' ? 'has-attraction-detail' : ''}` : ''}`}>
            <article className={`neighborhood-expanded ${view === 'spots' ? 'neighborhood-compact' : ''}`} style={{ viewTransitionName: 'neighborhood-card' }}>
              <div className="neighborhood-expanded-basic"><NeighborhoodBasic selected={selected} categoryCount={categories.length} showMetrics={view !== 'detail'} item={current} lang={lang} t={t} categoryName={categoryName} role={allActive ? 'all' : selected.includes(current.categories?.primary) ? 'primary' : 'secondary'} /></div>
              {view === 'detail' && <div className="neighborhood-expanded-detail"><NeighborhoodDetails item={current} lang={lang} t={t} /></div>}
            </article>
            {view === 'spots' && <SpotStage onResourceStateChange={setSpotReadiness} translationAttempt={translationAttempt} key={`${current.id}-${lang}`} initialSelectedId={spotStatus.selectedId} categoryCount={categories.length} ref={spotStageRef} neighborhood={current} selected={selected} lang={lang} t={t} categoryName={categoryName} onPhaseChange={setSpotStatus} />}
          </div>
        </>}
        <p className="sample-notice">{t.sample}</p>
      </section>
    </main><footer className="bottom-banner" aria-hidden={translationBlocked || undefined} inert={translationBlocked || undefined}><span>Seoul Side</span></footer>
    <ScrollRemote lang={lang} blocked={translationBlocked} />
    </div>
  </div></PreferenceContext.Provider></TranslationContext.Provider>
}

export function NeighborhoodBasic({ item, selected, categoryCount, lang, t, categoryName, role, showMetrics = true, timingMetric, timingLoading = false }) {
  const ui = useUiText()
  const name = localizedName(item, lang), district = item.guName || item.translatedGuName || (lang === 'ko' ? item.guNameKo : item.guNameEn)
  const codes = categoryCodes(item), spots = Array.isArray(item.spots) ? spotList(item) : null
  const spotCount = selected && (spots || Array.isArray(item.topSpots))
    ? matchingSpotChoices(item, selected, categoryCount).length
    : spots?.length ?? item.spotCount
  return <>
    <div className="neighborhood-cover"><NeighborhoodPhoto key={`${item.id}-${item.imageUrl}`} item={item} t={t} /></div>
    <div className="neighborhood-basic-body"><div className="neighborhood-title-row">{hasValue(name) && <h2>{name}</h2>}{role && role !== 'all' && <span className={`neighborhood-local-badge match-${role}`}>{role === 'primary' ? ui('BEST MATCH', '대표 카테고리') : ui('ALSO HAS', '함께 즐길 거리')}</span>}</div>{hasValue(district) && <p className="district-name">{district}</p>}
      {showMetrics && <PersonalizedSummary name={name} metric={timingMetric || item.whyLocal} loading={timingLoading} />}
      {hasValue(item.oneLine) && <p className="neighborhood-intro">{item.oneLine}</p>}
      {(codes.length > 0 || Number.isInteger(spotCount)) && <div className="neighborhood-chips">{codes.map(code => <span className={`category-tag tone-${categoryTone(code)}`} key={code}>{categoryName(code)}</span>)}{Number.isInteger(spotCount) && <span>{spotCount} {t.spots}</span>}</div>}
    </div>
  </>
}
