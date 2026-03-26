import { test, expect } from "@playwright/test"
import { enableDevMode, openApp, startGame } from "../helpers/gameHelpers.js"

// Проверяет валидацию пустых и дублирующихся имен.
async function validatesPlayerNames({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Начать игру" }).click()
    await expect(page.locator(".errors li").first()).toContainText(
        "введите имя",
    )

    await page.locator("#player-0").fill("Анна")
    await page.locator("#player-1").fill("Анна")
    await page.locator("#player-2").fill("Игорь")
    await page.getByRole("button", { name: "Начать игру" }).click()
    await expect(page.locator(".errors li")).toContainText(
        "имя уже занято другим игроком",
    )
}

// Проверяет старт игры и отображение структуры табло.
async function startsGameAndShowsBoard({ page }) {
    await openApp(page)
    await startGame(page, ["Анна", "Борис", "Вика"])

    await expect(page.getByRole("heading", { name: "Раунд 1" })).toBeVisible()
    await expect(page.locator(".board-table tbody tr")).toHaveCount(6)
    await expect(
        page.locator(".board-table tbody tr").first().locator(".cell"),
    ).toHaveCount(5)
    await expect(page.getByRole("columnheader", { name: "100" })).toBeVisible()
    await expect(page.getByRole("columnheader", { name: "500" })).toBeVisible()
}

// Проверяет восстановление состояния после перезагрузки страницы.
async function restoresGameStateAfterReload({ page }) {
    await openApp(page)
    await startGame(page, ["Анна", "Борис", "Вика"])
    await expect(page.getByRole("heading", { name: "Раунд 1" })).toBeVisible()
    await expect(page.locator(".board-table")).toBeVisible()

    await page.reload()
    await page.waitForLoadState("domcontentloaded")
    await expect(page.getByRole("heading", { name: "Раунд 1" })).toBeVisible({
        timeout: 15000,
    })
    await expect(page.locator(".board-table")).toBeVisible({ timeout: 5000 })
}

test("подготовка игры валидирует имена", validatesPlayerNames)
test("табло имеет 6 тем и 5 стоимостей", startsGameAndShowsBoard)
test(
    "игровое состояние восстанавливается после reload",
    restoresGameStateAfterReload,
)
