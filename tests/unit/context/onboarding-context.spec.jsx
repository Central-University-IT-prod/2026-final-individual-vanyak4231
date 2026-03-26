import { useEffect } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { OnboardingProvider, useOnboarding } from "@/context/OnboardingContext"

const STORAGE_KEY = "tvoya-igra-onboarding"

// Передает api онбординга наружу.
function OnboardingProbe({ onReady }) {
    const api = useOnboarding()
    useEffect(() => {
        onReady(api)
    }, [api, onReady])
    return null
}

// Рендерит провайдер и возвращает доступ к api.
function renderOnboarding() {
    let api
    render(
        <OnboardingProvider>
            <OnboardingProbe onReady={(value) => { api = value }} />
        </OnboardingProvider>,
    )
    return { getApi: () => api }
}

// Очищает окружение перед каждым тестом.
beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
})

describe("OnboardingContext", () => {
    // Проверяет начальное состояние для нового пользователя.
    it("isOnboarding is true when localStorage is empty (new user)", async () => {
        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())
        expect(getApi().isOnboarding).toBe(true)
        expect(getApi().hasSeenOnboarding).toBe(false)
        expect(getApi().onboardingStep).toBe(0)
    })

    // Проверяет состояние для пользователя который уже видел онбординг.
    it("isOnboarding is false when localStorage has 'true' (returning user)", async () => {
        localStorage.setItem(STORAGE_KEY, "true")
        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())
        expect(getApi().isOnboarding).toBe(false)
        expect(getApi().hasSeenOnboarding).toBe(true)
    })

    // Проверяет увеличение шага онбординга.
    it("nextStep increments onboardingStep", async () => {
        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => { getApi().nextStep() })
        await waitFor(() => expect(getApi().onboardingStep).toBe(1))

        await act(async () => { getApi().nextStep() })
        await waitFor(() => expect(getApi().onboardingStep).toBe(2))
    })

    // Проверяет уменьшение шага онбординга без ухода в минус.
    it("prevStep decrements onboardingStep but clamps at 0", async () => {
        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())

        // already at 0 - must not go negative
        await act(async () => { getApi().prevStep() })
        await waitFor(() => expect(getApi().onboardingStep).toBe(0))

        // go up then come back
        await act(async () => { getApi().nextStep() })
        await act(async () => { getApi().nextStep() })
        await waitFor(() => expect(getApi().onboardingStep).toBe(2))

        await act(async () => { getApi().prevStep() })
        await waitFor(() => expect(getApi().onboardingStep).toBe(1))
    })

    // Проверяет завершение онбординга и запись флага.
    it("skipOnboarding closes onboarding and marks as seen", async () => {
        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => { getApi().nextStep() })
        await act(async () => { getApi().skipOnboarding() })

        await waitFor(() => {
            expect(getApi().isOnboarding).toBe(false)
            expect(getApi().hasSeenOnboarding).toBe(true)
            expect(getApi().onboardingStep).toBe(0)
        })
        expect(localStorage.getItem(STORAGE_KEY)).toBe("true")
    })

    // Проверяет полный сброс онбординга.
    it("resetOnboarding reopens onboarding and clears localStorage", async () => {
        localStorage.setItem(STORAGE_KEY, "true")
        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => { getApi().resetOnboarding() })

        await waitFor(() => {
            expect(getApi().isOnboarding).toBe(true)
            expect(getApi().hasSeenOnboarding).toBe(false)
            expect(getApi().onboardingStep).toBe(0)
        })
        expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    // Проверяет ветку обработки ошибки доступа к localStorage.
    it("использует безопасные значения при ошибке localStorage", async () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("storage error")
        })

        const { getApi } = renderOnboarding()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().isOnboarding).toBe(true)
        expect(getApi().hasSeenOnboarding).toBe(false)
    })
})
