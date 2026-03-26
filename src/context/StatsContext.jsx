import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
} from "react"

const STORAGE_KEY = "tvoya-igra-stats"

const StatsContext = createContext()

function loadHistory() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        return raw ? JSON.parse(raw) : []
    } catch {
        return []
    }
}

function saveHistory(history) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
}

export function StatsProvider({ children }) {
    const [history, setHistory] = useState(loadHistory)

    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === STORAGE_KEY) setHistory(loadHistory())
        }
        window.addEventListener("storage", handleStorage)
        return () => window.removeEventListener("storage", handleStorage)
    }, [])

    /** Добавить запись об игре */
    const addGameRecord = useCallback((record) => {
        setHistory((prev) => {
            const next = [
                {
                    id:
                        Date.now().toString(36) +
                        Math.random().toString(36).slice(2, 5),
                    date: Date.now(),
                    ...record,
                },
                ...prev,
            ]
            saveHistory(next)
            return next
        })
    }, [])

    /** Получить историю */
    const getHistory = useCallback(() => history, [history])

    /** Статистика по профилю */
    const getProfileStats = useCallback(
        (profileId) => {
            const games = history.filter((g) =>
                g.players?.some((p) => p.profileId === profileId),
            )
            if (games.length === 0) {
                return {
                    totalGames: 0,
                    wins: 0,
                    winRate: 0,
                    avgScore: 0,
                    maxScore: 0,
                    totalCoins: 0,
                    winStreak: 0,
                    currentStreak: 0,
                }
            }

            let wins = 0
            let totalScore = 0
            let maxScore = -Infinity
            let totalCoins = 0
            let currentStreak = 0
            let maxStreak = 0

            // Обратный порядок (от старых к новым) для streak
            const chronological = [...games].reverse()

            chronological.forEach((g) => {
                const player = g.players.find((p) => p.profileId === profileId)
                if (!player) return
                totalScore += player.score || 0
                if (player.score > maxScore) maxScore = player.score
                totalCoins += player.coinsEarned || 0

                if (player.place === 1) {
                    wins++
                    currentStreak++
                    if (currentStreak > maxStreak) maxStreak = currentStreak
                } else {
                    currentStreak = 0
                }
            })

            return {
                totalGames: games.length,
                wins,
                winRate: Math.round((wins / games.length) * 100),
                avgScore: Math.round(totalScore / games.length),
                maxScore: maxScore === -Infinity ? 0 : maxScore,
                totalCoins,
                winStreak: maxStreak,
                currentStreak,
            }
        },
        [history],
    )

    /** Глобальные рекорды */
    const getRecords = useCallback(() => {
        if (history.length === 0) return null

        let highestScore = { value: 0, player: "", date: 0 }
        let biggestComeback = { value: 0, player: "", date: 0 }
        let mostCoins = { value: 0, player: "", date: 0 }

        history.forEach((g) => {
            g.players?.forEach((p) => {
                if ((p.score || 0) > highestScore.value) {
                    highestScore = {
                        value: p.score,
                        player: p.name,
                        date: g.date,
                    }
                }
                if ((p.coinsEarned || 0) > mostCoins.value) {
                    mostCoins = {
                        value: p.coinsEarned,
                        player: p.name,
                        date: g.date,
                    }
                }
            })
        })

        return { highestScore, biggestComeback, mostCoins }
    }, [history])

    /** Очистить историю */
    const clearHistory = useCallback(() => {
        setHistory([])
        localStorage.removeItem(STORAGE_KEY)
    }, [])

    const value = {
        history,
        addGameRecord,
        getHistory,
        getProfileStats,
        getRecords,
        clearHistory,
    }

    return (
        <StatsContext.Provider value={value}>{children}</StatsContext.Provider>
    )
}

export function useStats() {
    const context = useContext(StatsContext)
    if (!context) {
        throw new Error("useStats must be used within StatsProvider")
    }
    return context
}

