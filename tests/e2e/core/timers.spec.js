import { test, expect } from "@playwright/test"
import { enableDevMode } from "../helpers/gameHelpers.js"

// Проверяет, что на экране обычного вопроса отображается таймер.
async function ticksDownOnNormalQuestion({ page }) {
    await page.addInitScript(() => {
        localStorage.setItem("tvoya-igra-onboarding", "true")
        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({
                players: [
                    { name: "Ира", key: "KeyA", score: 500, profileId: null },
                    { name: "Лена", key: "KeyL", score: 0, profileId: null },
                    { name: "Олег", key: "Space", score: 0, profileId: null },
                ],
                round: 1,
                currentPlayerIndex: 0,
                specialCells: { "1-0": "cat", "2-0": "auction" },
                specialQuestionsMap: {
                    "1-0": {
                        text: "Кот вопрос",
                        answer: "Ответ",
                        value: 100,
                        type: "cat",
                    },
                    "2-0": {
                        text: "Аукцион вопрос",
                        answer: "Ответ",
                        value: 100,
                        type: "auction",
                    },
                },
            }),
        )
    })
    await page.goto("/game")
    await enableDevMode(page)

    const normalCell = page
        .locator(
            ".cell:not(.cell--cat):not(.cell--auction):not(.cell--balancing):not([disabled])",
        )
        .first()
    await normalCell.click({ timeout: 5000 })
    await expect(page.locator(".question-screen")).toBeVisible({
        timeout: 5000,
    })
    const timer = page.locator(".question-screen .timer-number")
    await expect(timer).toBeVisible({ timeout: 5000 })
    await expect(timer).toHaveText(/\d+/)
}

// Проверяет, что таймер кота в мешке активируется после выбора ставки.
async function ticksDownOnCatInBag({ page }) {
    await page.addInitScript(() => {
        localStorage.setItem("tvoya-igra-onboarding", "true")
        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({
                players: [
                    { name: "Ира", key: "KeyA", score: 500, profileId: null },
                    { name: "Лена", key: "KeyL", score: 0, profileId: null },
                    { name: "Олег", key: "Space", score: 0, profileId: null },
                ],
                round: 1,
                currentPlayerIndex: 0,
                specialCells: { "0-0": "cat" },
                specialQuestionsMap: {
                    "0-0": {
                        text: "Тестовый вопрос кота",
                        answer: "Тестовый ответ",
                        value: 100,
                        type: "cat",
                    },
                },
            }),
        )
    })
    await page.goto("/game")
    await enableDevMode(page)

    await page.locator(".cell--cat:not([disabled])").first().click()
    await expect(page.locator(".cat-screen")).toBeVisible({ timeout: 5000 })
    await page.locator(".btn-recipient").first().click()
    await page.locator(".cat-bets .btn-bet").first().click()
    const timer = page.locator(".cat-screen .timer-number")
    await expect(timer).toHaveText("30", { timeout: 5000 })
    await expect(timer).toHaveText(/^(29|2[0-8]|1\d|[1-9]|0)$/, {
        timeout: 25000,
    })
}

// Проверяет, что таймер аукциона запускается на этапе ответа.
async function ticksDownOnAuction({ page }) {
    await page.addInitScript(() => {
        localStorage.setItem("tvoya-igra-onboarding", "true")
        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({
                players: [
                    { name: "Ира", key: "KeyA", score: 500, profileId: null },
                    { name: "Лена", key: "KeyL", score: 0, profileId: null },
                    { name: "Олег", key: "Space", score: 0, profileId: null },
                ],
                round: 1,
                currentPlayerIndex: 0,
            }),
        )
    })
    await page.goto("/game")
    await enableDevMode(page)

    await page.locator(".cell--auction:not([disabled])").first().click()
    await page.getByRole("button", { name: "Перейти к ответу" }).click()
    const auctionTimer = page.locator(".timer-number")
    await expect(auctionTimer).toHaveText("30", { timeout: 5000 })
    await expect(auctionTimer).toHaveText(/^(29|2[0-8]|1\d|[1-9]|0)$/, {
        timeout: 25000,
    })
}

// Проверяет, что в финальном раунде работает таймер на 60 секунд.
async function ticksDownOnFinalRound({ page }) {
    await page.addInitScript(() => {
        localStorage.setItem("tvoya-igra-onboarding", "true")
        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({
                players: [
                    { name: "Ира", key: "KeyA", score: 300, profileId: null },
                    { name: "Лена", key: "KeyL", score: 300, profileId: null },
                ],
                round: 3,
                currentPlayerIndex: 0,
            }),
        )
    })
    await page.goto("/final-round")
    await page.locator("#bet-input").fill("10")
    await page.getByRole("button", { name: "Подтвердить" }).click()
    await page.locator("#bet-input").fill("10")
    await page.getByRole("button", { name: "Подтвердить" }).click()

    await page.getByRole("button", { name: "Я готов(а) ответить" }).click()
    const finalTimer = page.locator(".timer-number")
    await expect(finalTimer).toHaveText("60", { timeout: 5000 })
    await expect(finalTimer).toHaveText(/^(5[0-9]|[1-4]\d|[1-9]|0)$/, {
        timeout: 25000,
    })
}

test("таймер обычного вопроса тикает", ticksDownOnNormalQuestion)
test("таймер кота в мешке тикает", ticksDownOnCatInBag)
test("таймер аукциона тикает", ticksDownOnAuction)
test("таймер финального раунда тикает", ticksDownOnFinalRound)
