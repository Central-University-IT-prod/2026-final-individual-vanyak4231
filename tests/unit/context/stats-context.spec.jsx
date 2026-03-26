import { useEffect } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { StatsProvider, useStats } from "@/context/StatsContext"

// Передает api статистики наружу.
function StatsProbe({ onReady }) {
    const api = useStats()
    useEffect(() => {
        onReady(api)
    }, [api, onReady])
    return null
}

// Рендерит провайдер статистики и возвращает доступ к api.
function renderStats() {
    let api
    render(
        <StatsProvider>
            <StatsProbe
                onReady={(value) => {
                    api = value
                }}
            />
        </StatsProvider>,
    )
    return { getApi: () => api }
}

// Очищает localStorage перед каждым тестом.
beforeEach(() => {
    localStorage.clear()
})

describe("StatsContext", () => {
    // Проверяет ошибку использования хука вне провайдера.
    it("бросает ошибку вне StatsProvider", () => {
        const renderOutside = () => {
            function Probe() {
                useStats()
                return null
            }
            render(<Probe />)
        }
        expect(renderOutside).toThrow("useStats must be used within StatsProvider")
    })

    // Проверяет пустую статистику до добавления игр.
    it("возвращает пустые значения при отсутствии истории", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().getHistory()).toEqual([])
        expect(getApi().getRecords()).toBeNull()

        const empty = getApi().getProfileStats("none")
        expect(empty.totalGames).toBe(0)
        expect(empty.wins).toBe(0)
    })

    // Проверяет расчет статистики по профилю.
    it("calculates profile stats from game history", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().addGameRecord({
                players: [
                    {
                        profileId: "p1",
                        name: "Ира",
                        score: 500,
                        place: 1,
                        coinsEarned: 500,
                    },
                    {
                        profileId: "p2",
                        name: "Лена",
                        score: 200,
                        place: 2,
                        coinsEarned: 200,
                    },
                ],
            })
            getApi().addGameRecord({
                players: [
                    {
                        profileId: "p1",
                        name: "Ира",
                        score: 100,
                        place: 2,
                        coinsEarned: 100,
                    },
                    {
                        profileId: "p2",
                        name: "Лена",
                        score: 600,
                        place: 1,
                        coinsEarned: 600,
                    },
                ],
            })
        })
        await waitFor(() => {
            expect(getApi().history.length).toBe(2)
        })

        const p1 = getApi().getProfileStats("p1")
        expect(
            p1.totalGames,
            "Профиль должен содержать число сыгранных партий",
        ).toBe(2)
        expect(p1.wins, "Профиль должен содержать число побед").toBe(1)
        expect(p1.maxScore, "Профиль должен содержать максимум очков").toBe(500)
    })

    // Проверяет вычисление глобальных рекордов по истории.
    it("calculates global records", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().addGameRecord({
                players: [
                    {
                        profileId: "p1",
                        name: "Ира",
                        score: 300,
                        place: 1,
                        coinsEarned: 300,
                    },
                    {
                        profileId: "p2",
                        name: "Лена",
                        score: 900,
                        place: 1,
                        coinsEarned: 900,
                    },
                ],
            })
        })
        await waitFor(() => {
            expect(getApi().history.length).toBe(1)
        })
        const records = getApi().getRecords()

        expect(
            records.highestScore.value,
            "Рекорд максимального счета должен браться из истории",
        ).toBe(900)
        expect(
            records.mostCoins.value,
            "Рекорд монет за игру должен браться из истории",
        ).toBe(900)
    })

    // Проверяет очистку истории и хранилища.
    it("очищает историю", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().addGameRecord({ players: [{ profileId: "p1", score: 1 }] })
        })
        expect(getApi().history.length).toBe(1)

        await act(async () => {
            getApi().clearHistory()
        })

        expect(getApi().history).toEqual([])
        expect(localStorage.getItem("tvoya-igra-stats")).toBeNull()
    })

    // Проверяет обновление по событию storage.
    it("синхронизируется по событию storage", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        localStorage.setItem(
            "tvoya-igra-stats",
            JSON.stringify([
                {
                    id: "x",
                    date: 1,
                    players: [{ profileId: "p1", name: "Ира", score: 123, place: 1 }],
                },
            ]),
        )

        act(() => {
            window.dispatchEvent(new StorageEvent("storage", { key: "tvoya-igra-stats" }))
        })

        await waitFor(() => expect(getApi().history.length).toBe(1))
    })

    // Проверяет безопасную загрузку при ошибке чтения localStorage.
    it("возвращает пустую историю при ошибке localStorage", async () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("storage read error")
        })

        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())
        expect(getApi().history).toEqual([])
    })

    // Проверяет fallback score/coins и ветку maxScore === -Infinity.
    it("корректно считает профиль без score и coinsEarned", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().addGameRecord({
                players: [{ profileId: "p-empty", name: "Ноль", place: 2 }],
            })
        })

        const stats = getApi().getProfileStats("p-empty")
        expect(stats.totalGames).toBe(1)
        expect(stats.avgScore).toBe(0)
        expect(stats.maxScore).toBe(0)
        expect(stats.totalCoins).toBe(0)
    })

    // Проверяет false-ветви условий рекордов при нулевых значениях.
    it("не обновляет рекорды при нулевых score и coins", async () => {
        const { getApi } = renderStats()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().addGameRecord({
                players: [
                    { profileId: "p1", name: "А", score: 0, coinsEarned: 0 },
                    { profileId: "p2", name: "Б" },
                ],
            })
        })

        const records = getApi().getRecords()
        expect(records.highestScore.value).toBe(0)
        expect(records.mostCoins.value).toBe(0)
    })
})
