import { test, expect } from "@playwright/test"
import { enableDevMode } from "../helpers/gameHelpers.js"

// Фиксированные спецячейки без (0,0), чтобы первая ячейка всегда была обычным вопросом.
const FIXED_SPECIAL_CELLS = {
    "0-1": "cat",
    "1-0": "auction",
    "1-1": "cat",
    "2-0": "auction",
}
const FIXED_SPECIAL_MAP = {
    "0-1": { text: "?", answer: "x", value: 200, type: "cat" },
    "1-0": { text: "?", answer: "x", value: 100, type: "auction" },
    "1-1": { text: "?", answer: "x", value: 200, type: "cat" },
    "2-0": { text: "?", answer: "x", value: 100, type: "auction" },
}

// Открывает обычный вопрос, дает правильный ответ и проверяет рост счета.
async function handlesCorrectAnswerFlow({ page }) {
    await page.addInitScript(
        ({ specialCells, specialMap }) => {
            localStorage.setItem("tvoya-igra-onboarding", "true")
            localStorage.setItem(
                "tvoya-igra",
                JSON.stringify({
                    players: [
                        { name: "Ира", key: "KeyA", score: 0, profileId: null },
                        {
                            name: "Лена",
                            key: "KeyL",
                            score: 0,
                            profileId: null,
                        },
                        {
                            name: "Олег",
                            key: "Space",
                            score: 0,
                            profileId: null,
                        },
                    ],
                    round: 1,
                    currentPlayerIndex: 0,
                    specialCells,
                    specialQuestionsMap: specialMap,
                }),
            )
        },
        { specialCells: FIXED_SPECIAL_CELLS, specialMap: FIXED_SPECIAL_MAP },
    )
    await page.goto("/game")
    await enableDevMode(page)

    await expect(page.locator(".board-table")).toBeVisible({ timeout: 10000 })
    const normalCell = page
        .locator(".board-table tbody .cell:not([disabled])")
        .first()
    await normalCell.waitFor({ state: "visible", timeout: 5000 })
    await normalCell.scrollIntoViewIfNeeded()
    await normalCell.click({ timeout: 5000 })
    await expect(page.locator(".question-screen")).toBeVisible({
        timeout: 10000,
    })

    await page.keyboard.press("KeyA")
    const devAnswer = page.locator(".dev-answer strong")
    await expect(devAnswer).toBeVisible({ timeout: 5000 })
    const expectedAnswer = await devAnswer.innerText()
    const questionValue = Number(
        (await page.locator(".value").innerText()).trim(),
    )
    await page.locator("#answer").fill(expectedAnswer)
    await page.getByRole("button", { name: "Проверить" }).click({ force: true })
    // После правильного ответа экран вопроса закрывается и приложение возвращает на табло.
    await expect(page.locator(".question-screen")).toBeHidden({
        timeout: 10000,
    })
    // Счёт у отвечающего игрока (порядок в сайдбаре может меняться — проверяем по значению).
    await expect(
        page
            .locator(".sidebar-player__score")
            .filter({ hasText: String(questionValue) }),
    ).toBeVisible({ timeout: 10000 })
}

// Проверяет, что после ошибки игрок не отвечает повторно и право ответа у других.
async function blocksRepeatedWrongResponder({ page }) {
    await page.addInitScript(
        ({ specialCells, specialMap }) => {
            localStorage.setItem("tvoya-igra-onboarding", "true")
            localStorage.setItem(
                "tvoya-igra",
                JSON.stringify({
                    players: [
                        { name: "Ира", key: "KeyA", score: 0, profileId: null },
                        {
                            name: "Лена",
                            key: "KeyL",
                            score: 0,
                            profileId: null,
                        },
                        {
                            name: "Олег",
                            key: "Space",
                            score: 0,
                            profileId: null,
                        },
                    ],
                    round: 1,
                    currentPlayerIndex: 0,
                    specialCells,
                    specialQuestionsMap: specialMap,
                }),
            )
        },
        { specialCells: FIXED_SPECIAL_CELLS, specialMap: FIXED_SPECIAL_MAP },
    )
    await page.goto("/game")
    await enableDevMode(page)

    await expect(page.locator(".board-table")).toBeVisible({ timeout: 10000 })
    const normalCell = page
        .locator(".board-table tbody .cell:not([disabled])")
        .first()
    await normalCell.waitFor({ state: "visible", timeout: 5000 })
    await normalCell.scrollIntoViewIfNeeded()
    await normalCell.click({ timeout: 5000 })
    await expect(page.locator(".question-screen")).toBeVisible({
        timeout: 10000,
    })

    await page.keyboard.press("KeyA")
    await page.locator("#answer").fill("неправильный ответ")
    await page.getByRole("button", { name: "Проверить" }).click({ force: true })
    await expect(
        page.locator(".question-screen .player-badge-0"),
    ).toContainText("✗", { timeout: 5000 })

    await page.keyboard.press("KeyA")
    await expect(page.locator("#answer")).toHaveCount(0)
    await page.keyboard.press("KeyL")
    await expect(page.locator("#answer")).toBeVisible()
}

test(
    "обычный вопрос корректно начисляет очки за верный ответ",
    handlesCorrectAnswerFlow,
)
test(
    "обычный вопрос запрещает повторную попытку ошибившемуся игроку",
    blocksRepeatedWrongResponder,
)
