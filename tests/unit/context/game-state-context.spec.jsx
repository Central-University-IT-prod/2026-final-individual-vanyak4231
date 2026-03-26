import { act, renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi, afterEach, beforeEach } from "vitest"
import { GameStateProvider, useGameState } from "@/context/GameStateContext"

// Сбрасывает таймеры после каждого теста.
afterEach(() => {
    vi.useRealTimers()
})

// Очищает локальное хранилище перед каждым тестом.
beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
})

describe("GameStateContext", () => {
    // Проверяет значение по умолчанию вне провайдера.
    it("возвращает пустое состояние вне провайдера", () => {
        const { result } = renderHook(() => useGameState())
        expect(result.current.state).toBeNull()
        expect(result.current.hasGame).toBe(false)
        expect(typeof result.current.updateState).toBe("function")
    })

    // Проверяет загрузку состояния из localStorage при старте.
    it("читает сохраненное состояние из localStorage", async () => {
        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({ round: 3, players: [{ name: "Ира" }] }),
        )

        const { result } = renderHook(() => useGameState(), {
            wrapper: GameStateProvider,
        })

        await waitFor(() => expect(result.current.state?.round).toBe(3))
        expect(result.current.hasGame).toBe(true)
    })

    // Проверяет обработку ошибки парсинга JSON.
    it("перехватывает ошибку парсинга состояния", async () => {
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
        localStorage.setItem("tvoya-igra", "{broken-json")

        const { result } = renderHook(() => useGameState(), {
            wrapper: GameStateProvider,
        })

        await waitFor(() => expect(errorSpy).toHaveBeenCalled())
        expect(result.current.state).toBeNull()
        errorSpy.mockRestore()
    })

    // Проверяет обновление состояния и запись в localStorage.
    it("обновляет состояние и сохраняет его", async () => {
        const { result } = renderHook(() => useGameState(), {
            wrapper: GameStateProvider,
        })

        act(() => {
            result.current.updateState({ round: 2, players: [{ name: "Лена" }] })
        })

        expect(result.current.state?.round).toBe(2)
        expect(result.current.hasGame).toBe(true)
        expect(localStorage.getItem("tvoya-igra")).toContain('"round":2')
    })

    // Проверяет очистку состояния через null.
    it("удаляет состояние при передаче null", async () => {
        const { result } = renderHook(() => useGameState(), {
            wrapper: GameStateProvider,
        })

        act(() => {
            result.current.updateState({ round: 1 })
        })
        expect(localStorage.getItem("tvoya-igra")).not.toBeNull()

        act(() => {
            result.current.updateState(null)
        })

        expect(result.current.state).toBeNull()
        expect(result.current.hasGame).toBe(false)
        expect(localStorage.getItem("tvoya-igra")).toBeNull()
    })

    // Проверяет обновление состояния по событию storage.
    it("обновляет состояние по событию storage", async () => {
        const { result } = renderHook(() => useGameState(), {
            wrapper: GameStateProvider,
        })

        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({ round: 4, players: [{ name: "Олег" }] }),
        )

        act(() => {
            window.dispatchEvent(new Event("storage"))
        })

        await waitFor(() => expect(result.current.state?.round).toBe(4))
    })

    // Проверяет периодическую синхронизацию состояния из localStorage.
    it("обновляет состояние по таймеру каждые 500 мс", async () => {
        vi.useFakeTimers()

        const { result } = renderHook(() => useGameState(), {
            wrapper: GameStateProvider,
        })

        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({ round: 1, players: [{ name: "Ира" }] }),
        )

        act(() => {
            vi.advanceTimersByTime(600)
        })

        expect(
            result.current.state?.round,
            "Контекст должен считывать состояние после тика интервала",
        ).toBe(1)

        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({ round: 2, players: [{ name: "Ира" }] }),
        )

        act(() => {
            vi.advanceTimersByTime(600)
        })

        expect(
            result.current.state?.round,
            "Контекст должен обновлять состояние при следующем тике",
        ).toBe(2)
    }, 15000)
})
