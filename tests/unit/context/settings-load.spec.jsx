import { render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// Сбрасывает состояние модулей и моков после тестов.
afterEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    localStorage.clear()
})

describe("SettingsContext module load", () => {
    // Проверяет чтение и слияние валидных настроек из localStorage.
    it("загружает сохраненные настройки из localStorage", async () => {
        vi.resetModules()

        localStorage.setItem(
            "tvoya-igra-settings",
            JSON.stringify({ theme: "dark", soundEnabled: true, soundVolume: 20 }),
        )

        const mod = await import("@/context/SettingsContext")
        const { SettingsProvider, useSettings } = mod

        let api

        // Читает api настроек через провайдер.
        function Probe() {
            api = useSettings()
            return null
        }

        render(
            <SettingsProvider>
                <Probe />
            </SettingsProvider>,
        )

        expect(api.theme).toBe("dark")
        expect(api.soundEnabled).toBe(true)
        expect(api.soundVolume).toBe(20)
    })

    // Проверяет безопасную загрузку когда localStorage недоступен.
    it("использует настройки по умолчанию при ошибке localStorage", async () => {
        vi.resetModules()
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("storage read error")
        })

        const mod = await import("@/context/SettingsContext")
        const { SettingsProvider } = mod

        render(
            <SettingsProvider>
                <div>ok</div>
            </SettingsProvider>,
        )

        expect(document.documentElement.dataset.theme).toBe("light")
    })
})
