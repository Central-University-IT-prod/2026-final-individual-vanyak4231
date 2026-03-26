import { useState, useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { useSound } from "@/hooks/useSound"
import { useHost } from "@/context/HostContext"
import { PlayerAvatar } from "@/components"
import VoiceMicButton from "@/components/common/VoiceMicButton/VoiceMicButton"
import "./BalancingScreen.css"

const TOTAL_TIME = 30

/**
 * BalancingScreen -- спецвопрос "Балансировка".
 * Правильный ответ: выбрать у кого отнять очки.
 * Неправильный ответ: выбрать кому отдать очки.
 *
 * onComplete(respondentIdx, targetIdx, respondentDelta, targetDelta, reason)
 */
function BalancingScreen({
    question,
    players,
    currentPlayerIndex,
    onComplete,
    onBack,
    devMode = false,
}) {
    const sound = useSound()
    const host = useHost()
    const { t, i18n } = useTranslation()
    const displayText =
        i18n.language === "en" && question.textEn
            ? question.textEn
            : question.text
    const displayAnswer =
        i18n.language === "en" && question.answerEn
            ? question.answerEn
            : question.answer
    const [step, setStep] = useState("answer")
    const [answeredBy, setAnsweredBy] = useState(null)
    const [input, setInput] = useState("")
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
    const [answerResult, setAnswerResult] = useState(null)
    const closedRef = useRef(false)
    const answeredByRef = useRef(null)

    useEffect(() => {
        answeredByRef.current = answeredBy
    }, [answeredBy])

    // Озвучка вопроса при открытии
    useEffect(() => {
        host.readQuestion(displayText)
        return () => host.stopSpeaking()
    }, [])

    // Таймер: никто не нажал - закрыть вопрос; кто-то нажал - таймаут = неправильный ответ
    useEffect(() => {
        if (step !== "answer" || closedRef.current) return
        const id = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(id)
                    if (!closedRef.current) {
                        closedRef.current = true
                        if (answeredByRef.current !== null) {
                            sound.wrong()
                            setAnswerResult({
                                correct: false,
                                playerIdx: answeredByRef.current,
                            })
                            setStep("choose_target")
                        } else {
                            setStep("closed")
                        }
                    }
                    return 0
                }
                return prev - 1
            })
        }, 1000)
        return () => clearInterval(id)
    }, [step, sound])

    // Обработка нажатий клавиш для ответа
    useEffect(() => {
        if (step !== "answer" || closedRef.current) return
        const handleKeyDown = (e) => {
            if (answeredByRef.current !== null) return
            const idx = players.findIndex(
                (p) =>
                    p.key === e.code ||
                    (p.key === "Space" && e.code === "Space"),
            )
            if (idx < 0 || players[idx].eliminated) return
            e.preventDefault()
            sound.buzz()
            setAnsweredBy(idx)
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [players, step, sound])

    // Отправка ответа
    const handleSubmit = (e) => {
        e.preventDefault()
        if (answeredBy === null || !input.trim() || closedRef.current) return
        closedRef.current = true

        const correct =
            input.trim().toLowerCase() === displayAnswer.toLowerCase()

        if (correct) {
            sound.correct()
        } else {
            sound.wrong()
        }

        // В любом случае переходим к выбору целевого игрока
        setAnswerResult({ correct, playerIdx: answeredBy })
        setStep("choose_target")
    }

    // Выбор целевого игрока
    const handleSelectTarget = (targetIdx) => {
        const value = question.value
        const respondentIdx = answerResult.playerIdx

        if (answerResult.correct) {
            // Правильно: +value ответившему, -value выбранному
            onComplete(
                respondentIdx,
                targetIdx,
                value,
                -value,
                t("balancingReason", { value }),
            )
        } else {
            // Неправильно: -value ответившему, +value выбранному
            onComplete(
                respondentIdx,
                targetIdx,
                -value,
                value,
                t("balancingReason", { value }),
            )
        }
    }

    const timerUrgent = timeLeft <= 5
    const RADIUS = 22
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS
    const dashOffset = CIRCUMFERENCE * (1 - timeLeft / TOTAL_TIME)
    const activePlayers = players.filter((p) => !p.eliminated)

    return (
        <div className="balancing-screen">
            <div className="balancing-header">
                <div className="header-left">
                    <span className="material-symbols-outlined balancing-icon">
                        balance
                    </span>
                    <h2>{t("balancing")}</h2>
                    <span className="theme">{question.displayTheme || question.theme}</span>
                    <span className="value">{question.value}</span>
                </div>
                <div className={`timer-circle${timerUrgent ? " urgent" : ""}`}>
                    <svg viewBox="0 0 52 52" className="timer-svg">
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
                    <span className="timer-number">{timeLeft}</span>
                </div>
            </div>

            {/* Этап ответа */}
            {step === "answer" && (
                <AnswerStep
                    question={question}
                    displayText={displayText}
                    displayAnswer={displayAnswer}
                    players={players}
                    answeredBy={answeredBy}
                    input={input}
                    setInput={setInput}
                    onSubmit={handleSubmit}
                    activePlayers={activePlayers}
                    devMode={devMode}
                />
            )}

            {/* Никто не ответил */}
            {step === "closed" && !answerResult && (
                <div className="balancing-step">
                    <p className="balancing-closed">{t("nobodyAnswered")}</p>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onBack()}
                    >
                        {t("continue")}
                    </button>
                </div>
            )}

            {/* Этап выбора цели */}
            {step === "choose_target" && answerResult && (
                <TargetStep
                    answerResult={answerResult}
                    players={players}
                    question={question}
                    onSelectTarget={handleSelectTarget}
                    t={t}
                />
            )}

            {step === "answer" && (
                <button type="button" className="btn-back" onClick={onBack}>
                    {t("back")}
                </button>
            )}
        </div>
    )
}

