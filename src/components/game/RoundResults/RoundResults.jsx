import { useEffect, useState, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { GameCredits, PlayerAvatar, MedalIcon } from "@/components"
import { useProfiles } from "@/context/ProfileContext"
import { useStats } from "@/context/StatsContext"
import "./RoundResults.css"

function RoundResults() {
    const navigate = useNavigate()
    const [state, setState] = useState(null)
    const [showCredits, setShowCredits] = useState(false)
    const { t } = useTranslation()
    const { addCoins } = useProfiles()
    const { addGameRecord } = useStats()
    const recorded = useRef(false)

    useEffect(() => {
        const saved = localStorage.getItem("tvoya-igra")
        if (!saved) {
            navigate("/")
            return
        }
        setState(JSON.parse(saved))
    }, [navigate])

    // Начисление монет и запись статистики (один раз)
    useEffect(() => {
        if (!state || recorded.current) return
        recorded.current = true

        const sorted = [...state.players].sort((a, b) => b.score - a.score)
        const recordPlayers = sorted.map((p, idx) => {
            const coins = p.score > 0 ? p.score : 0
            // Начислить монеты привязанному профилю
            if (p.profileId && coins > 0) {
                addCoins(p.profileId, coins)
            }
            return {
                name: p.name,
                profileId: p.profileId || null,
                score: p.score,
                place: idx + 1,
                coinsEarned: coins,
            }
        })

        addGameRecord({ players: recordPlayers })
    }, [state, addCoins, addGameRecord])

    if (!state)
        return <div className="round-results loading">{t("loading")}</div>

    // Проверяем, все ли выбыли (score <= 0)
    const allEliminated = state.players.every(
        (p) => p.eliminated || p.score <= 0,
    )

    // Сортировка:
    // - Если все выбыли - сортируем только по очкам (все получают медали)
    // - Если есть не выбывшие - они выше выбывших, но выбывшие между собой по очкам
    const sorted = [...state.players].sort((a, b) => {
        const aElim = a.eliminated || a.score <= 0
        const bElim = b.eliminated || b.score <= 0
        if (!allEliminated && aElim !== bElim) return aElim ? 1 : -1
        return b.score - a.score
    })

    // Берём топ-3 для подиума (порядок: 2-е, 1-е, 3-е место)
    const first = sorted[0]
    const second = sorted[1]
    const third = sorted[2]

    // Остальные игроки (4+)
    const remaining = sorted.slice(3)

    return (
        <section className="round-results">
            <h1>{t("gameResults")}</h1>

            <div className="podium">
                {/* 2-е место - слева, средний столбец */}
                {second && (
                    <div className="podium-place podium-place--2">
                        <div className="podium-info">
                            <MedalIcon place={2} />
                            <div className="podium-name">
                                <PlayerAvatar
                                    playerIdx={state.players.indexOf(second)}
                                    size={22}
                                />
                                {second.name}
                            </div>
                            <div className="podium-score">{second.score}</div>
                            {second.score > 0 && (
                                <div className="podium-coins">
                                    +{second.score}{" "}
                                    <span className="material-symbols-outlined podium-coins-icon">
                                        monetization_on
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="podium-bar" />
                    </div>
                )}

                {first && (
                    <div className="podium-place podium-place--1">
                        <div className="podium-info">
                            <MedalIcon place={1} />
                            <div className="podium-name">
                                <PlayerAvatar
                                    playerIdx={state.players.indexOf(first)}
                                    size={24}
                                />
                                {first.name}
                            </div>
                            <div className="podium-score">{first.score}</div>
                            {first.score > 0 && (
                                <div className="podium-coins">
                                    +{first.score}{" "}
                                    <span className="material-symbols-outlined podium-coins-icon">
                                        monetization_on
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="podium-bar" />
                    </div>
                )}

                {third && (
                    <div className="podium-place podium-place--3">
                        <div className="podium-info">
                            <MedalIcon place={3} />
                            <div className="podium-name">
                                <PlayerAvatar
                                    playerIdx={state.players.indexOf(third)}
                                    size={22}
                                />
                                {third.name}
                            </div>
                            <div className="podium-score">{third.score}</div>
                            {third.score > 0 && (
                                <div className="podium-coins">
                                    +{third.score}{" "}
                                    <span className="material-symbols-outlined podium-coins-icon">
                                        monetization_on
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="podium-bar" />
                    </div>
                )}
            </div>

            {/* Остальные игроки, если больше 3-х */}
            {remaining.length > 0 && (
                <ol className="remaining-list" start={4}>
                    {remaining.map((p, i) => (
                        <li key={i}>
                            <span className="rank">{i + 4}</span>
                            <span className="name">{p.name}</span>
                            <span className="score">{p.score}</span>
                        </li>
                    ))}
                </ol>
            )}

            <div className="round-results__buttons">
                <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                        localStorage.removeItem("tvoya-igra")
                        navigate("/")
                    }}
                >
                    {t("newGame")}
                </button>
                {state.scoreHistory && state.scoreHistory.length > 0 && (
                    <button
                        type="button"
                        className="btn-primary btn-credits"
                        onClick={() => setShowCredits(true)}
                    >
                        <span className="material-symbols-outlined">movie</span>
                        {t("finalCredits")}
                    </button>
                )}
            </div>

            {showCredits && (
                <GameCredits
                    players={state.players}
                    scoreHistory={state.scoreHistory || []}
                    onClose={() => setShowCredits(false)}
                />
            )}
        </section>
    )
}

export default RoundResults
