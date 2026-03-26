import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
} from "react"

const STORAGE_KEY = "tvoya-igra-settings"

const DEFAULT_SETTINGS = {
    theme: "light",
    soundEnabled: false,
    soundVolume: 50,
    playerIcons: {},
    playerFrames: {},
    playerAccessories: {},
    playerCardBgs: {},
    hostVoiceEnabled: false,
    hostTextEnabled: true,
}

const SettingsContext = createContext({
    ...DEFAULT_SETTINGS,
    setTheme: () => {},
    toggleSound: () => {},
    setSoundVolume: () => {},
    setPlayerIcon: () => {},
    resetPlayerIcons: () => {},
    setPlayerFrame: () => {},
    setPlayerAccessory: () => {},
    setPlayerCardBg: () => {},
    toggleHostVoice: () => {},
    toggleHostText: () => {},
    resetPlayerCosmetics: () => {},
})

/** Загрузка настроек из localStorage */
function loadSettings() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return DEFAULT_SETTINGS
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
    } catch {
        return DEFAULT_SETTINGS
    }
}

// Применяем тему сразу при импорте модуля - до рендера React
const initialSettings = loadSettings()
document.documentElement.dataset.theme = initialSettings.theme

/** Сохранение настроек в localStorage */
function saveSettings(settings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

export function SettingsProvider({ children }) {
    const [settings, setSettings] = useState(initialSettings)

    // Применение темы при переключении
    useEffect(() => {
        document.documentElement.dataset.theme = settings.theme
    }, [settings.theme])

    // Включаем CSS-транзишн после первой отрисовки
    useEffect(() => {
        document.body.classList.add("theme-ready")
    }, [])

    const updateSettings = useCallback((patch) => {
        setSettings((prev) => {
            const next = { ...prev, ...patch }
            saveSettings(next)
            return next
        })
    }, [])

    const setTheme = useCallback(
        (theme) => updateSettings({ theme }),
        [updateSettings],
    )

    const toggleSound = useCallback(
        () =>
            setSettings((prev) => {
                const next = { ...prev, soundEnabled: !prev.soundEnabled }
                saveSettings(next)
                return next
            }),
        [],
    )

    const setSoundVolume = useCallback(
        (soundVolume) => updateSettings({ soundVolume }),
        [updateSettings],
    )

    const setPlayerIcon = useCallback(
        (playerIdx, icon) =>
            setSettings((prev) => {
                const next = {
                    ...prev,
                    playerIcons: { ...prev.playerIcons, [playerIdx]: icon },
                }
                saveSettings(next)
                return next
            }),
        [],
    )

    const resetPlayerIcons = useCallback(
        () => updateSettings({ playerIcons: {} }),
        [updateSettings],
    )

    const setPlayerFrame = useCallback(
        (playerIdx, frame) =>
            setSettings((prev) => {
                const next = {
                    ...prev,
                    playerFrames: { ...prev.playerFrames, [playerIdx]: frame },
                }
                saveSettings(next)
                return next
            }),
        [],
    )

    const setPlayerAccessory = useCallback(
        (playerIdx, accessory) =>
            setSettings((prev) => {
                const next = {
                    ...prev,
                    playerAccessories: {
                        ...prev.playerAccessories,
                        [playerIdx]: accessory,
                    },
                }
                saveSettings(next)
                return next
            }),
        [],
    )

    const setPlayerCardBg = useCallback(
        (playerIdx, bg) =>
            setSettings((prev) => {
                const next = {
                    ...prev,
                    playerCardBgs: { ...prev.playerCardBgs, [playerIdx]: bg },
                }
                saveSettings(next)
                return next
            }),
        [],
    )

    const toggleHostVoice = useCallback(
        () =>
            setSettings((prev) => {
                const next = {
                    ...prev,
                    hostVoiceEnabled: !prev.hostVoiceEnabled,
                }
                saveSettings(next)
                return next
            }),
        [],
    )

    const toggleHostText = useCallback(
        () =>
            setSettings((prev) => {
                const next = { ...prev, hostTextEnabled: !prev.hostTextEnabled }
                saveSettings(next)
                return next
            }),
        [],
    )

    // Сброс косметики конкретного слота игрока (иконка, рамка, аксессуар, фон карты)
    const resetPlayerCosmetics = useCallback(
        (playerIdx) =>
            setSettings((prev) => {
                const nextIcons = { ...prev.playerIcons }
                const nextFrames = { ...prev.playerFrames }
                const nextAccessories = { ...prev.playerAccessories }
                const nextCardBgs = { ...prev.playerCardBgs }
                delete nextIcons[playerIdx]
                delete nextFrames[playerIdx]
                delete nextAccessories[playerIdx]
                delete nextCardBgs[playerIdx]
                const next = {
                    ...prev,
                    playerIcons: nextIcons,
                    playerFrames: nextFrames,
                    playerAccessories: nextAccessories,
                    playerCardBgs: nextCardBgs,
                }
                saveSettings(next)
                return next
            }),
        [],
    )

    const value = {
        ...settings,
        setTheme,
        toggleSound,
        setSoundVolume,
        setPlayerIcon,
        resetPlayerIcons,
        setPlayerFrame,
        setPlayerAccessory,
        setPlayerCardBg,
        toggleHostVoice,
        toggleHostText,
        resetPlayerCosmetics,
    }

    return (
        <SettingsContext.Provider value={value}>
            {children}
        </SettingsContext.Provider>
    )
}

export function useSettings() {
    return useContext(SettingsContext)
}

