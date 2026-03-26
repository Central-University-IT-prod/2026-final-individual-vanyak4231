import { useEffect } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
    QuestionsProvider,
    useQuestions,
    validateQuestionsData,
} from "@/context/QuestionsContext"

// Возвращает минимально валидный набор вопросов для импорта.
function createValidQuestions() {
    return {
        round1: {
            themes: ["Тема 1"],
            values: [100, 200, 300, 400, 500],
            normalQuestions: [
                { theme: "Тема 1", value: 100, text: "В1", answer: "О1" },
            ],
            specialQuestions: {
                catInBag: [{ text: "К1", answer: "КО1" }],
                auction: [{ text: "А1", answer: "АО1" }],
            },
        },
        round2: {
            themes: ["Тема 2"],
            values: [200, 400, 600, 800, 1000],
            normalQuestions: [
                { theme: "Тема 2", value: 200, text: "В2", answer: "О2" },
            ],
            specialQuestions: {
                catInBag: [{ text: "К2", answer: "КО2" }],
                auction: [{ text: "А2", answer: "АО2" }],
            },
        },
        final: {
            themes: [
                { name: "Финал", questions: [{ text: "Ф1", answer: "ФО1" }] },
            ],
        },
    }
}

// Передает наружу api контекста для тестов.
function QuestionsProbe({ onReady }) {
    const api = useQuestions()
    useEffect(() => {
        onReady(api)
    }, [api, onReady])
    return null
}

// Рендерит контекст и отдает доступ к api.
function renderQuestions() {
    let api
    render(
        <QuestionsProvider>
            <QuestionsProbe
                onReady={(value) => {
                    api = value
                }}
            />
        </QuestionsProvider>,
    )
    return { getApi: () => api }
}

// Готовит окружение перед тестами.
beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
})

