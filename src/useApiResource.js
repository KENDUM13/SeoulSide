import { useEffect, useState } from 'react'
import { api } from './api'

export default function useApiResource(type, id, lang, enabled = true, translationAttempt = 0) {
  const [attempt, setAttempt] = useState(0)
  const key = `${type}:${id ?? ''}:${lang}:${attempt}:${translationAttempt}`
  const [state, setState] = useState(null)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    let active = true
    const request = type === 'overview' ? api.overview(lang, controller.signal) : api[type](id, lang, controller.signal)
    request.then(data => {
      if (!active) return
      if (active) setState({ key, data, error: null })
    })
      .catch(error => { if (active && error.name !== 'AbortError') setState({ key, data: null, error }) })
    return () => { active = false; controller.abort() }
  }, [type, id, lang, enabled, key])
  const current = enabled && state?.key === key ? state : null
  return { data: current?.data ?? null, error: current?.error ?? null, warning: current?.warning ?? null, loading: enabled && !current, retry: () => setAttempt(value => value + 1) }
}
