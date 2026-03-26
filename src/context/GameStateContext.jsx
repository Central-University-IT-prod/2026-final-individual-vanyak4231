import { createContext, useContext, useState, useEffect } from "react"

const GameStateContext = createContext()

export function useGameState() {
    const context = useContext(GameStateContext)
    if (!context) {
        return { state: null, updateState: () => {}, hasGame: false }
    }
    return context
}

export function GameStateProvider({ children }) {
    const [state, setState] = useState(null)

    // Синхронизация с localStorage
    useEffect(() => {
        const loadState = () => {
            const saved = localStorage.getItem("tvoya-igra")
            if (saved) {
                try {
                    setState(JSON.parse(saved))
                } catch (e) {
                    console.error("Ошибка загрузки состояния игры:", e)
                }
            }
        }

        loadState()

        // Слушаем изменения localStorage
        const handleStorage = () => loadState()
        window.addEventListener("storage", handleStorage)

        // Проверяем изменения каждые 500ms (для того же окна)
        const interval = setInterval(loadState, 500)

        return () => {
            window.removeEventListener("storage", handleStorage)
            clearInterval(interval)
        }
    }, [])

    const updateState = (newState) => {
        setState(newState)
        if (newState) {
            localStorage.setItem("tvoya-igra", JSON.stringify(newState))
        } else {
            localStorage.removeItem("tvoya-igra")
        }
    }

    const value = {
        state,
        updateState,
        hasGame: !!state,
    }

    return (
        <GameStateContext.Provider value={value}>
            {children}
        </GameStateContext.Provider>
    )
}