describe("QuestionsContext", () => {
    // Проверяет ошибку вне провайдера.
    it("бросает ошибку при использовании вне провайдера", () => {
        const useOutside = () => {
            function Probe() {
                useQuestions()
                return null
            }
            render(<Probe />)
        }
        expect(useOutside).toThrow("useQuestions must be used within QuestionsProvider")
    })

    // Проверяет возврат ошибки для невалидного объекта.
    it("возвращает ошибку для невалидного объекта", () => {
        expect(validateQuestionsData(null)).toContain(
            "Файл не содержит корректный JSON-объект.",
        )
        expect(validateQuestionsData("текст")).toContain(
            "Файл не содержит корректный JSON-объект.",
        )
    })

    // Проверяет валидацию дублирующихся тем в раундах.
    it("detects duplicated themes in imported payload", () => {
        const invalid = createValidQuestions()
        invalid.round1.themes = ["Одинаковая", "Одинаковая"]
        const errors = validateQuestionsData(invalid)
        expect(
            errors.some((err) => err.includes("дублирующиеся темы")),
            "Валидация должна сообщать о дублях тем",
        ).toBe(true)
    })

    // Проверяет дубли между раундами.
    it("находит дубли тем между раундами", () => {
        const invalid = createValidQuestions()
        invalid.round2.themes = ["Тема 1"]

        const errors = validateQuestionsData(invalid)
        expect(
            errors.some((err) => err.includes("между раундами не должны повторяться")),
        ).toBe(true)
    })

    // Проверяет валидацию структуры final раздела.
    it("проверяет final раздел и ошибки вопросов", () => {
        const invalid = createValidQuestions()
        invalid.final = { themes: [{ name: "", questions: [] }] }
        invalid.round1.normalQuestions = [{ text: "", answer: "" }]

        const errors = validateQuestionsData(invalid)
        expect(errors.some((err) => err.includes("не содержит текста"))).toBe(true)
        expect(errors.some((err) => err.includes("не содержит ответа"))).toBe(true)
        expect(errors.some((err) => err.includes("не имеет названия"))).toBe(true)
        expect(errors.some((err) => err.includes("не содержит вопросов"))).toBe(true)
    })

    // Проверяет ошибки структуры раундов и полей image.
    it("показывает ошибки структуры раундов", () => {
        const invalid = {
            round1: {
                themes: ["Тема 1"],
                values: "не массив",
                normalQuestions: [{ text: "В", answer: "О", image: 123 }],
                specialQuestions: null,
            },
            round2: {
                themes: [],
                values: [],
                normalQuestions: [],
                specialQuestions: {},
            },
            final: { themes: [] },
        }

        const errors = validateQuestionsData(invalid)
        expect(errors.some((err) => err.includes('поле "values" должно быть массивом чисел'))).toBe(true)
        expect(errors.some((err) => err.includes('некорректное поле "image"'))).toBe(true)
        expect(errors.some((err) => err.includes('поле "specialQuestions" должно быть объектом'))).toBe(true)
        expect(errors.some((err) => err.includes('нужна хотя бы 1 тема'))).toBe(true)
    })

    // Проверяет ошибки отсутствующего раунда и неправильного normalQuestions.
    it("показывает ошибки для отсутствующего раунда и normalQuestions", () => {
        const invalid = {
            round1: {
                themes: ["Тема"],
                values: [100],
                normalQuestions: "не массив",
                specialQuestions: {},
            },
            final: { themes: [{ name: "Финал", questions: [{ text: "Q", answer: "A" }] }] },
        }

        const errors = validateQuestionsData(invalid)
        expect(errors.some((err) => err.includes('Отсутствует раздел "round2"'))).toBe(true)
        expect(errors.some((err) => err.includes('поле "normalQuestions" должно быть массивом'))).toBe(true)
    })

    // Проверяет ошибку когда themes не является массивом.
    it("показывает ошибку для поля themes не массива", () => {
        const invalid = {
            round1: {
                themes: "не массив",
                values: [100],
                normalQuestions: [],
                specialQuestions: {},
            },
            final: { themes: [{ name: "Финал", questions: [{ text: "Q", answer: "A" }] }] },
        }

        const errors = validateQuestionsData(invalid)
        expect(errors.some((err) => err.includes('поле "themes" должно быть массивом'))).toBe(true)
    })

    // Проверяет чтение значений по умолчанию.
    it("читает значения по умолчанию", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().hasCustomQuestions()).toBe(false)
        expect(getApi().getQuestions()).toEqual(getApi().getDefaults())
        expect(getApi().getPacksList()).toEqual([])
        expect(getApi().activePackId).toBeNull()
    })

    // Проверяет успешный импорт и создание активного набора.
    it("imports valid payload and creates active pack", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        let result
        await act(async () => {
            result = getApi().importQuestions(
                createValidQuestions(),
                "Тестовый набор",
            )
        })
        await waitFor(() => {
            expect(getApi().getPacksList().length).toBeGreaterThan(0)
        })
        expect(
            result.success,
            "Импорт валидного набора должен быть успешным",
        ).toBe(true)
        expect(
            getApi().getPacksList().length,
            "После импорта должен появиться минимум один пакет",
        ).toBeGreaterThan(0)
        expect(
            getApi().activePackId,
            "После импорта активный пакет должен быть выбран",
        ).toBeTruthy()
    })

    // Проверяет импорт невалидных данных.
    it("возвращает ошибки при невалидном импорте", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        const result = getApi().importQuestions({}, "Плохой")
        expect(result.success).toBe(false)
        expect(Array.isArray(result.errors)).toBe(true)
    })

    // Проверяет создание и управление пакетами.
    it("создает загружает переименовывает и удаляет пакет", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().saveQuestions(createValidQuestions())
        })

        let pack
        await act(async () => {
            pack = getApi().saveAsPack("Набор 1")
        })

        expect(pack.name).toBe("Набор 1")
        expect(getApi().activePackId).toBe(pack.id)

        await act(async () => {
            getApi().renamePack(pack.id, "Набор 1 обновлен")
        })
        expect(getApi().getPacksList().find((p) => p.id === pack.id)?.name).toBe(
            "Набор 1 обновлен",
        )

        await act(async () => {
            getApi().loadPack(pack.id)
        })
        expect(getApi().activePackId).toBe(pack.id)

        await act(async () => {
            getApi().deletePack(pack.id)
        })
        expect(getApi().getPacksList().find((p) => p.id === pack.id)).toBeUndefined()
        expect(getApi().activePackId).toBeNull()
    })

    // Проверяет сброс на дефолтные вопросы через специальный id.
    it("сбрасывает набор при loadPack с id default", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().saveQuestions(createValidQuestions())
        })
        expect(getApi().hasCustomQuestions()).toBe(true)

        await act(async () => {
            getApi().loadPack("default")
        })

        expect(getApi().hasCustomQuestions()).toBe(false)
        expect(getApi().activePackId).toBeNull()
    })

    // Проверяет что загрузка несуществующего пакета ничего не меняет.
    it("не меняет состояние при загрузке несуществующего пакета", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        const before = getApi().activePackId
        await act(async () => {
            getApi().loadPack("missing-pack")
        })
        expect(getApi().activePackId).toBe(before)
    })

    // Проверяет обновление активного пакета и игнорирование без activePackId.
    it("обновляет активный пакет только когда он выбран", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().updateActivePack(createValidQuestions())
        })
        expect(getApi().getPacksList()).toHaveLength(0)

        let pack
        await act(async () => {
            pack = getApi().saveAsPack("Набор для обновления")
        })

        const data = createValidQuestions()
        data.round1.themes = ["Новая тема"]

        await act(async () => {
            getApi().updateActivePack(data)
        })

        const updated = getApi().getPacksList().find((p) => p.id === pack.id)
        expect(updated.data.round1.themes[0]).toBe("Новая тема")
    })

    // Проверяет восстановление из некорректных данных localStorage.
    it("использует fallback при битых данных localStorage", async () => {
        localStorage.setItem("tvoya-igra-custom-questions", "{broken")
        localStorage.setItem("tvoya-igra-question-packs", "{broken")
        localStorage.setItem("tvoya-igra-active-pack", "pack-1")

        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().hasCustomQuestions()).toBe(false)
        expect(getApi().getPacksList()).toEqual([])
        expect(getApi().activePackId).toBe("pack-1")
    })

    // Проверяет экспорт с созданием download ссылки.
    it("exports questions by creating downloadable json", async () => {
        const { getApi } = renderQuestions()
        const clickSpy = vi
            .spyOn(HTMLAnchorElement.prototype, "click")
            .mockImplementation(() => {})
        const createObjectURLSpy = vi
            .spyOn(URL, "createObjectURL")
            .mockReturnValue("blob:test")
        const revokeObjectURLSpy = vi
            .spyOn(URL, "revokeObjectURL")
            .mockImplementation(() => {})
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            getApi().saveQuestions(createValidQuestions())
        })

        await act(async () => {
            getApi().exportQuestions()
        })

        expect(
            createObjectURLSpy,
            "Экспорт должен создавать blob URL",
        ).toHaveBeenCalled()
        expect(
            clickSpy,
            "Экспорт должен инициировать скачивание файла",
        ).toHaveBeenCalledOnce()
        expect(
            revokeObjectURLSpy,
            "Экспорт должен освобождать blob URL",
        ).toHaveBeenCalled()

        clickSpy.mockRestore()
        createObjectURLSpy.mockRestore()
        revokeObjectURLSpy.mockRestore()
    })

    // Проверяет fallback ветки в validate и логику map-else для пакетов.
    it("покрывает fallback-ветки валидации и обновления пакетов", async () => {
        const withNullThemes = createValidQuestions()
        withNullThemes.round1.themes = ["A", null, "a"]
        withNullThemes.round2.themes = ["B", "", "b"]

        const errors = validateQuestionsData(withNullThemes)
        expect(errors.some((err) => err.includes("дублирующиеся темы"))).toBe(true)

        const betweenRounds = createValidQuestions()
        betweenRounds.round1.themes = ["Общая", null]
        betweenRounds.round2.themes = ["", "общая"]
        const crossRoundErrors = validateQuestionsData(betweenRounds)
        expect(crossRoundErrors.some((err) => err.includes("между раундами"))).toBe(true)

        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        let packA
        await act(async () => {
            packA = getApi().saveAsPack("A")
        })
        await waitFor(() => expect(getApi().getPacksList().length).toBe(1))

        await act(async () => {
            getApi().saveAsPack("B")
        })
        await waitFor(() => expect(getApi().getPacksList().length).toBe(2))

        await act(async () => {
            getApi().renamePack(packA.id, "A-renamed")
        })

        const namesAfterRename = getApi().getPacksList().map((p) => p.name)
        expect(namesAfterRename).toContain("A-renamed")
        expect(namesAfterRename).toContain("B")

        const updatedData = createValidQuestions()
        updatedData.round1.themes = ["Только для активного"]
        await act(async () => {
            getApi().updateActivePack(updatedData)
        })

        const stillUntouched = getApi().getPacksList().find((p) => p.name === "A-renamed")
        expect(stillUntouched?.data.round1.themes[0]).not.toBe("Только для активного")
    })

    // Проверяет fallback имени при импорте и экспорт defaultData при отсутствии custom.
    it("использует имя по умолчанию при импорте и экспортирует defaultData", async () => {
        const { getApi } = renderQuestions()
        await waitFor(() => expect(getApi()).toBeDefined())

        let importResult
        await act(async () => {
            importResult = getApi().importQuestions(createValidQuestions())
        })
        expect(importResult.success).toBe(true)
        expect(importResult.pack.name).toBe("Импортированный набор")

        await act(async () => {
            getApi().resetToDefaults()
        })
        expect(getApi().hasCustomQuestions()).toBe(false)

        const clickSpy = vi
            .spyOn(HTMLAnchorElement.prototype, "click")
            .mockImplementation(() => {})
        const createObjectURLSpy = vi
            .spyOn(URL, "createObjectURL")
            .mockReturnValue("blob:test-default")
        const revokeObjectURLSpy = vi
            .spyOn(URL, "revokeObjectURL")
            .mockImplementation(() => {})

        await act(async () => {
            getApi().exportQuestions()
        })

        expect(createObjectURLSpy).toHaveBeenCalled()
        expect(clickSpy).toHaveBeenCalledOnce()
        expect(revokeObjectURLSpy).toHaveBeenCalled()

        clickSpy.mockRestore()
        createObjectURLSpy.mockRestore()
        revokeObjectURLSpy.mockRestore()
    })
})
