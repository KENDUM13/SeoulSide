import { createContext } from 'react'
import { defaultPreferences } from './preferenceRules'

export const PreferenceContext = createContext(defaultPreferences)
