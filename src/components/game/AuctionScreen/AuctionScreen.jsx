import { useState, useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { useSound } from "@/hooks/useSound"
import { useHost } from "@/context/HostContext"
import { PlayerAvatar } from "@/components"
import VoiceMicButton from "@/components/common/VoiceMicButton/VoiceMicButton"
import { getQuestionImage } from "@/utils/questionImages"
import "./AuctionScreen.css"

const TOTAL_TIME = 30

function AuctionScreen({
    question,
    players,
    currentPlayerIndex,
    onComplete,
    onBack,
    devMode = false,
}) {
    // Игроки, допущенные к торгам (не выбывшие, очки >= номинал вопроса)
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
    const displayTheme = question.displayTheme || question.theme
    const eligiblePlayers = players
        .map((p, i) => ({ ...p, idx: i }))
        .filter((p) => !p.eliminated && p.score >= question.value)

    const findFirstEligibleBidder = () => {
        for (let o = 0; o < players.length; o++) {
            const idx = (currentPlayerIndex + o) % players.length
            if (
                !players[idx].eliminated &&
                players[idx].score >= question.value
            )
                return idx
        }
        return -1
    }
    const initialBidder = findFirstEligibleBidder()
    const [step, setStep] = useState(
        eligiblePlayers.length === 0
            ? "no-eligible"
            : eligiblePlayers.length === 1
              ? "single-bidder"
              : "bidding",
    )
    const [currentBidder, setCurrentBidder] = useState(
        initialBidder >= 0 ? initialBidder : 0,
    )
    const [highestBid, setHighestBid] = useState(0)
    const [highestBidder, setHighestBidder] = useState(
        initialBidder >= 0 ? initialBidder : 0,
    )
    const [isAllIn, setIsAllIn] = useState(false)
    const [passed, setPassed] = useState(new Set())
    const [bidInput, setBidInput] = useState("")
    const [input, setInput] = useState("")
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
    const [result, setResult] = useState(null)
    const closedRef = useRef(false)

    // Авто-пас для игроков без средств
    useEffect(() => {
        if (step !== "bidding") return
        const autoPassed = new Set(passed)
        players.forEach((p, i) => {
            if (p.eliminated || p.score < question.value) {
                autoPassed.add(i)
            }
        })
        if (autoPassed.size !== passed.size) {
            setPassed(autoPassed)
        }
    }, [step, players, question.value, passed])

    const getNextBidder = (current, passedSet) => {
        for (let o = 1; o <= players.length; o++) {
            const idx = (current + o) % players.length
            if (
                !passedSet.has(idx) &&
                !players[idx].eliminated &&
                players[idx].score >= question.value
            )
                return idx
        }
        return -1
    }
    const checkBiddingEnd = (passedSet) =>
        players.filter(
            (p, i) =>
                !passedSet.has(i) && !p.eliminated && p.score >= question.value,
        ).length <= 1

    const handleBid = (amount) => {
        host.react("auctionBid")
        const playerAllIn = amount === players[currentBidder].score
        setHighestBid(amount)
        setHighestBidder(currentBidder)
        setIsAllIn(playerAllIn)

        // После ставки - переход дальше
        const newPassed = new Set(passed)
        players.forEach((p, i) => {
            if (i === currentBidder || newPassed.has(i)) return
            if (p.eliminated || p.score < question.value || p.score <= amount)
                newPassed.add(i)
        })
        setPassed(newPassed)

        if (checkBiddingEnd(newPassed)) setStep("answer")
        else {
            const next = getNextBidder(currentBidder, newPassed)
            next === -1
                ? setStep("answer")
                : (setCurrentBidder(next), setBidInput(""))
        }
    }
    const handlePass = () => {
        const newPassed = new Set(passed)
        newPassed.add(currentBidder)
        setPassed(newPassed)

        if (checkBiddingEnd(newPassed)) setStep("answer")
        else {
            const next = getNextBidder(currentBidder, newPassed)
            next === -1
                ? setStep("answer")
                : (setCurrentBidder(next), setBidInput(""))
        }
    }
    const handleAllIn = () => {
        handleBid(players[currentBidder].score)
    }

    const handleBidSubmit = (e) => {
        e.preventDefault()
        const amount = parseInt(bidInput, 10)
        if (isNaN(amount)) return
        const minBidValue = isAllIn
            ? players[currentBidder].score
            : highestBid > 0
              ? highestBid + 1
              : question.value
        const maxBid = players[currentBidder].score
        if (amount < minBidValue || amount > maxBid) return
        handleBid(amount)
    }
    useEffect(() => {
        if (step === "answer") {
            host.readQuestion(displayText)
        }
    }, [step])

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

    const handleAnswerSubmit = (e) => {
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
        onComplete(highestBidder, correct, highestBid)
    }

    const timerUrgent = timeLeft <= 5
    const RADIUS = 22
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS
    const dashOffset = CIRCUMFERENCE * (1 - timeLeft / TOTAL_TIME)

    const currentPlayer = players[currentBidder]
    const minBid = isAllIn
        ? currentPlayer?.score
        : highestBid > 0
          ? highestBid + 1
          : question.value
    const maxBid = currentPlayer?.score ?? 0

    // Если остался только один участник торгов - переходим к ответу
    useEffect(() => {
        if (step !== "bidding") return
        const activeBidders = players.filter(
            (p, i) =>
                !passed.has(i) && !p.eliminated && p.score >= question.value,
        )
        if (activeBidders.length <= 1) {
            setStep("answer")
        }
    }, [passed, step, players, question.value])

    return (
        <div className="auction-screen">
            <div className="auction-header">
                <span className="material-symbols-outlined auction-icon">
                    gavel
                </span>
                <h2>{t("auction")}</h2>
            </div>
            {step === "no-eligible" && (
                <div className="auction-step">
                    <div className="auction-no-eligible">
                        <p className="warning-text">{t("noEligible")}</p>
                        <p>
                            {t("minBet")} <strong>{question.value}</strong>
                        </p>
                        <div className="auction-players">
                            {players.map((p, i) => (
                                <span
                                    key={i}
                                    className={`player-badge player-badge-${i}${p.eliminated ? " eliminated" : ""}`}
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
                                            {t("scoreLabel")}
                                        </span>
                                        {p.score}
                                        {p.eliminated && t("eliminatedSuffix")}
                                    </span>
                                </span>
                            ))}
                        </div>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => onBack()}
                        >
                            {t("goBack")}
                        </button>
                    </div>
                </div>
            )}
            {step === "single-bidder" && (
                <div className="auction-step">
                    <div className="auction-single-bidder">
                        <p>
                            {t("singleBidder", {
                                name: players[highestBidder]?.name,
                            })}
                        </p>
                        <p>
                            {t("autoAward")}{" "}
                            <strong className="current-bid">
                                {question.value}
                            </strong>
                        </p>
                        <div className="auction-players">
                            {players.map((p, i) => (
                                <span
                                    key={i}
                                    className={`player-badge player-badge-${i}${i === highestBidder ? " active-bidder" : ""}${p.eliminated || p.score < question.value ? " passed" : ""}`}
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
                                            {t("scoreLabel")}
                                        </span>
                                        {p.score}
                                        {p.eliminated && t("eliminatedSuffix")}
                                        {!p.eliminated &&
                                            p.score < question.value &&
                                            t("noFundsSuffix")}
                                    </span>
                                </span>
                            ))}
                        </div>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => {
                                setHighestBid(question.value)
                                setStep("answer")
                            }}
                        >
                            {t("toAnswer")}
                        </button>
                    </div>
                </div>
            )}
            {step === "bidding" && (
                <div className="auction-step">
                    <div className="auction-info">
                        <p>
                            {t("questionLabel")}{" "}
                            <strong>{displayTheme}</strong>
                            {t("forLabel")}
                            <strong>{question.value}</strong>
                        </p>
                        {highestBid > 0 ? (
                            <p>
                                {t("currentBid")}{" "}
                                <strong className="current-bid">
                                    {highestBid}
                                </strong>{" "}
                                ({players[highestBidder]?.name})
                                {isAllIn && (
                                    <span className="all-in-badge">
                                        {t("allIn")}
                                    </span>
                                )}
                            </p>
                        ) : (
                            <p>
                                {t("minBet")}{" "}
                                <strong className="current-bid">
                                    {question.value}
                                </strong>
                            </p>
                        )}
                    </div>
                    <div className="auction-players">
                        {players.map((p, i) => (
                            <span
                                key={i}
                                className={`player-badge player-badge-${i}${i === currentBidder ? " active-bidder" : ""}${passed.has(i) ? " passed" : ""}${p.eliminated ? " eliminated" : ""}`}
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
                                        {t("scoreLabel")}
                                    </span>
                                    {p.score}
                                    {passed.has(i) && t("passedSuffix")}
                                    {p.eliminated && t("eliminatedSuffix")}
                                </span>
                            </span>
                        ))}
                    </div>
                    {!passed.has(currentBidder) && (
                        <div className="bidder-controls">
                            <p className="bidder-name">
                                {t("currentTurn")}{" "}
                                <strong>{currentPlayer?.name}</strong>
                            </p>
                            {isAllIn ? (
                                <div className="allin-choice">
                                    <p>
                                        {t("allInChoice", {
                                            bid: highestBid,
                                            score: currentPlayer?.score,
                                        })}
                                    </p>
                                    <div className="bid-buttons">
                                        <button
                                            type="button"
                                            className="btn-allin"
                                            onClick={handleAllIn}
                                            disabled={
                                                currentPlayer?.score <=
                                                highestBid
                                            }
                                            title={
                                                currentPlayer?.score <=
                                                highestBid
                                                    ? t("allInDisabled")
                                                    : ""
                                            }
                                        >
                                            {t("allInBtn", {
                                                value: currentPlayer?.score,
                                            })}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-pass"
                                            onClick={handlePass}
                                        >
                                            {t("pass")}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <form
                                    onSubmit={handleBidSubmit}
                                    className="bid-form"
                                >
                                    <label htmlFor="bid-input">
                                        {t("bidRange", {
                                            min: minBid,
                                            max: maxBid,
                                        })}
                                    </label>
                                    <div className="bid-row">
                                        <input
                                            id="bid-input"
                                            type="number"
                                            min={minBid}
                                            max={maxBid}
                                            value={bidInput}
                                            onChange={(e) =>
                                                setBidInput(e.target.value)
                                            }
                                            autoFocus
                                            placeholder={`${minBid}-${maxBid}`}
                                        />
                                        <button
                                            type="submit"
                                            className="btn-primary"
                                        >
                                            {t("placeBid")}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-allin"
                                            onClick={handleAllIn}
                                        >
                                            {t("allInBtn", { value: maxBid })}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-pass"
                                            onClick={handlePass}
                                        >
                                            {t("pass")}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    )}
                </div>
            )}

            {step === "answer" && !result && (
                <div className="auction-step">
                    <div className="auction-answer-header">
                        <p>
                            {t("answering")}{" "}
                            <strong>{players[highestBidder]?.name}</strong>
                            {t("bidSeparator")} <strong>{highestBid}</strong>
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
                    {devMode && (
                        <p className="dev-answer">
                            {t("devAnswer")} <strong>{displayAnswer}</strong>
                        </p>
                    )}
                    <form onSubmit={handleAnswerSubmit} className="answer-form">
                        <label htmlFor="auction-answer">
                            {t("playerAnswers", {
                                name: players[highestBidder]?.name,
                            })}
                        </label>
                        <div className="answer-input-row">
                            <input
                                id="auction-answer"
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
                </div>
            )}

            {result && (
                <div className="auction-step">
                    <div className="auction-result">
                        <p
                            className={`result-text ${result === "correct" ? "correct" : "wrong"}`}
                        >
                            {result === "correct"
                                ? t("correctPlus", { value: highestBid })
                                : result === "wrong"
                                  ? t("wrongMinus", { value: highestBid })
                                  : t("timeoutMinus", { value: highestBid })}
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
                </div>
            )}
            {!result && step !== "no-eligible" && step !== "single-bidder" && (
                <button
                    type="button"
                    className="btn-back"
                    onClick={() => onBack(step, highestBidder, highestBid)}
                >
                    {t("back")}
                </button>
            )}
        </div>
    )
}

export default AuctionScreen
