import { test, expect } from "@playwright/test"
import { openApp } from "../helpers/gameHelpers"

// Проверяет, что онбординг показывается при первом запуске.
async function showsOnboardingAtFirstLaunch({ page }) {
    await page.addInitScript(() => {
        localStorage.removeItem("tvoya-igra-onboarding")
    })
    await page.goto("/")
    await expect(
        page.getByText("Добро пожаловать в «Твою игру»!"),
    ).toBeVisible()
    await page.getByRole("button", { name: "Пропустить" }).click()
    await expect(page.locator(".app-header__title")).toHaveText("Твоя игра")
}

// Проверяет переключение темы и языка в настройках.
async function changesThemeAndLanguage({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Настройки" }).click()
    await expect(page.getByRole("dialog", { name: "Настройки" })).toBeVisible()

    await page.getByRole("button", { name: "Тёмная" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")

    await page.getByRole("button", { name: "English" }).click()
    await page.getByRole("button", { name: "Close" }).click()
    await expect(page.locator(".app-header__title")).toHaveText("Your Game")
}

test("онбординг виден на первом запуске", showsOnboardingAtFirstLaunch)
test(
    "настройки переключают тему и язык без перезагрузки",
    changesThemeAndLanguage,
)
