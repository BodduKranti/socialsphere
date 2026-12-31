import { createContext, useContext } from 'react'

export const DEFAULT_ACCENT_COLOR = '#a78bfa'

export interface AppearanceSettings {
    accentColor: string
    backgroundImage: string | null
}

export interface AppearanceContextValue {
    settings: AppearanceSettings
    updateSettings: (updates: Partial<AppearanceSettings>) => boolean
}

export const AppearanceContext = createContext<AppearanceContextValue | null>(null)

export const useAppearance = () => {
    const context = useContext(AppearanceContext)
    if (!context) {
        throw new Error('useAppearance must be used within AppearanceProvider')
    }
    return context
}
