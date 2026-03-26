import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import generateCredits from "@/utils/generateCredits"
import PlayerAvatar from "@/components/common/PlayerAvatar"
import { useSettings } from "@/context/SettingsContext"
import "./GameCredits.css"

const CARD_BG_CLASSES = {
    default: "",
    "gradient-warm": "credits-card--bg-warm",
    "gradient-cool": "credits-card--bg-cool",
    "gradient-purple": "credits-card--bg-purple",
    dots: "credits-card--bg-dots",
    stripes: "credits-card--bg-stripes",
}

/**
 * Финальные анимированные титры (Star Wars стиль).
 * Показываются поверх экрана результатов.
 */
export default function GameCredits({ players, scoreHistory, onClose }) {
    const { t } = useTranslation()
    const cards = useMemo(
        () => generateCredits(players, scoreHistory),
        [players, scoreHistory],
    )
    const { playerCardBgs } = useSettings()

    const [visible, setVisible] = useState(false)
    useEffect(() => {
        requestAnimationFrame(() => setVisible(true))
    }, [])

    // Закрытие по Esc
    useEffect(() => {
        const h = (e) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", h)
        return () => window.removeEventListener("keydown", h)
    }, [onClose])

    return (
        <div
            className={`credits-overlay${visible ? " credits-overlay--visible" : ""}`}
            onClick={onClose}
        >
            <div
                className="credits-scroll"
                onClick={(e) => e.stopPropagation()}
            >
                <h1 className="credits-title">
                    <span className="material-symbols-outlined">movie</span>
                    {t("creditsTitle")}
                </h1>
                <p className="credits-subtitle">{t("creditsSubtitle")}</p>

                <div className="credits-cards">
                    {cards.map((card, idx) => {
                        const bgKey = playerCardBgs[card.playerIdx] || "default"
                        const bgClass = CARD_BG_CLASSES[bgKey] || ""
                        return (
                            <div
                                key={idx}
                                className={`credits-card credits-card--player-${card.playerIdx} ${bgClass}`}
                                style={{ animationDelay: `${idx * 0.4 + 1}s` }}
                            >
                                <div className="credits-card__header">
                                    <PlayerAvatar
                                        playerIdx={card.playerIdx}
                                        size={48}
                                    />
                                    <div>
                                        <div className="credits-card__name">
                                            {card.name}
                                        </div>
                                        <div className="credits-card__title">
                                            {card.icon && (
                                                <span className="material-symbols-outlined credits-card__title-icon">
                                                    {card.icon}
                                                </span>
                                            )}
                                            {card.title}
                                        </div>
                                    </div>
                                </div>
                                <p className="credits-card__subtitle">
                                    {card.subtitle}
                                </p>
                                <p className="credits-card__stat">
                                    {card.stat}
                                </p>
                            </div>
                        )
                    })}
                </div>

                <div
                    className="credits-footer"
                    style={{ animationDelay: `${cards.length * 0.4 + 2}s` }}
                >
                    <p>
                        <span className="material-symbols-outlined">
                            celebration
                        </span>
                        {t("thankYou")}
                    </p>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={onClose}
                    >
                        {t("close")}
                    </button>
                </div>
            </div>
        </div>
    )
}
