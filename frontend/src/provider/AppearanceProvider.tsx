import { type CSSProperties, type ReactNode, useRef, useState } from 'react'
import { AppearanceContext, DEFAULT_ACCENT_COLOR, type AppearanceSettings } from './AppearanceContext'

const STORAGE_KEY = 'socialsphere-appearance'

const defaultSettings: AppearanceSettings = {
    accentColor: DEFAULT_ACCENT_COLOR,
    backgroundImage: null
}

const readSettings = (): AppearanceSettings => {
    try {
        const saved = localStorage.getItem(STORAGE_KEY)
        if (!saved) return defaultSettings

        const parsed: unknown = JSON.parse(saved)
        if (typeof parsed !== 'object' || parsed === null) return defaultSettings

        const value = parsed as Partial<AppearanceSettings>
        return {
            accentColor: typeof value.accentColor === 'string' && /^#[\da-f]{6}$/i.test(value.accentColor)
                ? value.accentColor
                : DEFAULT_ACCENT_COLOR,
            backgroundImage: typeof value.backgroundImage === 'string' && value.backgroundImage.startsWith('data:image/')
                ? value.backgroundImage
                : null
        }
    } catch (error) {
        console.error('Could not load saved appearance settings:', error)
        return defaultSettings
    }
}

const AppearanceProvider = ({ children }: { children: ReactNode }) => {
    const [settings, setSettings] = useState(readSettings)
    const settingsRef = useRef(settings)

    const updateSettings = (updates: Partial<AppearanceSettings>) => {
        const nextSettings = { ...settingsRef.current, ...updates }
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings))
            settingsRef.current = nextSettings
            setSettings(nextSettings)
            return true
        } catch (error) {
            console.error('Could not save appearance settings:', error)
            return false
        }
    }

    const themeStyle: CSSProperties & {
        '--app-accent': string
        '--app-background-image': string
    } = {
        '--app-accent': settings.accentColor,
        '--app-background-image': settings.backgroundImage
            ? `url("${settings.backgroundImage}")`
            : 'none'
    }

    return (
        <AppearanceContext.Provider value={{ settings, updateSettings }}>
            <div className="app-theme" style={themeStyle}>
                {children}
            </div>
        </AppearanceContext.Provider>
    )
}

export default AppearanceProvider
