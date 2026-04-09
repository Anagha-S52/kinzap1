import { useStore } from '../store/useStore'
import translations from './translations'

/**
 * Returns a translation function t(key) that resolves
 * to the current UI language string.
 */
export function useTranslation() {
  const uiLang = useStore((s) => s.uiLang)
  const t = (key) => translations[uiLang]?.[key] || translations['en']?.[key] || key
  return { t, lang: uiLang }
}
