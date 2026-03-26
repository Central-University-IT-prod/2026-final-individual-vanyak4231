import { createContext, useContext, useState, useCallback } from "react"

const STORAGE_KEY = "tvoya-igra-onboarding"

const OnboardingContext = createContext({
    hasSeenOnboarding: false,
    isOnboarding: false,
    onboardingStep: 0,
    nextStep: () => {},
    prevStep: () => {},
    skipOnboarding: () => {},
    resetOnboarding: () => {},
})

/** Проверка, видел ли пользователь онбординг */
function checkOnboardingSeen() {
    try {
        return localStorage.getItem(STORAGE_KEY) === "true"
    } catch {
        return false
    }
}

/** Отметка, что пользователь прошёл онбординг */
function markOnboardingSeen() {
    localStorage.setItem(STORAGE_KEY, "true")
}

/** Сброс флага онбординга */
function clearOnboardingSeen() {
    localStorage.removeItem(STORAGE_KEY)
}

export function OnboardingProvider({ children }) {
    const [hasSeenOnboarding, setHasSeenOnboarding] =
        useState(checkOnboardingSeen)
    const [isOnboarding, setIsOnboarding] = useState(!checkOnboardingSeen())
    const [onboardingStep, setOnboardingStep] = useState(0)

    /** Перейти к следующему шагу онбординга */
    const nextStep = useCallback(() => {
        setOnboardingStep((prev) => prev + 1)
    }, [])

    /** Перейти к предыдущему шагу онбординга */
    const prevStep = useCallback(() => {
        setOnboardingStep((prev) => Math.max(0, prev - 1))
    }, [])

    /** Завершить/пропустить онбординг */
    const skipOnboarding = useCallback(() => {
        setIsOnboarding(false)
        setHasSeenOnboarding(true)
        setOnboardingStep(0)
        markOnboardingSeen()
    }, [])

    /** Сбросить онбординг для повторного просмотра */
    const resetOnboarding = useCallback(() => {
        clearOnboardingSeen()
        setHasSeenOnboarding(false)
        setIsOnboarding(true)
        setOnboardingStep(0)
    }, [])

    return (
        <OnboardingContext.Provider
            value={{
                hasSeenOnboarding,
                isOnboarding,
                onboardingStep,
                nextStep,
                prevStep,
                skipOnboarding,
                resetOnboarding,
            }}
        >
            {children}
        </OnboardingContext.Provider>
    )
}

export function useOnboarding() {
    return useContext(OnboardingContext)
}
