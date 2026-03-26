import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import { useGameState } from "@/context/GameStateContext"
import { useSettings } from "@/context/SettingsContext"
import Sidebar from "@/components/game/Sidebar"
import HostSidebar from "@/components/game/HostSidebar"
import "./GameLayout.css"

function GameLayout({ children }) {
    const location = useLocation()
    const { state, hasGame } = useGameState()
    const { hostTextEnabled } = useSettings()

    // Трекинг последнего основного маршрута (для кнопки «Назад» на вспомогательных страницах)
    const MAIN_ROUTES = [
        "/",
        "/game",
        "/intermediate-results",
        "/final-round",
        "/round-results",
    ]
    useEffect(() => {
        if (MAIN_ROUTES.includes(location.pathname)) {
            sessionStorage.setItem(
                "tvoya-igra-last-main-route",
                location.pathname,
            )
        }
    }, [location.pathname])

    // Определяем игровые экраны где нужен Sidebar
    const gameScreens = ["/game", "/intermediate-results", "/final-round"]
    const isGameScreen = gameScreens.includes(location.pathname)
    const showSidebar = hasGame && state && isGameScreen

    // Обновление счета игрока
    const handleScoreChange = (playerIdx, newScore) => {
        if (!state) return
        const players = state.players.map((p, i) =>
            i === playerIdx ? { ...p, score: newScore } : p,
        )
        const updatedState = { ...state, players }
        localStorage.setItem("tvoya-igra", JSON.stringify(updatedState))
        window.dispatchEvent(new Event("storage"))
    }

    // Передача хода другому игроку (dev mode)
    const handleSetCurrentPlayer = (playerIdx) => {
        if (!state) return
        const updatedState = { ...state, currentPlayerIndex: playerIdx }
        localStorage.setItem("tvoya-igra", JSON.stringify(updatedState))
        window.dispatchEvent(new Event("storage"))
    }

    // Если не игровой экран или нет игры - контент без Sidebar
    if (!showSidebar) {
        return <div className="game-layout-no-sidebar">{children}</div>
    }

    return (
        <div className="game-layout">
            <Sidebar
                players={state.players || []}
                currentPlayerIndex={state.currentPlayerIndex ?? -1}
                scoreHistory={state.scoreHistory || []}
                onScoreChange={handleScoreChange}
                onSetCurrentPlayer={handleSetCurrentPlayer}
            />
            <div className="game-layout-content">{children}</div>
            {hostTextEnabled && <HostSidebar />}
        </div>
    )
}

export default GameLayout
