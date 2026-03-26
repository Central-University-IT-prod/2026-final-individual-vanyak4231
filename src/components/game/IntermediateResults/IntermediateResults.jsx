import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
    round1Questions,
    round2Questions,
    ROUND1_THEMES,
    ROUND2_THEMES,
    round1Balancing,
    round2Balancing,
    round1CatInBag,
    round1Auction,
    round2CatInBag,
    round2Auction,
} from "@/data/questions"
import { useHost } from "@/context/HostContext"
import { PlayerAvatar } from "@/components"
import "./IntermediateResults.css"

/** Fisher-Yates перемешивание массива (мутирует) */
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
}

/** Генерация случайных спецячеек с учётом раунда */
function generateSpecialCells(themeCount, valueCount, round) {
    const total = themeCount * valueCount
    const indices = shuffle(Array.from({ length: total }, (_, i) => i))
    const hasBalancing =
        (round === 1 && round1Balancing.length > 0) ||
        (round === 2 && round2Balancing.length > 0)
    const count = hasBalancing ? 6 : 4
    const picked = indices.slice(0, count)
    const result = {}
    const add = (arr, type) =>
        arr.forEach((idx) => {
            const t = Math.floor(idx / valueCount),
                v = idx % valueCount
            result[`${t}-${v}`] = type
        })
    add(picked.slice(0, 2), "cat")
    add(picked.slice(2, 4), "auction")
    if (hasBalancing) add(picked.slice(4, 6), "balancing")
    return result
}

/** Привязка спецвопросов к ячейкам со случайными value */
function generateSpecialQuestionsMap(specialCells, round, values) {
    const catPool = shuffle([
        ...(round === 1 ? round1CatInBag : round2CatInBag),
    ])
    const auctionPool = shuffle([
        ...(round === 1 ? round1Auction : round2Auction),
    ])
    const balancingPool =
        round === 1
            ? shuffle([...round1Balancing])
            : round === 2
              ? shuffle([...round2Balancing])
              : []
    const map = {}
    let ci = 0,
        ai = 0,
        bi = 0

    for (const [key, type] of Object.entries(specialCells)) {
        const randomValue = values[Math.floor(Math.random() * values.length)]
        let src
        if (type === "cat") src = catPool[ci++ % catPool.length]
        else if (type === "auction")
            src = auctionPool[ai++ % auctionPool.length]
        else src = balancingPool[bi++ % balancingPool.length]
        map[key] = {
            text: src.text,
            answer: src.answer,
            value: randomValue,
            type,
        }
    }
    return map
}

function IntermediateResults() {
    const navigate = useNavigate()
    const host = useHost()
    const { t } = useTranslation()
    const [state, setState] = useState(null)

    useEffect(() => {
        const saved = localStorage.getItem("tvoya-igra")
        if (!saved) {
            navigate("/")
            return
        }
        const parsed = JSON.parse(saved)

        // После 2-го раунда сразу помечаем игроков с score <= 0 как выбывших
        if (parsed.round === 3) {
            let changed = false
            const players = parsed.players.map((p) => {
                if (!p.eliminated && p.score <= 0) {
                    changed = true
                    return { ...p, eliminated: true }
                }
                return p
            })
            if (changed) {
                parsed.players = players
                localStorage.setItem("tvoya-igra", JSON.stringify(parsed))
                window.dispatchEvent(new Event("storage"))
            }
        }

        setState(parsed)
    }, [navigate])

    // Реакция ведущего при показе результатов
    useEffect(() => {
        if (state) host.react("roundResults")
    }, [state !== null])

    if (!state)
        return (
            <div className="intermediate-results loading">{t("loading")}</div>
        )

    const completedRound = state.round - 1
    const activePlayers = state.players.filter((p) => !p.eliminated)

    // Сортировка: не выбывшие по очкам, затем выбывшие по очкам
    const sortedPlayers = [...state.players].sort((a, b) => {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1
        return b.score - a.score
    })

    const handleContinue = () => {
        const nextRound = state.round

        // Переход к финалу (игроки уже помечены как выбывшие при загрузке)
        if (nextRound === 3) {
            const eligibleForFinal = state.players.filter(
                (p) => !p.eliminated && p.score > 0,
            )
            if (eligibleForFinal.length === 0) {
                navigate("/round-results")
                return
            }
            host.react("finalStart")
            navigate("/final-round")
            return
        }

        // Переход к раунду 2
        if (nextRound === 2) {
            if (activePlayers.length <= 1) {
                navigate("/round-results")
                return
            }

            const themes = ROUND2_THEMES
            const questions = round2Questions
            const values = [200, 400, 600, 800, 1000]
            const specialCells = generateSpecialCells(
                themes.length,
                values.length,
                nextRound,
            )
            const specialQuestionsMap = generateSpecialQuestionsMap(
                specialCells,
                nextRound,
                values,
            )

            // Игрок с наименьшим счётом среди не выбывших начинает раунд
            let lowestIdx = state.players.reduce((min, p, i, arr) => {
                if (p.eliminated) return min
                if (arr[min].eliminated || p.score < arr[min].score) return i
                return min
            }, 0)

            const next = {
                ...state,
                round: nextRound,
                questions,
                themes,
                played: {},
                currentPlayerIndex: lowestIdx,
                specialCells,
                specialQuestionsMap,
                screen: null,
                currentQuestion: null,
            }
            localStorage.setItem("tvoya-igra", JSON.stringify(next))
            navigate("/game")
        }
    }

    const getButtonText = () => {
        if (state.round === 3) return t("toFinal")
        return t("nextRoundBtn")
    }

    return (
        <section className="intermediate-results">
            <h1>{t("roundResults", { n: completedRound })}</h1>

            <div className="intermediate-players">
                {sortedPlayers.map((player, idx) => {
                    const place = idx + 1
                    const originalIdx = state.players.findIndex(
                        (p) => p.name === player.name,
                    )
                    return (
                        <div
                            key={player.name}
                            className={`intermediate-player intermediate-player--${originalIdx}${player.eliminated ? " intermediate-player--eliminated" : ""}`}
                        >
                            <div className="intermediate-player__place">
                                {place}
                            </div>
                            <div className="intermediate-player__info">
                                <div className="intermediate-player__name">
                                    <PlayerAvatar
                                        playerIdx={originalIdx}
                                        size={22}
                                    />
                                    {player.name}
                                    {player.eliminated && (
                                        <span className="intermediate-player__badge">
                                            {t("eliminated")}
                                        </span>
                                    )}
                                </div>
                                <div className="intermediate-player__score">
                                    {t("points", { score: player.score })}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <button
                type="button"
                className="btn-primary"
                onClick={handleContinue}
            >
                {getButtonText()}
            </button>
        </section>
    )
}

export default IntermediateResults
