import { describe, expect, it, vi, afterEach } from "vitest"

// Сбрасывает модули и моки после каждого теста.
afterEach(() => {
    vi.resetModules()
    vi.unmock("@/data/questions.json")
    vi.restoreAllMocks()
})

describe("data/questions module", () => {
    // Проверяет экспорт основных массивов из реального json.
    it("экспортирует темы и вопросы из данных", async () => {
        const mod = await import("@/data/questions")

        expect(Array.isArray(mod.ROUND1_THEMES)).toBe(true)
        expect(Array.isArray(mod.ROUND2_THEMES)).toBe(true)
        expect(Array.isArray(mod.round1Questions)).toBe(true)
        expect(Array.isArray(mod.round2Questions)).toBe(true)
        expect(Array.isArray(mod.CAT_IN_BAG_THEME_BANK)).toBe(true)
    })

    // Проверяет ветку отладочного логирования при отсутствии вопросов.
    it("логирует ошибку когда вопросы не загружены", async () => {
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})

        vi.doMock("@/data/questions.json", () => ({
            default: {
                round1: {
                    themes: [],
                    themesEn: [],
                    values: [100],
                    normalQuestions: null,
                    specialQuestions: {
                        catInBag: [],
                        auction: [],
                        balancing: [],
                    },
                },
                round2: {
                    themes: [],
                    themesEn: [],
                    values: [200],
                    normalQuestions: null,
                    specialQuestions: {
                        catInBag: [],
                        auction: [],
                        balancing: [],
                    },
                },
                final: {
                    themes: [{ name: "Финал" }],
                },
            },
        }))

        await import("@/data/questions")

        expect(errorSpy).toHaveBeenCalled()
    })

    // Проверяет fallback ветки themesEn и balancing по умолчанию.
    it("использует fallback для themesEn и balancing", async () => {
        vi.doMock("@/data/questions.json", () => ({
            default: {
                round1: {
                    themes: ["R1"],
                    values: [100],
                    normalQuestions: [{ text: "Q1", answer: "A1" }],
                    specialQuestions: {
                        catInBag: [],
                        auction: [],
                    },
                },
                round2: {
                    themes: ["R2"],
                    values: [200],
                    normalQuestions: [{ text: "Q2", answer: "A2" }],
                    specialQuestions: {
                        catInBag: [],
                        auction: [],
                    },
                },
                final: {
                    themes: [{ name: "Финал 1" }],
                },
            },
        }))

        const mod = await import("@/data/questions")
        expect(mod.ROUND1_THEMES_EN).toEqual(["R1"])
        expect(mod.ROUND2_THEMES_EN).toEqual(["R2"])
        expect(mod.round1Balancing).toEqual([])
        expect(mod.round2Balancing).toEqual([])
    })
})
