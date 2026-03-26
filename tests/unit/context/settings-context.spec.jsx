import { useEffect } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { SettingsProvider, useSettings } from "@/context/SettingsContext"

// Передает api настроек наружу.
function SettingsProbe({ onReady }) {
    const api = useSettings()
    useEffect(() => {
        onReady(api)
    }, [api, onReady])
    return null
}

// Рендерит провайдер и возвращает доступ к api.
function renderSettings() {
    let api
    render(
        <SettingsProvider>
            <SettingsProbe
                onReady={(value) => {
                    api = value
                }}
            />
        </SettingsProvider>,
    )
    return { getApi: () => api }
}

// Очищает тестовое окружение перед каждым тестом.
beforeEach(() => {
    localStorage.clear()
    document.documentElement.dataset.theme = ""
    document.body.className = ""
})

describe("SettingsContext", () => {
    // Проверяет значения по умолчанию при пустом хранилище.
    it("использует настройки по умолчанию", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().theme).toBe("light")
        expect(getApi().soundEnabled).toBe(false)
        expect(getApi().soundVolume).toBe(50)
        expect(getApi().hostVoiceEnabled).toBe(false)
        expect(getApi().hostTextEnabled).toBe(true)
    })

    // Проверяет переключение темы и применение data-theme.
    it("updates theme and writes dataset attribute", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().setTheme("dark")
        })
        await waitFor(() => {
            expect(
                document.documentElement.dataset.theme,
                "После смены темы html должен получить data-theme=dark",
            ).toBe("dark")
        })
    })

    // Проверяет переключение флага звука.
    it("переключает звук", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().soundEnabled).toBe(false)
        await act(async () => {
            getApi().toggleSound()
        })
        expect(getApi().soundEnabled).toBe(true)
    })

    // Проверяет изменение громкости.
    it("изменяет громкость", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().setSoundVolume(80)
        })
        expect(getApi().soundVolume).toBe(80)
    })

    // Проверяет установку и сброс иконок.
    it("устанавливает и сбрасывает иконки игроков", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().setPlayerIcon(0, "face")
            getApi().setPlayerIcon(1, "science")
        })

        expect(getApi().playerIcons[0]).toBe("face")
        expect(getApi().playerIcons[1]).toBe("science")

        await act(async () => {
            getApi().resetPlayerIcons()
        })
        expect(Object.keys(getApi().playerIcons)).toHaveLength(0)
    })

    // Проверяет установку рамки, аксессуара и фона.
    it("сохраняет рамку аксессуар и фон", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().setPlayerFrame(1, "gold")
            getApi().setPlayerAccessory(1, "hat")
            getApi().setPlayerCardBg(1, "dots")
        })

        expect(getApi().playerFrames[1]).toBe("gold")
        expect(getApi().playerAccessories[1]).toBe("hat")
        expect(getApi().playerCardBgs[1]).toBe("dots")
    })

    // Проверяет переключение озвучки ведущего.
    it("переключает озвучку ведущего", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().hostVoiceEnabled).toBe(false)
        await act(async () => {
            getApi().toggleHostVoice()
        })
        expect(getApi().hostVoiceEnabled).toBe(true)
    })

    // Проверяет переключение текста ведущего.
    it("переключает текст ведущего", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().hostTextEnabled).toBe(true)
        await act(async () => {
            getApi().toggleHostText()
        })
        expect(getApi().hostTextEnabled).toBe(false)
    })

    // Проверяет сброс косметики у конкретного игрока.
    it("resets cosmetic settings for chosen player slot", async () => {
        const { getApi } = renderSettings()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().setPlayerIcon(0, "face")
            getApi().setPlayerFrame(0, "gold")
            getApi().setPlayerAccessory(0, "crown")
            getApi().setPlayerCardBg(0, "dots")
            getApi().resetPlayerCosmetics(0)
        })

        await waitFor(() => {
            expect(
                getApi().playerIcons[0],
                "После сброса иконка слота должна очищаться",
            ).toBeUndefined()
            expect(
                getApi().playerFrames[0],
                "После сброса рамка слота должна очищаться",
            ).toBeUndefined()
            expect(
                getApi().playerAccessories[0],
                "После сброса аксессуар слота должен очищаться",
            ).toBeUndefined()
            expect(
                getApi().playerCardBgs[0],
                "После сброса фон слота должен очищаться",
            ).toBeUndefined()
        })
    })

    // Проверяет добавление класса готовности темы для body.
    it("добавляет класс theme-ready", async () => {
        renderSettings()
        await waitFor(() => {
            expect(document.body.classList.contains("theme-ready")).toBe(true)
        })
    })
})
