import { useEffect, useState, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { FINAL_THEMES } from "@/data/questions"
import { useDevMode } from "@/context/DevModeContext"
import { PlayerAvatar } from "@/components"
import "./FinalRound.css"

const TOTAL_TIME = 60 // 60 секунд на ответ
const RADIUS = 20
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function FinalRound() {
    const navigate = useNavigate()
    const { devMode } = useDevMode()
    const { t } = useTranslation()
    const [state, setState] = useState(null)
    const [stage, setStage] = useState("betting") // 'betting' | 'answering' | 'results'
    const [currentPlayerIdx, setCurrentPlayerIdx] = useState(0)
    const [finalTheme, setFinalTheme] = useState(null)
    const [finalQuestion, setFinalQuestion] = useState(null)
    const [bets, setBets] = useState([])
    const [answers, setAnswers] = useState([])
    const [betInput, setBetInput] = useState("")
    const [answerInput, setAnswerInput] = useState("")
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
    const [ready, setReady] = useState(false)
    const timerRef = useRef(null)
    const closedRef = useRef(false)

    useEffect(() => {
        const saved = localStorage.getItem("tvoya-igra")
        if (!saved) {
            navigate("/")
            return
        }
        const parsed = JSON.parse(saved)
        setState(parsed)

        // Выбираем случайную тему и вопрос для финала
        const randomTheme =
            FINAL_THEMES[Math.floor(Math.random() * FINAL_THEMES.length)]
        const randomQuestion =
            randomTheme.questions[
                Math.floor(Math.random() * randomTheme.questions.length)
            ]
        setFinalTheme(randomTheme.name)
        setFinalQuestion(randomQuestion)

        // Инициализация игроков для финала (только с положительным счётом)
        const eligiblePlayers = parsed.players.filter(
            (p) => !p.eliminated && p.score > 0,
        )
        if (eligiblePlayers.length === 0) {
            navigate("/round-results")
        }
    }, [navigate])

    const eligiblePlayers =
        state?.players.filter((p) => !p.eliminated && p.score > 0) || []

    // Таймер для этапа ответа
    useEffect(() => {
        if (stage !== "answering" || !ready || closedRef.current) return
        timerRef.current = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timerRef.current)
                    handleTimeOut()
                    return 0
                }
                return prev - 1
            })
        }, 1000)
        return () => clearInterval(timerRef.current)
    }, [stage, ready])

    const handleTimeOut = () => {
        if (closedRef.current) return
        closedRef.current = true
        const playerIdx =
            eligiblePlayers[currentPlayerIdx].originalIdx ||
            state.players.findIndex(
                (p) => p.name === eligiblePlayers[currentPlayerIdx].name,
            )
        const newAnswers = [
            ...answers,
            { playerIdx, answer: "", correct: false },
        ]
        setAnswers(newAnswers)
        setAnswerInput("")
        setReady(false)
        closedRef.current = false

        if (currentPlayerIdx + 1 < eligiblePlayers.length) {
            setCurrentPlayerIdx(currentPlayerIdx + 1)
            setTimeLeft(TOTAL_TIME)
        } else {
            setStage("results")
        }
    }

    const handleBetSubmit = (e) => {
        e.preventDefault()
        const bet = parseInt(betInput, 10)
        const currentPlayer = eligiblePlayers[currentPlayerIdx]
        const playerIdx = state.players.findIndex(
            (p) => p.name === currentPlayer.name,
        )

        if (isNaN(bet) || bet < 1 || bet > currentPlayer.score) return

        const newBets = [...bets, { playerIdx, bet }]
        setBets(newBets)
        setBetInput("")

        if (currentPlayerIdx + 1 < eligiblePlayers.length) {
            setCurrentPlayerIdx(currentPlayerIdx + 1)
        } else {
            setStage("answering")
            setCurrentPlayerIdx(0)
        }
    }

    const handleReadyToAnswer = () => {
        setReady(true)
        setTimeLeft(TOTAL_TIME)
    }

    const handleAnswerSubmit = (e) => {
        e.preventDefault()
        if (closedRef.current) return
        closedRef.current = true
        clearInterval(timerRef.current)

        const currentPlayer = eligiblePlayers[currentPlayerIdx]
        const playerIdx = state.players.findIndex(
            (p) => p.name === currentPlayer.name,
        )
        const correct =
            answerInput.trim().toLowerCase() ===
            finalQuestion.answer.toLowerCase()

        const newAnswers = [
            ...answers,
            { playerIdx, answer: answerInput, correct },
        ]
        setAnswers(newAnswers)
        setAnswerInput("")
        setReady(false)
        closedRef.current = false

        if (currentPlayerIdx + 1 < eligiblePlayers.length) {
            setCurrentPlayerIdx(currentPlayerIdx + 1)
            setTimeLeft(TOTAL_TIME)
        } else {
            setStage("results")
        }
    }

    const handleFinish = () => {
        // Обновляем очки игроков
        const updatedPlayers = state.players.map((p, i) => {
            const playerBet = bets.find((b) => b.playerIdx === i)
            const playerAnswer = answers.find((a) => a.playerIdx === i)
            if (!playerBet || !playerAnswer) return p

            const delta = playerAnswer.correct ? playerBet.bet : -playerBet.bet
            return { ...p, score: p.score + delta }
        })

        const next = { ...state, players: updatedPlayers }
        localStorage.setItem("tvoya-igra", JSON.stringify(next))
        navigate("/round-results")
    }

    if (!state || !finalTheme || !finalQuestion) {
        return <div className="final-round loading">{t("loading")}</div>
    }

    const dashOffset = CIRCUMFERENCE * (1 - timeLeft / TOTAL_TIME)
    const timerUrgent = timeLeft <= 10

    return (
        <div className="final-round">
            <div className="final-header">
                <span className="material-symbols-outlined final-icon">
                    emoji_events
                </span>
                <h2>{t("finalRound")}</h2>
            </div>

            <div className="final-theme">
                <p className="final-theme-label">{t("finalTheme")}</p>
                <p className="final-theme-name">{finalTheme}</p>
            </div>

            {/* Этап ставок */}
            {stage === "betting" && (
                <div className="final-stage">
                    <p className="final-instruction">{t("finalInstruction")}</p>
                    <div className="final-players">
                        {eligiblePlayers.map((player, idx) => {
                            const originalIdx = state.players.findIndex(
                                (p) => p.name === player.name,
                            )
                            const hasBet = bets.some(
                                (b) => b.playerIdx === originalIdx,
                            )
                            return (
                                <div
                                    key={player.name}
                                    className={`final-player player-badge-${originalIdx}${idx === currentPlayerIdx ? " active" : ""}${hasBet ? " done" : ""}`}
                                >
                                    <PlayerAvatar
                                        playerIdx={originalIdx}
                                        size={20}
                                    />
                                    {player.name}: {player.score}
                                    {hasBet && (
                                        <span className="final-check">✓</span>
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    {currentPlayerIdx < eligiblePlayers.length && (
                        <div className="final-bet-form">
                            <p className="final-current-player">
                                <strong>
                                    {eligiblePlayers[currentPlayerIdx].name}
                                </strong>
                                , {t("makeBet")}
                            </p>
                            <form onSubmit={handleBetSubmit}>
                                <label htmlFor="bet-input">
                                    {t("betRange", {
                                        max: eligiblePlayers[currentPlayerIdx]
                                            .score,
                                    })}
                                </label>
                                <div className="final-input-row">
                                    <input
                                        id="bet-input"
                                        type="password"
                                        value={betInput}
                                        onChange={(e) =>
                                            setBetInput(e.target.value)
                                        }
                                        autoFocus
                                        placeholder="•••"
                                        autoComplete="off"
                                    />
                                    <button
                                        type="submit"
                                        className="btn-primary"
                                    >
                                        {t("confirm")}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            )}

            {/* Этап ответов */}
            {stage === "answering" && (
                <div className="final-stage">
                    <div className="final-players">
                        {eligiblePlayers.map((player, idx) => {
                            const originalIdx = state.players.findIndex(
                                (p) => p.name === player.name,
                            )
                            const hasAnswered = answers.some(
                                (a) => a.playerIdx === originalIdx,
                            )
                            return (
                                <div
                                    key={player.name}
                                    className={`final-player player-badge-${originalIdx}${idx === currentPlayerIdx ? " active" : ""}${hasAnswered ? " done" : ""}`}
                                >
                                    <PlayerAvatar
                                        playerIdx={originalIdx}
                                        size={20}
                                    />
                                    {player.name}
                                    {hasAnswered && (
                                        <span className="final-check">✓</span>
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    {!ready ? (
                        <div className="final-ready-screen">
                            <p className="final-current-player">
                                <strong>
                                    {eligiblePlayers[currentPlayerIdx].name}
                                </strong>
                                , {t("readyQuestion")}
                            </p>
                            <p className="final-instruction">
                                {t("othersTurnAway")}
                            </p>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={handleReadyToAnswer}
                            >
                                {t("iAmReady")}
                            </button>
                        </div>
                    ) : (
                        <div className="final-answer-screen">
                            <div className="final-answer-header">
                                <p>
                                    {t("answering")}{" "}
                                    <strong>
                                        {eligiblePlayers[currentPlayerIdx].name}
                                    </strong>
                                </p>
                                <div
                                    className={`timer-circle${timerUrgent ? " urgent" : ""}`}
                                >
                                    <svg
                                        viewBox="0 0 52 52"
                                        className="timer-svg"
                                    >
                                        <circle
                                            className="timer-track"
                                            cx="26"
                                            cy="26"
                                            r={RADIUS}
                                        />
                                        <circle
                                            className="timer-progress"
                                            cx="26"
                                            cy="26"
                                            r={RADIUS}
                                            strokeDasharray={CIRCUMFERENCE}
                                            strokeDashoffset={dashOffset}
                                        />
                                    </svg>
                                    <span className="timer-number">
                                        {timeLeft}
                                    </span>
                                </div>
                            </div>

                            <p className="question-text">
                                {finalQuestion.text}
                            </p>

                            {devMode && (
                                <p className="dev-answer">
                                    {t("devAnswer")}{" "}
                                    <strong>{finalQuestion.answer}</strong>
                                </p>
                            )}

                            <form
                                onSubmit={handleAnswerSubmit}
                                className="answer-form"
                            >
                                <label htmlFor="answer-input">
                                    {t("yourAnswer")}
                                </label>
                                <input
                                    id="answer-input"
                                    type="text"
                                    value={answerInput}
                                    onChange={(e) =>
                                        setAnswerInput(e.target.value)
                                    }
                                    autoFocus
                                    autoComplete="off"
                                    placeholder={t("enterAnswer")}
                                />
                                <button type="submit" className="btn-primary">
                                    {t("confirm")}
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            )}

            {/* Этап результатов */}
            {stage === "results" && (
                <div className="final-stage">
                    <p className="final-correct-answer">
                        {t("correctAnswer")}{" "}
                        <strong>{finalQuestion.answer}</strong>
                    </p>

                    <div className="final-results-table">
                        <div className="final-results-header">
                            <div>{t("colPlayer")}</div>
                            <div>{t("colAnswer")}</div>
                            <div>{t("colBet")}</div>
                            <div>{t("colResult")}</div>
                        </div>
                        {eligiblePlayers.map((player) => {
                            const originalIdx = state.players.findIndex(
                                (p) => p.name === player.name,
                            )
                            const playerBet = bets.find(
                                (b) => b.playerIdx === originalIdx,
                            )
                            const playerAnswer = answers.find(
                                (a) => a.playerIdx === originalIdx,
                            )
                            const delta = playerAnswer?.correct
                                ? playerBet?.bet
                                : -playerBet?.bet

                            return (
                                <div
                                    key={player.name}
                                    className={`final-results-row player-badge-${originalIdx}`}
                                >
                                    <div className="final-results-name">
                                        <PlayerAvatar
                                            playerIdx={originalIdx}
                                            size={20}
                                        />
                                        {player.name}
                                    </div>
                                    <div className="final-results-answer">
                                        {playerAnswer?.answer || "-"}
                                        {playerAnswer?.correct && (
                                            <span className="final-correct-icon">
                                                ✓
                                            </span>
                                        )}
                                        {!playerAnswer?.correct &&
                                            playerAnswer?.answer && (
                                                <span className="final-wrong-icon">
                                                    ✗
                                                </span>
                                            )}
                                    </div>
                                    <div className="final-results-bet">
                                        {playerBet?.bet || 0}
                                    </div>
                                    <div
                                        className={`final-results-delta ${delta > 0 ? "positive" : "negative"}`}
                                    >
                                        {delta > 0 ? `+${delta}` : delta}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    <button
                        type="button"
                        className="btn-primary"
                        onClick={handleFinish}
                    >
                        {t("finishGame")}
                    </button>
                </div>
            )}
        </div>
    )
}

export default FinalRound
