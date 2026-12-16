import { useEffect, useState } from 'react'
import { api } from './api'

export default function useNeighborhoodMetrics(items, lang) {
  const ids = (items || []).map(item => item.id).join(',')
  const key = `${lang}:${ids}`
  const [state, setState] = useState(null)
  useEffect(() => {
    if (!ids) return
    const controller = new AbortController()
    let active = true
    Promise.all(ids.split(',').map(async id => {
      try { return [id, await api.metrics(id, lang, controller.signal)] }
      catch { return [id, null] }
    })).then(rows => { if (active) setState({ key, data: Object.fromEntries(rows) }) })
    return () => { active = false; controller.abort() }
  }, [ids, lang, key])
  return { data: state?.key === key ? state.data : {}, loading: !!ids && state?.key !== key }
}
