import {
    useState,
    useEffect,
    useRef,
    useLayoutEffect,
    useCallback,
    useMemo,
} from "react"
import { useTranslation } from "react-i18next"
import { useDevMode } from "@/context/DevModeContext"
import { useSettings } from "@/context/SettingsContext"
import { PlayerAvatar, MedalIcon } from "@/components"
import "./Sidebar.css"

/**
 * Sidebar - панель статистики игроков
 * @param {Object} props
 * @param {Array} props.players - массив игроков
 * @param {number} props.currentPlayerIndex - индекс текущего игрока (чей ход)
 * @param {Array} props.scoreHistory - история изменений очков
 * @param {Function} props.onScoreChange - callback изменения счёта (playerIdx, newScore)
 * @param {Function} props.onSetCurrentPlayer - callback установки текущего игрока (playerIdx)
 */
function Sidebar({
    players,
    currentPlayerIndex,
    scoreHistory = [],
    onScoreChange,
    onSetCurrentPlayer,
}) {
    const { devMode } = useDevMode()
    const { t } = useTranslation()
    const { playerIcons, playerCardBgs } = useSettings()
    const [editingIdx, setEditingIdx] = useState(null)
    const [editValue, setEditValue] = useState("")
    const inputRef = useRef(null)
    const historyRef = useRef(null)
    const playerCardsRef = useRef({})
    const prevRectsRef = useRef({})

    // Ранг медалей строго по очкам (1 = топ-1)
    const scoreRanks = useMemo(() => {
        const sorted = [...players]
            .map((p, i) => ({
                idx: i,
                score: p.score,
                eliminated: p.eliminated,
            }))
            .sort((a, b) => {
                if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1
                return b.score - a.score
            })
        const ranks = {}
        sorted.forEach((p, i) => {
            ranks[p.idx] = i + 1
        })
        return ranks
    }, [players])

    // Ключ порядка по очкам для FLIP (без учёта currentPlayerIndex)
    const scoreOrderKey = useMemo(() => {
        return [...players]
            .map((p, i) => ({
                idx: i,
                score: p.score,
                eliminated: p.eliminated,
            }))
            .sort((a, b) => {
                if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1
                return b.score - a.score
            })
            .map((p) => p.idx)
            .join(",")
    }, [players])

    // Сортировка для отображения: текущий игрок сверху
    const sortedPlayers = players
        .map((p, originalIdx) => ({ ...p, originalIdx }))
        .sort((a, b) => {
            if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1
            if (a.originalIdx === currentPlayerIndex) return -1
            if (b.originalIdx === currentPlayerIndex) return 1
            return b.score - a.score
        })

    // FLIP animation - только при изменении порядка по очкам (не при смене хода)
    useLayoutEffect(() => {
        const cards = playerCardsRef.current
        const prevRects = prevRectsRef.current
        const newRects = {}

        Object.keys(cards).forEach((key) => {
            const el = cards[key]
            if (el) newRects[key] = el.getBoundingClientRect()
        })

        if (Object.keys(prevRects).length > 0) {
            Object.keys(cards).forEach((key) => {
                const el = cards[key]
                if (!el || !prevRects[key] || !newRects[key]) return
                const deltaY = prevRects[key].top - newRects[key].top
                if (Math.abs(deltaY) < 1) return
                el.style.transition = "none"
                el.style.transform = `translateY(${deltaY}px)`
                requestAnimationFrame(() => {
                    el.style.transition = "transform 0.3s ease"
                    el.style.transform = ""
                })
            })
        }

        prevRectsRef.current = newRects
    }, [scoreOrderKey])

    const setCardRef = useCallback((originalIdx, el) => {
        if (el) playerCardsRef.current[originalIdx] = el
        else delete playerCardsRef.current[originalIdx]
    }, [])

    // Фокус на input при начале редактирования
    useEffect(() => {
        if (editingIdx !== null && inputRef.current) {
            inputRef.current.focus()
            inputRef.current.select()
        }
    }, [editingIdx])

    // Автопрокрутка истории вверх при добавлении записей
    useEffect(() => {
        if (historyRef.current) {
            historyRef.current.scrollTop = 0
        }
    }, [scoreHistory.length])

    const handleScoreClick = (originalIdx, currentScore) => {
        if (!devMode) return
        setEditingIdx(originalIdx)
        setEditValue(String(currentScore))
    }

    const handleScoreSubmit = (originalIdx) => {
        const newScore = parseInt(editValue, 10)
        if (!isNaN(newScore) && onScoreChange) {
            onScoreChange(originalIdx, newScore)
        }
        setEditingIdx(null)
        setEditValue("")
    }

    const handleKeyDown = (e, originalIdx) => {
        if (e.key === "Enter") {
            handleScoreSubmit(originalIdx)
        } else if (e.key === "Escape") {
            setEditingIdx(null)
            setEditValue("")
        }
    }

    const handleBlur = (originalIdx) => {
        handleScoreSubmit(originalIdx)
    }

    return (
        <aside className="sidebar">
            <div className="sidebar-section">
                <h3 className="sidebar-title">{t("players")}</h3>
                <div className="sidebar-players">
                    {sortedPlayers.map((player, sortedIdx) => {
                        const place = scoreRanks[player.originalIdx]
                        const isCurrentTurn =
                            player.originalIdx === currentPlayerIndex
                        const isEditing = editingIdx === player.originalIdx

                        return (
                            <div
                                key={player.originalIdx}
                                ref={(el) => setCardRef(player.originalIdx, el)}
                                className={`sidebar-player sidebar-player--${player.originalIdx}${playerCardBgs[player.originalIdx] ? " sidebar-card-bg--" + playerCardBgs[player.originalIdx] : ""}${
                                    isCurrentTurn
                                        ? " sidebar-player--active"
                                        : ""
                                }${player.eliminated ? " sidebar-player--eliminated" : ""}`}
                                style={{ order: sortedIdx }}
                            >
                                <div className="sidebar-player__position">
                                    <MedalIcon place={place} />
                                </div>

                                <div className="sidebar-player__info">
                                    <div className="sidebar-player__row">
                                        <span className="sidebar-player__label">
                                            {t("nameLabel")}
                                        </span>
                                        <span className="sidebar-player__name">
                                            <PlayerAvatar
                                                playerIdx={player.originalIdx}
                                                size={20}
                                            />
                                            {player.name}
                                        </span>
                                    </div>

                                    <div className="sidebar-player__row">
                                        <span className="sidebar-player__label">
                                            {t("scoreLabel")}
                                        </span>
                                        {isEditing ? (
                                            <input
                                                ref={inputRef}
                                                type="number"
                                                className="sidebar-player__score-input"
                                                value={editValue}
                                                onChange={(e) =>
                                                    setEditValue(e.target.value)
                                                }
                                                onKeyDown={(e) =>
                                                    handleKeyDown(
                                                        e,
                                                        player.originalIdx,
                                                    )
                                                }
                                                onBlur={() =>
                                                    handleBlur(
                                                        player.originalIdx,
                                                    )
                                                }
                                            />
                                        ) : (
                                            <span
                                                className={`sidebar-player__score${devMode ? " sidebar-player__score--editable" : ""}`}
                                                onClick={() =>
                                                    handleScoreClick(
                                                        player.originalIdx,
                                                        player.score,
                                                    )
                                                }
                                                title={
                                                    devMode
                                                        ? t("clickToEdit")
                                                        : ""
                                                }
                                            >
                                                {player.score}
                                            </span>
                                        )}
                                    </div>

                                    <div className="sidebar-player__row">
                                        <span className="sidebar-player__label">
                                            {t("turnLabel")}
                                        </span>
                                        <kbd className="sidebar-player__key">
                                            {player.key === "Space"
                                                ? t("keySpace")
                                                : player.key.replace("Key", "")}
                                        </kbd>
                                    </div>
                                </div>

                                <div className="sidebar-player__actions">
                                    {isCurrentTurn && !player.eliminated && (
                                        <span
                                            className="material-symbols-outlined sidebar-turn-icon"
                                            title={t("currentTurnIcon")}
                                        >
                                            flag
                                        </span>
                                    )}
                                    {devMode &&
                                        !player.eliminated &&
                                        !isCurrentTurn && (
                                            <button
                                                type="button"
                                                className="sidebar-set-turn-btn"
                                                onClick={() =>
                                                    onSetCurrentPlayer?.(
                                                        player.originalIdx,
                                                    )
                                                }
                                                title={t("setTurn")}
                                            >
                                                <span className="material-symbols-outlined">
                                                    play_arrow
                                                </span>
                                            </button>
                                        )}
                                    {player.eliminated && (
                                        <span className="sidebar-eliminated-badge">
                                            {t("eliminated")}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            <div className="sidebar-section sidebar-section--history">
                <h3 className="sidebar-title">{t("scoreHistory")}</h3>
                <div className="sidebar-history" ref={historyRef}>
                    {scoreHistory.length === 0 ? (
                        <div className="sidebar-history__empty">
                            {t("noChangesYet")}
                        </div>
                    ) : (
                        [...scoreHistory].reverse().map((entry, idx) => (
                            <div
                                key={idx}
                                className={`sidebar-history__item sidebar-history__item--${entry.playerIdx}${
                                    entry.delta >= 0
                                        ? " sidebar-history__item--positive"
                                        : " sidebar-history__item--negative"
                                }`}
                            >
                                <span className="sidebar-history__player">
                                    {entry.playerName}
                                </span>
                                <span className="sidebar-history__delta">
                                    {entry.delta >= 0 ? "+" : ""}
                                    {entry.delta}
                                </span>
                                <span className="sidebar-history__reason">
                                    {entry.reason}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </aside>
    )
}

export default Sidebar
