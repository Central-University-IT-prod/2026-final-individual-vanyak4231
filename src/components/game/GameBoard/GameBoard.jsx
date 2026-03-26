import { ROUND_VALUES } from "@/constants/game"
import { useState, useEffect, useMemo, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useQuestions } from "@/context/QuestionsContext"
import { useDevMode } from "@/context/DevModeContext"
import { useSound } from "@/hooks/useSound"
import { useHost } from "@/context/HostContext"
import QuestionScreen from "@/components/game/QuestionScreen"
import CatInBagScreen from "@/components/game/CatInBagScreen"
import AuctionScreen from "@/components/game/AuctionScreen"
import BalancingScreen from "@/components/game/BalancingScreen"
import "./GameBoard.css"

/** Fisher-Yates перемешивание массива (мутирует) */
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
}

/** Генерация случайных спецячеек с учётом раунда */
function generateSpecialCells(themeCount, valueCount, balancingQuestions) {
    const total = themeCount * valueCount
    const indices = shuffle(Array.from({ length: total }, (_, i) => i))
    const hasBalancing = balancingQuestions && balancingQuestions.length > 0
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
function generateSpecialQuestionsMap(
    specialCells,
    values,
    catPool,
    auctionPool,
    balancingPool,
) {
    const cats = shuffle([...catPool])
    const auctions = shuffle([...auctionPool])
    const balancing = shuffle([...balancingPool])
    const map = {}
    let ci = 0,
        ai = 0,
        bi = 0

    for (const [key, type] of Object.entries(specialCells)) {
        const randomValue = values[Math.floor(Math.random() * values.length)]
        let src
        if (type === "cat") src = cats[ci++ % cats.length]
        else if (type === "auction") src = auctions[ai++ % auctions.length]
        else src = balancing[bi++ % balancing.length]
        map[key] = {
            ...src,
            value: randomValue,
            type,
        }
    }
    return map
}

function GameBoard() {
    const navigate = useNavigate()
    const { t, i18n } = useTranslation()
    const { devMode } = useDevMode()
    const sound = useSound()
    const host = useHost()
    const { getQuestions } = useQuestions()
    const [state, setState] = useState(null)
    const initialLoadRef = useRef(false)

    // Подготовка данных вопросов и тем для раундов
    const lang = i18n.language
    const qData = useMemo(() => {
        const data = getQuestions()
        const isEn = lang === "en"
        return {
            round1Questions: data.round1.normalQuestions,
            round2Questions: data.round2.normalQuestions,
            ROUND1_THEMES: isEn
                ? data.round1.themesEn || data.round1.themes
                : data.round1.themes,
            ROUND2_THEMES: isEn
                ? data.round2.themesEn || data.round2.themes
                : data.round2.themes,
            ROUND1_THEMES_ORIG: data.round1.themes,
            ROUND2_THEMES_ORIG: data.round2.themes,
            round1CatInBag: data.round1.specialQuestions.catInBag,
            round1Auction: data.round1.specialQuestions.auction,
            round1Balancing: data.round1.specialQuestions.balancing ?? [],
            round2CatInBag: data.round2.specialQuestions.catInBag,
            round2Auction: data.round2.specialQuestions.auction,
            round2Balancing: data.round2.specialQuestions.balancing ?? [],
        }
    }, [getQuestions, lang])

    // Загрузка состояния игры из localStorage
    useEffect(() => {
        const saved = localStorage.getItem("tvoya-igra")
        if (!saved) {
            navigate("/")
            return
        }
        const parsed = JSON.parse(saved)
        const round = parsed.round ?? 1
        const questions =
            round === 1 ? qData.round1Questions : qData.round2Questions
        const themes = round === 1 ? qData.ROUND1_THEMES : qData.ROUND2_THEMES
        const origThemes =
            round === 1 ? qData.ROUND1_THEMES_ORIG : qData.ROUND2_THEMES_ORIG

        // При смене языка/данных — обновляем только языкозависимые поля,
        // не трогая текущий экран (screen, currentQuestion и т.д.)
        if (initialLoadRef.current) {
            setState((prev) => {
                if (!prev) return prev
                const updated = { ...prev, questions, themes, origThemes }
                if (prev.currentQuestion && prev.themeIdx != null) {
                    updated.currentQuestion = {
                        ...prev.currentQuestion,
                        displayTheme: themes[prev.themeIdx],
                    }
                }
                return updated
            })
            return
        }
        initialLoadRef.current = true

        const vals = ROUND_VALUES[round] || ROUND_VALUES[1]
        const balancing =
            round === 1 ? qData.round1Balancing : qData.round2Balancing
        const catInBag =
            round === 1 ? qData.round1CatInBag : qData.round2CatInBag
        const auction = round === 1 ? qData.round1Auction : qData.round2Auction

        let needSave = false
        let specialCells = parsed.specialCells
        if (!specialCells || Object.keys(specialCells).length === 0) {
            specialCells = generateSpecialCells(
                themes.length,
                vals.length,
                balancing,
            )
            needSave = true
        }

        let specialQuestionsMap = parsed.specialQuestionsMap
        if (
            !specialQuestionsMap ||
            Object.keys(specialQuestionsMap).length === 0
        ) {
            specialQuestionsMap = generateSpecialQuestionsMap(
                specialCells,
                vals,
                catInBag,
                auction,
                balancing,
            )
            needSave = true
        }

        const newState = {
            ...parsed,
            questions,
            themes,
            origThemes,
            played: parsed.played ?? {},
            specialCells,
            specialQuestionsMap,
            scoreHistory: parsed.scoreHistory ?? [],
        }

        setState(newState)

        if (needSave) {
            const toSave = { ...newState }
            delete toSave.questions
            delete toSave.themes
            delete toSave.origThemes
            localStorage.setItem("tvoya-igra", JSON.stringify(toSave))
        }
    }, [navigate, qData])

    // Синхронизация с изменениями localStorage из dev-mode редактирования очков
    useEffect(() => {
        const handleStorage = () => {
            const saved = localStorage.getItem("tvoya-igra")
            if (!saved) return
            const parsed = JSON.parse(saved)
            setState((prev) => {
                if (!prev) return prev
                return { ...prev, players: parsed.players }
            })
        }
        window.addEventListener("storage", handleStorage)
        return () => window.removeEventListener("storage", handleStorage)
    }, [])

    const saveState = (next) => {
        const toSave = { ...next }
        delete toSave.questions
        delete toSave.themes
        delete toSave.origThemes
        localStorage.setItem("tvoya-igra", JSON.stringify(toSave))
    }

    /** Добавить запись в историю очков */
    const addScoreHistory = (playerIdx, delta, reason) => {
        const entry = {
            playerIdx,
            playerName: state.players[playerIdx].name,
            delta,
            reason,
            timestamp: Date.now(),
        }
        return [...(state.scoreHistory || []), entry]
    }

    /** Изменить счёт игрока (из Sidebar) */
    const handleScoreChange = (playerIdx, newScore) => {
        const oldScore = state.players[playerIdx].score
        const delta = newScore - oldScore
        if (delta === 0) return

        const players = state.players.map((p, i) => {
            if (i !== playerIdx) return p
            return { ...p, score: newScore }
        })
        const scoreHistory = [
            ...(state.scoreHistory || []),
            {
                playerIdx,
                playerName: state.players[playerIdx].name,
                delta,
                reason: t("manualChange"),
                timestamp: Date.now(),
            },
        ]
        const next = { ...state, players, scoreHistory }
        saveState(next)
        setState(next)
        window.dispatchEvent(new Event("storage"))
    }

    /** Установить текущего игрока (из Sidebar, dev mode) */
    const handleSetCurrentPlayer = (playerIdx) => {
        const next = { ...state, currentPlayerIndex: playerIdx }
        saveState(next)
        setState(next)
    }

    // Отметить ячейку как сыграную
    const markPlayed = (themeIdx, valueIdx) => {
        const key = `${themeIdx}-${valueIdx}`
        setState((s) => ({
            ...s,
            played: { ...s.played, [key]: true },
        }))
    }

    // Клик на ячейку
    const handleCellClick = (themeIdx, valueIdx) => {
        const key = `${themeIdx}-${valueIdx}`
        if (state.played[key]) return

        const specialType = state.specialCells?.[key]
        const vals = ROUND_VALUES[state.round] || ROUND_VALUES[1]
        let q

        if (specialType && state.specialQuestionsMap?.[key]) {
            // Спецвопрос - берём из карты, но value = номинал ячейки на табло
            q = { ...state.specialQuestionsMap[key], value: vals[valueIdx] }
        } else {
            // Обычный вопрос - ищем по теме и стоимости
            if (!state.questions || !Array.isArray(state.questions)) {
                console.error(
                    "state.questions is undefined or not an array:",
                    state,
                )
                return
            }
            const lookupTheme = (state.origThemes || state.themes)[themeIdx]
            q = state.questions.find(
                (x) => x.theme === lookupTheme && x.value === vals[valueIdx],
            )
        }
        if (!q) {
            console.error("Question not found for cell:", {
                themeIdx,
                valueIdx,
                key,
                specialType,
                state,
            })
            return
        }
        markPlayed(themeIdx, valueIdx)

        const screenType =
            specialType === "cat"
                ? "cat"
                : specialType === "auction"
                  ? "auction"
                  : specialType === "balancing"
                    ? "balancing"
                    : "question"

        if (specialType) sound.special()
        else sound.click()

        // Реакция ведущего на выбор ячейки
        if (specialType === "cat") {
            host.react("catInBagStart")
        } else if (specialType === "auction") {
            host.react("auctionStart")
        } else if (specialType === "balancing") {
            host.react("balancingStart")
        } else {
            host.react("questionSelect")
        }

        setState((s) => ({
            ...s,
            screen: screenType,
            currentQuestion: { ...q, displayTheme: state.themes[themeIdx] },
            themeIdx,
            valueIdx,
        }))
    }

    const closeScreen = () => {
        setState((s) => ({ ...s, screen: null, currentQuestion: null }))
    }

    const findNextActivePlayer = (startIdx, playersList) => {
        for (let o = 0; o < playersList.length; o++) {
            const idx = (startIdx + o) % playersList.length
            if (!playersList[idx].eliminated) return idx
        }
        return startIdx
    }

    const completeSpecial = (
        respondentIdx,
        delta,
        reason,
        alsoCheckEliminated = false,
    ) => {
        const players = state.players.map((p, i) =>
            i !== respondentIdx ? p : { ...p, score: p.score + delta },
        )
        const scoreHistory = addScoreHistory(respondentIdx, delta, reason)
        const p = players[respondentIdx]
        const skip = p?.score <= 0 || (alsoCheckEliminated && p?.eliminated)
        const nextPlayer = skip
            ? findNextActivePlayer(respondentIdx + 1, players)
            : respondentIdx
        const next = {
            ...state,
            players,
            scoreHistory,
            currentPlayerIndex: nextPlayer,
            screen: null,
            currentQuestion: null,
        }
        saveState(next)
        setState(next)
    }

    /** Переход к следующему раунду */
    const transitionToNextRound = () => {
        const nextRound = state.round + 1
        host.react("roundChange")

        // Игроки НЕ выбывают между раундами 1 и 2!
        // Выбывание происходит только перед финалом (в IntermediateResults)
        const next = { ...state, round: nextRound }
        saveState(next)

        // После раундов 1 и 2 переходим к промежуточным результатам
        if (nextRound === 2 || nextRound === 3) {
            navigate("/intermediate-results")
            return
        }

        // Если раунд > 3 - к финальным результатам
        if (nextRound > 3) {
            navigate("/round-results")
            return
        }
    }

    /** Вернуться к предыдущему раунду (только dev-mode) */
    const goToPreviousRound = () => {
        if (!devMode || !state || state.round <= 1) return
        const prevRound = state.round - 1
        const themes =
            prevRound === 1 ? qData.ROUND1_THEMES : qData.ROUND2_THEMES
        const origThemes =
            prevRound === 1
                ? qData.ROUND1_THEMES_ORIG
                : qData.ROUND2_THEMES_ORIG
        const vals = ROUND_VALUES[prevRound] || ROUND_VALUES[1]
        const balancing =
            prevRound === 1 ? qData.round1Balancing : qData.round2Balancing
        const catInBag =
            prevRound === 1 ? qData.round1CatInBag : qData.round2CatInBag
        const auction =
            prevRound === 1 ? qData.round1Auction : qData.round2Auction
        const specialCells = generateSpecialCells(
            themes.length,
            vals.length,
            balancing,
        )
        const specialQuestionsMap = generateSpecialQuestionsMap(
            specialCells,
            vals,
            catInBag,
            auction,
            balancing,
        )

        const next = {
            ...state,
            round: prevRound,
            questions:
                prevRound === 1 ? qData.round1Questions : qData.round2Questions,
            themes,
            origThemes,
            played: {},
            currentPlayerIndex: findNextActivePlayer(
                state.currentPlayerIndex,
                state.players,
            ),
            specialCells,
            specialQuestionsMap,
            screen: null,
            currentQuestion: null,
        }
        saveState(next)
        setState(next)
    }

    /** Ответить на все вопросы (только dev-mode) */
    const answerAllQuestions = () => {
        if (!devMode || !state) return
        const played = {}
        for (let tIdx = 0; tIdx < state.themes.length; tIdx++) {
            for (let vIdx = 0; vIdx < values.length; vIdx++) {
                played[`${tIdx}-${vIdx}`] = true
            }
        }
        const next = { ...state, played }
        saveState(next)
        setState(next)
    }

    const values = ROUND_VALUES[state?.round] || ROUND_VALUES[1]

    if (!state) return <div className="game-board loading">{t("loading")}</div>

    // -- Экран вопроса --
    if (state.screen === "question") {
        return (
            <QuestionScreen
                question={state.currentQuestion}
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                devMode={devMode}
                onBack={closeScreen}
                onCorrectAnswer={(playerIdx) => {
                    const value = state.currentQuestion.value
                    host.react("correctAnswer")
                    completeSpecial(
                        playerIdx,
                        value,
                        t("questionValue", { value }),
                        true,
                    )
                }}
                onWrongAnswer={(playerIdx) => {
                    host.react("wrongAnswer")
                    setState((prev) => {
                        const value = prev.currentQuestion.value
                        const players = prev.players.map((p, i) => {
                            if (i !== playerIdx) return p
                            return { ...p, score: p.score - value }
                        })
                        const scoreHistory = addScoreHistory(
                            playerIdx,
                            -value,
                            t("questionValue", { value }),
                        )
                        const next = { ...prev, players, scoreHistory }
                        saveState(next)
                        return next
                    })
                }}
                onClose={() => {
                    host.react("timeout")
                    setState((prev) => {
                        const next = {
                            ...prev,
                            screen: null,
                            currentQuestion: null,
                        }
                        saveState(next)
                        return next
                    })
                }}
            />
        )
    }

    // -- Экран «Кот в мешке» --
    if (state.screen === "cat") {
        return (
            <CatInBagScreen
                question={state.currentQuestion}
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                round={state.round}
                roundThemes={state.themes}
                devMode={devMode}
                onBack={closeScreen}
                onComplete={(recipientIdx, correct, betValue) => {
                    host.react(correct ? "correctAnswer" : "wrongAnswer")
                    completeSpecial(
                        recipientIdx,
                        correct ? betValue : -betValue,
                        t("catInBagHistory", { bet: betValue }),
                    )
                }}
            />
        )
    }

    // -- Экран аукциона --
    if (state.screen === "auction") {
        return (
            <AuctionScreen
                question={state.currentQuestion}
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                devMode={devMode}
                onBack={closeScreen}
                onComplete={(bidderIdx, correct, bidValue) => {
                    host.react(correct ? "correctAnswer" : "wrongAnswer")
                    completeSpecial(
                        bidderIdx,
                        correct ? bidValue : -bidValue,
                        t("auctionHistory", { bid: bidValue }),
                    )
                }}
            />
        )
    }

    // -- Экран «Балансировка» --
    if (state.screen === "balancing") {
        return (
            <BalancingScreen
                question={state.currentQuestion}
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                devMode={devMode}
                onBack={closeScreen}
                onComplete={(
                    respondentIdx,
                    targetIdx,
                    respondentDelta,
                    targetDelta,
                    reason,
                ) => {
                    host.react(
                        respondentDelta > 0 ? "correctAnswer" : "wrongAnswer",
                    )
                    const players = state.players.map((p, i) => {
                        if (i === respondentIdx)
                            return { ...p, score: p.score + respondentDelta }
                        if (i === targetIdx)
                            return { ...p, score: p.score + targetDelta }
                        return p
                    })
                    const history1 = {
                        playerIdx: respondentIdx,
                        playerName: state.players[respondentIdx].name,
                        delta: respondentDelta,
                        reason,
                        timestamp: Date.now(),
                    }
                    const history2 = {
                        playerIdx: targetIdx,
                        playerName: state.players[targetIdx].name,
                        delta: targetDelta,
                        reason,
                        timestamp: Date.now() + 1,
                    }
                    const scoreHistory = [
                        ...(state.scoreHistory || []),
                        history1,
                        history2,
                    ]
                    const skip = players[respondentIdx]?.score <= 0
                    const nextPlayer = skip
                        ? findNextActivePlayer(respondentIdx + 1, players)
                        : respondentIdx
                    const next = {
                        ...state,
                        players,
                        scoreHistory,
                        currentPlayerIndex: nextPlayer,
                        screen: null,
                        currentQuestion: null,
                    }
                    saveState(next)
                    setState(next)
                }}
            />
        )
    }

    const allPlayed =
        state.themes.length * values.length === Object.keys(state.played).length

    return (
        <section className="game-board">
            <header className="board-header">
                <div className="board-header__top">
                    <h2>{t("roundN", { n: state.round })}</h2>
                    {devMode && (
                        <div className="dev-round-controls">
                            {state.round > 1 && (
                                <button
                                    type="button"
                                    className="btn-dev"
                                    onClick={goToPreviousRound}
                                >
                                    {t("prevRound")}
                                </button>
                            )}
                            <button
                                type="button"
                                className="btn-dev"
                                onClick={answerAllQuestions}
                            >
                                {t("answerAll")}
                            </button>
                            <button
                                type="button"
                                className="btn-dev"
                                onClick={transitionToNextRound}
                            >
                                {t("nextRound")}
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <table className="board-table">
                <thead>
                    <tr>
                        <th></th>
                        {values.map((v) => (
                            <th key={v}>{v}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {state.themes.map((theme, tIdx) => (
                        <tr key={tIdx}>
                            <td className="theme-cell">{theme}</td>
                            {values.map((v, vIdx) => {
                                const key = `${tIdx}-${vIdx}`
                                const played = state.played[key]
                                const specialType = state.specialCells?.[key]
                                let cellClass = "cell"
                                if (devMode && !played && specialType === "cat")
                                    cellClass += " cell--cat"
                                if (
                                    devMode &&
                                    !played &&
                                    specialType === "auction"
                                )
                                    cellClass += " cell--auction"
                                if (
                                    devMode &&
                                    !played &&
                                    specialType === "balancing"
                                )
                                    cellClass += " cell--balancing"
                                return (
                                    <td key={v}>
                                        <button
                                            type="button"
                                            className={cellClass}
                                            disabled={played}
                                            onClick={() =>
                                                handleCellClick(tIdx, vIdx)
                                            }
                                            aria-label={t("cellAria", {
                                                theme,
                                                value: v,
                                            })}
                                        >
                                            {!played && (
                                                <span className="cell-value">
                                                    {devMode && specialType && (
                                                        <span className="cell-special-icon material-symbols-outlined">
                                                            {specialType ===
                                                            "cat"
                                                                ? "pets"
                                                                : specialType ===
                                                                    "auction"
                                                                  ? "gavel"
                                                                  : "balance"}
                                                        </span>
                                                    )}
                                                    {v}
                                                </span>
                                            )}
                                        </button>
                                    </td>
                                )
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>

            {allPlayed && (
                <div className="round-done">
                    <p>{t("roundDone")}</p>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={transitionToNextRound}
                    >
                        {t("toResults")}
                    </button>
                </div>
            )}
        </section>
    )
}

export default GameBoard
