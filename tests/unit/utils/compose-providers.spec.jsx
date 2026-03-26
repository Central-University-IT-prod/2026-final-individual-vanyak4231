import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { ComposeProviders } from "@/utils/composeProviders"

// Возвращает провайдер который оборачивает контент в div с меткой.
function createProvider(label) {
    // Создает компонент провайдера для теста порядка вложенности.
    return function Provider({ children }) {
        return <div data-testid={`provider-${label}`}>{children}</div>
    }
}

describe("ComposeProviders", () => {
    // Проверяет что компонент рендерит детей без провайдеров.
    it("рендерит children когда провайдеров нет", () => {
        render(
            <ComposeProviders providers={[]}>
                <span>Контент</span>
            </ComposeProviders>,
        )

        expect(screen.getByText("Контент")).toBeInTheDocument()
    })

    // Проверяет порядок композиции провайдеров справа налево.
    it("композирует провайдеры в правильном порядке", () => {
        const First = createProvider("first")
        const Second = createProvider("second")

        render(
            <ComposeProviders providers={[First, Second]}>
                <span data-testid="inner">Внутри</span>
            </ComposeProviders>,
        )

        const first = screen.getByTestId("provider-first")
        const second = screen.getByTestId("provider-second")
        const inner = screen.getByTestId("inner")

        expect(first.contains(second)).toBe(true)
        expect(second.contains(inner)).toBe(true)
    })
})
