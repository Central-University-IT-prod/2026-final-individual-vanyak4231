import { useState, useEffect, useRef, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useSound } from "@/hooks/useSound"
import { useHost } from "@/context/HostContext"
import { PlayerAvatar } from "@/components"
import VoiceMicButton from "@/components/common/VoiceMicButton/VoiceMicButton"
import { getQuestionImage } from "@/utils/questionImages"
import "./QuestionScreen.css"

const TOTAL_TIME = 30

function QuestionScreen({
    question,
    players,
    currentPlayerIndex,
    onBack,
    onCorrectAnswer,
    onWrongAnswer,
    onClose,
    devMode = false,
}) {
    const sound = useSound()
    const host = useHost()
    const { t, i18n } = useTranslation()

    // Билингвальный текст: если язык en и есть textEn/answerEn - используем их
    const displayText =
        i18n.language === "en" && question.textEn
            ? question.textEn
            : question.text
    const displayAnswer =
        i18n.language === "en" && question.answerEn
            ? question.answerEn
            : question.answer
    const [answeredBy, setAnsweredBy] = useState(null)
    const [input, setInput] = useState("")
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
    const [failedPlayers, setFailedPlayers] = useState(new Set())
    const [closed, setClosed] = useState(false)
    const [answerAnim, setAnswerAnim] = useState(null)

    // Рефы для доступа к актуальным значениям внутри колбэка таймера
    const answeredByRef = useRef(answeredBy)
    const failedPlayersRef = useRef(failedPlayers)
    const closedRef = useRef(closed)

    useEffect(() => {
        answeredByRef.current = answeredBy
    }, [answeredBy])
    useEffect(() => {
        failedPlayersRef.current = failedPlayers
    }, [failedPlayers])
    useEffect(() => {
        closedRef.current = closed
    }, [closed])

    // Озвучка вопроса при открытии
    useEffect(() => {
        host.readQuestion(displayText)
        return () => host.stopSpeaking()
    }, [])

    // Стабильный обработчик закрытия
    const handleTimeout = useCallback(() => {
        if (closedRef.current) return
        setClosed(true)
        const who = answeredByRef.current
        if (who !== null) {
            // Игрок нажал кнопку, но не успел ответить - неправильный ответ
            onWrongAnswer(who)
        }
        onClose()
    }, [onWrongAnswer, onClose])

    // Обратный отсчёт таймера - без побочных эффектов в обновлении состояния
    useEffect(() => {
        if (closed) return
        const id = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) {
                    clearInterval(id)
                    return 0
                }
                return t - 1
            })
        }, 1000)
        return () => clearInterval(id)
    }, [closed])

    // Когда таймер доходит до 0, срабатывает таймаут
    useEffect(() => {
        if (timeLeft === 0 && !closedRef.current) {
            handleTimeout()
        }
    }, [timeLeft, handleTimeout])

    // Обработчик клавиатуры - игроки нажимают кнопку ответа
    useEffect(() => {
        if (closed) return
        const handleKeyDown = (e) => {
            if (answeredByRef.current !== null) return
            const idx = players.findIndex(
                (p) =>
                    p.key === e.code ||
                    (p.key === "Space" && e.code === "Space"),
            )
            if (idx < 0) return
            // Нельзя отвечать, если уже ошибся или выбыл
            if (failedPlayersRef.current.has(idx)) return
            if (players[idx].eliminated) return
            e.preventDefault()
            sound.buzz()
            setAnsweredBy(idx)
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [players, closed])

    // Отправка ответа
    const handleSubmit = (e) => {
        e.preventDefault()
        if (answeredBy === null || !input.trim() || closed) return
        const correct =
            input.trim().toLowerCase() === displayAnswer.toLowerCase()

        if (correct) {
            sound.correct()
            setAnswerAnim("correct")
            setClosed(true)
            onCorrectAnswer(answeredBy)
        } else {
            sound.wrong()
            setAnswerAnim("shake")
            setTimeout(() => setAnswerAnim(null), 450)
            onWrongAnswer(answeredBy)
            const nextFailed = new Set(failedPlayers)
            nextFailed.add(answeredBy)
            setFailedPlayers(nextFailed)
            setAnsweredBy(null)
            setInput("")
            // Таймер не сбрасываем - оставшееся время для следующего игрока

            // Проверяем, все ли допущенные игроки ошиблись
            const allFailed = players.every(
                (p, i) => nextFailed.has(i) || p.eliminated,
            )
            if (allFailed) {
                setClosed(true)
                onClose()
            }
        }
    }

    const activePlayers = players.filter(
        (p, i) => !failedPlayers.has(i) && !p.eliminated,
    )

    const timerUrgent = timeLeft <= 5
    const RADIUS = 22
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS
    const dashOffset = CIRCUMFERENCE * (1 - timeLeft / TOTAL_TIME)

    return (
        <div className="question-screen">
            <div className="question-header">
                <div className="header-left">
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

            <div className="question-content">
                <p className="question-text">{displayText}</p>
                {question.image && getQuestionImage(question.image) && (
                    <img
                        src={getQuestionImage(question.image)}
                        alt={t("hintAlt")}
                        className="question-hint-image"
                    />
                )}
            </div>

            {devMode && (
                <p className="dev-answer">
                    {t("devAnswer")} <strong>{displayAnswer}</strong>
                </p>
            )}

            {!closed && answeredBy === null && activePlayers.length > 0 && (
                <p className="hint">{t("pressKey")}</p>
            )}

            <div className="players-hint">
                {players.map((p, i) => {
                    let extra = ""
                    if (answeredBy === i) extra = " answering"
                    else if (failedPlayers.has(i)) extra = " failed"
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
                            {failedPlayers.has(i) && (
                                <span className="badge-status">✗</span>
                            )}
                            {p.eliminated && (
                                <span className="badge-status">
                                    {t("eliminated")}
                                </span>
                            )}
                        </span>
                    )
                })}
            </div>

            {answeredBy !== null && !closed && (
                <form
                    onSubmit={handleSubmit}
                    className={`answer-form${answerAnim === "shake" ? " answer-form--shake" : ""}`}
                >
                    <label htmlFor="answer">
                        {t("playerAnswers", {
                            name: players[answeredBy]?.name,
                        })}
                    </label>
                    <div className="answer-input-row">
                        <input
                            id="answer"
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            autoFocus
                            autoComplete="off"
                            placeholder={t("enterAnswer")}
                        />
                        <VoiceMicButton
                            onResult={(text) => setInput(text)}
                            disabled={closed}
                        />
                    </div>
                    <button type="submit" className="btn-primary">
                        {t("check")}
                    </button>
                </form>
            )}

            {closed && (
                <p className="question-closed-msg">{t("questionClosed")}</p>
            )}

            <button type="button" className="btn-back" onClick={onBack}>
                {t("back")}
            </button>
        </div>
    )
}

export default QuestionScreen
