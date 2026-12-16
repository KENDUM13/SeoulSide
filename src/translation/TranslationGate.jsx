const messages = {
  ja: ['情報を読み込んでいます。', '情報を読み込めませんでした。', '再試行', '한국어로 보기'],
  'zh-Hans': ['正在加载信息。', '无法加载信息。', '重试', '한국어로 보기'],
  'zh-Hant': ['正在載入資訊。', '無法載入資訊。', '重試', '한국어로 보기'],
}

export default function TranslationGate({ lang, error, onRetry, onOriginal }) {
  const text = messages[lang] || ['정보를 불러오는 중입니다.', '정보를 불러오지 못했습니다.', '다시 시도', '한국어로 보기']
  return <section className="translation-gate" role={error ? 'alert' : 'status'} aria-live={error ? 'assertive' : 'polite'} aria-busy={!error}>
    <div className="translation-gate-card">
      {!error && <svg className="api-loading-star" viewBox="0 0 100 100" aria-hidden="true"><path d="m50 5 13.4 27.2 30 4.4-21.7 21.1 5.1 29.9L50 73.5 23.2 87.6l5.1-29.9L6.6 36.6l30-4.4Z" /></svg>}
      <p lang={lang}>{text[error ? 1 : 0]}</p>
      {error && <div className="translation-gate-actions"><button type="button" onClick={onRetry}>{text[2]}</button><button type="button" lang="ko" onClick={onOriginal}>{text[3]}</button></div>}
    </div>
  </section>
}
