import { useUiText } from './translation/translationContext'
export default function ApiState({ error, onRetry, className = '' }) {
  const ui = useUiText()
  const missing = error?.status === 404
  return <div className={`api-state ${className}`} role={error ? 'alert' : 'status'} aria-busy={!error} aria-label={!error ? (ui("Loading information", "정보를 불러오는 중")) : undefined}>
    {error ? <div className="api-error-copy"><p>{missing ? (ui("The requested information was not found.", "요청한 정보를 찾을 수 없습니다.")) : (ui("Unable to load information.", "정보를 불러오지 못했습니다."))}</p><button type="button" className="explorer-back" onClick={onRetry}>{ui("Try again", "다시 시도")}</button></div>
      : <svg className="api-loading-star" viewBox="0 0 100 100" aria-hidden="true"><path d="m50 5 13.4 27.2 30 4.4-21.7 21.1 5.1 29.9L50 73.5 23.2 87.6l5.1-29.9L6.6 36.6l30-4.4Z" /></svg>}
  </div>
}
