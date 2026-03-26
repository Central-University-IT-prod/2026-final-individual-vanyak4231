import { test, expect } from "@playwright/test"
import { openApp, startGame, enableDevMode } from "../helpers/gameHelpers.js"

// Фиксированные спецячейки: (0,1) — «Кот в мешке», чтобы первый .cell--cat был предсказуемым.
const CAT_SPECIAL_CELLS = {
    "0-1": "cat",
    "1-0": "auction",
    "1-1": "cat",
    "2-0": "auction",
}
const CAT_SPECIAL_MAP = {
    "0-1": { text: "?", answer: "x", value: 200, type: "cat" },
    "1-0": { text: "?", answer: "x", value: 100, type: "auction" },
    "1-1": { text: "?", answer: "x", value: 200, type: "cat" },
    "2-0": { text: "?", answer: "x", value: 100, type: "auction" },
}

// Проверяет, что экран «Кот в мешке» открывается и отображает выбор получателя и ставки.
async function playsCatInBagQuestion({ page }) {
    await page.addInitScript(
        ({ specialCells, specialMap }) => {
            localStorage.setItem("tvoya-igra-onboarding", "true")
            localStorage.setItem("tvoya-igra-language", "ru")
            localStorage.setItem(
                "tvoya-igra",
                JSON.stringify({
                    players: [
                        { name: "Ира", key: "KeyA", score: 0, profileId: null },
                        { name: "Лена", key: "KeyL", score: 0, profileId: null },
                        { name: "Олег", key: "Space", score: 0, profileId: null },
                    ],
                    round: 1,
                    currentPlayerIndex: 0,
                    specialCells,
                    specialQuestionsMap: specialMap,
                }),
            )
        },
        { specialCells: CAT_SPECIAL_CELLS, specialMap: CAT_SPECIAL_MAP },
    )
    await page.goto("/game")
    await enableDevMode(page)

    await expect(page.locator(".board-table")).toBeVisible({ timeout: 10000 })
    const catCell = page.locator(".board-table tbody .cell--cat:not([disabled])").first()
    await catCell.waitFor({ state: "visible", timeout: 8000 })
    await catCell.scrollIntoViewIfNeeded()
    await catCell.click({ timeout: 5000 })
    await expect(
        page.getByRole("heading", { name: "Кот в мешке" }),
    ).toBeVisible({ timeout: 10000 })
    await expect(page.locator(".cat-screen")).toBeVisible({ timeout: 5000 })
    await expect(
        page
            .locator(".cat-recipients, .cat-bets, .cat-screen .question-text")
            .first(),
    ).toBeVisible({ timeout: 5000 })
}

// Проверяет сценарий аукциона с единственным допущенным участником.
async function playsAuctionSingleBidderFlow({ page }) {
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
    await expect(page.getByRole("heading", { name: "Аукцион" })).toBeVisible()
    await expect(page.locator(".auction-single-bidder")).toBeVisible()
    await page.getByRole("button", { name: "Перейти к ответу" }).click()
    const expectedAnswer = await page.locator(".dev-answer strong").innerText()
    await page.locator("#auction-answer").fill(expectedAnswer)
    await page.getByRole("button", { name: "Проверить" }).click()
    await page.getByRole("button", { name: "Продолжить" }).click()
    await expect(page.getByRole("heading", { name: "Раунд 1" })).toBeVisible()
}

test("кот в мешке проходит через передачу и ставку", playsCatInBagQuestion)
test(
    "аукцион поддерживает путь с одним участником",
    playsAuctionSingleBidderFlow,
)
