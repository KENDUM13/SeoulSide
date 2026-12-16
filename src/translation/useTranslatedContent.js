import translations from './ui_translations.json'
import { labels } from './uiCatalog'

// UI strings are bundled; place content is localized in the bundled demo data.
export default function useTranslatedContent(_content, lang) {
  const dictionary = translations[lang] || translations.en
  return {
    data: {
      labels: { ...labels.en, ...labels[lang], ...dictionary?.labels },
      fixed: { ...translations.en?.fixed, ...dictionary?.fixed },
    },
    loading: false,
    error: null,
  }
}