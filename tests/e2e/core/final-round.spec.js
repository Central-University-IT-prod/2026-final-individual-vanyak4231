import { test, expect } from "@playwright/test"
import { enableDevMode } from "../helpers/gameHelpers.js"

// Проверяет финальный раунд с тайными ставками и пересчетом итогов.
async function playsFinalRoundEndToEnd({ page }) {
    await page.addInitScript(() => {
        localStorage.setItem("tvoya-igra-onboarding", "true")
        localStorage.setItem(
            "tvoya-igra",
            JSON.stringify({
                players: [
                    { name: "Ира", key: "KeyA", score: 700, profileId: null },
                    { name: "Лена", key: "KeyL", score: 500, profileId: null },
                    {
                        name: "Олег",
                        key: "Space",
                        score: -100,
                        profileId: null,
                        eliminated: true,
                    },
                ],
                round: 3,
                currentPlayerIndex: 0,
                scoreHistory: [],
            }),
        )
    })
    await page.goto("/final-round")

    await expect(
        page.getByRole("heading", { name: "Финальный раунд" }),
    ).toBeVisible()
    await enableDevMode(page)

    await page.locator("#bet-input").fill("100")
    await page.getByRole("button", { name: "Подтвердить" }).click()
    await page.locator("#bet-input").fill("100")
    await page.getByRole("button", { name: "Подтвердить" }).click()

    await page.getByRole("button", { name: "Я готов(а) ответить" }).click()
    const answer = await page.locator(".dev-answer strong").innerText()
    await page.locator("#answer-input").fill(answer)
    await page.getByRole("button", { name: "Подтвердить" }).click()

    await page.getByRole("button", { name: "Я готов(а) ответить" }).click()
    await page.locator("#answer-input").fill("неверно")
    await page.getByRole("button", { name: "Подтвердить" }).click()

    await expect(page.locator(".final-results-table")).toBeVisible()
    await page.getByRole("button", { name: "Завершить игру" }).click()
    await expect(page).toHaveURL(/\/round-results$/)
}

test(
    "финальный раунд обрабатывает ставки, ответы и результаты",
    playsFinalRoundEndToEnd,
)
