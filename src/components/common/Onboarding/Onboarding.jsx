import { useEffect, useState, useRef, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useOnboarding } from "@/context/OnboardingContext"
import "./Onboarding.css"

/** Шаги слайд-онбординга (фаза 1) */
const SLIDES = [
    {
        icon: "quiz",
        titleKey: "onboardingSlide1Title",
        textKey: "onboardingSlide1Text",
    },
    {
        icon: "grid_view",
        titleKey: "onboardingSlide2Title",
        textKey: "onboardingSlide2Text",
    },
    {
        icon: "stars",
        titleKey: "onboardingSlide3Title",
        textKey: "onboardingSlide3Text",
    },
    {
        icon: "keyboard",
        titleKey: "onboardingSlide4Title",
        textKey: "onboardingSlide4Text",
    },
]

/** Шаги тултипов (фаза 2) - привязаны к data-onboarding атрибутам */
const TOOLTIP_STEPS = [
    {
        target: "[data-onboarding='player-count']",
        titleKey: "onboardingTooltip1Title",
        textKey: "onboardingTooltip1Text",
        position: "bottom",
    },
    {
        target: "[data-onboarding='setup']",
        titleKey: "onboardingTooltip2Title",
        textKey: "onboardingTooltip2Text",
        position: "right",
    },
    {
        target: "[data-onboarding='settings-btn']",
        titleKey: "onboardingTooltip3Title",
        textKey: "onboardingTooltip3Text",
        position: "bottom",
    },
]

/** Компонент интерактивного онбординга */
function Onboarding() {
    const { isOnboarding, onboardingStep, nextStep, prevStep, skipOnboarding } =
        useOnboarding()

    const totalSlides = SLIDES.length
    const totalTooltips = TOOLTIP_STEPS.length
    const totalSteps = totalSlides + totalTooltips

    // Фаза: слайды или тултипы
    const isSlidePhase = onboardingStep < totalSlides
    const tooltipIdx = onboardingStep - totalSlides
    const isLastStep = onboardingStep >= totalSteps - 1

    if (!isOnboarding) return null

    /** Переход: «Далее» или «Готово» */
    const handleNext = () => {
        if (isLastStep) {
            skipOnboarding()
        } else {
            nextStep()
        }
    }

    if (isSlidePhase) {
        return (
            <SlideOverlay
                slide={SLIDES[onboardingStep]}
                current={onboardingStep}
                total={totalSlides}
                onNext={handleNext}
                onPrev={prevStep}
                onSkip={skipOnboarding}
            />
        )
    }

    return (
        <TooltipOverlay
            step={TOOLTIP_STEPS[tooltipIdx]}
            current={tooltipIdx}
            total={totalTooltips}
            isLast={isLastStep}
            onNext={handleNext}
            onPrev={prevStep}
            onSkip={skipOnboarding}
        />
    )
}

/** Оверлей со слайдами (фаза 1) */
function SlideOverlay({ slide, current, total, onNext, onPrev, onSkip }) {
    const { t } = useTranslation()
    return (
        <div className="onboarding-overlay">
            <div className="onboarding-slide">
                <button
                    type="button"
                    className="onboarding-skip"
                    onClick={onSkip}
                >
                    {t("skip")}
                </button>

                <span className="material-symbols-outlined onboarding-slide__icon">
                    {slide.icon}
                </span>
                <h2 className="onboarding-slide__title">{t(slide.titleKey)}</h2>
                <p className="onboarding-slide__text">{t(slide.textKey)}</p>

                {/* Индикаторы прогресса */}
                <div className="onboarding-dots">
                    {Array.from({ length: total }, (_, i) => (
                        <span
                            key={i}
                            className={`onboarding-dot${i === current ? " onboarding-dot--active" : ""}`}
                        />
                    ))}
                </div>

                <div className="onboarding-slide__actions">
                    {current > 0 && (
                        <button
                            type="button"
                            className="onboarding-btn onboarding-btn--secondary"
                            onClick={onPrev}
                        >
                            {t("back")}
                        </button>
                    )}
                    <button
                        type="button"
                        className="onboarding-btn onboarding-btn--primary"
                        onClick={onNext}
                    >
                        {t("next")}
                    </button>
                </div>
            </div>
        </div>
    )
}

