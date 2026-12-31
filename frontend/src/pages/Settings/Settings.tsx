import { ImagePlus, Palette, RotateCcw, Trash2 } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { DEFAULT_ACCENT_COLOR, useAppearance } from '../../provider/AppearanceContext'

const MAX_BACKGROUND_SIZE = 2 * 1024 * 1024

const accentPresets = [
    { name: 'Violet', color: '#a78bfa' },
    { name: 'Ocean', color: '#2dd4bf' },
    { name: 'Rose', color: '#fb7185' },
    { name: 'Amber', color: '#fbbf24' },
    { name: 'Sky', color: '#38bdf8' },
    { name: 'Emerald', color: '#34d399' },
    { name: 'Orange', color: '#fb923c' },
    { name: 'Fuchsia', color: '#e879f9' },
]

const Settings = () => {
    const { settings, updateSettings } = useAppearance()
    const backgroundInputRef = useRef<HTMLInputElement>(null)
    const [message, setMessage] = useState('')

    const saveSettings = (updates: Parameters<typeof updateSettings>[0]) => {
        const saved = updateSettings(updates)
        setMessage(saved ? 'Appearance saved on this browser.' : 'Could not save your appearance settings. Check available browser storage.')
    }

    const handleBackgroundChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return

        if (!file.type.startsWith('image/')) {
            setMessage('Choose an image file to use as your background.')
            return
        }

        if (file.size > MAX_BACKGROUND_SIZE) {
            setMessage('Choose an image smaller than 2 MB.')
            return
        }

        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result !== 'string') {
                setMessage('Could not read that image. Try another file.')
                return
            }
            saveSettings({ backgroundImage: reader.result })
        }
        reader.onerror = () => setMessage('Could not read that image. Try another file.')
        reader.readAsDataURL(file)
    }

    const resetAppearance = () => {
        saveSettings({ accentColor: DEFAULT_ACCENT_COLOR, backgroundImage: null })
    }

    return (
        <section className="w-full space-y-6">
            <header className="mb-8">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-500">
                    Make it yours
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">Appearance</h2>
                <p className="mt-2 text-sm text-slate-500">
                    Choose an accent color and background image for your workspace.
                </p>
            </header>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                        <Palette size={20} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900">Accent color</h3>
                        <p className="text-sm text-slate-500">Coordinates accent colors across the workspace, including surfaces, cards, and controls.</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {accentPresets.map((preset) => (
                        <button
                            key={preset.name}
                            type="button"
                            aria-pressed={settings.accentColor === preset.color}
                            onClick={() => saveSettings({ accentColor: preset.color })}
                            className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition
                                ${settings.accentColor === preset.color
                                    ? 'border-violet-500 bg-violet-50 text-slate-900'
                                    : 'border-slate-100 text-slate-600 hover:bg-slate-50'}`}
                        >
                            <span
                                className="h-7 w-7 shrink-0 rounded-full ring-2 ring-white/20"
                                style={{ backgroundColor: preset.color }}
                            />
                            {preset.name}
                        </button>
                    ))}
                </div>

                <label className="mt-6 flex w-fit cursor-pointer items-center gap-3 rounded-xl border border-slate-100 px-4 py-3 text-sm text-slate-600">
                    <span
                        className="h-7 w-7 rounded-lg border border-slate-100"
                        style={{ backgroundColor: settings.accentColor }}
                    />
                    Custom color
                    <input
                        type="color"
                        aria-label="Choose a custom accent color"
                        value={settings.accentColor}
                        onChange={(event) => saveSettings({ accentColor: event.target.value })}
                        className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                </label>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                        <ImagePlus size={20} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900">Workspace background</h3>
                        <p className="text-sm text-slate-500">Choose an image to personalize the app background.</p>
                    </div>
                </div>

                <div
                    className="mb-5 flex h-40 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-linear-to-br from-slate-900 via-indigo-950 to-violet-950 bg-cover bg-center"
                    style={settings.backgroundImage
                        ? { backgroundImage: `linear-gradient(rgb(11 18 32 / 45%), rgb(11 18 32 / 45%)), url("${settings.backgroundImage}")` }
                        : undefined}
                >
                    <span className="rounded-full border border-white/15 bg-slate-950/60 px-4 py-2 text-sm text-white">
                        {settings.backgroundImage ? 'Your background preview' : 'Dark aurora background'}
                    </span>
                </div>

                <input
                    ref={backgroundInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleBackgroundChange}
                />
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={() => backgroundInputRef.current?.click()}
                        className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                    >
                        Choose image
                    </button>
                    {settings.backgroundImage && (
                        <button
                            type="button"
                            onClick={() => saveSettings({ backgroundImage: null })}
                            className="flex items-center gap-2 rounded-xl border border-slate-100 px-4 py-2.5 text-sm text-slate-500 transition hover:bg-slate-50"
                        >
                            <Trash2 size={16} />
                            Remove image
                        </button>
                    )}
                </div>
                <p className="mt-3 text-xs text-slate-400">Images up to 2 MB are saved only in this browser.</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500" aria-live="polite">{message}</p>
                <button
                    type="button"
                    onClick={resetAppearance}
                    className="flex items-center gap-2 rounded-xl border border-slate-100 px-4 py-2.5 text-sm text-slate-500 transition hover:bg-slate-50"
                >
                    <RotateCcw size={16} />
                    Reset appearance
                </button>
            </div>
        </section>
    )
}

export default Settings
