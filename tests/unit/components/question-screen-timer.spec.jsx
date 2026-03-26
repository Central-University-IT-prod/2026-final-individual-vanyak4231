import { act, render } from "@testing-library/react"
import { describe, expect, it, vi, afterEach } from "vitest"
import QuestionScreen from "@/components/game/QuestionScreen/QuestionScreen"

// Сбрасывает режим работы таймеров после каждого теста.
afterEach(() => {
    vi.useRealTimers()
})

// Возвращает тестовые props для экрана вопроса.
function createQuestionProps(overrides = {}) {
    return {
        question: {
            theme: "Тема",
            value: 100,
            text: "Текст вопроса",
            answer: "Ответ",
        },
        players: [
            { name: "Ира", key: "KeyA", score: 0 },
            { name: "Лена", key: "KeyL", score: 0 },
            { name: "Олег", key: "Space", score: 0 },
        ],
        currentPlayerIndex: 0,
        onBack: vi.fn(),
        onCorrectAnswer: vi.fn(),
        onWrongAnswer: vi.fn(),
        onClose: vi.fn(),
        devMode: false,
        ...overrides,
    }
}

describe("QuestionScreen timer", () => {
    // Проверяет закрытие вопроса после истечения 30 секунд.
    it("closes question when 30 second timer expires", () => {
        vi.useFakeTimers()
        const props = createQuestionProps()
        render(<QuestionScreen {...props} />)

        act(() => {
            vi.advanceTimersByTime(31000)
        })
        expect(
            props.onClose,
            "После 30 секунд экран должен вызывать закрытие вопроса",
        ).toHaveBeenCalledTimes(1)
    })
})
