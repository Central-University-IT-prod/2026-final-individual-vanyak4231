import { test, expect } from "@playwright/test"
import {
    openApp,
    startGame,
    enableDevMode,
    goToNextRoundWithDevButtons,
} from "../helpers/gameHelpers.js"

// Проверяет подсветку специальных ячеек в dev mode.
async function showsSpecialCellsInDevMode({ page }) {
    await openApp(page)
    await startGame(page, ["Ира", "Лена", "Олег"])
    await enableDevMode(page)

    await expect(
        page.locator(".cell--cat:not([disabled])").first(),
    ).toBeVisible()
    await expect(
        page.locator(".cell--auction:not([disabled])").first(),
    ).toBeVisible()
}

// Проверяет переход к итогам раунда и запуск второго раунда.
async function transitionsBetweenRounds({ page }) {
    await openApp(page)
    await startGame(page, ["Ира", "Лена", "Олег"])
    await enableDevMode(page)

    await goToNextRoundWithDevButtons(page)
    await expect(page).toHaveURL(/\/intermediate-results$/)
    await expect(
        page.getByRole("heading", { name: "Итоги раунда 1" }),
    ).toBeVisible()

    await page.getByRole("button", { name: "Следующий раунд" }).click()
    await expect(page).toHaveURL(/\/game$/)
    await expect(page.getByRole("heading", { name: "Раунд 2" })).toBeVisible()
}

test(
    "dev mode показывает типы специальных вопросов на табло",
    showsSpecialCellsInDevMode,
)
test(
    "межраундовые переходы работают через экран промежуточных итогов",
    transitionsBetweenRounds,
)
