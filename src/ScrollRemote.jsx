import './ScrollRemote.css'

const labels = {
  ko: ['스크롤 이동', '맨 위로 이동', '맨 아래로 이동'],
  en: ['Page scroll controls', 'Go to top', 'Go to bottom'],
  ja: ['スクロール操作', 'ページの先頭へ', 'ページの末尾へ'],
  'zh-Hans': ['页面滚动', '回到顶部', '前往底部'],
  'zh-Hant': ['頁面捲動', '回到頂部', '前往底部'],
}

export default function ScrollRemote({ lang, blocked = false }) {
  const text = labels[lang] || labels.en
  function move(bottom) {
    const page = document.scrollingElement || document.documentElement
    window.scrollTo({
      top: bottom ? Math.max(0, page.scrollHeight - page.clientHeight) : 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return <nav className="scroll-remote" aria-label={text[0]} aria-hidden={blocked || undefined} inert={blocked || undefined}>
    <button type="button" onClick={() => move(false)} aria-label={text[1]} title={text[1]}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg></button>
    <button type="button" onClick={() => move(true)} aria-label={text[2]} title={text[2]}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
  </nav>
}