/** Этап ответа на вопрос */
function AnswerStep({
    question,
    displayText,
    displayAnswer,
    players,
    answeredBy,
    input,
    setInput,
    onSubmit,
    activePlayers,
    devMode,
}) {
    const { t } = useTranslation()
    return (
        <div className="balancing-step">
            <p className="question-text">{displayText}</p>

            {devMode && (
                <p className="dev-answer">
                    {t("devAnswer")} <strong>{displayAnswer}</strong>
                </p>
            )}

            {answeredBy === null && activePlayers.length > 0 && (
                <p className="hint">{t("pressKey")}</p>
            )}

            <div className="players-hint">
                {players.map((p, i) => {
                    let extra = ""
                    if (answeredBy === i) extra = " answering"
                    else if (p.eliminated) extra = " eliminated"
                    return (
                        <span
                            key={i}
                            className={`player-badge player-badge-${i}${extra}`}
                        >
                            <span className="player-badge__row">
                                <span className="player-badge__label">
                                    {t("nameLabel")}
                                </span>
                                <PlayerAvatar playerIdx={i} size={20} />
                                {p.name}
                            </span>
                            <span className="player-badge__row">
                                <span className="player-badge__label">
                                    {t("turnLabel")}
                                </span>
                                <kbd className="player-badge__key">
                                    {p.key === "Space"
                                        ? t("keySpace")
                                        : p.key.replace("Key", "")}
                                </kbd>
                            </span>
                        </span>
                    )
                })}
            </div>

            {answeredBy !== null && (
                <form onSubmit={onSubmit} className="answer-form">
                    <label htmlFor="bal-answer">
                        {t("playerAnswers", {
                            name: players[answeredBy]?.name,
                        })}
                    </label>
                    <div className="answer-input-row">
                        <input
                            id="bal-answer"
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            autoFocus
                            autoComplete="off"
                            placeholder={t("enterAnswer")}
                        />
                        <VoiceMicButton onResult={(text) => setInput(text)} />
                    </div>
                    <button type="submit" className="btn-primary">
                        {t("check")}
                    </button>
                </form>
            )}
        </div>
    )
}

/** Этап выбора целевого игрока */
function TargetStep({ answerResult, players, question, onSelectTarget, t }) {
    const { correct, playerIdx } = answerResult
    const value = question.value

    return (
        <div className="balancing-step">
            <p className={`balancing-result ${correct ? "correct" : "wrong"}`}>
                {correct
                    ? t("correctPlus", { value })
                    : t("wrongMinus", { value })}
            </p>
            <p className="balancing-instruction">
                {correct
                    ? t("chooseSteal", { name: players[playerIdx].name, value })
                    : t("chooseGive", { name: players[playerIdx].name, value })}
            </p>
            <div className="balancing-targets">
                {players.map((p, i) => {
                    if (i === playerIdx) return null
                    if (p.eliminated) return null
                    return (
                        <button
                            key={i}
                            type="button"
                            className={`btn-target player-badge-${i}`}
                            onClick={() => onSelectTarget(i)}
                        >
                            {p.name} ({p.score})
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

export default BalancingScreen