/** Оверлей с тултипами (фаза 2) - подсвечивает элемент и показывает подсказку */
function TooltipOverlay({
    step,
    current,
    total,
    isLast,
    onNext,
    onPrev,
    onSkip,
}) {
    const { t } = useTranslation()
    const [rect, setRect] = useState(null)
    const tooltipRef = useRef(null)

    /** Вычисляем позицию целевого элемента */
    const updateRect = useCallback(() => {
        const el = document.querySelector(step.target)
        if (el) {
            setRect(el.getBoundingClientRect())
        }
    }, [step.target])

    useEffect(() => {
        updateRect()
        window.addEventListener("resize", updateRect)
        window.addEventListener("scroll", updateRect, true)
        return () => {
            window.removeEventListener("resize", updateRect)
            window.removeEventListener("scroll", updateRect, true)
        }
    }, [updateRect])

    if (!rect) return null

    // Отступ вокруг подсвеченного элемента
    const pad = 8
    const spotStyle = {
        top: rect.top - pad,
        left: rect.left - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
    }

    const tooltipWidth = 300
    const edgePad = 16
    const tooltipStyle = {}

    const clampLeft = (raw) =>
        Math.max(
            edgePad,
            Math.min(raw, window.innerWidth - tooltipWidth - edgePad),
        )

    if (step.position === "bottom") {
        tooltipStyle.top = rect.bottom + pad + 12
        tooltipStyle.left = clampLeft(
            rect.left + rect.width / 2 - tooltipWidth / 2,
        )
    } else if (step.position === "right") {
        tooltipStyle.top = rect.top + rect.height / 2
        const rightPos = rect.right + pad + 12
        if (rightPos + tooltipWidth > window.innerWidth - edgePad) {
            tooltipStyle.left = clampLeft(rect.left - pad - 12 - tooltipWidth)
        } else {
            tooltipStyle.left = rightPos
        }
        tooltipStyle.transform = "translateY(-50%)"
    } else {
        tooltipStyle.top = rect.top - pad - 12
        tooltipStyle.left = clampLeft(
            rect.left + rect.width / 2 - tooltipWidth / 2,
        )
        tooltipStyle.transform = "translateY(-100%)"
    }

    return (
        <div className="onboarding-tooltip-overlay">
            {/* Затемнение с вырезом */}
            <svg className="onboarding-tooltip-mask" width="100%" height="100%">
                <defs>
                    <mask id="onboarding-mask">
                        <rect width="100%" height="100%" fill="white" />
                        <rect
                            x={spotStyle.left}
                            y={spotStyle.top}
                            width={spotStyle.width}
                            height={spotStyle.height}
                            rx="8"
                            fill="black"
                        />
                    </mask>
                </defs>
                <rect
                    width="100%"
                    height="100%"
                    fill="rgba(0,0,0,0.55)"
                    mask="url(#onboarding-mask)"
                />
            </svg>

            {/* Рамка вокруг элемента */}
            <div className="onboarding-spotlight" style={spotStyle} />

            {/* Тултип */}
            <div
                className="onboarding-tooltip"
                ref={tooltipRef}
                style={tooltipStyle}
            >
                <h3 className="onboarding-tooltip__title">
                    {t(step.titleKey)}
                </h3>
                <p className="onboarding-tooltip__text">{t(step.textKey)}</p>

                <div className="onboarding-tooltip__footer">
                    <span className="onboarding-tooltip__counter">
                        {current + 1} / {total}
                    </span>
                    <div className="onboarding-tooltip__actions">
                        <button
                            type="button"
                            className="onboarding-btn onboarding-btn--secondary"
                            onClick={onSkip}
                        >
                            {t("skip")}
                        </button>
                        <button
                            type="button"
                            className="onboarding-btn onboarding-btn--primary"
                            onClick={onNext}
                        >
                            {isLast ? t("done") : t("next")}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Onboarding
