import { useState, useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { CAT_IN_BAG_THEME_BANK } from "@/data/questions"
import { useSound } from "@/hooks/useSound"
import { useHost } from "@/context/HostContext"
import { PlayerAvatar } from "@/components"
import VoiceMicButton from "@/components/common/VoiceMicButton/VoiceMicButton"
import { getQuestionImage } from "@/utils/questionImages"
import { CAT_BAG_BET_VALUES } from "@/constants/game"
import "./CatInBagScreen.css"

const TOTAL_TIME = 30

function CatInBagScreen({
    question,
    players,
    currentPlayerIndex,
    round,
    roundThemes,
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
    const [step, setStep] = useState("choose_recipient")
    const [recipientIdx, setRecipientIdx] = useState(null)
    const [catTheme, setCatTheme] = useState(null)
    const [bet, setBet] = useState(null)
    const [input, setInput] = useState("")
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
    const [result, setResult] = useState(null)
    const closedRef = useRef(false)

    // Случайная тема из банка (не совпадает с темами раунда)
    useEffect(() => {
        const available = CAT_IN_BAG_THEME_BANK.filter(
            (t) => !roundThemes.includes(t),
        )
        const theme =
            available.length > 0
                ? available[Math.floor(Math.random() * available.length)]
                : CAT_IN_BAG_THEME_BANK[
                      Math.floor(Math.random() * CAT_IN_BAG_THEME_BANK.length)
                  ]
        setCatTheme(theme)
    }, [roundThemes])

    // Таймер для этапа ответа
    useEffect(() => {
        if (step !== "answer" || closedRef.current) return
        const id = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) {
                    clearInterval(id)
                    if (!closedRef.current) {
                        closedRef.current = true
                        sound.wrong()
                        setResult("timeout")
                    }
                    return 0
                }
                return t - 1
            })
        }, 1000)
        return () => clearInterval(id)
    }, [step, sound])

    const handleChooseRecipient = (idx) => {
        host.react("catInBagPass", { player: players[idx].name })
        setRecipientIdx(idx)
        setStep("show_theme")
    }

    const handleBet = (value) => {
        setBet(value)
        setStep("answer")
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!input.trim() || closedRef.current) return
        closedRef.current = true
        const correct =
            input.trim().toLowerCase() === displayAnswer.toLowerCase()
        if (correct) sound.correct()
        else sound.wrong()
        setResult(correct ? "correct" : "wrong")
    }

    const handleFinish = () => {
        const correct = result === "correct"
        onComplete(recipientIdx, correct, bet)
    }

    const betOptions = CAT_BAG_BET_VALUES[round]

    const timerUrgent = timeLeft <= 5
    const RADIUS = 22
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS
    const dashOffset = CIRCUMFERENCE * (1 - timeLeft / TOTAL_TIME)

    return (
        <div className="cat-screen">
            <div className="cat-header">
                <span className="material-symbols-outlined cat-icon">pets</span>
                <h2>{t("catInBag")}</h2>
            </div>

            {/* Шаг 1: Выбор получателя */}
            {step === "choose_recipient" && (
                <div className="cat-step">
                    <p>
                        <strong>{players[currentPlayerIndex].name}</strong>,{" "}
                        {t("catChoose")}
                    </p>
                    <div className="cat-recipients">
                        {players.map((p, i) => {
                            if (i === currentPlayerIndex) return null
                            if (p.eliminated) return null
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    className={`btn-recipient player-badge-${i}`}
                                    onClick={() => handleChooseRecipient(i)}
                                >
                                    <PlayerAvatar playerIdx={i} size={20} />
                                    {p.name}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Шаг 2: Показ темы */}
            {step === "show_theme" && (
                <div className="cat-step">
                    <p>{t("catThemeLabel")}</p>
                    <p className="cat-theme-name">{catTheme}</p>
                    <p>
                        <strong>{players[recipientIdx].name}</strong>,{" "}
                        {t("catMakeBet")}
                    </p>
                    <div className="cat-bets">
                        {betOptions.map((v) => (
                            <button
                                key={v}
                                type="button"
                                className="btn-bet"
                                onClick={() => handleBet(v)}
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Шаг 3: Ответ */}
            {step === "answer" && (
                <div className="cat-step">
                    <div className="cat-answer-header">
                        <p className="cat-theme-label">
                            {t("themeLabel")} <strong>{catTheme}</strong> |{" "}
                            {t("betLabel")} <strong>{bet}</strong>
                        </p>
                        <div
                            className={`timer-circle${timerUrgent ? " urgent" : ""}`}
                        >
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

                    {devMode && question && (
                        <p className="dev-answer">
                            {t("devAnswer")} <strong>{displayAnswer}</strong>
                        </p>
                    )}

                    {!result && (
                        <form onSubmit={handleSubmit} className="answer-form">
                            <label htmlFor="cat-answer">
                                {t("playerAnswers", {
                                    name: players[recipientIdx].name,
                                })}
                            </label>
                            <div className="answer-input-row">
                                <input
                                    id="cat-answer"
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    autoFocus
                                    autoComplete="off"
                                    placeholder={t("enterAnswer")}
                                />
                                <VoiceMicButton
                                    onResult={(text) => setInput(text)}
                                    disabled={!!result}
                                />
                            </div>
                            <button type="submit" className="btn-primary">
                                {t("check")}
                            </button>
                        </form>
                    )}

                    {result && (
                        <div className="cat-result">
                            <p
                                className={`result-text ${result === "correct" ? "correct" : "wrong"}`}
                            >
                                {result === "correct"
                                    ? t("correctPlus", { value: bet })
                                    : result === "wrong"
                                      ? t("wrongMinus", { value: bet })
                                      : t("timeoutMinus", { value: bet })}
                            </p>
                            <p className="result-correct-answer">
                                {t("correctAnswer")}{" "}
                                <strong>{displayAnswer}</strong>
                            </p>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={handleFinish}
                            >
                                {t("continue")}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {!result && (
                <button type="button" className="btn-back" onClick={onBack}>
                    {t("back")}
                </button>
            )}
        </div>
    )
}

export default CatInBagScreen
