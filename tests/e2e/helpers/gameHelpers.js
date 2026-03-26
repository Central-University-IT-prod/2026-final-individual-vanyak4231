import { expect } from "@playwright/test"

// Пропускает онбординг до открытия главного экрана.
async function skipOnboarding(page) {
    const skipButton = page.getByRole("button", { name: "Пропустить" })
    if (await skipButton.isVisible().catch(() => false)) {
        await skipButton.click()
    }
}

// Открывает приложение с отключенным онбордингом и русским языком (темы совпадают с вопросами).
export async function openApp(page) {
    await page.addInitScript(() => {
        localStorage.setItem("tvoya-igra-onboarding", "true")
        localStorage.setItem("tvoya-igra-language", "ru")
    })
    await page.goto("/")
    await skipOnboarding(page)
}

// Заполняет имена игроков и начинает игру.
export async function startGame(page, names = ["Ира", "Лена", "Олег"]) {
    for (let i = 0; i < names.length; i++) {
        await page.locator(`#player-${i}`).fill(names[i])
    }
    await page.getByRole("button", { name: "Начать игру" }).click()
    await expect(page).toHaveURL(/\/game$/)
}

// Включает dev mode через переключатель в шапке (клик по видимому лейблу: инпут скрыт).
export async function enableDevMode(page) {
    const toggle = page.locator(".dev-toggle__input")
    const label = page.locator(".dev-toggle")
    if (!(await toggle.isChecked())) {
        await label.click()
    }
    await expect(toggle).toBeChecked()
}

// Переходит к следующему раунду через dev-кнопки.
export async function goToNextRoundWithDevButtons(page) {
    await page.getByRole("button", { name: "Ответить на все вопросы" }).click()
    await page.getByRole("button", { name: "Следующий раунд" }).click()
}
