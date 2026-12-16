import { createContext, useContext } from 'react'
export const TranslationContext = createContext({ lang: 'en', dictionary: {} })
export const usesLocalizedLoading = lang => ['ja', 'zh-Hans', 'zh-Hant'].includes(lang)
export function makeUiText(lang, dictionary) {
  return (english, korean) => lang === 'ko' ? (korean ?? english) : lang === 'en' ? english : dictionary[english] || english
}
export function useUiText() {
  const { lang, dictionary } = useContext(TranslationContext)
  return makeUiText(lang, dictionary)
}
export const languageOptions = [
  { code: 'ko', label: '한국어' }, { code: 'en', label: 'English' }, { code: 'ja', label: '日本語' },
  { code: 'zh-Hans', label: '简体中文' }, { code: 'zh-Hant', label: '繁體中文' },
]
