import { createContext, useContext, useState, useEffect } from "react"

const DEV_MODE_KEY = "tvoya-igra-dev-mode"

const DevModeContext = createContext({
    devMode: false,
    toggleDevMode: () => {},
})

export function DevModeProvider({ children }) {
    const [devMode, setDevMode] = useState(() => {
        try {
            return localStorage.getItem(DEV_MODE_KEY) === "true"
        } catch {
            return false
        }
    })

    useEffect(() => {
        try {
            localStorage.setItem(DEV_MODE_KEY, String(devMode))
        } catch {
            /* ignore */
        }
    }, [devMode])

    const toggleDevMode = () => setDevMode((v) => !v)
    return (
        <DevModeContext.Provider value={{ devMode, toggleDevMode }}>
            {children}
        </DevModeContext.Provider>
    )
}

export function useDevMode() {
    return useContext(DevModeContext)
}

